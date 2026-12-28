using System.Net;
using System.Net.Http.Json;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Billing;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public sealed class StripeGatewayTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory factory;
    public StripeGatewayTests(CustomWebApplicationFactory factory) => this.factory = factory;

    [Theory]
    [InlineData(false, false)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    [InlineData(true, true)]
    public async Task Sdk_serializes_checkout_and_verifies_current_charge(bool recurring, bool liveMode)
    {
        var order = new WebOrder { UserId = "buyer", CustomerId = "cus_test", Sku = "offer", Title = "MemoPal",
            Amount = recurring ? 1490 : 390, Interval = recurring ? "month" : null, Currency = "myr", Credits = recurring ? 0 : 50 };
        var transport = new StripeResponses(order, liveMode);
        using var app = factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment(liveMode ? "Production" : "Testing");
            builder.UseSetting("Stripe:SecretKey", (liveMode ? "sk_live_" : "sk_test_") + Guid.NewGuid());
            builder.UseSetting("Stripe:WebhookSecret", "whsec_stripe_gateway_test");
            builder.UseSetting("Stripe:Origin", "https://example.test");
            builder.ConfigureTestServices(services =>
            {
                services.AddHttpClient("StripeCheckout").ConfigurePrimaryHttpMessageHandler(() => transport);
            });
        });
        using var scope = app.Services.CreateScope();
        var stripe = scope.ServiceProvider.GetRequiredService<IStripeGateway>();
        var open = await stripe.ReadAsync(order, default);
        Assert.Equal("open", open.Status);
        order.SessionId = open.SessionId;
        var paid = await stripe.ReadAsync(order, default);
        Assert.Equal("paid", paid.Status);
        Assert.Equal(recurring, paid.Renew);
        Assert.Equal("pi_test", paid.PaymentId);
        Assert.Null(paid.SimulatedPeriod);
        transport.Dispute = "needs_response";
        Assert.Equal("disputed", (await stripe.ReadAsync(order, default)).Status);
        transport.Dispute = "won";
        Assert.Equal("paid", (await stripe.ReadAsync(order, default)).Status);
        if (recurring)
        {
            var period = await stripe.FindPeriodAsync("pi_test", default);
            Assert.Equal("sub_test", period?.Subscription);
            Assert.Equal(paid.PeriodStart, period?.Start);
            Assert.Equal(paid.End, period?.End);
            order.SubscriptionId = paid.SubscriptionId;
            transport.InvoiceStatus = "draft";
            Assert.Equal("draft", (await stripe.ReadAsync(order, default)).Status);
            transport.InvoiceStatus = "paid";
            transport.SubscriptionStatus = "past_due";
            transport.InvoiceStatus = "open";
            var failed = await stripe.ReadAsync(order, default);
            Assert.Equal("payment_failed", failed.Status);
            Assert.Equal(failed.PeriodStart, failed.End);
            transport.SubscriptionStatus = "active";
            transport.InvoiceStatus = "paid";
        }
        transport.Refund = 95;
        var partial = await stripe.ReadAsync(order, default);
        Assert.Equal("partial", partial.Status);
        Assert.Equal(95, partial.RefundedAmount);
        transport.Refund = order.Amount;
        Assert.Equal("refunded", (await stripe.ReadAsync(order, default)).Status);
        transport.WrongAmount = true;
        await Assert.ThrowsAsync<Application.Common.Exceptions.ValidationAppException>(() => stripe.ReadAsync(order, default));
    }

    private sealed class StripeResponses(WebOrder order, bool liveMode) : HttpMessageHandler
    {
        public long Refund { get; set; }
        public string? Dispute { get; set; }
        public string SubscriptionStatus { get; set; } = "active";
        public bool WrongAmount { get; set; }
        public string InvoiceStatus { get; set; } = "paid";

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            var recurring = order.Interval != null;
            var mode = recurring ? "subscription" : "payment";
            var amount = order.Amount;
            if (request.Method == HttpMethod.Post)
            {
                var body = WebUtility.UrlDecode(await request.Content!.ReadAsStringAsync(ct));
                Assert.Contains("mode=" + mode, body);
                Assert.Contains("allowed_payment_method_types[0]=card", body);
                Assert.Contains("line_items[0][price_data][unit_amount]=" + amount, body);
                Assert.Contains("success_url=https://example.test/shop/?order=" + order.Id, body);
                Assert.Equal("mp-order-" + order.Id, request.Headers.GetValues("Idempotency-Key").Single());
            }
            object result = request.RequestUri!.AbsolutePath switch
            {
                "/v1/checkout/sessions" or "/v1/checkout/sessions/cs_test" => new
                {
                    id = "cs_test", customer = order.CustomerId, client_reference_id = order.Id, mode, livemode = liveMode,
                    status = order.SessionId == null ? "open" : "complete", payment_status = "paid",
                    payment_intent = "pi_test", subscription = "sub_test", currency = "myr", amount_total = amount,
                    line_items = new { data = new[] { new { quantity = 1, price = new { id = "price_test", unit_amount = amount,
                        recurring = recurring ? new { interval = "month" } : null } } } }
                },
                "/v1/subscriptions/sub_test" => new
                {
                    id = "sub_test", customer = order.CustomerId, status = SubscriptionStatus, livemode = liveMode, start_date = 1800000000,
                    items = new { data = new[] { new { price = new { id = "price_test" }, quantity = 1, current_period_start = 1800000000,
                        current_period_end = 1802600000 } } },
                    latest_invoice = new { status = InvoiceStatus, billing_reason = "subscription_cycle", amount_paid = amount, currency = "myr", payments = new {
                        data = new[] { new { status = "paid", payment = new { payment_intent = "pi_test" } } } } }
                },
                "/v1/payment_intents/pi_test" => new { status = "succeeded", customer = order.CustomerId,
                    livemode = liveMode, amount_received = WrongAmount ? 1 : amount, currency = "myr",
                    latest_charge = new { id = "ch_test", disputed = Dispute != null, amount_refunded = Refund, refunded = Refund == amount } },
                "/v1/disputes" => new { data = new[] { new { charge = "ch_test", status = Dispute, livemode = liveMode } }, has_more = false },
                "/v1/invoice_payments" => new { data = new[] { new { payment = new { payment_intent = "pi_test" }, invoice = new {
                    id = "in_test", customer = order.CustomerId, status = "paid", livemode = liveMode,
                    parent = new { subscription_details = new { subscription = "sub_test" } },
                    lines = new { data = new[] { new { period = new { start = 1800000000, end = 1802600000 } } } }
                } } }, has_more = false },
                "/v1/refunds" => new { data = new[] {
                    new { charge = "ch_test", currency = "myr", amount = Refund, status = "succeeded" },
                    new { charge = "ch_test", currency = "myr", amount = 1L, status = "pending" }
                }, has_more = false },
                _ => throw new InvalidOperationException("Unexpected Stripe resource.")
            };
            return new HttpResponseMessage(HttpStatusCode.OK) { Content = JsonContent.Create(result) };
        }
    }
}
