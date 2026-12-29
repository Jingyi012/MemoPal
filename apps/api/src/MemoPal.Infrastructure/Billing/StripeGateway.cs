using MemoPal.Application.Common.Exceptions;
using MemoPal.Domain.Entities;
using Microsoft.Extensions.Options;
using Stripe;
using Stripe.Checkout;

namespace MemoPal.Infrastructure.Billing;

public sealed class StripeOptions
{
    public string SecretKey { get; set; } = "";
    public string WebhookSecret { get; set; } = "";
    public string Origin { get; set; } = "";
    // Only new sandbox customers participate in the selected renewal simulation.
    public string? TestClock { get; set; }

    public bool HasCredentials => !string.IsNullOrWhiteSpace(SecretKey) ||
        !string.IsNullOrWhiteSpace(WebhookSecret) || !string.IsNullOrWhiteSpace(TestClock);

    public bool IsLiveMode => SecretKey?.StartsWith("sk_live_", StringComparison.Ordinal) == true;

    public bool ReadyFor(bool liveMode) => SecretKey?.StartsWith(liveMode ? "sk_live_" : "sk_test_", StringComparison.Ordinal) == true &&
        WebhookSecret?.StartsWith("whsec_", StringComparison.Ordinal) == true && SecretKey.Length > 8 && WebhookSecret.Length > 6 &&
        Uri.TryCreate(Origin, UriKind.Absolute, out var uri) && (uri.Scheme == "https" || (!liveMode && uri.Scheme == "http" && uri.IsLoopback))
        && uri.UserInfo.Length == 0 && uri.GetLeftPart(UriPartial.Authority) == Origin && (!liveMode || string.IsNullOrWhiteSpace(TestClock));
}

public sealed record StripeSnapshot(string SessionId, string Status, string? Url = null,
    string? PaymentId = null, string? SubscriptionId = null, DateTime? Start = null, DateTime? End = null,
    bool Renew = false, DateTime? PeriodStart = null, DateTime? SimulatedPeriod = null, long RefundedAmount = 0,
    string? PaymentStatus = null);

public interface IStripeGateway
{
    Task<string> CustomerAsync(string userId, CancellationToken ct);
    Task<string> PortalAsync(string customerId, CancellationToken ct);
    Task<StripeSnapshot> ReadAsync(WebOrder order, CancellationToken ct);
    Task<StripeInvoicePeriod?> FindPeriodAsync(string payment, CancellationToken ct);
    Task<string> PaymentStatusAsync(string payment, WebOrder order, CancellationToken ct);
    Task ExpireAsync(string sessionId, CancellationToken ct);
}

internal sealed partial class StripeGateway(IOptions<StripeOptions> options, IHttpClientFactory http) : IStripeGateway
{
    private readonly StripeOptions settings = options.Value;
    private string Shop => settings.Origin + "/shop/";
    private StripeClient? client;
    private StripeClient Client => client ??= new(settings.SecretKey,
        httpClient: new SystemNetHttpClient(http.CreateClient("StripeCheckout")));

    public Task ExpireAsync(string sessionId, CancellationToken ct) => Request(() =>
        new SessionService(Client).ExpireAsync(sessionId, cancellationToken: ct));

    public Task<string> CustomerAsync(string userId, CancellationToken ct) => Request(async () =>
        (await new CustomerService(Client).CreateAsync(new CustomerCreateOptions
            { Description = "MemoPal", TestClock = settings.TestClock },
            new RequestOptions { IdempotencyKey = "mp-customer-" + userId }, ct)).Id);

    public Task<string> PortalAsync(string customerId, CancellationToken ct) => Request(async () =>
        (await new Stripe.BillingPortal.SessionService(Client).CreateAsync(new()
            { Customer = customerId, ReturnUrl = Shop + "?portal=return" }, cancellationToken: ct)).Url);

    private SessionCreateOptions Checkout(WebOrder order)
    {
        var metadata = new Dictionary<string, string> { ["memopal_order"] = order.Id };
        return new()
        {
            Customer = order.CustomerId, ClientReferenceId = order.Id, Metadata = metadata,
            SuccessUrl = Shop + "?order=" + order.Id, CancelUrl = Shop + "?cancelled=1",
            Mode = order.Interval == null ? "payment" : "subscription",
            AdaptivePricing = new() { Enabled = false }, AllowedPaymentMethodTypes = ["card"],
            PaymentIntentData = order.Interval == null ? new() { Metadata = metadata } : null,
            SubscriptionData = order.Interval == null ? null : new() { Metadata = metadata },
            Expand = ["line_items"],
            LineItems = [new() { Quantity = 1, PriceData = new()
            {
                ProductData = new() { Name = order.Title, Metadata = new() { ["sku"] = order.Sku } },
                Currency = order.Currency, UnitAmount = order.Amount,
                Recurring = order.Interval == null ? null : new() { Interval = order.Interval }
            }}]
        };
    }

