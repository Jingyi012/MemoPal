using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Api.Security;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Application.SeedData.Monetization;
using MemoPal.Domain.Common;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace MemoPal.IntegrationTests;

public sealed class MonetizationDefaultsTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task DefaultsAreRestrictedReadOnlyAndSeedPreservesExistingAndDeletedRows()
    {
        using var publicClient = factory.CreateClient();
        using var adminClient = factory.CreateClient();
        var credentials = new { email = "seed-admin@example.test", password = "OnlyLocalAuth47!", displayName = "Auth policy fixture" };
        var registration = await adminClient.PostAsJsonAsync("/auth/register", credentials);
        registration.EnsureSuccessStatusCode();
        var registered = await registration.Content.ReadFromJsonAsync<JsonElement>();
        var id = registered.GetProperty("data").GetProperty("user").GetProperty("id").GetString();
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Users.SingleAsync(user => user.Id == id)).Role = UserRoles.Admin;
            await db.SaveChangesAsync();
        }

        var login = await adminClient.PostAsJsonAsync("/auth/login", credentials);
        login.EnsureSuccessStatusCode();
        var session = await login.Content.ReadFromJsonAsync<JsonElement>();
        adminClient.DefaultRequestHeaders.Authorization = new("Bearer", session.GetProperty("data").GetProperty("token").GetString());

        var status = (await adminClient.GetFromJsonAsync<JsonElement>("/admin/system-settings/billing/web-shop")).GetProperty("data");
        Assert.False(status.GetProperty("configured").GetBoolean());
        Assert.Empty(status.GetProperty("offers").EnumerateArray());
        Assert.False(status.TryGetProperty("secretKey", out _));
        Assert.False(status.TryGetProperty("webhookSecret", out _));

        const string url = "/admin/system-settings/defaults/";
        Assert.Equal(HttpStatusCode.Unauthorized, (await publicClient.GetAsync(url + AiSettings.Credits)).StatusCode);
        var missingDefault = await adminClient.GetAsync(url + AiSettings.Text);
        Assert.Equal(HttpStatusCode.NotFound, missingDefault.StatusCode);
        var missingDefaultResponse = await missingDefault.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(JsonValueKind.Null, missingDefaultResponse.GetProperty("data").ValueKind);
        using var services = factory.Services.CreateScope();
        var context = services.ServiceProvider.GetRequiredService<AppDbContext>();
        var keys = MonetizationDefaults.Keys.ToArray();
        Assert.Equal(4, keys.Length);
        var rows = context.SystemSettings.IgnoreQueryFilters().Where(x => keys.Contains(x.Key));
        foreach (var key in keys)
        {
            var result = await adminClient.GetFromJsonAsync<JsonElement>(url + key);
            Assert.True(JsonElement.DeepEquals(JsonSerializer.Deserialize<JsonElement>(MonetizationDefaults.Read(key)),
                result.GetProperty("data")));
        }
        Assert.Empty(await rows.ToListAsync());
        context.SystemSettings.AddRange(
            new() { Id = "existing", Key = AiSettings.Credits, Value = "{\"textCost\":27}" },
            new() { Id = "removed", Key = AiSettings.Rewards, Value = "{}", IsDeleted = true });
        await context.SaveChangesAsync();
        var seed = new AdminBootstrapper(context, services.ServiceProvider.GetRequiredService<IPasswordHasher>(),
            Options.Create(new AdminBootstrapOptions { SeedStarterContent = true }));
        await seed.SeedAsync();
        await seed.SeedAsync();
        context.ChangeTracker.Clear();
        var settings = await rows.ToDictionaryAsync(x => x.Key);
        Assert.Equal(4, settings.Count);
        Assert.Equal("{\"textCost\":27}", settings[AiSettings.Credits].Value);
        Assert.True(settings[AiSettings.Rewards].IsDeleted);
        Assert.Equal("{}", settings[AiSettings.Rewards].Value);
        Assert.Equal(MonetizationDefaults.Read(SystemSettingKeys.PremiumSubscription), settings[SystemSettingKeys.PremiumSubscription].Value);
        Assert.Equal(MonetizationDefaults.Read(SystemSettingKeys.GrowthReferralProgramConfig), settings[SystemSettingKeys.GrowthReferralProgramConfig].Value);
    }
}
