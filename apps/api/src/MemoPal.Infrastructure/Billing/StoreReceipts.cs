using System.Text.Json;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Infrastructure.Billing;

public static class StoreReceipts
{
    private static ValidationAppException Invalid() => new("Purchase does not match this account or product.");

    public static VerifiedPurchase Google(JsonElement data, string account, StorePurchase purchase, bool sandbox)
    {
        if (!purchase.Subscription)
        {
            if (data.GetProperty("purchaseState").GetInt32() != 0 ||
                data.GetProperty("obfuscatedExternalAccountId").GetString() != account ||
                (data.TryGetProperty("quantity", out var quantity) && quantity.GetInt32() != 1) ||
                (data.TryGetProperty("productId", out var id) && id.GetString() != purchase.ProductId) ||
                (data.TryGetProperty("purchaseType", out var type) && type.GetInt32() == 0) != sandbox)
                throw Invalid();
            var millis = long.Parse(data.GetProperty("purchaseTimeMillis").GetString()!);
            return new(purchase.Receipt, DateTimeOffset.FromUnixTimeMilliseconds(millis).UtcDateTime, null, false);
        }
        var state = data.GetProperty("subscriptionState").GetString();
        if (state is not ("SUBSCRIPTION_STATE_ACTIVE" or "SUBSCRIPTION_STATE_CANCELED" or "SUBSCRIPTION_STATE_IN_GRACE_PERIOD"
            or "SUBSCRIPTION_STATE_EXPIRED" or "SUBSCRIPTION_STATE_ON_HOLD" or "SUBSCRIPTION_STATE_PAUSED") ||
            data.TryGetProperty("testPurchase", out _) != sandbox ||
            data.GetProperty("externalAccountIdentifiers").GetProperty("obfuscatedExternalAccountId").GetString() != account)
            throw Invalid();
        var line = data.GetProperty("lineItems").EnumerateArray()
            .FirstOrDefault(x => x.GetProperty("productId").GetString() == purchase.ProductId);
        if (line.ValueKind != JsonValueKind.Object) throw Invalid();
        var renewing = line.TryGetProperty("autoRenewingPlan", out var plan) &&
            plan.TryGetProperty("autoRenewEnabled", out var renew) && renew.GetBoolean();
        return new(purchase.Receipt, data.GetProperty("startTime").GetDateTimeOffset().UtcDateTime,
            line.GetProperty("expiryTime").GetDateTimeOffset().UtcDateTime, renewing && state != "SUBSCRIPTION_STATE_CANCELED",
            state switch {
                "SUBSCRIPTION_STATE_EXPIRED" => "expired",
                "SUBSCRIPTION_STATE_ON_HOLD" or "SUBSCRIPTION_STATE_PAUSED" => "suspended",
                _ => null
            }, NeedsAcknowledgement: data.TryGetProperty("acknowledgementState", out var ack) &&
                ack.GetString() == "ACKNOWLEDGEMENT_STATE_PENDING");
    }

    public static VerifiedPurchase Apple(JsonElement data, string account, StorePurchase purchase, StoreOptions store, bool revoked = false)
    {
        if (data.GetProperty("bundleId").GetString() != store.AppId ||
            data.GetProperty("environment").GetString() != (store.Sandbox ? "Sandbox" : "Production") ||
            data.GetProperty("transactionId").GetString() != purchase.Receipt ||
            data.GetProperty("productId").GetString() != purchase.ProductId ||
            data.GetProperty("type").GetString() != (purchase.Subscription ? "Auto-Renewable Subscription" : "Consumable") ||
            data.GetProperty("quantity").GetInt32() != 1 || (!revoked && data.TryGetProperty("revocationDate", out _)) ||
            !string.Equals(data.GetProperty("appAccountToken").GetString(), account, StringComparison.OrdinalIgnoreCase))
            throw Invalid();
        DateTime Time(string field) => DateTimeOffset.FromUnixTimeMilliseconds(data.GetProperty(field).GetInt64()).UtcDateTime;
        return purchase.Subscription
            ? new(data.GetProperty("originalTransactionId").GetString()!, Time("originalPurchaseDate"), Time("expiresDate"), true)
            : new(purchase.Receipt, Time("purchaseDate"), null, false);
    }

    public static VerifiedPurchase AppleSubscription(JsonElement info, JsonElement renewal, int status,
        string originalId, string account, StorePurchase purchase, StoreOptions store)
    {
        if (!purchase.Subscription || info.GetProperty("originalTransactionId").GetString() != originalId ||
            renewal.GetProperty("originalTransactionId").GetString() != originalId || status is < 1 or > 5)
            throw Invalid();
        var revoked = status == 5 || info.TryGetProperty("revocationDate", out _);
        var latest = purchase with { Receipt = info.GetProperty("transactionId").GetString()! };
        var verified = Apple(info, account, latest, store, revoked);
        DateTime Time(JsonElement data, string key) =>
            DateTimeOffset.FromUnixTimeMilliseconds(data.GetProperty(key).GetInt64()).UtcDateTime;
        return verified with {
            AutoRenew = renewal.GetProperty("autoRenewStatus").GetInt32() == 1 && !revoked,
            ExpiresAt = status == 4 ? Time(renewal, "gracePeriodExpiresDate") : verified.ExpiresAt,
            State = revoked ? "revoked" : status switch { 2 => "expired", 3 => "suspended", _ => null },
            RevokedFrom = revoked ? Time(info, "purchaseDate") : null
        };
    }
}
