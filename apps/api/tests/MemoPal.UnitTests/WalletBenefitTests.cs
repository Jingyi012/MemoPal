using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.AI;
using MemoPal.Infrastructure.Billing;
using Microsoft.Extensions.Options;

namespace MemoPal.UnitTests;

public class WalletBenefitTests
{
    [Theory]
    [InlineData(0, "Subscribe", true)]
    [InlineData(7, "订阅", true)]
    [InlineData(366, "Subscribe", false)]
    [InlineData(0, "Start 7-Day Free Trial", false)]
    [InlineData(7, "免费试用", false)]
    public void Trial_days_are_structured_and_cannot_be_promised_in_copy(int trialDays, string label, bool valid)
    {
        var config = JsonSerializer.Serialize(new { monthlyAiCredits = 10, subscribeButton = new { label },
            plans = new[] { new { key = "plan", name = "Monthly", price = "$5", label = "/month", trialDays } } });
        Assert.Equal(valid, PremiumOffers.Validate(config) == null);
    }

    [Fact]
    public void Bilingual_packs_retain_validation_limits()
    {
        var pack = new { key = "p", label = "Small", labelZh = "小包", badgeZh = "推荐", credits = 10, price = 2 };
        AiSettings.Validate(AiSettings.Credits, JsonSerializer.Serialize(new { purchasePacks = new[] { pack } }));
        AiSettings.Validate(AiSettings.Credits, JsonSerializer.Serialize(new { purchasePacks = new[]
            { new { pack.key, pack.label, pack.labelZh, pack.badgeZh, pack.credits, pack.price, webCheckoutPriceMyrSen = 390 } } }));
        Assert.Throws<ArgumentException>(() => AiSettings.Validate(AiSettings.Credits,
            JsonSerializer.Serialize(new { purchasePacks = new[] { pack with { badgeZh = new string('a', 41) } } })));
        Assert.Throws<ArgumentException>(() => AiSettings.Validate(AiSettings.Credits,
            JsonSerializer.Serialize(new { purchasePacks = new[]
                { new { pack.key, pack.label, pack.labelZh, pack.badgeZh, pack.credits, pack.price, webCheckoutPriceMyrSen = 199 } } })));
        var premium = """{"monthlyAiCredits":10,"plans":[{"key":"monthly","webInterval":"month","name":"Monthly","price":"RM 14.90","label":"/month","webCheckoutPriceMyrSen":1490}]}""";
        Assert.Null(PremiumOffers.Validate(premium));
        Assert.NotNull(PremiumOffers.Validate(premium.Replace("\"month\"", "\"day\"")));
        Assert.NotNull(PremiumOffers.Validate(premium.Replace("1490", "199")));
    }

    [Fact]
    public void Web_checkout_setting_is_strict_and_defaults_closed()
    {
        Assert.False(WebCheckoutSettings.IsEnabled(null));
        Assert.Equal("googlePlay", WebCheckoutSettings.FromJson("""{"enabled":true}""").AndroidProvider);
        Assert.Equal("stripe", WebCheckoutSettings.FromJson("""{"enabled":true,"androidProvider":"stripe"}""").AndroidProvider);
        Assert.False(WebCheckoutSettings.IsValid("""{"enabled":true,"androidProvider":"invalid"}"""));
        Assert.False(WebCheckoutSettings.IsEnabled("not-json"));
        Assert.False(WebCheckoutSettings.IsValid("{}"));
        Assert.False(WebCheckoutSettings.IsValid("""{"enabled":"true"}"""));
        Assert.True(WebCheckoutSettings.IsValid("""{"enabled":false}"""));
        Assert.False(WebCheckoutSettings.IsEnabled("""{"enabled":false}"""));
        Assert.False(WebCheckoutSettings.IsValid("""{"enabled":true,"unexpected":1}"""));
        Assert.True(WebCheckoutSettings.IsValid("""{"enabled":true}"""));
        Assert.True(WebCheckoutSettings.IsEnabled("""{"enabled":true}"""));
    }

