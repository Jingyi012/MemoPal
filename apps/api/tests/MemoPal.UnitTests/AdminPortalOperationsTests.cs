using MemoPal.Application.Features.Subscriptions.Admin.Contracts;
using MemoPal.Application.Features.Subscriptions.Commands;
using MemoPal.Application;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Auth.Commands;
using MemoPal.Application.Features.Dashboard.Admin.Queries;
using MemoPal.Application.Features.Users.Commands;
using MemoPal.Application.Features.Users.DTOs;
using MemoPal.Domain.Common;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.UnitTests;

public sealed class AdminPortalOperationsTests
{
    [Theory]
    [InlineData("canceled", 2, false, true)]
    [InlineData("canceled", -1, false, false)]
    [InlineData("active", -1, false, false)]
    [InlineData("expired", 2, true, true)]
    [InlineData("past_due", 2, false, false)]
    public async Task Subscription_edit_reconciles_all_plans(string status, int days, bool secondPlan, bool expected)
    {
        await using var db = CreateDb("admin");
        var member = CreateUser("member", UserRoles.User, isPremium: !expected);
        db.Users.Add(member);
        var now = DateTime.UtcNow;
        var plan = new UserSubscription
        {
            UserId = member.Id, PlanId = "monthly", Provider = "manual",
            StartedAt = now.AddDays(-10), ExpiresAt = now.AddDays(days), AutoRenew = true
        };
        db.UserSubscriptions.Add(plan);
        if (secondPlan)
            db.UserSubscriptions.Add(new UserSubscription
            {
                UserId = member.Id, PlanId = "annual", Provider = "manual",
                StartedAt = now.AddDays(-1), ExpiresAt = now.AddDays(30)
            });
        await db.SaveChangesAsync();

        var command = new UpdateUserSubscriptionCommand(plan.Id, new UpdateSubscriptionRequest { Status = status });
        await new UpdateUserSubscriptionCommandHandler(db).Handle(command, default);
        db.ChangeTracker.Clear();
        Assert.Equal(expected, (await db.Users.SingleAsync()).IsPremium);
        if (status == "canceled")
            Assert.False((await db.UserSubscriptions.SingleAsync(x => x.Id == plan.Id)).AutoRenew);
    }

    [Fact]
    public async Task Dashboard_Should_Surface_Items_That_Need_Attention()
    {
        await using var db = CreateDb("admin");
        db.Users.AddRange(
            CreateUser("admin", UserRoles.Admin),
            CreateUser("premium", UserRoles.User, isPremium: true));
        var reportedSet = new MemorySet
        {
            UserId = "premium",
            Title = "Reported set",
            Visibility = MemorySetVisibilities.Public,
            CommunityStatus = MemorySetCommunityStatuses.Visible,
            PublishedAt = DateTime.UtcNow,
        };
        reportedSet.Reports.Add(new MemorySetReport
        {
            UserId = "admin",
            Reason = "spam",
            Details = "Repeated advertising",
        });
        db.MemorySets.Add(reportedSet);
        db.PredefinedMemoryLessons.Add(new PredefinedMemoryLesson
        {
            Key = "draft-lesson",
            TitleEn = "Draft",
            TitleZh = "草稿",
            IsPublished = false,
        });
        db.PalaceScenes.Add(new PalaceScene
        {
            Name = "Draft template",
            IsTemplate = true,
            Status = PalaceSceneStatuses.Draft,
        });
        db.UserSubscriptions.Add(new UserSubscription
        {
            UserId = "premium",
            PlanId = "premium",
            Provider = "manual",
            Status = "past_due",
        });
        await db.SaveChangesAsync();

        var result = await new GetDashboardQueryHandler(db)
            .Handle(new GetDashboardQuery(), default);

        Assert.Equal(2, result.Data!.TotalUsers);
        Assert.Equal(1, result.Data.ActivePremiumUsers);
        Assert.Equal(1, result.Data.ReportedCommunityMemorySets);
        Assert.Equal(1, result.Data.DraftPredefinedLessons);
        Assert.Equal(1, result.Data.DraftPalaceScenes);
        Assert.Equal(1, result.Data.PastDueSubscriptions);
    }

    [Fact]
    public async Task Admin_Should_Not_Remove_Own_Access()
    {
        await using var db = CreateDb("admin");
        db.Users.Add(CreateUser("admin", UserRoles.Admin));
        await db.SaveChangesAsync();

        await Assert.ThrowsAsync<ConflictAppException>(() =>
            new DeleteManagedUserCommandHandler(db)
                .Handle(new DeleteManagedUserCommand("admin", "admin"), default));

        await Assert.ThrowsAsync<ConflictAppException>(() =>
            new UpdateManagedUserCommandHandler(db, new StubPasswordHasher())
                .Handle(new UpdateManagedUserCommand("admin", "admin", new ManagedUserUpsertRequest
                {
                    Role = UserRoles.User,
                }), default));

        Assert.False((await db.Users.SingleAsync()).IsDeleted);
        Assert.Equal(UserRoles.Admin, (await db.Users.SingleAsync()).Role);
    }