    public Task<StripeSnapshot> ReadAsync(WebOrder order, CancellationToken ct) => Request(async () =>
    {
        var sessions = new SessionService(Client);
        var session = order.SessionId == null
            ? await sessions.CreateAsync(Checkout(order), new RequestOptions { IdempotencyKey = "mp-order-" + order.Id }, ct)
            : await sessions.GetAsync(order.SessionId, new() { Expand = ["line_items"] }, cancellationToken: ct);
        var line = session.LineItems?.Data.SingleOrDefault();
        if (session.Livemode != settings.IsLiveMode || session.CustomerId != order.CustomerId || session.ClientReferenceId != order.Id ||
            session.Mode != (order.Interval == null ? "payment" : "subscription") ||
            session.AmountTotal != order.Amount || session.Currency != order.Currency || line?.Quantity != 1 ||
            line.Price.UnitAmount != order.Amount || line.Price.Recurring?.Interval != order.Interval)
            throw new ValidationAppException("Checkout details do not match.");
        if (session.Status != "complete") return new StripeSnapshot(session.Id, session.Status, session.Url);
        if (order.Interval == null)
        {
            if (session.PaymentStatus != "paid") return new StripeSnapshot(session.Id, "pending");
            var result = await InspectAsync(session.PaymentIntentId, order, ct);
            return new StripeSnapshot(session.Id, result.Status,
                PaymentId: session.PaymentIntentId, RefundedAmount: result.Refunded);
        }

        var sub = await new SubscriptionService(Client).GetAsync(session.SubscriptionId,
            new() { Expand = ["latest_invoice.payments"] }, cancellationToken: ct);
        var item = sub.Items.Data.Single();
        if (sub.CustomerId != order.CustomerId || sub.Livemode != settings.IsLiveMode || item.Price.Id != line.Price.Id || item.Quantity != 1 ||
            (order.SubscriptionId != null && order.SubscriptionId != sub.Id))
            throw new ValidationAppException("Subscription does not match.");
        var invoice = sub.LatestInvoice;
        // Item dates advance before a renewal invoice is finalized. Keep the last verified charge.
        if (invoice.Status == "draft" && sub.Status == "active" && order.SubscriptionId == sub.Id)
            return new StripeSnapshot(session.Id, "draft");
        var paid = invoice.Status == "paid" && invoice.AmountPaid == order.Amount && invoice.Currency == order.Currency;
        var payment = invoice.Payments?.Data.SingleOrDefault(p => p.Status == "paid")?.Payment?.PaymentIntentId;
        if (paid && payment == null) throw new AppException("Invoice payment unavailable.", 503);
        var settlement = paid ? await InspectAsync(payment!, order, ct) : new Settlement("pending", 0);
        var status = settlement.Status == "refunded" ? "refunded"
            : sub.Status is "canceled" or "incomplete_expired" ? "expired"
            : sub.Status is "past_due" or "unpaid" ? "payment_failed"
            : paid && sub.Status == "active" ? settlement.Status : "pending";
        // A failed renewal's item end belongs to the unpaid period.
        var end = !paid && invoice.BillingReason == "subscription_cycle" ? item.CurrentPeriodStart : item.CurrentPeriodEnd;
        return new StripeSnapshot(session.Id, status, PaymentId: payment, SubscriptionId: sub.Id,
            Start: sub.StartDate, End: end, Renew: !sub.CancelAtPeriodEnd && sub.CancelAt == null,
            PeriodStart: item.CurrentPeriodStart, RefundedAmount: settlement.Refunded, PaymentStatus: settlement.Status,
            SimulatedPeriod: !string.IsNullOrEmpty(settings.TestClock) && sub.TestClockId == settings.TestClock
                ? sub.EndedAt ?? item.CurrentPeriodStart : null);
    });

    private sealed record Settlement(string Status, long Refunded);

    private async Task<Settlement> InspectAsync(string id, WebOrder order, CancellationToken ct)
    {
        var intent = await new PaymentIntentService(Client).GetAsync(id, new() { Expand = ["latest_charge"] }, cancellationToken: ct);
        if (intent.Livemode != settings.IsLiveMode || intent.CustomerId != order.CustomerId || intent.AmountReceived != order.Amount ||
            intent.Currency != order.Currency || intent.Status != "succeeded" || intent.LatestCharge == null)
            throw new ValidationAppException("Payment does not match.");
        var charge = intent.LatestCharge;
        var refunded = charge.Refunded || charge.AmountRefunded > 0 ? await RefundTotalAsync(charge, order, ct) : 0;
        if (refunded == order.Amount) return new("refunded", refunded);
        if (charge.Disputed && await IsBlockedAsync(id, charge, ct)) return new("disputed", refunded);
        return new(refunded > 0 ? "partial" : "paid", refunded);
    }

    private async Task<long> RefundTotalAsync(Charge charge, WebOrder order, CancellationToken ct)
    {
        if (string.IsNullOrEmpty(charge.Id)) throw new ValidationAppException("Missing charge.");
        // Pending refunds can still fail. Count only confirmed refunds, including subsequent pages.
        long total = 0;
        await foreach (var refund in new RefundService(Client).ListAutoPagingAsync(
            new RefundListOptions { Charge = charge.Id, Limit = 100 }, cancellationToken: ct))
        {
            if (refund.ChargeId != charge.Id || refund.Currency != order.Currency || refund.Amount <= 0)
                throw new ValidationAppException("Refund does not match.");
            if (refund.Status == "succeeded") total += refund.Amount;
        }
        if (total > order.Amount) throw new ValidationAppException("Invalid refund total.");
        return total;
    }

    private static async Task<T> Request<T>(Func<Task<T>> call)
    {
        try { return await call(); }
        catch (StripeException) { throw new AppException("Stripe is unavailable. Retry later.", 503); }
    }
}
