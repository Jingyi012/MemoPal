using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using System.Text.Json;

namespace MemoPal.Infrastructure.Billing;

internal sealed class AppleNotifications(IOptions<StoreOptions> options, StoreDelivery delivery, StoreBilling billing,
    AppDbContext db) : IAppleNotifications
{
    public async Task ReceiveAsync(string signedPayload, CancellationToken ct)
    {
        var store = options.Value;
        if (!File.Exists(store.AppleRootFile)) throw new AppException("Apple verification is unavailable.", 503);
        string? refund = null;
        string? subscription = null;
        try
        {
            var envelope = AppleSignedData.Read(JsonSerializer.SerializeToElement(new { signedPayload }), "signedPayload", store.AppleRootFile);
            var data = envelope.GetProperty("data");
            var environment = store.Sandbox ? "Sandbox" : "Production";
            bool Matches(JsonElement value) => value.GetProperty("bundleId").GetString() == store.AppId &&
                value.GetProperty("environment").GetString() == environment;
            if (!Matches(data)) throw new InvalidDataException();
            if (!data.TryGetProperty("signedTransactionInfo", out _)) return;
            var purchase = AppleSignedData.Read(data, "signedTransactionInfo", store.AppleRootFile);
            if (!Matches(purchase)) throw new InvalidDataException();
            var kind = purchase.GetProperty("type").GetString();
            if (kind == "Auto-Renewable Subscription")
                subscription = purchase.GetProperty("originalTransactionId").GetString();
            if (kind == "Consumable" && envelope.GetProperty("notificationType").GetString() == "REFUND" &&
                purchase.TryGetProperty("revocationDate", out var date) && date.TryGetInt64(out _))
                refund = purchase.GetProperty("transactionId").GetString();
        }
        catch (Exception)
        {
            throw new ValidationAppException("Invalid Apple notification.");
        }
        if (!string.IsNullOrEmpty(refund)) await delivery.RefundAsync("ios", refund, ct);
        if (string.IsNullOrEmpty(subscription)) return;
        // A delayed notification must not roll a renewed subscription back to an old state.
        var reference = StoreDelivery.Reference("ios", subscription);
        var snapshot = await db.UserSubscriptions.AsNoTracking().SingleOrDefaultAsync(s =>
            !s.IsDeleted && s.Provider == "ios" && s.ProviderReference == reference, ct);
        if (snapshot != null) await billing.RefreshAsync(snapshot, ct);
    }
}
