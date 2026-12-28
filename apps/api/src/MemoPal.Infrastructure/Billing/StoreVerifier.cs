using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using Microsoft.Extensions.Options;

namespace MemoPal.Infrastructure.Billing;

public sealed class StoreOptions
{
    public string AppId { get; init; } = "com.memopal.v2";
    public string? GoogleCredentialsFile { get; init; }
    public string? AppleRootFile { get; init; }
    public string? AppleKeyFile { get; init; }
    public string? AppleIssuer { get; init; }
    public string? AppleKeyId { get; init; }
    public bool Sandbox { get; init; } = true;
}

public sealed partial class StoreVerifier(HttpClient http, IOptions<StoreOptions> options) : IStoreVerifier, IPlayPublisher
{
    private readonly StoreOptions store = options.Value;

    public StoreAvailability Availability(string userId)
    {
        var digest = SHA256.HashData(Encoding.UTF8.GetBytes($"MemoPal-store:{userId}"));
        return new(new Guid(digest.AsSpan(0, 16)).ToString("D"), File.Exists(store.GoogleCredentialsFile),
            File.Exists(store.AppleKeyFile) && File.Exists(store.AppleRootFile) && !string.IsNullOrWhiteSpace(store.AppleIssuer) &&
            !string.IsNullOrWhiteSpace(store.AppleKeyId));
    }

    public async Task<VerifiedPurchase> VerifyAsync(string accountToken, StorePurchase purchase, CancellationToken ct)
    {
        try
        {
            return purchase.Platform == "android"
                ? await GoogleAsync(accountToken, purchase, ct)
                : await AppleAsync(accountToken, purchase, ct);
        }
        catch (Exception ex) when (ex is not AppException && !ct.IsCancellationRequested)
        {
            // Provider errors can contain credentials or the receipt URL.
            throw new AppException("Store verification unavailable. Retry later.", 503);
        }
    }

    private async Task<JsonElement> ReadAsync(string url, string token, CancellationToken ct)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, url);
        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        using var response = await http.SendAsync(request, ct);
        if (!response.IsSuccessStatusCode) throw new AppException("Store could not verify this receipt.", 422);
        using var json = JsonDocument.Parse(await response.Content.ReadAsStreamAsync(ct));
        return json.RootElement.Clone();
    }

    private async Task<string> GoogleTokenAsync(CancellationToken ct)
    {
        var auth = Google.Apis.Auth.OAuth2.CredentialFactory
            .FromFile<Google.Apis.Auth.OAuth2.ServiceAccountCredential>(store.GoogleCredentialsFile!);
        var credential = Google.Apis.Auth.OAuth2.GoogleCredential.FromServiceAccountCredential(auth)
            .CreateScoped("https://www.googleapis.com/auth/androidpublisher");
        return await credential.UnderlyingCredential.GetAccessTokenForRequestAsync(cancellationToken: ct);
    }

    private async Task<VerifiedPurchase> GoogleAsync(string account, StorePurchase purchase, CancellationToken ct)
    {
        var bearer = await GoogleTokenAsync(ct);
        var product = Uri.EscapeDataString(purchase.ProductId);
        var resource = purchase.Subscription ? "subscriptionsv2" : $"products/{product}";
        var url = $"https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{store.AppId}/purchases/{resource}/tokens/{Uri.EscapeDataString(purchase.Receipt)}";
        var data = await ReadAsync(url, bearer, ct);
        return StoreReceipts.Google(data, account, purchase, store.Sandbox);
    }

    private async Task<VerifiedPurchase> AppleAsync(string account, StorePurchase purchase, CancellationToken ct)
    {
        if (!purchase.Receipt.All(char.IsAsciiDigit)) throw new ValidationAppException("Invalid transaction ID.");
        using var key = ECDsa.Create();
        key.ImportFromPem(await File.ReadAllTextAsync(store.AppleKeyFile!, ct));
        var signing = new Microsoft.IdentityModel.Tokens.ECDsaSecurityKey(key) { KeyId = store.AppleKeyId };
        var token = new System.IdentityModel.Tokens.Jwt.JwtSecurityToken(
            issuer: store.AppleIssuer, audience: "appstoreconnect-v1",
            claims: [new("bid", store.AppId), new("iat", DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString(),
                System.Security.Claims.ClaimValueTypes.Integer64)],
            expires: DateTime.UtcNow.AddMinutes(5), signingCredentials: new(signing, "ES256"));
        var bearer = new System.IdentityModel.Tokens.Jwt.JwtSecurityTokenHandler().WriteToken(token);
        var host = store.Sandbox ? "api.storekit-sandbox.apple.com" : "api.storekit.apple.com";
        var result = await ReadAsync($"https://{host}/inApps/v1/transactions/{purchase.Receipt}", bearer, ct);
        var original = AppleSignedData.Read(result, "signedTransactionInfo", store.AppleRootFile!);
        if (!purchase.Subscription) return StoreReceipts.Apple(original, account, purchase, store);
        var id = original.GetProperty("originalTransactionId").GetString();
        if (original.GetProperty("transactionId").GetString() != purchase.Receipt ||
            string.IsNullOrEmpty(id) || !id.All(char.IsAsciiDigit))
            throw new ValidationAppException("Invalid transaction.");
        var response = await ReadAsync($"https://{host}/inApps/v1/subscriptions/{id}", bearer, ct);
        var latest = response.GetProperty("data").EnumerateArray()
            .SelectMany(group => group.GetProperty("lastTransactions").EnumerateArray())
            .Single(item => item.GetProperty("originalTransactionId").GetString() == id);
        var info = AppleSignedData.Read(latest, "signedTransactionInfo", store.AppleRootFile!);
        var renewal = AppleSignedData.Read(latest, "signedRenewalInfo", store.AppleRootFile!);
        return StoreReceipts.AppleSubscription(info, renewal, latest.GetProperty("status").GetInt32(),
            id, account, purchase, store);
    }
}
