using MemoPal.Application.Common.Settings;
using MemoPal.Domain.Common;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;

namespace MemoPal.IntegrationTests;

public sealed class SpeechEndpointsTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task OnlyAdminsCanChangeDeviceSpeechRulesAndGuestsCanReadThem()
    {
        using var guest = factory.CreateClient();
        using var learner = factory.CreateClient();
        using var admin = factory.CreateClient();
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        async Task Register(HttpClient client, bool manager)
        {
            var account = new { displayName = "Voice test", email = $"voice-{Guid.NewGuid():N}@example.com", password = "password123" };
            var response = await client.PostAsJsonAsync("/auth/register", account);
            var user = await db.Users.SingleAsync(u => u.Email == account.email);
            if (manager)
            {
                user.Role = UserRoles.Admin;
                await db.SaveChangesAsync();
                response = await client.PostAsJsonAsync("/auth/login", account);
            }
            var token = (await Data(response)).GetProperty("token").GetString();
            client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

        }
        await Register(learner, false);
        await Register(admin, true);
        static async Task<JsonElement> Data(HttpResponseMessage response) =>
            (await response.EnsureSuccessStatusCode().Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        static Task<HttpResponseMessage> Save(HttpClient client, SpeechRules rules) =>
            client.PostAsJsonAsync("/admin/system-settings", new { key = "learning.speech", value = JsonSerializer.Serialize(rules, JsonSerializerOptions.Web) });

        const string path = "/system-settings/speech-rules";
        var defaults = await Data(await guest.GetAsync(path));
        Assert.True(defaults.GetProperty("acceptCloseAlternative").GetBoolean());
        var rules = new SpeechRules(["ja-JP"], false);
        Assert.Equal(HttpStatusCode.Forbidden, (await Save(learner, rules)).StatusCode);
        foreach (string[] invalid in new string[][] { [], ["unknown"], ["en-US", "en-US"] })
            Assert.Equal(HttpStatusCode.BadRequest, (await Save(admin, rules with { Languages = invalid })).StatusCode);
        (await Save(admin, rules)).EnsureSuccessStatusCode();
        var saved = await Data(await guest.GetAsync(path));
        Assert.False(saved.GetProperty("acceptCloseAlternative").GetBoolean());
        Assert.Equal("ja-JP", Assert.Single(saved.GetProperty("languages").EnumerateArray()).GetString());
    }
}
