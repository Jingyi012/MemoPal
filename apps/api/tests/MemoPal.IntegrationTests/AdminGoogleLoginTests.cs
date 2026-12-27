using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Common;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public class AdminGoogleLoginTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    public AdminGoogleLoginTests(CustomWebApplicationFactory factory) => _factory = factory;

    [Fact]
    public async Task Google_requires_existing_admin_and_password_keeps_working()
    {
        using var app = _factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
            services.AddSingleton<IGoogleTokenValidator>(new GoogleStub())));
        using var client = app.CreateClient();
        const string path = "/auth/google/admin";
        var body = new { googleIdToken = "test", deviceId = "browser" };
        var account = new { email = "portal@gmail.com", password = "password123", displayName = "Portal" };
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(path, body)).StatusCode);
        (await client.PostAsJsonAsync("/auth/register", account)).EnsureSuccessStatusCode();
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync(path, body)).StatusCode);
        using (var scope = app.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = await db.Users.SingleAsync(x => x.Email == account.email);
            user.Role = UserRoles.Admin;
            await db.SaveChangesAsync();
        }
        var response = await client.PostAsJsonAsync(path, body);
        response.EnsureSuccessStatusCode();
        var json = await response.Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization = new("Bearer", json.GetProperty("data").GetProperty("token").GetString());
        (await client.GetAsync("/admin/users")).EnsureSuccessStatusCode();
        client.DefaultRequestHeaders.Authorization = null;
        (await client.PostAsJsonAsync("/auth/login", account)).EnsureSuccessStatusCode();
    }

    private sealed class GoogleStub : IGoogleTokenValidator
    {
        public Task<ExternalAuthUserInfo> ValidateIdTokenAsync(string idToken, CancellationToken cancellationToken = default)
            => Task.FromResult(new ExternalAuthUserInfo("subject", "portal@gmail.com", null, null)
                { GoogleOwnsEmail = true });
    }
}
