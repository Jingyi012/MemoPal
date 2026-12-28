using System.Runtime.CompilerServices;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Application.Features.AiCredits.Queries;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.AI;
using MemoPal.Infrastructure.Billing;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace MemoPal.UnitTests;

public sealed class StoreRecoveryTests
{
    private sealed class Provider : IStoreVerifier, IPlayPublisher
    {
        public int Attempts { get; private set; }
        public bool Fail { get; set; }
        public string? Void { get; set; }
        public StoreAvailability Availability(string id) => new(id, true, true);
        public Task<VerifiedPurchase> VerifyAsync(string account, StorePurchase purchase, CancellationToken ct)
        {
            if (account != "owner") throw new ValidationAppException("Owner mismatch.");
            return Task.FromResult(new VerifiedPurchase(purchase.Receipt, DateTime.UtcNow.AddDays(-1),
                purchase.Subscription ? DateTime.UtcNow.AddDays(29) : null, purchase.Subscription,
                NeedsAcknowledgement: purchase.Subscription && purchase.Platform == "android"));
        }
        public Task FinishAsync(StorePurchase purchase, CancellationToken ct)
        {
            Attempts++;
            if (Fail) throw new HttpRequestException();
            return Task.CompletedTask;
        }
        public async IAsyncEnumerable<string> VoidedTokens([EnumeratorCancellation] CancellationToken ct)
        {
            await Task.Yield();
            if (Void != null) yield return Void;
        }
    }

    [Fact]
    public async Task Replacement_instance_can_refresh_with_preserved_keys()
    {
        using var db = AiCreditTests.CreateDb();
        db.Users.Add(new User { Id = "owner" });
        db.StoreProducts.Add(new StoreProduct { Sku = "monthly" });
        await db.SaveChangesAsync();
        var directory = Directory.CreateTempSubdirectory();
        try
        {
            var provider = new Provider();
            StoreBilling Instance() => new(db, provider, AiCreditTests.CreateService(db),
                Options.Create(new AiCreditOptions()), DataProtectionProvider.Create(directory));
            await Instance().RedeemAsync("owner", new StorePurchase("ios", "monthly", "transaction", true), default);
            var saved = await db.UserSubscriptions.AsNoTracking().SingleAsync();
            Assert.NotEqual("transaction", saved.ProtectedReceipt);
            await Instance().RefreshAsync(saved, default);
            Assert.True(db.Users.Single().IsPremium);
            Assert.Single(db.UserSubscriptions);
        }
        finally { directory.Delete(recursive: true); }
    }

    [Theory]
    [InlineData("ios")]
    [InlineData("android")]
    public async Task Paused_sales_and_retired_SKUs_do_not_block_verified_restore(string platform)
    {
        using var db = AiCreditTests.CreateDb();
        db.Users.Add(new User { Id = "owner" });
        const string previous = """{"plans":[{"key":"retired","isActive":false}],"subscribeButton":{"enabled":false}}""";
        Assert.True(await StoreCatalog.RememberAsync(db, SystemSettingKeys.PremiumSubscription, previous, "{}", default));
        await db.SaveChangesAsync();
        var provider = new Provider();
        var wallet = AiCreditTests.CreateService(db);
        var keys = new EphemeralDataProtectionProvider();
        var delivery = new StoreDelivery(db, wallet, provider, keys, NullLogger<StoreDelivery>.Instance);
        var store = new StoreBilling(db, provider, wallet, Options.Create(new AiCreditOptions()), keys, delivery);
        var catalog = await new GetStoreAvailabilityHandler(store, db).Handle(new("owner"), default);
        Assert.Contains("retired", catalog.Data!.Plans!);
        var purchase = new StorePurchase(platform, "retired", "transaction", true, true);
        await Assert.ThrowsAsync<ValidationAppException>(() => store.RedeemAsync("other", purchase, default));
        await store.RedeemAsync("owner", purchase, default);
        Assert.Equal(platform == "android" ? 1 : 0, provider.Attempts);
        await store.RedeemAsync("owner", purchase, default);
        Assert.True(db.Users.Single().IsPremium);
        Assert.Single(db.UserSubscriptions);
    }

    [Theory]
    [InlineData("ios")]
    [InlineData("android")]
    public async Task Refunded_pack_cannot_be_replayed_or_reduce_other_grants(string platform)
    {
        using var db = AiCreditTests.CreateDb();
        db.Users.Add(new User { Id = "owner" });
        const string previous = """{"purchasePacks":[{"key":"retired","credits":50}]}""";
        Assert.True(await StoreCatalog.RememberAsync(db, AiSettings.Credits, previous, "{}", default));
        await db.SaveChangesAsync();
        Assert.False(await StoreCatalog.RememberAsync(db, AiSettings.Credits, null, previous.Replace("50", "90"), default));
        var provider = new Provider { Fail = true };
        var wallet = AiCreditTests.CreateService(db);
        var keys = new EphemeralDataProtectionProvider();
        var delivery = new StoreDelivery(db, wallet, provider, keys, NullLogger<StoreDelivery>.Instance);
        var store = new StoreBilling(db, provider, wallet, Options.Create(new AiCreditOptions()), keys, delivery);
        var purchase = new StorePurchase(platform, "retired", "pack-token", false, true);
        await store.RedeemAsync("owner", purchase, default);
        var grant = await db.AiCreditGrants.SingleAsync();
        Assert.Equal(50, grant.Remaining);
        grant.Remaining = 17;
        await db.SaveChangesAsync();
        if (platform == "android")
        {
            Assert.NotNull(grant.PendingPlayConsumption);
            Assert.DoesNotContain("pack-token", grant.PendingPlayConsumption);
            provider.Fail = false;
            await delivery.RetryAsync(DateTime.UtcNow.AddHours(1), default);
            Assert.Equal(2, provider.Attempts);
            Assert.Null((await db.AiCreditGrants.SingleAsync()).PendingPlayConsumption);
            provider.Void = "pack-token";
            await delivery.CheckVoidsAsync(default);
        }
        await wallet.GrantAsync("owner", "other", "manual", 11, null, default);
        await delivery.RefundAsync(platform, "pack-token", default);
        await delivery.RefundAsync(platform, "pack-token", default);
        Assert.Equal(-17, db.AiCreditEntries.Single(e => e.Kind == "refund").Amount);
        Assert.Equal(11, (await wallet.BalanceAsync("owner", default)).Available);
        await Assert.ThrowsAsync<ConflictAppException>(() => store.RedeemAsync("owner", purchase, default));
    }
}