    private static SystemSetting Rewards() => new()
    {
        Id = "rewards", Key = AiSettings.Rewards,
        Value = JsonSerializer.Serialize(new CreditRewards(true, 50, 10, 10, 5, 5, 5, 5, 20, 90, 60), JsonSerializerOptions.Web)
    };

    [Fact]
    public async Task Wallet_replays_learning_rewards_once_even_after_a_price_change()
    {
        using var db = AiCreditTests.CreateDb();
        db.Users.Add(new User { Id = "u", OnboardingStatus = OnboardingStatuses.Completed });
        db.SystemSettings.Add(Rewards());
        db.UserMilestones.Add(new UserMilestone { Id = "m", MilestoneId = "badge", UserId = "u", AchievedAt = DateTime.UtcNow });
        for (var i = 0; i < 7; i++)
            db.PracticeAttempts.Add(new PracticeAttempt { Id = $"r{i}", UserId = "u", TotalCount = 1,
                CreatedAt = DateTime.UtcNow.AddDays(-i), ClientAttemptId = $"r{i}" });
        db.PracticeResponses.Add(new PracticeResponse { Id = "response", PracticeAttemptId = "r0", WasDueAtSubmission = true });
        await db.SaveChangesAsync();
        var wallet = AiCreditTests.CreateService(db);
        var balance = await wallet.BalanceAsync("u", default);
        Assert.Equal(80, balance.Available);
        Assert.Equal(0, balance.Purchased);
        Assert.Equal(80, balance.Rewards);
        db.SystemSettings.Single().Value = Rewards().Value.Replace("50", "70");
        await db.SaveChangesAsync();
        Assert.Equal(80, (await wallet.BalanceAsync("u", default)).Available);
        Assert.Equal(6, db.AiCreditEntries.Count());
    }

    [Fact]
    public async Task Overlapping_subscriptions_get_one_allowance_per_month_and_no_future_grants()
    {
        using var db = AiCreditTests.CreateDb();
        db.Users.Add(new User { Id = "u" });
        db.SystemSettings.Add(Rewards());
        db.SystemSettings.Add(new SystemSetting { Id = "plan", Key = SystemSettingKeys.PremiumSubscription,
            Value = """{"monthlyAiCredits":300}""" });
        foreach (var offset in new[] { -1, 0, 1 })
            db.UserSubscriptions.Add(new UserSubscription { Id = offset.ToString(), UserId = "u",
                StartedAt = DateTime.UtcNow.AddMonths(offset).AddMinutes(-1), ExpiresAt = DateTime.UtcNow.AddYears(1) });
        await db.SaveChangesAsync();
        var wallet = AiCreditTests.CreateService(db);
        Assert.Equal(600, (await wallet.BalanceAsync("u", default)).Subscription);
        Assert.Equal(600, (await wallet.BalanceAsync("u", default)).Subscription);
        Assert.Equal(2, db.AiCreditGrants.Count(g => g.Source == "subscription"));
    }

    [Fact]
    public async Task Store_uses_server_quantity_and_unique_receipt_not_client_amount()
    {
        using var db = AiCreditTests.CreateDb();
        db.Users.Add(new User { Id = "u" });
        await db.SaveChangesAsync();
        var store = new StoreBilling(db, new TestVerifier(), AiCreditTests.CreateService(db),
            Options.Create(new AiCreditOptions { PurchasesEnabled = true,
                PurchasePacks = [new() { Key = "sku", Credits = 50, Price = 3.90m }] }), new Microsoft.AspNetCore.DataProtection.EphemeralDataProtectionProvider());
        var purchase = new StorePurchase("android", "sku", "test-receipt", false);
        await store.RedeemAsync("u", purchase, default);
        await store.RedeemAsync("u", purchase, default);
        await Assert.ThrowsAsync<ValidationAppException>(() => store.RedeemAsync("u", purchase with { ProductId = "missing" }, default));
        var grant = Assert.Single(db.AiCreditGrants);
        Assert.Equal(50, grant.Amount);
        Assert.Null(grant.ExpiresAt);
        Assert.DoesNotContain(purchase.Receipt, grant.Reference);
    }