    [Fact]
    public async Task Restoring_User_Should_Also_Restore_User_Stats()
    {
        await using var db = CreateDb("admin");
        var user = CreateUser("member", UserRoles.User);
        user.IsDeleted = true;
        user.DeletedAt = DateTime.UtcNow;
        db.Users.Add(user);
        db.UserStats.Add(new UserStats
        {
            UserId = user.Id,
            IsDeleted = true,
            DeletedAt = DateTime.UtcNow,
        });
        await db.SaveChangesAsync();

        await new UpdateManagedUserCommandHandler(db, new StubPasswordHasher())
            .Handle(new UpdateManagedUserCommand("admin", user.Id, new ManagedUserUpsertRequest
            {
                IsDeleted = false,
            }), default);

        Assert.False((await db.Users.SingleAsync()).IsDeleted);
        Assert.False((await db.UserStats.SingleAsync()).IsDeleted);
        Assert.Null((await db.UserStats.SingleAsync()).DeletedAt);
    }

    [Theory]
    [InlineData("unknown")]
    [InlineData("member")]
    [InlineData("deleted")]
    [InlineData("restricted")]
    [InlineData("other-subject")]
    [InlineData("other-owner")]
    [InlineData("third-party")]
    [InlineData("invalid-token")]
    public async Task AdminGoogle_Denied_DoesNotWriteOrIssueSession(string scenario)
    {
        await using var db = CreateDb("admin");
        var user = CreateUser("admin", scenario == "member" ? UserRoles.User : UserRoles.Admin);
        user.IsDeleted = scenario == "deleted";
        if (scenario == "restricted") user.AccountMode = AccountMode.RestrictedLearner;
        if (scenario != "unknown") db.Users.Add(user);
        if (scenario is "other-owner" or "other-subject")
            db.UserAuthIdentities.Add(new UserAuthIdentity
            {
                Id = "link", Provider = AuthProviders.Google,
                UserId = scenario == "other-owner" ? "member" : "admin",
                ProviderUserId = scenario == "other-subject" ? "different" : "subject"
            });
        await db.SaveChangesAsync();
        var handler = new GoogleLoginCommandHandler(db, new GoogleStub(scenario != "third-party"),
            new StubPasswordHasher(), new AdminTokens());
        await Assert.ThrowsAsync<UnauthorizedAppException>(() => handler.Handle(
            new GoogleLoginCommand(scenario, AdminOnly: true), default));
        Assert.False(db.ChangeTracker.HasChanges());
        Assert.Empty(db.RefreshTokenSessions);
        Assert.Empty(db.UserStats);
        Assert.Equal(scenario == "unknown" ? 0 : 1, await db.Users.IgnoreQueryFilters().CountAsync());
        Assert.Equal(scenario is "other-owner" or "other-subject" ? 1 : 0, await db.UserAuthIdentities.CountAsync());
    }

    [Fact]
    public async Task AdminGoogle_LinksOnce_PreservesPasswordAndRechecksRole()
    {
        await using var db = CreateDb("admin");
        new ServiceCollection().AddApplication(new ConfigurationBuilder().Build());
        var user = CreateUser("admin", UserRoles.Admin);
        db.Users.Add(user);
        await db.SaveChangesAsync();
        var command = new GoogleLoginCommand("valid", AdminOnly: true);
        var handler = new GoogleLoginCommandHandler(db, new GoogleStub(true), new StubPasswordHasher(), new AdminTokens());
        Assert.Equal(user.Id, (await handler.Handle(command, default)).Data!.User.Id);
        Assert.Single(db.RefreshTokenSessions);
        Assert.True((await handler.Handle(command, default)).Success);
        Assert.Equal("subject", (await db.UserAuthIdentities.SingleAsync()).ProviderUserId);
        Assert.Equal("hash", user.PasswordHash);
        Assert.Equal("admin", user.DisplayName);
        user.Role = UserRoles.User;
        await db.SaveChangesAsync();
        await Assert.ThrowsAsync<UnauthorizedAppException>(() => handler.Handle(command, default));
    }

    private sealed class GoogleStub(bool authoritative) : IGoogleTokenValidator
    {
        public Task<ExternalAuthUserInfo> ValidateIdTokenAsync(string idToken, CancellationToken cancellationToken = default)
        {
            if (idToken == "invalid-token") throw new UnauthorizedAppException("Invalid token.");
            return Task.FromResult(new ExternalAuthUserInfo("subject", "Admin@example.com", "New name", null)
                { GoogleOwnsEmail = authoritative });
        }
    }

    private sealed class AdminTokens : IJwtTokenGenerator
    {
        public GeneratedAccessToken GenerateAccessToken(string userId, string email, string role)
        {
            Assert.Equal(UserRoles.Admin, role);
            return new("access", DateTime.UtcNow.AddMinutes(5));
        }
        public GeneratedRefreshToken GenerateRefreshToken() => new("refresh", Guid.NewGuid().ToString(), DateTime.UtcNow.AddDays(1));
        public string HashRefreshToken(string refreshToken) => refreshToken;
        public int GetMaxActiveRefreshTokensPerUser() => 5;
    }

    private static AppDbContext CreateDb(string userId) =>
        new(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString("N"))
            .Options,
            new TestCurrentUserAccessor(userId));

    private static User CreateUser(string id, string role, bool isPremium = false) => new()
    {
        Id = id,
        Email = $"{id}@example.com",
        DisplayName = id,
        PasswordHash = "hash",
        Role = role,
        IsPremium = isPremium,
    };

    private sealed class TestCurrentUserAccessor(string userId) : ICurrentUserAccessor
    {
        public string? UserId { get; } = userId;
    }

    private sealed class StubPasswordHasher : IPasswordHasher
    {
        public string Hash(string password) => password;
        public bool Verify(string password, string hash) => password == hash;
    }
}
