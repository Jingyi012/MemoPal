using MemoPal.Application.Common.Settings;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace MemoPal.Infrastructure.AI;

// Monthly grants must continue while a subscriber is away. Opening the wallet uses the
// same lock and period key, so a request never waits for the next scheduled pass.
public sealed class SubscriptionCreditWorker(IServiceScopeFactory scopes, ILogger<SubscriptionCreditWorker> logger)
    : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));
        while (await timer.WaitForNextTickAsync(ct))
        {
            try { await ProcessAsync(ct); }
            catch (OperationCanceledException) when (ct.IsCancellationRequested) { break; }
            catch (Exception ex) { logger.LogWarning("Subscription reconciliation failed ({Type})", ex.GetType().Name); }
        }
    }

    public async Task ProcessAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var wallet = scope.ServiceProvider.GetRequiredService<AiCreditService>();
        await RefreshStoreAsync(db, scope.ServiceProvider.GetService<Billing.StoreBilling>(), ct);
        var settings = await db.SystemSettings.AsNoTracking()
            .Where(x => !x.IsDeleted && (x.Key == AiSettings.Rewards || x.Key == SystemSettingKeys.PremiumSubscription))
            .ToDictionaryAsync(x => x.Key, x => x.Value, ct);
        var rules = CreditRewards.Parse(settings.GetValueOrDefault(AiSettings.Rewards, "{}"));
        var amount = CreditRewards.MonthlyCredits(settings.GetValueOrDefault(SystemSettingKeys.PremiumSubscription, "{}"));
        var now = DateTime.UtcNow;
        var active = db.UserSubscriptions.Where(s => !s.IsDeleted && s.StartedAt <= now &&
            (s.Status == "active" || s.Status == "canceled") && (s.ExpiresAt == null || s.ExpiresAt > now));
        var expired = db.UserSubscriptions.Where(s => !s.IsDeleted && (s.Provider == "android" || s.Provider == "ios" || s.Provider == "stripe")
            && s.ExpiresAt <= now && (s.Status == "active" || s.Status == "canceled"));
        var users = active.Where(s => s.Provider != "referral").Select(s => s.UserId).Union(expired.Select(s => s.UserId));
        string? after = null;
        while (true)
        {
            var page = await users.Where(id => after == null || string.Compare(id, after) > 0)
                .OrderBy(id => id).Take(100).ToListAsync(ct);
            if (page.Count == 0) break;
            foreach (var userId in page)
            {
                await wallet.LockedAsync(userId, async () =>
                {
                    var ended = await expired.Where(s => s.UserId == userId).ToListAsync(ct);
                    foreach (var item in ended) item.Status = "expired";
                    if (ended.Count > 0 && !await active.AnyAsync(s => s.UserId == userId, ct))
                    {
                        var user = await db.Users.SingleOrDefaultAsync(u => u.Id == userId, ct);
                        if (user != null) user.IsPremium = false;
                    }
                    if (rules != null && amount is > 0)
                        await new CreditRewardSettlement(db, userId, now).SettlePremiumAsync(rules, amount.Value, ct);
                    return true;
                }, ct);
            }
            after = page[^1];
        }
    }

    private async Task RefreshStoreAsync(AppDbContext db, Billing.StoreBilling? store, CancellationToken ct)
    {
        if (store == null) return;
        var cutoff = DateTime.UtcNow.AddDays(-30);
        string? cursor = null;
        while (true)
        {
            var page = await db.UserSubscriptions.AsNoTracking().Where(s => !s.IsDeleted &&
                s.ProtectedReceipt != null && s.ExpiresAt > cutoff && s.Status != "revoked" &&
                (cursor == null || string.Compare(s.Id, cursor) > 0))
                .OrderBy(s => s.Id).Take(100).ToListAsync(ct);
            if (page.Count == 0) break;
            foreach (var subscription in page)
            {
                try { await store.RefreshAsync(subscription, ct); }
                catch (Exception ex) when (!ct.IsCancellationRequested)
                {
                    logger.LogWarning("Store reconciliation deferred ({Type})", ex.GetType().Name);
                }
            }
            cursor = page[^1].Id;
        }
    }
}
