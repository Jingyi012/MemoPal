namespace MemoPal.Application.Common.Interfaces;

public sealed record StorePurchase(string Platform, string ProductId, string Receipt, bool Subscription);
public sealed record StoreAvailability(string AccountToken, bool Android, bool Ios);
public sealed record VerifiedPurchase(string Transaction, DateTime PurchasedAt, DateTime? ExpiresAt, bool AutoRenew,
    string? State = null, DateTime? RevokedFrom = null);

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
