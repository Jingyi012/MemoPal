using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Runtime.CompilerServices;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Infrastructure.Billing;

public interface IPlayPublisher
{
    Task FinishAsync(StorePurchase purchase, CancellationToken ct);
    IAsyncEnumerable<string> VoidedTokens(CancellationToken ct);
}

public sealed partial class StoreVerifier
{
    private string PlayBase => $"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{store.AppId}/purchases";

    public async Task FinishAsync(StorePurchase purchase, CancellationToken ct)
    {
        var bearer = await GoogleTokenAsync(ct);
        var product = Uri.EscapeDataString(purchase.ProductId);
        var token = Uri.EscapeDataString(purchase.Receipt);
        var path = purchase.Subscription ? $"subscriptions/{product}/tokens/{token}:acknowledge"
            : $"products/{product}/tokens/{token}:consume";
        using var request = new HttpRequestMessage(HttpMethod.Post, $"{PlayBase}/{path}");
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", bearer);
        if (purchase.Subscription) request.Content = JsonContent.Create(new { });
        using var response = await http.SendAsync(request, ct);
        if (response.IsSuccessStatusCode) return;
        // Play may already have committed a consume whose response was lost.
        if (!purchase.Subscription)
        {
            var current = await ReadAsync($"{PlayBase}/products/{product}/tokens/{token}", bearer, ct);
            if (current.TryGetProperty("consumptionState", out var state) && state.GetInt32() == 1) return;
        }
        throw new HttpRequestException("Play delivery not confirmed.");
    }

    public async IAsyncEnumerable<string> VoidedTokens([EnumeratorCancellation] CancellationToken ct)
    {
        if (!File.Exists(store.GoogleCredentialsFile)) yield break;
        var bearer = await GoogleTokenAsync(ct);
        string? page = null;
        do
        {
            var url = $"{PlayBase}/voidedpurchases?type=0&maxResults=1000";
            if (page != null) url += "&token=" + Uri.EscapeDataString(page);
            var result = await ReadAsync(url, bearer, ct);
            if (result.TryGetProperty("voidedPurchases", out var purchases))
                foreach (var item in purchases.EnumerateArray())
                    if (item.GetProperty("purchaseToken").GetString() is { Length: > 0 } token)
                        yield return token;
            page = result.TryGetProperty("tokenPagination", out var pagination) &&
                pagination.TryGetProperty("nextPageToken", out var next) ? next.GetString() : null;
        } while (!string.IsNullOrEmpty(page));
    }
}
