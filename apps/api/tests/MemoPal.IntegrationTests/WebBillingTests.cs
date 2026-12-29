using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MemoPal.Domain.Entities;
using MemoPal.Application.Common.Settings;
using MemoPal.Infrastructure.Billing;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public sealed class WebBillingTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory factory;
    private readonly Gateway gateway = new();
    private readonly string secret = "whsec_" + Guid.NewGuid().ToString("N");
    private bool liveMode;

    public WebBillingTests(CustomWebApplicationFactory factory) => this.factory = factory;

    [Fact]
    public async Task Production_exposes_web_checkout_when_live_credentials_are_configured()
    {
        using var environment = new CustomWebApplicationFactory();
        environment.SetEnvironment("Production");
        using var app = environment.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Production");
            builder.UseSetting("Stripe:SecretKey", "sk_live_production_guard");
            builder.UseSetting("Stripe:WebhookSecret", "whsec_production_guard");
            builder.UseSetting("Stripe:Origin", "https://example.test");
        });
        using var client = app.CreateClient();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/billing/web")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/shop/")).StatusCode);
    }

    [Fact]
    public async Task Production_keeps_web_checkout_hidden_when_live_credentials_are_absent()
    {
        using var environment = new CustomWebApplicationFactory();
        environment.SetEnvironment("Production");
        using var app = environment.WithWebHostBuilder(builder => builder.UseEnvironment("Production"));
        using var client = app.CreateClient();

        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/billing/web")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/shop/")).StatusCode);
    }

    [Fact]
    public async Task Uat_exposes_the_shop_when_sandbox_credentials_are_configured()
    {
        using var environment = new CustomWebApplicationFactory();
        environment.SetEnvironment("UAT");
        using var app = environment.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("UAT");
            builder.UseSetting("Stripe:SecretKey", "sk_test_uat_guard");
            builder.UseSetting("Stripe:WebhookSecret", "whsec_uat_guard");
            builder.UseSetting("Stripe:Origin", "https://example.test");
        });
        using var client = app.CreateClient();

        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/shop/")).StatusCode);
    }

    [Fact]
    public async Task Uat_hides_the_shop_and_checkout_when_sandbox_credentials_are_absent()
    {
        using var environment = new CustomWebApplicationFactory();
        environment.SetEnvironment("UAT");
        using var app = environment.WithWebHostBuilder(builder => builder.UseEnvironment("UAT"));
        using var client = app.CreateClient();

        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/shop/")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/billing/web")).StatusCode);
    }

    [Fact]
    public async Task Web_shop_requires_auth_and_environment_matching_credentials()
    {
        using var client = factory.CreateClient();
        Assert.Contains("shop.js", await client.GetStringAsync("/shop/"));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/billing/web")).StatusCode);
        await Register(client);
        var live = new StripeOptions { SecretKey = "sk_live_" + Guid.NewGuid(), WebhookSecret = secret,
            Origin = "https://example.test" };
        var sandbox = new StripeOptions { SecretKey = "sk_test_" + Guid.NewGuid(), WebhookSecret = secret,
            Origin = "https://example.test" };
        Assert.True(live.ReadyFor(true));
        Assert.False(live.ReadyFor(false));
        live.Origin = "http://localhost:5080";
        Assert.False(live.ReadyFor(true));
        Assert.True(sandbox.ReadyFor(false));
        Assert.False(sandbox.ReadyFor(true));
        Assert.False(new StripeOptions { SecretKey = "sk_test_" + Guid.NewGuid(), WebhookSecret = secret,
            Origin = "http://example.test" }.ReadyFor(false));
    }

    [Theory]
    [InlineData(true, false)]
    [InlineData(false, false)]
    [InlineData(true, true)]
    [InlineData(false, true)]
    public async Task Signed_events_and_owner_checks_share_one_delivery_for_packs_and_recurring_plans(
        bool naturalExpiry, bool liveMode)
    {
        // Each lifecycle needs its own settings and ledger, including separate theory cases.
        this.liveMode = liveMode;
        using var scenario = new CustomWebApplicationFactory();
        var hostEnvironment = liveMode ? "Production" : "Testing";
        scenario.SetEnvironment(hostEnvironment);
        using var app = scenario.WithWebHostBuilder(b =>
        {
            b.UseEnvironment(hostEnvironment);
            b.UseSetting("Stripe:SecretKey", (liveMode ? "sk_live_" : "sk_test_") + Guid.NewGuid());
            b.UseSetting("Stripe:WebhookSecret", secret);
            b.UseSetting("Stripe:Origin", "https://example.test");
            b.ConfigureTestServices(s =>
            {
                s.AddSingleton<IStripeGateway>(gateway);
            });
        });
        using var buyer = app.CreateClient();
        using var other = app.CreateClient();
        await Register(buyer);
        await Register(other);
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.SystemSettings.AddRange(new SystemSetting { Key = AiSettings.Credits,
                Value = """{"purchasesEnabled":true,"purchasePacks":[{"key":"pack","label":"50 credits","price":3.90,"webCheckoutPriceMyrSen":390,"credits":50,"isActive":true}]}""" },
                new SystemSetting { Key = AiSettings.Rewards,
                Value = """{"enabled":true,"rewardDays":90,"subscriptionDays":60}""" },
                new SystemSetting { Key = SystemSettingKeys.PremiumSubscription,
                Value = """{"monthlyAiCredits":300,"subscribeButton":{"enabled":true},"plans":[{"key":"custom_monthly","webInterval":"month","name":"Plus","nameZh":"月卡","isActive":true,"webCheckoutPriceMyrSen":1490},{"key":"memopal_annual","isActive":true,"webCheckoutPriceMyrSen":11990}]}""" },
                new SystemSetting { Key = SystemSettingKeys.WebCheckout, Value = """{"enabled":false}""" });
            await db.SaveChangesAsync();
        }
        const string checkout = "/billing/web/checkout";
        async Task SetWebCheckout(bool enabled)
        {
            using var scope = app.Services.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var setting = await db.SystemSettings.SingleAsync(x => x.Key == SystemSettingKeys.WebCheckout);
            setting.Value = JsonSerializer.Serialize(new { enabled });
            await db.SaveChangesAsync();
        }
        async Task<string> Start(string sku) => (await Data(await buyer.PostAsJsonAsync(checkout,
            new { sku, amount = 1, credits = 9999 }))).GetProperty("orderId").GetString()!;
        async Task<int> Balance() => (await Data(await buyer.GetAsync("/v1/ai-credits"))).GetProperty("available").GetInt32();
        async Task<bool> Premium() => (await Data(await buyer.GetAsync("/billing/entitlement"))).GetProperty("isPremium").GetBoolean();
        var pausedCatalog = await Data(await buyer.GetAsync("/billing/web"));
        Assert.False(pausedCatalog.GetProperty("checkoutEnabled").GetBoolean());
        Assert.Equal(0, pausedCatalog.GetProperty("offers").GetArrayLength());
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await buyer.PostAsJsonAsync(checkout, new { sku = "pack" })).StatusCode);
        await SetWebCheckout(true);
        var openCatalog = await Data(await buyer.GetAsync("/billing/web"));
        Assert.True(openCatalog.GetProperty("checkoutEnabled").GetBoolean());
        Assert.Equal("googlePlay", openCatalog.GetProperty("androidProvider").GetString());
        Assert.Equal(HttpStatusCode.ServiceUnavailable, (await buyer.PostAsJsonAsync(checkout,
            new { sku = "custom_monthly", android = true })).StatusCode);
        Assert.Equal(3, openCatalog.GetProperty("offers").GetArrayLength());
        Assert.Equal(HttpStatusCode.BadRequest, (await buyer.PostAsJsonAsync(checkout, new { sku = "fake" })).StatusCode);
        var custom = openCatalog.GetProperty("offers").EnumerateArray().Single(x => x.GetProperty("sku").GetString() == "custom_monthly");
        Assert.Equal("month", custom.GetProperty("interval").GetString());
        Assert.Equal("Plus", custom.GetProperty("title").GetString());
        Assert.Equal(liveMode, openCatalog.GetProperty("liveMode").GetBoolean());
        Assert.Equal(HttpStatusCode.Forbidden, (await buyer.GetAsync("/admin/system-settings/billing/web-shop")).StatusCode);
        var pack = await Start("pack");
        Assert.Equal(pack, await Start("pack"));
        var path = $"/billing/web/orders/{pack}/check";
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsync(path, null)).StatusCode);
        Assert.Equal(0, await Balance());
        await SetWebCheckout(false);
        gateway.Status = "paid";
        Assert.Equal(HttpStatusCode.BadRequest, await Notify(other, pack, false));
        Assert.Equal(0, await Balance());
        Assert.Equal(HttpStatusCode.OK, await Notify(other, pack));
        Assert.Equal(HttpStatusCode.OK, await Notify(other, pack));
        await Data(await buyer.PostAsync(path, null));
        Assert.Equal(50, await Balance());
        gateway.Status = "partial";
        gateway.Refunded = 100;
        var payment = new { payment_intent = "pi_" + pack };
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.refunded", payment));
        Assert.Equal(38, await Balance());
        gateway.Refunded = 195;
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "refund.updated", payment));
        await Data(await buyer.PostAsync(path, null));
        Assert.Equal(25, await Balance());
        gateway.Status = "disputed";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.dispute.created", payment));
        Assert.Equal(0, await Balance());
        gateway.Status = "partial";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.dispute.closed", payment));
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.dispute.created", payment));
        Assert.Equal(25, await Balance());
        gateway.Status = "refunded";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.refunded", new { payment_intent = "pi_" + pack }));
        Assert.Equal(0, await Balance());

        await SetWebCheckout(true);
        gateway.Status = "open";
        gateway.Refunded = 0;
        var annual = await Start("memopal_annual");
        var plan = await Start("custom_monthly");
        Assert.NotEqual(annual, plan);
        gateway.Status = "paid";
        Assert.Equal(HttpStatusCode.OK, await Notify(other, plan));
        Assert.True(await Premium());
        Assert.Equal(300, await Balance());
        Assert.Equal(HttpStatusCode.Conflict, (await buyer.PostAsJsonAsync(checkout, new { sku = "memopal_annual" })).StatusCode);
        gateway.End = gateway.End.AddMonths(1);
        gateway.Renewal = true;
        gateway.Status = "draft";
        var subscription = new { id = "sub_" + plan };
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "customer.subscription.updated", subscription));
        Assert.True(await Premium());
        var invoice = new { parent = new { subscription_details = new { subscription = subscription.id } } };
        gateway.Status = "payment_failed";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "invoice.payment_failed", invoice));
        Assert.False(await Premium());
        Assert.Equal(300, await Balance());
        Assert.True((await Data(await buyer.GetAsync("/billing/web"))).GetProperty("paymentFailed").GetBoolean());
        Assert.Equal(HttpStatusCode.Conflict, (await buyer.PostAsJsonAsync(checkout, new { sku = "memopal_annual" })).StatusCode);
        gateway.Status = "paid";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "invoice.paid", invoice));
        Assert.True(await Premium());
        gateway.Status = "partial";
        gateway.Refunded = 300;
        var renewal = new { payment_intent = "pi_renew_" + plan };
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.refunded", renewal));
        Assert.True(await Premium());
        Assert.Equal(gateway.End, (await Data(await buyer.GetAsync("/billing/entitlement"))).GetProperty("expiresAt").GetDateTime());
        Assert.Equal(300, await Balance());
        gateway.Renew = false;
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "customer.subscription.updated", subscription));
        var entitlement = await Data(await buyer.GetAsync("/billing/entitlement"));
        Assert.True(entitlement.GetProperty("isPremium").GetBoolean());
        Assert.False(entitlement.GetProperty("autoRenew").GetBoolean());
        Assert.Equal(gateway.End, entitlement.GetProperty("expiresAt").GetDateTime());
        Assert.Equal(300, await Balance());
        await SetWebCheckout(false);
        await Data(await buyer.PostAsync("/billing/web/portal", null));
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsync("/billing/web/portal", null)).StatusCode);
        gateway.Period = gateway.Started.AddMonths(1);
        for (var retry = 0; retry < 2; retry++)
            Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "invoice.paid", new { subscription = subscription.id }));
        Assert.Equal(600, await Balance());
        // Exercise both the stored payment and the pre-migration invoice lookup.
        var first = new { payment_intent = (naturalExpiry ? "legacy_" : "pi_") + plan };
        gateway.History = "disputed";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.dispute.created", first));
        Assert.True(await Premium());
        Assert.Equal(300, await Balance());
        gateway.History = "paid";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.dispute.closed", first));
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.dispute.funds_reinstated", first));
        Assert.Equal(600, await Balance());
        if (naturalExpiry)
        {
            gateway.History = "refunded";
            for (var replay = 0; replay < 2; replay++)
                Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.refunded", first));
            Assert.Equal(300, await Balance());
            Assert.True(await Premium());
            gateway.Status = "expired";
            gateway.Period = gateway.Started.AddDays(63);
            Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "customer.subscription.deleted", subscription));
            Assert.False(await Premium());
            Assert.Equal(300, await Balance());
            return;
        }
        gateway.Status = "refunded";
        Assert.Equal(HttpStatusCode.OK, await SignedEvent(other, "charge.refunded", renewal));
        Assert.False(await Premium());
        Assert.Equal(300, await Balance());
    }

    private Task<HttpStatusCode> Notify(HttpClient client, string id, bool valid = true) =>
        SignedEvent(client, "checkout.session.completed", new { metadata = new { memopal_order = id } }, valid);

    private async Task<HttpStatusCode> SignedEvent(HttpClient client, string type, object resource, bool valid = true)
    {
        var body = JsonSerializer.Serialize(new { type, livemode = liveMode, data = new { @object = resource } });
        var timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        var hash = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"{timestamp}.{body}"));
        using var request = new HttpRequestMessage(HttpMethod.Post, "/billing/web/webhook")
            { Content = new StringContent(valid ? body : body + " ", Encoding.UTF8, "application/json") };
        request.Headers.Add("Stripe-Signature", $"t={timestamp},v1={Convert.ToHexStringLower(hash)}");
        return (await client.SendAsync(request)).StatusCode;
    }

    private static async Task Register(HttpClient client)
    {
        var data = await Data(await client.PostAsJsonAsync("/auth/register", new { displayName = "Buyer",
            email = $"{Guid.NewGuid():N}@example.test", password = "password123" }));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", data.GetProperty("token").GetString());
    }

    private static async Task<JsonElement> Data(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
    }

    private sealed class Gateway : IStripeGateway
    {
        public long Refunded;
        public Task<StripeInvoicePeriod?> FindPeriodAsync(string payment, CancellationToken ct) =>
            Task.FromResult<StripeInvoicePeriod?>(payment.StartsWith("legacy_", StringComparison.Ordinal)
                ? new StripeInvoicePeriod("sub_" + payment[7..], Customer, Started, Started.AddMonths(1)) : null);
        public string History = "paid";
        public bool Renewal;
        public Task<string> PaymentStatusAsync(string payment, WebOrder order, CancellationToken ct) => Task.FromResult(History);
        public string Status = "open";
        public DateTime End { get; set; }
        public Gateway() => End = Started.AddMonths(1);
        public bool Renew = true;
        public DateTime? Period;
        public readonly DateTime Started = DateTime.UtcNow.AddMinutes(-1);
        private readonly HashSet<string> expired = [];
        public Task ExpireAsync(string id, CancellationToken ct) { expired.Add(id); return Task.CompletedTask; }
        private string Customer = "";
        public Task<string> CustomerAsync(string userId, CancellationToken ct) => Task.FromResult(Customer = "cus_" + userId);
        public Task<string> PortalAsync(string customerId, CancellationToken ct) => Task.FromResult("https://billing.stripe.com/");
        public Task<StripeSnapshot> ReadAsync(WebOrder order, CancellationToken ct)
        {
            var id = "cs_" + order.Id;
            if (order.Sku == "pack") Assert.Equal(390, order.Amount);
            if (order.Sku == "custom_monthly") Assert.Equal(1490, order.Amount);
            if (order.Sku == "memopal_annual") Assert.Equal(11990, order.Amount);
            if (expired.Contains(id)) return Task.FromResult(new StripeSnapshot(id, "expired"));
            if (Status == "open") return Task.FromResult(new StripeSnapshot(id, Status, "https://checkout.stripe.com/"));
            return Task.FromResult(new StripeSnapshot(id, Status, PaymentId: (Renewal ? "pi_renew_" : "pi_") + order.Id,
                SubscriptionId: order.Interval == null ? null : "sub_" + order.Id,
                Start: Started, End: End, Renew: Renew, PeriodStart: Renewal ? Started.AddMonths(1) : Started,
                SimulatedPeriod: Period, RefundedAmount: Refunded));
        }
    }
}
