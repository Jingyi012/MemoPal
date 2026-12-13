using MemoPal.IntegrationTests.Fixtures;

namespace MemoPal.IntegrationTests;

public sealed class SharedArtworkTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Theory]
    [InlineData("/assets/journey/words/book.webp", "image/webp")]
    [InlineData("/assets/journey/momo/hello.webp", "image/webp")]
    [InlineData("/assets/companions/avatars/memory-bear.png", "image/png")]
    [InlineData("/assets/palace-scenes/08-bedroom.png", "image/png")]
    public async Task Published_images_keep_their_existing_routes(string route, string mediaType)
    {
        using var client = factory.CreateClient();
        using var response = await client.GetAsync(route);
        response.EnsureSuccessStatusCode();
        Assert.Equal(mediaType, response.Content.Headers.ContentType?.MediaType);
        Assert.NotEmpty(await response.Content.ReadAsByteArrayAsync());
    }

    [Fact]
    public async Task Both_living_room_routes_serve_the_same_artwork()
    {
        using var client = factory.CreateClient();
        var room = await client.GetByteArrayAsync("/assets/palace-scenes/cozy-living-room.webp");
        Assert.NotEmpty(room);
        Assert.Equal(room, await client.GetByteArrayAsync("/assets/journey/memory-room.webp"));
    }
}
