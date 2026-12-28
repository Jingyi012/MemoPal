using MemoPal.Application.Common.Exceptions;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.AI;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Infrastructure.Billing;

internal sealed class WebPaymentHistory(AppDbContext db, AiCreditService wallet, IStripeGateway stripe)
{
    private static string Reference(string id) => StoreDelivery.Reference("stripe", id);

    // The caller owns the wallet lock. Keep the original billing interval when a payment is replayed.
    internal static async Task<bool> RecordAsync(AppDbContext db, WebOrder order, StripeSnapshot snapshot,
        DateTime started, CancellationToken ct)
    {
        var id = Reference(snapshot.PaymentId!);
        var payment = await db.WebPayments.SingleOrDefaultAsync(p => p.Id == id, ct);
        if (payment == null)
        {
            payment = new WebPayment
            {
                Id = id, OrderId = order.Id, UserId = order.UserId, Status = snapshot.Status,
                SubscriptionReference = snapshot.SubscriptionId == null ? null : Reference(snapshot.SubscriptionId),
                PeriodStart = snapshot.PeriodStart ?? snapshot.Start, PeriodEnd = snapshot.End
            };
            db.WebPayments.Add(payment);
        }
        if (payment.OrderId != order.Id || payment.UserId != order.UserId)
            throw new ConflictAppException("Payment changed. Retry.");
        // Refund and charge webhooks often race. A newer identical result already committed under this lock.
        if (payment.VerifiedAt > started)
        {
            if (payment.Status == snapshot.Status) return false;
            throw new ConflictAppException("Payment changed. Retry.");
        }
        payment.Status = snapshot.Status;
        payment.VerifiedAt = started;
        return true;
    }

    // Never overwrite today's entitlement or payment id with the state of an older invoice.
    public async Task ReconcileAsync(string paymentId, CancellationToken ct)
    {
        var started = DateTime.UtcNow;
        var id = Reference(paymentId);
        var saved = await db.WebPayments.AsNoTracking().SingleOrDefaultAsync(p => p.Id == id, ct);
        var orders = db.WebOrders.AsNoTracking().Where(o => o.SubscriptionId != null);
        WebOrder? order;
        DateTime start, end;
        if (saved?.PeriodStart is { } from && saved.PeriodEnd is { } to)
        {
            order = await orders.SingleOrDefaultAsync(o => o.Id == saved.OrderId && o.UserId == saved.UserId, ct);
            start = from;
            end = to;
        }
        else
        {
            var invoice = await stripe.FindPeriodAsync(paymentId, ct);
            if (invoice == null) return;
            order = await orders.SingleOrDefaultAsync(o => o.SubscriptionId == invoice.Subscription &&
                o.CustomerId == invoice.Customer, ct);
            start = invoice.Start;
            end = invoice.End;
        }
        if (order == null || order.PaymentId == paymentId) return;
        var status = await stripe.PaymentStatusAsync(paymentId, order, ct);
        var reference = Reference(order.SubscriptionId!);
        await wallet.LockedAsync(order.UserId, async () =>
        {
            var state = new StripeSnapshot(order.SessionId!, status, PaymentId: paymentId,
                SubscriptionId: order.SubscriptionId, PeriodStart: start, End: end);
            if (!await RecordAsync(db, order, state, started, ct)) return false;
            if (status != "refunded") return true;
            var subscription = await db.UserSubscriptions.SingleOrDefaultAsync(s => s.Provider == "stripe" &&
                s.ProviderReference == reference && s.UserId == order.UserId, ct);
            if (subscription == null) return true;
            var grants = await db.AiCreditGrants.Where(g => g.UserId == order.UserId &&
                g.SubscriptionId == subscription.Id && g.Source == "subscription" &&
                g.AwardedForUtc >= start && g.AwardedForUtc < end).ToListAsync(ct);
            foreach (var grant in grants) wallet.RecoverRefund(grant, grant.Amount);
            return true;
        }, ct);
    }
}
