using Microsoft.AspNetCore.DataProtection;
using System.Security.Cryptography;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.AI;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace MemoPal.Infrastructure.Billing;

public sealed class StoreBilling(AppDbContext db, IStoreVerifier verifier, AiCreditService wallet,
    IOptions<AiCreditOptions> options, IDataProtectionProvider protection, StoreDelivery? delivery = null) : IStoreBilling
{
    private readonly IDataProtector receipts = protection.CreateProtector("MemoPal.Subscription.v1");

    public StoreAvailability Availability(string userId) => verifier.Availability(userId);

    public async Task RedeemAsync(string userId, StorePurchase purchase, CancellationToken ct)
    {
        var store = Availability(userId);
        if (!(purchase.Platform == "android" && store.Android || purchase.Platform == "ios" && store.Ios))
            throw new AppException("Store verification is not configured.", 503);
        if (string.IsNullOrWhiteSpace(purchase.ProductId) || purchase.ProductId.Length > 128 ||
            string.IsNullOrWhiteSpace(purchase.Receipt) || purchase.Receipt.Length > 4096)
            throw new ValidationAppException("Invalid store receipt.");

        var credits = await ResolveAmountAsync(userId, purchase, ct);
        var started = DateTime.UtcNow;
        var result = await verifier.VerifyAsync(store.AccountToken, purchase, ct);
        var reference = StoreDelivery.Reference(purchase.Platform, result.Transaction);
        if (!purchase.Subscription)
        {
            if (result.ExpiresAt != null) throw new ValidationAppException("Expected a one-time purchase.");
            var pending = purchase.Platform == "android" ? delivery?.Protect(purchase) : null;
            await wallet.GrantWithDeliveryAsync(userId, reference, "purchase", credits, null, pending, ct);
            if (pending != null && purchase.ServerDelivery)
                await delivery!.FinishAsync(userId, reference, purchase, ct);
            return;
        }

        if (!await ApplyAsync(userId, purchase, result, reference, started, ct))
            throw new ValidationAppException("No active subscription.");
    }

    public async Task RefreshEntitlementsAsync(string userId, CancellationToken ct)
    {
        var cutoff = DateTime.UtcNow.AddDays(-30);
        var throttle = DateTime.UtcNow.AddSeconds(-15);
        var subscriptions = await db.UserSubscriptions.AsNoTracking().Where(s => s.UserId == userId &&
            !s.IsDeleted && s.ProtectedReceipt != null && s.ExpiresAt > cutoff &&
            s.Status != "revoked" && (s.LastVerifiedAt == null || s.LastVerifiedAt < throttle))
            .OrderByDescending(s => s.ExpiresAt).Take(3).ToListAsync(ct);
        foreach (var item in subscriptions)
        {
            try { await RefreshAsync(item, ct); }
            catch (AppException) { /* Keep the last verified period during store outages. */ }
            catch (CryptographicException) { /* Reconnect with Restore purchases after key rotation. */ }
        }
    }

    public async Task RefreshAsync(UserSubscription snapshot, CancellationToken ct)
    {
        if (snapshot.ProtectedReceipt == null) return;
        var store = Availability(snapshot.UserId);
        if (snapshot.Provider == "android" ? !store.Android : !store.Ios) return;
        var request = new StorePurchase(snapshot.Provider, snapshot.PlanId, receipts.Unprotect(snapshot.ProtectedReceipt), true, true);
        var started = DateTime.UtcNow;
        var result = await verifier.VerifyAsync(store.AccountToken, request, ct);
        var reference = StoreDelivery.Reference(request.Platform, result.Transaction);
        if (reference != snapshot.ProviderReference) throw new ConflictAppException("Subscription changed.");
        await ApplyAsync(snapshot.UserId, request, result, reference, started, ct);
    }

    internal async Task<bool> ApplyAsync(string userId, StorePurchase purchase, VerifiedPurchase result,
        string reference, DateTime started, CancellationToken ct)
    {
        var active = await wallet.LockedAsync(userId, async () =>
        {
            var now = DateTime.UtcNow;
            if (result.ExpiresAt is not DateTime end || result.PurchasedAt > now)
                throw new ValidationAppException("Invalid subscription period.");
            var existing = await db.UserSubscriptions.IgnoreQueryFilters().SingleOrDefaultAsync(
                s => s.Provider == purchase.Platform && s.ProviderReference == reference, ct);
            if (existing != null && (existing.UserId != userId || existing.IsDeleted))
                throw new ConflictAppException("Subscription already linked.");
            var entitled = result.State == null && end > now;
            if (existing == null)
            {
                if (!entitled && !(purchase.Platform == "stripe" && result.State == "disputed")) return false;
                existing = new UserSubscription { Id = Guid.NewGuid().ToString("N"), UserId = userId,
                    Provider = purchase.Platform, ProviderReference = reference, StartedAt = result.PurchasedAt };
                db.UserSubscriptions.Add(existing);
            }
            if (existing.LastVerifiedAt > started)
                return existing.Status is "active" or "canceled" && existing.ExpiresAt > now;
            var state = result.State ?? (end <= now ? "expired" : result.AutoRenew ? "active" : "canceled");
            // Play shortens the paid period on immediate revocation, unlike a normal cancellation.
            if (state == "expired" && purchase.Platform == "android" && existing.ExpiresAt > end.AddSeconds(1))
                state = "revoked";
            if (state == "revoked")
                await RevokeAllowanceAsync(existing, result.RevokedFrom, ct);
            existing.PlanId = purchase.ProductId;
            existing.Status = state;
            existing.ExpiresAt = end;
            existing.AutoRenew = entitled && result.AutoRenew;
            existing.LastVerifiedAt = now;
            existing.ProtectedReceipt = purchase.Platform == "stripe" ? null : receipts.Protect(purchase.Receipt);
            var user = await db.Users.SingleAsync(x => x.Id == userId, ct);
            user.IsPremium = entitled || await db.UserSubscriptions.AnyAsync(s => s.Id != existing.Id &&
                s.UserId == userId && !s.IsDeleted && s.StartedAt <= now && (s.ExpiresAt == null || s.ExpiresAt > now)
                && (s.Status == "active" || s.Status == "canceled"), ct);
            return entitled;
        }, ct);
        if (active && result.NeedsAcknowledgement && purchase.ServerDelivery && delivery != null)
            await delivery.FinishAsync(userId, reference, purchase, ct);
        if (active) await wallet.BalanceAsync(userId, ct);
        return active;
    }

    private async Task RevokeAllowanceAsync(UserSubscription subscription, DateTime? period, CancellationToken ct)
    {
        var grants = await db.AiCreditGrants.Where(g => g.SubscriptionId == subscription.Id &&
            g.UserId == subscription.UserId && g.Source == "subscription" && g.AwardedForUtc != null)
            .OrderByDescending(g => g.AwardedForUtc).ToListAsync(ct);
        var start = period ?? grants.FirstOrDefault()?.AwardedForUtc;
        var now = DateTime.UtcNow;
        foreach (var grant in grants.Where(g => g.AwardedForUtc >= start && g.ExpiresAt > now))
        {
            grant.ExpiresAt = now;
            if (grant.Remaining == 0) continue;
            db.AiCreditEntries.Add(new AiCreditEntry { Id = Guid.NewGuid().ToString("N"), UserId = grant.UserId,
                Reference = grant.Id, Kind = "refund", Amount = -grant.Remaining });
            grant.Remaining = 0;
        }
    }

    // Store-verified ownership authorizes delivery. The sale toggle only controls new checkout.
    private async Task<int> ResolveAmountAsync(string userId, StorePurchase purchase, CancellationToken ct)
    {
        var catalog = await StoreCatalog.LoadAsync(db, ct);
        if (catalog.TryGetValue(purchase.ProductId, out var credits))
        {
            if (purchase.Subscription == (credits is null)) return credits ?? 0;
        }
        else if (!purchase.Subscription)
        {
            var pack = options.Value.PurchasePacks.SingleOrDefault(p => p.Key == purchase.ProductId);
            if (pack != null) return pack.Credits;
        }
        else if (await db.UserSubscriptions.AnyAsync(s => !s.IsDeleted && s.UserId == userId &&
            s.Provider == purchase.Platform && s.PlanId == purchase.ProductId, ct)) return 0;
        throw new ValidationAppException("Unknown store product.");
    }
}
