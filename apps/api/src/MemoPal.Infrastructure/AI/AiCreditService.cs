using MemoPal.Application.Common.Settings;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Npgsql;

namespace MemoPal.Infrastructure.AI;

public sealed class AiCreditService(AppDbContext db, IOptions<AiCreditOptions> options,
    IOptions<AiTextGenerationOptions> textOptions,
    IOptions<AiImageGenerationOptions> imageOptions) : IAiCredits
{
    // Fixed stripes keep the test/in-memory lock table bounded. Production uses database locks.
    private static readonly SemaphoreSlim[] Gates = Enumerable.Range(0, 64).Select(_ => new SemaphoreSlim(1)).ToArray();
    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web);
    private sealed record Allocation(string GrantId, int Amount);

    internal async Task<T> LockedAsync<T>(string userId, Func<Task<T>> action, CancellationToken ct)
    {
        var key = BitConverter.ToInt64(SHA256.HashData(Encoding.UTF8.GetBytes(userId)), 0);
        var gate = Gates[(int)((ulong)key % (ulong)Gates.Length)];
        var useLocalGate = !db.Database.IsRelational();
        if (useLocalGate) await gate.WaitAsync(ct);
        try
        {
            return await db.Database.CreateExecutionStrategy().ExecuteAsync(async () =>
            {
                db.ChangeTracker.Clear();
                await using var transaction = db.Database.IsRelational()
                    ? await db.Database.BeginTransactionAsync(ct) : null;
                if (transaction is not null)
                    await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock({key})", ct);
                var result = await action();
                await db.SaveChangesAsync(ct);
                if (transaction is not null) await transaction.CommitAsync(ct);
                return result;
            });
        }
        catch (DbUpdateException ex) when (ex.InnerException is PostgresException { SqlState: "23505" })
        {
            throw new ConflictAppException("This credit reference has already been used.");
        }
        finally { if (useLocalGate) gate.Release(); }
    }

    private async Task<(CreditRewards? Rules, int Monthly)> RewardPolicyAsync(CancellationToken ct)
    {
        var values = await db.SystemSettings.AsNoTracking().Where(x => !x.IsDeleted &&
            (x.Key == AiSettings.Rewards || x.Key == SystemSettingKeys.PremiumSubscription))
            .ToDictionaryAsync(x => x.Key, x => x.Value, ct);
        if (!values.TryGetValue(AiSettings.Rewards, out var raw) || CreditRewards.Parse(raw) is not { } rules)
            return (null, 0);
        var monthly = CreditRewards.MonthlyCredits(values.GetValueOrDefault(SystemSettingKeys.PremiumSubscription, "{}")) ?? 0;
        return (rules, monthly);
    }

    // A sandbox clock advances only the verified subscription, never other rewards or the device clock.
    internal async Task SettleTestClockAsync(string userId, string reference, DateTime period, CancellationToken ct)
    {
        var (rules, monthly) = await RewardPolicyAsync(ct);
        await LockedAsync(userId, async () =>
        {
            var id = await db.UserSubscriptions.Where(s => s.UserId == userId && s.Provider == "stripe" &&
                s.ProviderReference == reference).Select(s => s.Id).SingleOrDefaultAsync(ct);
            if (id == null) return false;
            var expired = await db.AiCreditGrants.Where(g => g.UserId == userId && g.SubscriptionId == id &&
                g.Source == "subscription" && g.ExpiresAt <= period).ToListAsync(ct);
            ExpireGrants(userId, expired);
            if (rules != null && monthly > 0)
                await new CreditRewardSettlement(db, userId, period).SettlePremiumAsync(rules, monthly, ct, reference);
            return true;
        }, ct);
    }

    private async Task<(IReadOnlyList<AiRewardGoal> Goals, int Monthly, int Days)> SettleAsync(string userId, CancellationToken ct)
    {
        var (rules, monthly) = await RewardPolicyAsync(ct);
        if (rules == null) return ([], 0, 0);
        var goals = await LockedAsync(userId, async () =>
        {
            await ExpireAsync(userId, ct);
            return await new CreditRewardSettlement(db, userId, DateTime.UtcNow).ApplyAsync(rules, monthly, ct);
        }, ct);
        return (goals, monthly, rules.SubscriptionDays);
    }

    public async Task<AiCreditBalance> BalanceAsync(string userId, CancellationToken ct)
    {
        var benefits = await SettleAsync(userId, ct);
        var now = DateTime.UtcNow;
        var grants = await Spendable(userId, now).AsNoTracking().ToListAsync(ct);
        var subscription = grants.Where(x => x.Source == "subscription").Sum(x => x.Remaining);
        var purchaseConfig = new AiCreditPurchaseConfig(
            options.Value.CurrencyCode,
            options.Value.CurrencySymbol,
            options.Value.CustomPurchaseEnabled,
            options.Value.CustomMinCredits,
            options.Value.CustomMaxCredits,
            options.Value.CustomStep,
            options.Value.PricePerCredit,
            options.Value.PurchasePacks
                .Where(x => x.IsActive)
                .OrderBy(x => x.SortOrder)
                .Select(x => new AiCreditPurchasePack(x.Key, x.Credits, x.Price, x.Label, x.Badge, x.LabelZh, x.BadgeZh))
                .ToList());
        return new AiCreditBalance(grants.Sum(x => x.Remaining), subscription,
            grants.Where(x => x.Source == "purchase").Sum(x => x.Remaining),
            grants.Min(x => x.ExpiresAt), TextCost(), options.Value.ImageCost, ImagesEnabled(),
            options.Value.PurchasesEnabled, imageOptions.Value.IsConfigured, purchaseConfig,
            CostFor("education-course-text"), await PremiumRequiredAsync(userId, "education-course-text", ct),
            grants.Where(x => x.Source is not ("subscription" or "purchase")).Sum(x => x.Remaining),
            benefits.Monthly, benefits.Days, benefits.Goals, await CourseAccess.HasSubscriptionAsync(db, userId, ct));
    }

    public Task ReconcileAsync(string userId, CancellationToken ct) => LockedAsync(userId, async () =>
    {
        await ExpireAsync(userId, ct);
        return true;
    }, ct);

    public async Task<IReadOnlyList<AiCreditHistoryItem>> HistoryAsync(string userId, int skip, CancellationToken ct)
    {
        return await db.AiCreditEntries.AsNoTracking().Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt).ThenByDescending(x => x.Id).Skip(Math.Clamp(skip, 0, 100000)).Take(50)
            .Select(x => new AiCreditHistoryItem(x.Id, x.Kind, x.Amount, x.CreatedAt)).ToListAsync(ct);
    }

    public async Task<IReadOnlyList<AiGenerationView>> GenerationsAsync(string userId, CancellationToken ct)
    {
        return await db.AiGenerations.AsNoTracking().Where(x => x.UserId == userId)
            .OrderByDescending(x => x.CreatedAt).Take(50)
            .Select(x => new AiGenerationView(x.Id, x.Kind, x.Status, x.Reserved, x.Charged, x.ResultJson, x.CreatedAt)).ToListAsync(ct);
    }

    public async Task<AiGenerationView?> GenerationForRequestAsync(string userId, string requestId, CancellationToken ct)
    {
        return await db.AiGenerations.AsNoTracking().Where(x => x.UserId == userId && x.RequestId == requestId)
            .Select(x => new AiGenerationView(x.Id, x.Kind, x.Status, x.Reserved, x.Charged, x.ResultJson, x.CreatedAt))
            .SingleOrDefaultAsync(ct);
    }

    public async Task<AiCreditReservation> ReserveAsync(string userId, string requestId, string kind, object input,
        int count, CancellationToken ct, int? maxCredits = null)
    {
        if (string.IsNullOrWhiteSpace(requestId) || requestId.Length > 64)
            throw new ValidationAppException("A requestId of 1-64 characters is required for AI generation.");
        if (count is < 1 or > 100 || kind is not ("number-peg-text" or "palace-text" or "number-peg-image" or "education-course-text"))
            throw new ValidationAppException("Invalid AI generation request.");
        var inputJson = JsonSerializer.Serialize(input, Json);
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(kind + inputJson)));
        await SettleAsync(userId, ct);
        return await LockedAsync(userId, async () =>
        {
            await ExpireAsync(userId, ct);
            var existing = await db.AiGenerations.SingleOrDefaultAsync(x => x.UserId == userId && x.RequestId == requestId, ct);
            if (existing is not null)
            {
                if (existing.RequestHash != hash) throw new ConflictAppException("This requestId belongs to different generation input.");
                return new AiCreditReservation(existing.Id, existing.Status, existing.ResultJson, existing.UnitCost);
            }
            if (kind == "number-peg-image" && !ImagesEnabled())
                throw new AppException("Image generation is not configured yet.", 503);
            if (await PremiumRequiredAsync(userId, kind, ct))
                throw new AppException("This AI feature requires Premium.", 403);
            var unitCost = CostFor(kind);
            var amount = checked(count * unitCost);
            if (maxCredits.HasValue && amount > maxCredits.Value)
                throw new ConflictAppException("AI credit pricing changed. Review the current price before generating.");
            var now = DateTime.UtcNow;
            var minuteAgo = now.AddMinutes(-1);
            if (await db.AiGenerations.CountAsync(x => x.UserId == userId && x.CreatedAt >= minuteAgo, ct) >= 20)
                throw new AppException("Too many generation requests. Please wait a minute and try again.", 429);
            if (await db.AiGenerations.CountAsync(x => x.UserId == userId && x.LeaseExpiresAt > now && (x.Status == "reserved" || x.Status == "processing"), ct) >= 3)
                throw new AppException("Please wait for your current generations to finish.", 429);
            var grants = await Spendable(userId, now).OrderBy(x => x.ExpiresAt ?? DateTime.MaxValue)
                .ThenBy(x => x.Source == "purchase").ThenBy(x => x.CreatedAt).ThenBy(x => x.Id).ToListAsync(ct);
            if (grants.Sum(x => x.Remaining) < amount)
                throw new AppException("Insufficient AI credits. Add credits or use a free template / edit manually.", 402);
            var remaining = amount;
            var allocations = new List<Allocation>();
            foreach (var grant in grants)
            {
                var take = Math.Min(remaining, grant.Remaining);
                if (take == 0) break;
                grant.Remaining -= take;
                remaining -= take;
                allocations.Add(new(grant.Id, take));
            }
            var job = new AiGeneration
            {
                Id = Guid.NewGuid().ToString("N"), UserId = userId, RequestId = requestId,
                RequestHash = hash, Kind = kind, UnitCost = unitCost, Reserved = amount,
                LeaseExpiresAt = now.AddMinutes(15), AllocationsJson = JsonSerializer.Serialize(allocations),
                InputJson = kind is "number-peg-image" or "education-course-text" ? inputJson : null
            };
            db.AiGenerations.Add(job);
            Entry(userId, job.Id, "reserve", -amount);
            return new AiCreditReservation(job.Id, "new", null, unitCost);
        }, ct);
    }

    public Task CompleteAsync(string userId, string id, int successCount, object result, AiImageContent? image, CancellationToken ct) => LockedAsync(userId, async () =>
    {
        var job = await OwnedJob(userId, id, ct);
        if (job.Status == "completed") return true;
        if (job.Status == "failed") throw new ConflictAppException("This generation has already expired or failed.");
        var charge = checked(successCount * job.UnitCost);
        if (successCount < 0 || charge > job.Reserved) throw new InvalidOperationException("Invalid AI settlement.");
        await ReleaseAsync(job, charge, ct);
        job.Status = "completed";
        job.Charged = charge;
        job.ResultJson = JsonSerializer.Serialize(result, Json);
        job.ImageBytes = image?.Bytes;
        job.ImageContentType = image?.ContentType;
        if (job.Kind != "education-course-text") job.InputJson = null;
        // Release the accounting hold and replace it with the final debit in the ledger.
        Entry(userId, job.Id, "charge", -charge);
        return true;
    }, ct);

    public Task FailAsync(string userId, string id, CancellationToken ct) => LockedAsync(userId, async () =>
    {
        var job = await OwnedJob(userId, id, ct);
        if (job.Status is "reserved" or "processing")
        {
            await ReleaseAsync(job, 0, ct);
            job.Status = "failed";
            job.InputJson = null;
        }
        return true;
    }, ct);

    public Task GrantAsync(string userId, string reference, string source, int amount, DateTime? expiresAt, CancellationToken ct)
        => GrantWithDeliveryAsync(userId, reference, source, amount, expiresAt, null, ct);

    internal Task GrantWithDeliveryAsync(string userId, string reference, string source, int amount,
        DateTime? expiresAt, string? pendingPlayConsumption, CancellationToken ct, string? webOrderId = null,
        int refundTarget = 0)
    {
        if (amount is < 1 or > 1000000 || string.IsNullOrWhiteSpace(reference) || reference.Length > 200 ||
            source is not ("subscription" or "purchase" or "manual" or "leaderboard") ||
            expiresAt.HasValue && (expiresAt.Value.Kind != DateTimeKind.Utc || expiresAt <= DateTime.UtcNow))
            throw new ValidationAppException("Invalid credit grant, reference, or UTC expiry.");
        return LockedAsync(userId, async () =>
        {
            if (!await db.Users.AnyAsync(x => x.Id == userId && !x.IsDeleted, ct)) throw new NotFoundAppException("User not found.");
            if (webOrderId != null && !await db.WebOrders.AnyAsync(o => o.Id == webOrderId &&
                o.UserId == userId && (o.Status == "paid" || o.Status == "partial") && o.Credits == amount, ct))
                throw new ConflictAppException("Order is no longer paid.");
            var existing = await db.AiCreditGrants.SingleOrDefaultAsync(x => x.Reference == reference, ct);
            if (existing is not null)
            {
                if (existing.UserId != userId || existing.Amount != amount || existing.Source != source || existing.ExpiresAt != expiresAt)
                    throw new ConflictAppException("Credit reference has already been used.");
                RecoverRefund(existing, refundTarget);
                return true;
            }
            var grant = new AiCreditGrant { Id = Guid.NewGuid().ToString("N"), UserId = userId,
                Reference = reference, Source = source, Amount = amount, Remaining = amount, ExpiresAt = expiresAt,
                PendingPlayConsumption = pendingPlayConsumption };
            db.AiCreditGrants.Add(grant);
            Entry(userId, reference, source switch { "leaderboard" => "leaderboard-reward", "purchase" => "purchase", _ => "grant" }, amount);
            RecoverRefund(grant, refundTarget);
            return true;
        }, ct);
    }

    public async Task<AiImageContent> ImageAsync(string userId, string id, CancellationToken ct)
    {
        var job = await db.AiGenerations.AsNoTracking().SingleOrDefaultAsync(x => x.Id == id && x.UserId == userId && x.Status == "completed", ct);
        if (job?.ImageBytes is null || job.ImageContentType is null) throw new NotFoundAppException("Image not found.");
        return new(job.ImageBytes, job.ImageContentType);
    }

    private Task<AiGeneration> OwnedJob(string userId, string id, CancellationToken ct) =>
        db.AiGenerations.SingleAsync(x => x.Id == id && x.UserId == userId, ct);

    private async Task ReleaseAsync(AiGeneration job, int charge, CancellationToken ct)
    {
        var allocations = JsonSerializer.Deserialize<List<Allocation>>(job.AllocationsJson)!;
        var remainingCharge = charge;
        foreach (var allocation in allocations)
        {
            var consumed = Math.Min(remainingCharge, allocation.Amount);
            remainingCharge -= consumed;
            var grant = await db.AiCreditGrants.SingleAsync(x => x.Id == allocation.GrantId, ct);
            grant.Remaining += allocation.Amount - consumed;
            RecoverRefund(grant, grant.RefundTarget);
        }
        Entry(job.UserId, job.Id, "release", job.Reserved);
    }

    // A dispute freezes only unspent value. Winning releases the same grant with its original expiry.
    private IQueryable<AiCreditGrant> Spendable(string userId, DateTime now)
    {
        var blocked = db.WebPayments.Where(p => p.UserId == userId &&
            (p.Status == "disputed" || p.Status == "refunded"));
        return db.AiCreditGrants.Where(g => g.UserId == userId && g.Remaining > 0 &&
            (!g.ExpiresAt.HasValue || g.ExpiresAt > now) &&
            !blocked.Any(p => p.Id == g.Reference || (g.AwardedForUtc >= p.PeriodStart &&
                g.AwardedForUtc < p.PeriodEnd && db.UserSubscriptions.Any(s => s.Id == g.SubscriptionId &&
                    s.UserId == userId && s.Provider == "stripe" && s.ProviderReference == p.SubscriptionReference))));
    }

    internal void RecoverRefund(AiCreditGrant grant, int target)
    {
        var debit = grant.RecoverRefund(target);
        if (debit > 0)
            Entry(grant.UserId, $"{grant.Id}:refund:{grant.RefundTarget - grant.RefundOutstanding}", "refund", -debit);
    }

    private async Task ExpireAsync(string userId, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var stale = await db.AiGenerations.Where(x => x.UserId == userId && (x.Status == "reserved" || x.Status == "processing") && x.LeaseExpiresAt <= now).ToListAsync(ct);
        foreach (var job in stale)
        {
            await ReleaseAsync(job, 0, ct);
            job.Status = "failed";
            job.InputJson = null;
        }
        var expired = await db.AiCreditGrants.Where(x => x.UserId == userId && x.ExpiresAt <= now).ToListAsync(ct);
        ExpireGrants(userId, expired);
    }

    private void ExpireGrants(string userId, IEnumerable<AiCreditGrant> expired)
    {
        foreach (var grant in expired.Where(x => x.Remaining > 0))
        {
            // A late release can return expired credits; each expiration event has its own reference.
            Entry(userId, Guid.NewGuid().ToString("N"), "expire", -grant.Remaining);
            grant.Remaining = 0;
        }
    }

    private void Entry(string userId, string reference, string kind, int amount) => db.AiCreditEntries.Add(new AiCreditEntry
        { Id = Guid.NewGuid().ToString("N"), UserId = userId, Reference = reference, Kind = kind, Amount = amount });

    private int CostFor(string kind) => kind switch
    {
        "number-peg-image" => options.Value.ImageCost,
        "education-course-text" when textOptions.Value.IsConfigured => options.Value.CourseWordCost ?? TextCost(),
        _ => TextCost()
    };

    private async Task<bool> PremiumRequiredAsync(string userId, string kind, CancellationToken ct)
    {
        var required = kind switch
        {
            "education-course-text" => options.Value.CoursePremiumOnly,
            "palace-text" or "number-peg-text" => options.Value.AssociationPremiumOnly,
            "number-peg-image" => options.Value.ImagePremiumOnly,
            _ => false
        };
        return required && !await CourseAccess.HasSubscriptionAsync(db, userId, ct);
    }

    private int TextCost() => textOptions.Value.IsConfigured
        ? options.Value.TextCost : 0;
    private bool ImagesEnabled() => options.Value.ImagesEnabled && imageOptions.Value.IsConfigured;
}
