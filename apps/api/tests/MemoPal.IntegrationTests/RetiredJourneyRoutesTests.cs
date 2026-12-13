using System.Net;
using MemoPal.IntegrationTests.Fixtures;

namespace MemoPal.IntegrationTests;

public sealed class RetiredJourneyRoutesTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task Legacy_journey_and_learning_settings_routes_are_not_registered()
    {
        using var client = factory.CreateClient();
        (HttpMethod Method, string Path)[] routes =
        [
            (HttpMethod.Get, "/v1/journey/catalog"),
            (HttpMethod.Get, "/v1/journey/progress"),
            (HttpMethod.Get, "/v1/journey/checkpoint"),
            (HttpMethod.Put, "/v1/journey/checkpoint"),
            (HttpMethod.Get, "/admin/journey/catalog"),
            (HttpMethod.Get, "/admin/journey/catalog/starter"),
            (HttpMethod.Put, "/admin/journey/catalog"),
            (HttpMethod.Get, "/users/learning-settings"),
            (HttpMethod.Patch, "/users/learning-settings"),
        ];

        foreach (var (method, path) in routes)
        {
            using var request = new HttpRequestMessage(method, path);
            using var response = await client.SendAsync(request);
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }
    }
}
