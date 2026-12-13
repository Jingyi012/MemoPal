using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Application.Common.Settings;
using MemoPal.Application.Features.Auth.DTOs;
using MemoPal.Domain.Common;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public sealed class LoginMethodSettingsEndpointsTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task AdminSettingsUpdateSharedLoginMethodsAndBlockDisabledProviders()
    {
        using var publicClient = factory.CreateClient();
        using var adminClient = factory.CreateClient();
        var credentials = new { email = "login-methods-admin@example.test", password = "OnlyLocalAuth47!", displayName = "Auth policy fixture" };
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

        var facebookOnly = new LoginMethodsDto(EmailPassword: false, Google: false, Facebook: true);
        var setting = new { key = SystemSettingKeys.AuthLoginMethods, value = JsonSerializer.Serialize(facebookOnly, JsonSerializerOptions.Web) };
        Assert.Equal(HttpStatusCode.Unauthorized, (await publicClient.PostAsJsonAsync("/admin/system-settings", setting)).StatusCode);
        (await adminClient.PostAsJsonAsync("/admin/system-settings", setting)).EnsureSuccessStatusCode();
        Assert.Equal(facebookOnly, await GetLoginMethods(publicClient));
        Assert.Equal(HttpStatusCode.BadRequest, (await publicClient.PostAsJsonAsync("/auth/login", credentials)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await publicClient.PostAsJsonAsync("/auth/register", credentials)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await publicClient.PostAsJsonAsync("/auth/google", new { googleIdToken = "fixture" })).StatusCode);

        var emailAndGoogle = new LoginMethodsDto(EmailPassword: true, Google: true, Facebook: false);
        (await adminClient.PostAsJsonAsync("/admin/system-settings", new { setting.key, value = JsonSerializer.Serialize(emailAndGoogle, JsonSerializerOptions.Web) }))
            .EnsureSuccessStatusCode();
        Assert.Equal(emailAndGoogle, await GetLoginMethods(publicClient));
        (await publicClient.PostAsJsonAsync("/auth/login", credentials)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.BadRequest, (await publicClient.PostAsJsonAsync("/auth/facebook", new { facebookAccessToken = "fixture" })).StatusCode);
    }

    private static async Task<LoginMethodsDto?> GetLoginMethods(HttpClient client)
    {
        var response = await client.GetFromJsonAsync<JsonElement>("/auth/login-methods");
        return response.GetProperty("data").Deserialize<LoginMethodsDto>(JsonSerializerOptions.Web);
    }
}
