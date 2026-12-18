using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Domain.Common;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public sealed class AchievementArtworkEndpointsTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task OnlyAdminsCanChangeBadgeArtworkAndLearnersSeeThePortableMediaKey()
    {
        using var learner = factory.CreateClient();
        using var admin = factory.CreateClient();
        const string catalog = "/admin/milestone-definitions";
        const string image = "/content/achievement/admin123_0123456789abcdef.png";
        var email = $"achievement-{Guid.NewGuid():N}@example.com";
        var password = Guid.NewGuid().ToString("N") + "Qa1!";
        var account = await learner.PostAsJsonAsync("/auth/register", new { displayName = "Badge tester", email, password });
        learner.DefaultRequestHeaders.Authorization = await Bearer(account);
        var badge = new { key = "challenge_" + Guid.NewGuid().ToString("N"), title = "Explorer", conditionType = "level",
            conditionValue = 9, imagePath = "https://example.test/files" + image };
        Assert.Equal(HttpStatusCode.Forbidden, (await learner.PostAsJsonAsync(catalog, badge)).StatusCode);
        email = $"achievement-admin-{Guid.NewGuid():N}@example.com";
        (await admin.PostAsJsonAsync("/auth/register", new { displayName = "Badge manager", email, password })).EnsureSuccessStatusCode();
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Users.SingleAsync(user => user.Email == email)).Role = UserRoles.Admin;
            await db.SaveChangesAsync();
        }
        admin.DefaultRequestHeaders.Authorization = await Bearer(await admin.PostAsJsonAsync("/auth/login", new { email, password }));
        var result = await admin.PostAsJsonAsync(catalog, badge);
        result.EnsureSuccessStatusCode();
        var id = (await result.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetString();
        var page = await admin.GetStringAsync(catalog + "?search=" + badge.key);
        Assert.Contains(image, page);
        Assert.Contains(image, await learner.GetStringAsync("/milestones"));
        Assert.Contains(image, await learner.GetStringAsync("/milestones/" + id));
        (await admin.PutAsJsonAsync(catalog + "/" + id, badge with { imagePath = "" })).EnsureSuccessStatusCode();
        Assert.DoesNotContain(image, await learner.GetStringAsync("/milestones/" + id));
    }

    private static async Task<AuthenticationHeaderValue> Bearer(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        var data = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        return new AuthenticationHeaderValue("Bearer", data.GetProperty("token").GetString());
    }
}