    [Fact]
    public void Rejects_pending_mismatched_or_test_purchases_on_production()
    {
        var purchase = new StorePurchase("android", "sku", "receipt", false);
        JsonElement Data(int state) => JsonSerializer.SerializeToElement(new { purchaseState = state, productId = "sku",
            purchaseTimeMillis = "123456", obfuscatedExternalAccountId = "owner", purchaseType = 0 });
        Assert.Throws<ValidationAppException>(() => StoreReceipts.Google(Data(2), "owner", purchase, true));
        Assert.Throws<ValidationAppException>(() => StoreReceipts.Google(Data(0), "other", purchase, true));
        Assert.Throws<ValidationAppException>(() => StoreReceipts.Google(Data(0), "owner", purchase, false));
        Assert.Equal("receipt", StoreReceipts.Google(Data(0), "owner", purchase, true).Transaction);
    }

    [Fact]
    public async Task Hourly_pass_credits_absent_subscribers_excludes_referral_trials_and_retires_expired_store_access()
    {
        var dbName = Guid.NewGuid().ToString();
        using var services = new ServiceCollection()
            .AddScoped(_ => AiCreditTests.CreateDb(dbName))
            .AddScoped(sp => AiCreditTests.CreateService(sp.GetRequiredService<MemoPal.Infrastructure.Persistence.AppDbContext>()))
            .BuildServiceProvider();
        using var db = AiCreditTests.CreateDb(dbName);
        db.SystemSettings.Add(Rewards());
        db.SystemSettings.Add(new SystemSetting { Id = "p", Key = SystemSettingKeys.PremiumSubscription,
            Value = """{"monthlyAiCredits":300}""" });
        foreach (var id in new[] { "paid", "ended", "trial" })
        {
            db.Users.Add(new User { Id = id, IsPremium = true });
            db.UserSubscriptions.Add(new UserSubscription { Id = id, UserId = id,
                Provider = id == "trial" ? "referral" : "android", ProviderReference = id,
                StartedAt = DateTime.UtcNow.AddDays(-5), ExpiresAt = DateTime.UtcNow.AddDays(id == "ended" ? -1 : 30) });
        }
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        var worker = new SubscriptionCreditWorker(services.GetRequiredService<IServiceScopeFactory>(),
            NullLogger<SubscriptionCreditWorker>.Instance);
        await worker.ProcessAsync(default);
        await worker.ProcessAsync(default);
        var grant = Assert.Single(db.AiCreditGrants);
        Assert.Equal("paid", grant.UserId);
        Assert.Equal(300, grant.Amount);
        Assert.False(db.Users.Single(u => u.Id == "ended").IsPremium);
    }

    [Fact]
    public void Apple_server_transaction_requires_matching_environment_account_and_app()
    {
        var settings = new StoreOptions();
        var request = new StorePurchase("ios", "sku", "123", false);
        var data = JsonSerializer.SerializeToElement(new { bundleId = settings.AppId, environment = "Sandbox",
            transactionId = "123", productId = "sku", type = "Consumable", quantity = 1, appAccountToken = "user",
            purchaseDate = 123456 });
        Assert.Equal("123", StoreReceipts.Apple(data, "user", request, settings).Transaction);
        Assert.Throws<ValidationAppException>(() => StoreReceipts.Apple(data, "wrong", request, settings));
        Assert.Throws<ValidationAppException>(() => StoreReceipts.Apple(data, "user", request, new StoreOptions { Sandbox = false }));
    }

