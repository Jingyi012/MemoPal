using MemoPal.Application.Common.Exceptions;
using System.Text.Json;

namespace MemoPal.Infrastructure.Billing;

internal sealed record StripeNotice(string? Order, string? Customer, string? Payment, string? Subscription)
{
    public static StripeNotice? Verify(string body, string signature, string secret, bool expectedLiveMode)
    {
        try
        {
            Stripe.EventUtility.ValidateSignature(body, signature, secret, 300);
            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            if (root.GetProperty("livemode").GetBoolean() != expectedLiveMode) throw new InvalidDataException();
            var type = root.GetProperty("type").GetString();
            if (type is not ("checkout.session.completed" or "checkout.session.expired" or
                "checkout.session.async_payment_succeeded" or "checkout.session.async_payment_failed" or
                "customer.subscription.updated" or "customer.subscription.deleted" or "invoice.paid" or
                "invoice.payment_failed" or "charge.refunded" or "refund.updated" or "charge.dispute.created" or
                "charge.dispute.updated" or "charge.dispute.closed" or "charge.dispute.funds_reinstated" or
                "charge.dispute.funds_withdrawn")) return null;
            var data = root.GetProperty("data").GetProperty("object");
            static string? Read(JsonElement node, string key) =>
                node.TryGetProperty(key, out var value) ? value.GetString() : null;
            var subscription = data.TryGetProperty("parent", out var parent) && parent.ValueKind == JsonValueKind.Object &&
                parent.TryGetProperty("subscription_details", out var details) && details.ValueKind == JsonValueKind.Object
                ? Read(details, "subscription") : Read(data, "subscription");
            if (type is "customer.subscription.updated" or "customer.subscription.deleted")
                subscription = Read(data, "id");
            return new(data.TryGetProperty("metadata", out var meta) ? Read(meta, "memopal_order") : null,
                Read(data, "customer"), Read(data, "payment_intent"), subscription);
        }
        catch (Exception) { throw new ValidationAppException("Invalid Stripe notification."); }
    }
}
