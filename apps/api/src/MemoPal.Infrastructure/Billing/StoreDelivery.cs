using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.AI;
using MemoPal.Infrastructure.Persistence;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace MemoPal.Infrastructure.Billing;

public sealed class StoreDelivery(AppDbContext db, AiCreditService wallet, IPlayPublisher play,
    IDataProtectionProvider protection, ILogger<StoreDelivery> logger)
{
    private readonly IDataProtector protector = protection.CreateProtector("MemoPal.PlayDelivery.v1");

    internal static string Reference(string platform, string transaction) =>
        platform + ":" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(transaction)));

    internal string Protect(StorePurchase purchase) => protector.Protect(JsonSerializer.Serialize(purchase));

    public async Task FinishAsync(string userId, string reference, StorePurchase purchase, CancellationToken ct)
    {
        try
        {
            await play.FinishAsync(purchase, ct);
            if (!purchase.Subscription)
                await wallet.LockedAsync(userId, async () =>
                {
                    var grant = await db.AiCreditGrants.SingleAsync(g => g.UserId == userId && g.Reference == reference, ct);
                    grant.PendingPlayConsumption = null;
                    return true;
                }, ct);
        }
        catch (Exception ex) when (!ct.IsCancellationRequested)
        {
            // Never log the provider URL or the token. A committed grant is not a failed payment.
            logger.LogWarning("Play delivery deferred ({Type})", ex.GetType().Name);
        }
    }

    public async Task RetryAsync(DateTime nowUtc, CancellationToken ct)
    {
        var cutoff = nowUtc.AddMinutes(-2);
        var pending = await db.AiCreditGrants.AsNoTracking()
            .Where(g => g.PendingPlayConsumption != null && g.CreatedAt < cutoff)
            .Select(g => new { g.UserId, g.Reference, g.PendingPlayConsumption }).ToListAsync(ct);
        foreach (var item in pending)
        {
            try
            {
                var receipt = JsonSerializer.Deserialize<StorePurchase>(protector.Unprotect(item.PendingPlayConsumption!))!;
                await FinishAsync(item.UserId, item.Reference, receipt, ct);
            }
            catch (CryptographicException) { logger.LogWarning("Play receipt needs its original protection key."); }
        }
    }

    public async Task CheckVoidsAsync(CancellationToken ct)
    {
        await foreach (var token in play.VoidedTokens(ct))
            await RefundAsync("android", token, ct);
    }

    public async Task RefundAsync(string platform, string transaction, CancellationToken ct)
    {
        var reference = Reference(platform, transaction);
        var owner = await db.AiCreditGrants.AsNoTracking()
            .Where(g => g.Reference == reference && g.Source == "purchase" && g.ExpiresAt == null)
            .Select(g => g.UserId).SingleOrDefaultAsync(ct);
        if (owner == null) return;
        await wallet.LockedAsync(owner, async () =>
        {
            var grant = await db.AiCreditGrants.SingleAsync(g => g.UserId == owner && g.Reference == reference, ct);
            if (grant.ExpiresAt != null) return false;
            grant.ExpiresAt = DateTime.UtcNow;
            grant.PendingPlayConsumption = null;
            var debit = grant.RecoverRefund(grant.Amount);
            if (debit > 0)
                db.AiCreditEntries.Add(new AiCreditEntry { UserId = owner, Reference = grant.Id,
                    Kind = "refund", Amount = -debit });
            return true;
        }, ct);
    }
}