    [Fact]
    public async Task Renewal_cancel_restore_and_refund_keep_unrelated_credits_and_never_duplicate()
    {
        using var db = AiCreditTests.CreateDb();
        db.Users.Add(new User { Id = "u" });
        db.SystemSettings.Add(Rewards());
        db.SystemSettings.Add(new SystemSetting { Id = "plan", Key = SystemSettingKeys.PremiumSubscription,
            Value = """{"monthlyAiCredits":300,"subscribeButton":{"enabled":true},"plans":[{"key":"plan","isActive":true}]}""" });
        await db.SaveChangesAsync();
        var wallet = AiCreditTests.CreateService(db);
        var start = DateTime.UtcNow.AddMinutes(-1);
        var fake = new TestVerifier { Result = new("token", start, start.AddMonths(1), true) };
        var store = new StoreBilling(db, fake, wallet, Options.Create(new AiCreditOptions()),
            new Microsoft.AspNetCore.DataProtection.EphemeralDataProtectionProvider());
        var purchase = new StorePurchase("android", "plan", "token", true);
        await store.RedeemAsync("u", purchase, default);
        Assert.NotEqual("token", db.UserSubscriptions.Single().ProtectedReceipt);
        fake.Result = fake.Result with { AutoRenew = false };
        await store.RefreshAsync(db.UserSubscriptions.Single(), default);
        Assert.Equal("canceled", db.UserSubscriptions.Single().Status);
        Assert.True(db.Users.Single().IsPremium);
        fake.Result = fake.Result with { AutoRenew = true, ExpiresAt = start.AddMonths(2) };
        await store.RefreshAsync(db.UserSubscriptions.Single(), default);
        await store.RedeemAsync("u", purchase, default);
        Assert.Equal(start.AddMonths(2), db.UserSubscriptions.Single().ExpiresAt);
        Assert.Equal(300, (await wallet.BalanceAsync("u", default)).Subscription);
        await wallet.GrantAsync("u", "pack", "purchase", 20, null, default);
        fake.Result = fake.Result with { State = "revoked", RevokedFrom = start };
        await store.RefreshAsync(db.UserSubscriptions.Single(), default);
        await store.RefreshAsync(db.UserSubscriptions.Single(), default);
        Assert.False(db.Users.Single().IsPremium);
        Assert.Equal(70, (await wallet.BalanceAsync("u", default)).Available);
        Assert.Equal(-300, db.AiCreditEntries.Single(e => e.Kind == "refund").Amount);
    }

    [Theory]
    [InlineData(1, 0, null, false, 2000)]
    [InlineData(1, 1, null, true, 2000)]
    [InlineData(3, 1, "suspended", true, 2000)]
    [InlineData(4, 1, null, true, 3000)]
    [InlineData(5, 1, "revoked", false, 2000)]
    public void Apple_uses_latest_transaction_and_renewal_state(int status, int renew, string? state, bool auto, long end)
    {
        var settings = new StoreOptions();
        var purchase = new StorePurchase("ios", "plan", "original", true);
        var info = JsonSerializer.SerializeToElement(new {
            bundleId = settings.AppId, environment = "Sandbox", transactionId = "latest",
            originalTransactionId = "original", productId = "plan", type = "Auto-Renewable Subscription",
            quantity = 1, appAccountToken = "owner", originalPurchaseDate = 1, purchaseDate = 1000, expiresDate = 2000 });
        var renewal = JsonSerializer.SerializeToElement(new {
            originalTransactionId = "original", autoRenewStatus = renew, gracePeriodExpiresDate = 3000 });
        var verified = StoreReceipts.AppleSubscription(info, renewal, status, "original", "owner", purchase, settings);
        Assert.Equal(state, verified.State);
        Assert.Equal(auto, verified.AutoRenew);
        Assert.Equal(DateTimeOffset.FromUnixTimeMilliseconds(end).UtcDateTime, verified.ExpiresAt);
        Assert.Equal(status == 5, verified.RevokedFrom.HasValue);
        Assert.Throws<ValidationAppException>(() =>
            StoreReceipts.AppleSubscription(info, renewal, status, "different", "owner", purchase, settings));
    }

    private sealed class TestVerifier : IStoreVerifier
    {
        public VerifiedPurchase? Result { get; set; }
        public StoreAvailability Availability(string userId) => new(userId, true, false);
        public Task<VerifiedPurchase> VerifyAsync(string accountToken, StorePurchase purchase, CancellationToken ct)
            => Task.FromResult(Result ?? new VerifiedPurchase(purchase.Receipt, DateTime.UtcNow, null, false));
    }
}
