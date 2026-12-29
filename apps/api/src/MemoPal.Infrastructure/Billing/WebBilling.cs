using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.AI;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace MemoPal.Infrastructure.Billing;

internal sealed class WebBilling(AppDbContext db, AiCreditService wallet, StoreBilling subscriptions,
    StoreDelivery delivery, IStripeGateway stripe, IOptions<StripeOptions> options, IHostEnvironment environment) : IWebBilling
{
    private readonly StripeOptions settings = options.Value;

    private void RequireStripe()
    {
        if (!settings.ReadyFor(environment.IsProduction())) throw new AppException("Web checkout is unavailable.", 503);
    }

    private async Task<WebOffer[]> OffersAsync(CancellationToken ct)
    {
        var products = await StoreCatalog.LoadWebOffersAsync(db, ct);
        return products.OrderBy(p => p.SortOrder).ThenBy(p => p.PriceMyrSen)
            .Select(p => new WebOffer(p.Sku, p.Title, "myr", p.PriceMyrSen, p.Credits ?? 0, p.Interval, p.TitleZh))
            .ToArray();
    }

    public async Task<WebShopStatus> ShopStatusAsync(CancellationToken ct)
    {
        var configured = settings.ReadyFor(environment.IsProduction());
        return new(configured, environment.IsProduction(), configured ? settings.Origin + "/shop/" : null,
            await OffersAsync(ct));
    }

    private Task<bool> PremiumAsync(string userId, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        return db.UserSubscriptions.AnyAsync(s => !s.IsDeleted && s.UserId == userId && s.StartedAt <= now &&
            (s.Status == "active" || s.Status == "canceled") && (s.ExpiresAt == null || s.ExpiresAt > now), ct);
    }

    public async Task<WebCatalog> CatalogAsync(string userId, CancellationToken ct)
    {
        RequireStripe();
        var checkout = await StoreCatalog.CheckoutSettingsAsync(db, ct);
        return new(checkout.Enabled ? await OffersAsync(ct) : [], await db.WebOrders.AnyAsync(x => x.UserId == userId, ct),
            await PremiumAsync(userId, ct), await db.WebOrders.AnyAsync(o => o.UserId == userId &&
                o.Interval != null && o.Status == "payment_failed", ct),
            await db.WebOrders.AnyAsync(o => o.UserId == userId && o.Interval != null && o.Status == "disputed", ct), checkout.Enabled, settings.IsLiveMode, checkout.AndroidProvider);
    }

    public async Task<WebCheckout> StartAsync(string userId, string sku, CancellationToken ct, bool android = false)
        => await StartAsync(userId, sku, true, android, ct);

    private async Task<WebCheckout> StartAsync(string userId, string sku, bool retryExpired, bool android, CancellationToken ct)
    {
        RequireStripe();
        var checkout = await StoreCatalog.CheckoutSettingsAsync(db, ct);
        if (!checkout.Enabled || (android && checkout.AndroidProvider != "stripe"))
            throw new AppException("Web checkout is disabled by the administrator.", 503);
        var offer = (await OffersAsync(ct)).SingleOrDefault(x => x.Sku == sku)
            ?? throw new ValidationAppException("Offer unavailable.");
        var order = await wallet.LockedAsync(userId, async () =>
        {
            var orders = db.WebOrders.Where(o => o.UserId == userId);
            if (offer.Interval != null && (await PremiumAsync(userId, ct) ||
                await orders.AnyAsync(o => o.Interval != null &&
                    (o.Status == "pending" || o.Status == "payment_failed" || o.Status == "disputed"), ct)))
                throw new ConflictAppException("Premium already active or awaiting payment.");
            var open = await orders.FirstOrDefaultAsync(o => o.Status == "open" &&
                (o.Sku == sku || (offer.Interval != null && o.Interval != null)), ct);
            if (open != null) return open;
            var customer = await orders.Select(x => x.CustomerId).FirstOrDefaultAsync(ct)
                ?? await stripe.CustomerAsync(userId, ct);
            var created = new WebOrder { UserId = userId, CustomerId = customer, Sku = sku,
                Title = offer.Interval == null ? $"{offer.Title} · {offer.Credits} AI Credits" : $"MemoPal Premium · {offer.Title}",
                Credits = offer.Credits, Interval = offer.Interval, Currency = offer.Currency, Amount = offer.Amount };
            db.WebOrders.Add(created);
            return created;
        }, ct);
        var result = await SyncAsync(order, ct);
        if ((order.Sku != sku || order.Amount != offer.Amount || order.Interval != offer.Interval) && result.Status == "open")
        {
            var saved = await db.WebOrders.AsNoTracking().SingleAsync(o => o.Id == order.Id, ct);
            await stripe.ExpireAsync(saved.SessionId!, ct);
            result = await SyncAsync(saved, ct);
        }
        if (result.Status == "expired" && retryExpired)
            return await StartAsync(userId, sku, false, android, ct);
        return result;
    }

    public async Task<WebCheckout> PortalAsync(string userId, CancellationToken ct)
    {
        RequireStripe();
        var customer = await db.WebOrders.Where(o => o.UserId == userId).Select(o => o.CustomerId).FirstOrDefaultAsync(ct)
            ?? throw new NotFoundAppException("No web purchases.");
        return new(await stripe.PortalAsync(customer, ct), null, "portal");
    }

    public async Task<WebCheckout> CheckAsync(string userId, string orderId, CancellationToken ct)
    {
        RequireStripe();
        var order = await db.WebOrders.AsNoTracking().SingleOrDefaultAsync(o => o.Id == orderId && o.UserId == userId, ct)
            ?? throw new NotFoundAppException("Order not found.");
        return await SyncAsync(order, ct);
    }

    public async Task NotifyAsync(string body, string signature, CancellationToken ct)
    {
        RequireStripe();
        var notice = StripeNotice.Verify(body, signature, settings.WebhookSecret, settings.IsLiveMode);
        if (notice == null) return;
        var orders = await db.WebOrders.AsNoTracking().Where(x =>
            (notice.Order != null && x.Id == notice.Order) ||
            (notice.Subscription != null && x.SubscriptionId == notice.Subscription) ||
            (notice.Customer != null && x.CustomerId == notice.Customer && x.SessionId != null &&
                (x.Status == "open" || x.Status == "pending")) ||
            (notice.Payment != null && x.PaymentId == notice.Payment)).ToListAsync(ct);
        foreach (var order in orders) await SyncAsync(order, ct);
        if (notice.Payment is { Length: > 0 } payment &&
            !await db.WebOrders.AsNoTracking().AnyAsync(o => o.PaymentId == payment, ct))
            await new WebPaymentHistory(db, wallet, stripe).ReconcileAsync(payment, ct);
    }

    // Return success to Stripe only after settlement. Replays retrieve current state instead of trusting event order.
    private async Task<WebCheckout> SyncAsync(WebOrder order, CancellationToken ct)
    {
        var started = DateTime.UtcNow;
        var state = await stripe.ReadAsync(order, ct);
        if (state.Status == "draft") return new(null, order.Id, order.Status);
        var status = await wallet.LockedAsync(order.UserId, async () =>
        {
            var current = await db.WebOrders.SingleAsync(x => x.Id == order.Id, ct);
            if (current.SessionId != null && current.SessionId != state.SessionId)
                throw new ConflictAppException("Checkout changed.");
            if (current.UpdatedAt > started && current.SessionId != null) return current.Status;
            if (current.Interval == null && current.Status == "refunded") return current.Status;
            var paymentStatus = state.PaymentStatus ?? state.Status;
            if (state.PaymentId != null && paymentStatus is "paid" or "partial" or "disputed" or "refunded")
                await WebPaymentHistory.RecordAsync(db, current, state with { Status = paymentStatus }, started, ct);
            current.SessionId = state.SessionId;
            current.PaymentId = state.PaymentId;
            current.SubscriptionId = state.SubscriptionId;
            return current.Status = state.Status;
        }, ct);
        if (status != state.Status) throw new ConflictAppException("Checkout changed. Retry.");
        if (order.Interval == null && state.PaymentId != null)
        {
            if (status == "refunded") await delivery.RefundAsync("stripe", state.PaymentId, ct);
            if (status is "paid" or "partial")
            {
                // Round the cumulative target down, never each individual refund.
                var target = (int)(state.RefundedAmount * order.Credits / order.Amount);
                await wallet.GrantWithDeliveryAsync(order.UserId, StoreDelivery.Reference("stripe", state.PaymentId),
                    "purchase", order.Credits, null, null, ct, order.Id, target);
            }
        }
        if (state.SubscriptionId != null && state.Start != null && state.End != null)
        {
            // A partial Premium refund is a price adjustment, not an entitlement cancellation.
            var reason = status switch
            {
                "paid" or "partial" => null,
                "refunded" => "revoked",
                "expired" => "expired",
                "payment_failed" => "past_due",
                "disputed" => "disputed",
                _ => "suspended"
            };
            var purchase = new StorePurchase("stripe", order.Sku, state.SubscriptionId, true);
            var verified = new VerifiedPurchase(state.SubscriptionId, state.Start.Value, state.End, state.Renew, reason, state.PeriodStart);
            var reference = StoreDelivery.Reference("stripe", state.SubscriptionId);
            await subscriptions.ApplyAsync(order.UserId, purchase, verified, reference, started, ct);
            if (state.SimulatedPeriod is { } period && period > DateTime.UtcNow)
                await wallet.SettleTestClockAsync(order.UserId, reference, period, ct);
        }
        return new(state.Url, order.Id, status);
    }
}
