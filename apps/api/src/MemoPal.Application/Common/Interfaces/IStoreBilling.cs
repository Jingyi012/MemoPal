namespace MemoPal.Application.Common.Interfaces;

public sealed record StorePurchase(string Platform, string ProductId, string Receipt, bool Subscription, bool ServerDelivery = false);
public sealed record StoreAvailability(string AccountToken, bool Android, bool Ios,
    string[]? Plans = null, string[]? Packs = null, bool ServerDelivery = false);
public sealed record VerifiedPurchase(string Transaction, DateTime PurchasedAt, DateTime? ExpiresAt, bool AutoRenew,
    string? State = null, DateTime? RevokedFrom = null, bool NeedsAcknowledgement = false);

public interface IStoreBilling
{
    StoreAvailability Availability(string userId);
    Task RefreshEntitlementsAsync(string userId, CancellationToken ct);
    Task RedeemAsync(string userId, StorePurchase purchase, CancellationToken ct);
}

public interface IStoreVerifier
{
    StoreAvailability Availability(string userId);
    Task<VerifiedPurchase> VerifyAsync(string accountToken, StorePurchase purchase, CancellationToken ct);
}

public interface IAppleNotifications
{
    Task ReceiveAsync(string signedPayload, CancellationToken ct);
}
