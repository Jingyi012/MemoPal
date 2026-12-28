using MemoPal.Application.Common.Exceptions;
using MemoPal.Domain.Entities;
using Stripe;

namespace MemoPal.Infrastructure.Billing;

public sealed record StripeInvoicePeriod(string Subscription, string Customer, DateTime Start, DateTime End);

internal sealed partial class StripeGateway
{
    public Task<string> PaymentStatusAsync(string payment, WebOrder order, CancellationToken ct) =>
        Request(async () => (await InspectAsync(payment, order, ct)).Status);

    // Older orders kept only the latest payment. Resolve earlier charges from Stripe, never from client dates.
    public Task<StripeInvoicePeriod?> FindPeriodAsync(string payment, CancellationToken ct) =>
        Request<StripeInvoicePeriod?>(async () =>
        {
            var matches = await new InvoicePaymentService(Client).ListAsync(new()
            {
                Payment = new() { Type = "payment_intent", PaymentIntent = payment },
                Status = "paid", Expand = ["data.invoice"], Limit = 2
            }, cancellationToken: ct);
            if (matches.Data.Count != 1 || matches.HasMore) return null;
            if (matches.Data[0].Payment?.PaymentIntentId != payment) return null;
            var invoice = matches.Data[0].Invoice;
            if (invoice == null || invoice.Livemode != settings.IsLiveMode || invoice.Status != "paid" ||
                invoice.Parent?.SubscriptionDetails?.SubscriptionId is not { } sub ||
                invoice.Lines.HasMore || invoice.Lines.Data.Count != 1) return null;
            var period = invoice.Lines.Data[0].Period;
            if (period == null || period.Start >= period.End) return null;
            return new(sub, invoice.CustomerId, period.Start, period.End);
        });

    private async Task<bool> IsBlockedAsync(string payment, Charge charge, CancellationToken ct)
    {
        var found = false;
        await foreach (var dispute in new DisputeService(Client).ListAutoPagingAsync(
            new DisputeListOptions { PaymentIntent = payment }, cancellationToken: ct))
        {
            if (dispute.ChargeId != charge.Id || dispute.Livemode != settings.IsLiveMode) continue;
            found = true;
            if (dispute.Status is not ("won" or "warning_closed" or "prevented")) return true;
        }
        if (!found) throw new AppException("Stripe dispute unavailable. Retry later.", 503);
        return false;
    }
}
