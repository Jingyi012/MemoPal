using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Api.Security;
using MemoPal.Application.Common.Interfaces;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace MemoPal.IntegrationTests;

public sealed class GuestStarterPalaceEndpointsTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task StarterRoomUsesTheExistingPalaceArtworkAndLociWithoutPublishingAJourneyCatalog()
    {
        using var client = factory.CreateClient();
        const string imagePath = "/assets/palace-scenes/cozy-living-room.webp";
        using var image = await client.GetAsync(imagePath);
        Assert.Equal(HttpStatusCode.OK, image.StatusCode);
        Assert.Equal("image/webp", image.Content.Headers.ContentType?.MediaType);

        var options = Options.Create(new AdminBootstrapOptions { SeedStarterContent = true });
        for (var run = 0; run < 2; run++)
        {
            using var scope = factory.Services.CreateScope();
            await new AdminBootstrapper(scope.ServiceProvider.GetRequiredService<IAppDbContext>(),
                scope.ServiceProvider.GetRequiredService<IPasswordHasher>(), options).SeedAsync();
        }

        using var registration = await client.PostAsJsonAsync("/auth/register", new
        {
            displayName = "Guest starter tester",
            email = $"starter-{Guid.NewGuid():N}@example.test",
            password = "test-password123"
        });
        registration.EnsureSuccessStatusCode();
        var credentials = await registration.Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            credentials.GetProperty("data").GetProperty("token").GetString());

        using var response = await client.GetAsync("/v1/palace-scenes/palace-guest-living-room");
        response.EnsureSuccessStatusCode();
        var payload = await response.Content.ReadFromJsonAsync<JsonElement>();
        var scene = payload.GetProperty("data");
        Assert.Equal(imagePath, scene.GetProperty("imageUrl").GetString());
        Assert.Equal(1, scene.GetProperty("unlockLevel").GetInt32());
        Assert.False(scene.GetProperty("isPremium").GetBoolean());
        var loci = scene.GetProperty("loci").EnumerateArray().ToArray();
        Assert.Equal(10, loci.Length);
        Assert.Equal(10, loci.Select(locus => locus.GetProperty("id").GetString()).Distinct().Count());
        AssertLocus(loci, "Armchair", 15m, 64m);
        AssertLocus(loci, "Bookshelf", 87m, 37m);
        AssertLocus(loci, "Window", 44m, 27m);
        AssertLocus(loci, "Plant", 79m, 79m);
        AssertLocus(loci, "Table", 48m, 77m);
        AssertLocus(loci, "Clock", 73m, 12m);
        AssertLocus(loci, "Cushion", 14m, 54m);
        AssertLocus(loci, "Rug", 37m, 93m);
        AssertLocus(loci, "Picture", 10m, 35m);
        AssertLocus(loci, "Wall shelf", 14m, 21m);
    }

    [Fact]
    public async Task StarterSeedRestoresASoftDeletedSystemPalaceScene()
    {
        var options = Options.Create(new AdminBootstrapOptions { SeedStarterContent = true });
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
            var bootstrapper = new AdminBootstrapper(db,
                scope.ServiceProvider.GetRequiredService<IPasswordHasher>(), options);
            await bootstrapper.SeedAsync();

            var scene = await db.PalaceScenes.IgnoreQueryFilters()
                .Include(item => item.Loci)
                .FirstAsync(item => item.Id == "palace-guest-living-room");
            scene.IsDeleted = true;
            var finalLocus = scene.Loci.Single(item => item.Position == 10);
            finalLocus.IsDeleted = true;
            await db.SaveChangesAsync();

            await bootstrapper.SeedAsync();
            Assert.False(scene.IsDeleted);

            var restoredScene = await db.PalaceScenes.Include(item => item.Loci)
                .SingleAsync(item => item.Id == "palace-guest-living-room");
            Assert.Equal(10, restoredScene.Loci.Count(item => !item.IsDeleted));
        }
    }

    [Fact]
    public async Task TenWordMemorySkillsSetSavesPrivatelyAndReloadsAllPalaceBindings()
    {
        using var client = factory.CreateClient();
        var options = Options.Create(new AdminBootstrapOptions { SeedStarterContent = true });
        using (var scope = factory.Services.CreateScope())
        {
            await new AdminBootstrapper(scope.ServiceProvider.GetRequiredService<IAppDbContext>(),
                scope.ServiceProvider.GetRequiredService<IPasswordHasher>(), options).SeedAsync();
        }

        using var registration = await client.PostAsJsonAsync("/auth/register", new
        {
            displayName = "Memory Skills tester",
            email = $"memory-skills-{Guid.NewGuid():N}@example.test",
            password = "test-password123"
        });
        registration.EnsureSuccessStatusCode();
        var credentials = await registration.Content.ReadFromJsonAsync<JsonElement>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            credentials.GetProperty("data").GetProperty("token").GetString());

        using var sceneResponse = await client.GetAsync("/v1/palace-scenes/palace-guest-living-room");
        sceneResponse.EnsureSuccessStatusCode();
        var scene = (await sceneResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        var loci = scene.GetProperty("loci").EnumerateArray().ToArray();
        var words = new[] { "Notice", "Picture", "Place", "Connect", "Imagine", "Explore", "Pause", "Recall", "Check", "Repeat" };
        using var folderResponse = await client.PostAsJsonAsync("/v1/memory-folders", new { name = "My word lists", emoji = "📚" });
        folderResponse.EnsureSuccessStatusCode();
        var folderId = (await folderResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("id").GetString();
        using var courseResponse = await client.PostAsJsonAsync("/v1/education/course-drafts/from-study-list", new {
            title = "Memory Skills", languageCode = "en", memoryFolderId = folderId, startLearning = true, groupSize = 10,
            entries = words.Select(word => new { text = word, meaning = $"Meaning of {word}" }).ToArray()
        });
        courseResponse.EnsureSuccessStatusCode();
        var courseId = (await courseResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("courseId").GetString();
        using var courseReloadResponse = await client.GetAsync($"/v1/education/my-courses/{courseId}");
        courseReloadResponse.EnsureSuccessStatusCode();
        var course = (await courseReloadResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        Assert.Equal(folderId, course.GetProperty("memoryFolderId").GetString());
        var studyItems = course.GetProperty("units")[0].GetProperty("studyItems").EnumerateArray().ToArray();
        Assert.Equal(words, studyItems.Select(item => item.GetProperty("primary").GetString()));
        var createId = Guid.NewGuid().ToString("N");
        var createRequest = new
        {
            clientCreateId = createId,
            title = "Memory Skills",
            goalType = "custom",
            techniqueKey = "palace",
            status = "ready",
            visibility = "private",
            memoryFolderId = course.GetProperty("memoryFolderId").GetString(),
            items = studyItems.Select((item, index) => new { position = index + 1, prompt = $"Recall locus {index + 1}", answer = item.GetProperty("primary").GetString(), hint = item.GetProperty("secondary").GetString() }),
            techniquePlan = new
            {
                schemaVersion = 1,
                palaceSceneId = scene.GetProperty("id").GetString(),
                palaceBindings = words.Select((word, index) => new
                {
                    itemPosition = index + 1,
                    locusId = loci[index].GetProperty("id").GetString(),
                    associationText = $"{loci[index].GetProperty("name").GetString()} shows {word}.",
                    isCustomScene = true
                }),
                pegBindings = Array.Empty<object>()
            }
        };
        using var createResponse = await client.PostAsJsonAsync("/v1/memory-sets", createRequest);
        Assert.Equal(HttpStatusCode.OK, createResponse.StatusCode);
        var created = (await createResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        Assert.Equal("private", created.GetProperty("visibility").GetString());
        Assert.Equal(folderId, created.GetProperty("memoryFolderId").GetString());
        var memorySetId = created.GetProperty("id").GetString();

        var summaries = await client.GetFromJsonAsync<JsonElement>("/v1/memory-sets/palace-room-summaries");
        var roomSummary = Assert.Single(summaries.GetProperty("data").EnumerateArray());
        Assert.Equal(1, roomSummary.GetProperty("memoryCount").GetInt32());
        Assert.Equal(10, roomSummary.GetProperty("wordCount").GetInt32());
        Assert.Equal(memorySetId, roomSummary.GetProperty("latestMemoryId").GetString());
        var readySummaries = await client.GetFromJsonAsync<JsonElement>("/v1/memory-sets/palace-room-summaries?includeDrafts=false");
        Assert.Equal(memorySetId, Assert.Single(readySummaries.GetProperty("data").EnumerateArray()).GetProperty("latestMemoryId").GetString());

        var sceneId = scene.GetProperty("id").GetString();
        var filtered = await client.GetFromJsonAsync<JsonElement>($"/v1/memory-sets?sceneId={sceneId}&excludeArchived=true&pageSize=1");
        Assert.Equal(1, filtered.GetProperty("pagination").GetProperty("totalCount").GetInt32());
        Assert.Equal(memorySetId, filtered.GetProperty("data")[0].GetProperty("id").GetString());
        var unmatched = await client.GetFromJsonAsync<JsonElement>("/v1/memory-sets?sceneId=nonexistent-room");
        Assert.Equal(0, unmatched.GetProperty("pagination").GetProperty("totalCount").GetInt32());

        using var otherClient = factory.CreateClient();
        using var otherRegistration = await otherClient.PostAsJsonAsync("/auth/register", new {
            displayName = "Other room tester", email = $"other-room-{Guid.NewGuid():N}@example.test", password = "test-password123"
        });
        otherRegistration.EnsureSuccessStatusCode();
        var otherToken = (await otherRegistration.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").GetProperty("token").GetString();
        otherClient.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", otherToken);
        var otherFiltered = await otherClient.GetFromJsonAsync<JsonElement>($"/v1/memory-sets?sceneId={sceneId}");
        Assert.Equal(0, otherFiltered.GetProperty("pagination").GetProperty("totalCount").GetInt32());
        var otherSummaries = await otherClient.GetFromJsonAsync<JsonElement>("/v1/memory-sets/palace-room-summaries");
        Assert.Empty(otherSummaries.GetProperty("data").EnumerateArray());

        using var createRetryResponse = await client.PostAsJsonAsync("/v1/memory-sets", createRequest);
        Assert.Equal(HttpStatusCode.OK, createRetryResponse.StatusCode);
        var retried = (await createRetryResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        Assert.Equal(memorySetId, retried.GetProperty("id").GetString());

        var itemIds = created.GetProperty("items").EnumerateArray()
            .Select(item => item.GetProperty("id").GetString()).ToArray();
        var attemptRequest = new
        {
            attempts = new[]
            {
                new
                {
                    clientAttemptId = Guid.NewGuid().ToString("N"),
                    memorySetId,
                    mode = "recall",
                    responses = itemIds.Take(5).Select(itemId => new { memoryItemId = itemId, isCorrect = true }).ToArray()
                }
            }
        };
        using var attemptResponse = await client.PostAsJsonAsync("/v1/practice-attempts/batch", attemptRequest);
        Assert.Equal(HttpStatusCode.OK, attemptResponse.StatusCode);
        var attempt = (await attemptResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data")[0];
        using var attemptRetryResponse = await client.PostAsJsonAsync("/v1/practice-attempts/batch", attemptRequest);
        Assert.Equal(HttpStatusCode.OK, attemptRetryResponse.StatusCode);
        var attemptRetry = (await attemptRetryResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data")[0];
        Assert.Equal(attempt.GetProperty("id").GetString(), attemptRetry.GetProperty("id").GetString());
        Assert.Equal(attempt.GetProperty("totalXp").GetInt32(), attemptRetry.GetProperty("totalXp").GetInt32());

        var progress = (await client.GetFromJsonAsync<JsonElement>($"/v1/reviews/memory-set/{memorySetId}/progress"))
            .GetProperty("data");
        Assert.Equal(1, progress.GetProperty("recallSessionsCompleted").GetInt32());
        var itemProgress = progress.GetProperty("items").EnumerateArray().ToArray();
        Assert.Equal(10, itemProgress.Length);
        Assert.All(itemProgress.Take(5), item => Assert.NotEqual(JsonValueKind.Null, item.GetProperty("dueAt").ValueKind));
        Assert.All(itemProgress.Skip(5), item => Assert.Equal(JsonValueKind.Null, item.GetProperty("dueAt").ValueKind));

        using var fullRecallResponse = await client.PostAsJsonAsync("/v1/practice-attempts/batch", new {
            attempts = new[] { new { clientAttemptId = Guid.NewGuid().ToString("N"), memorySetId, mode = "recall",
                responses = itemIds.Select(itemId => new { memoryItemId = itemId, isCorrect = true }).ToArray() } }
        });
        Assert.Equal(HttpStatusCode.OK, fullRecallResponse.StatusCode);
        var fullProgress = (await client.GetFromJsonAsync<JsonElement>($"/v1/reviews/memory-set/{memorySetId}/progress"))
            .GetProperty("data");
        Assert.Equal(2, fullProgress.GetProperty("recallSessionsCompleted").GetInt32());
        Assert.All(fullProgress.GetProperty("items").EnumerateArray(),
            item => Assert.NotEqual(JsonValueKind.Null, item.GetProperty("dueAt").ValueKind));

        var upcoming = await client.GetFromJsonAsync<JsonElement>("/v1/reviews/upcoming?days=30");
        Assert.All(upcoming.GetProperty("data").EnumerateArray(), review =>
            Assert.Equal(sceneId, review.GetProperty("palaceSceneId").GetString()));
        Assert.NotEmpty(upcoming.GetProperty("data").EnumerateArray());
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
            var schedule = await db.MemoryReviewSchedules.FirstAsync(item => item.MemorySetId == memorySetId);
            schedule.DueAt = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
        }
        var due = await client.GetFromJsonAsync<JsonElement>("/v1/reviews/due");
        var dueReview = Assert.Single(due.GetProperty("data").EnumerateArray());
        Assert.Equal(sceneId, dueReview.GetProperty("palaceSceneId").GetString());
        Assert.Equal(created.GetProperty("status").GetString(), dueReview.GetProperty("memorySetStatus").GetString());

        using var reloadResponse = await client.GetAsync($"/v1/memory-sets/{memorySetId}");
        Assert.Equal(HttpStatusCode.OK, reloadResponse.StatusCode);
        var reloaded = (await reloadResponse.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data");
        Assert.Equal(folderId, reloaded.GetProperty("memoryFolderId").GetString());
        Assert.Equal(words, reloaded.GetProperty("items").EnumerateArray()
            .Select(item => item.GetProperty("answer").GetString()).ToArray());
        var reloadedPlan = reloaded.GetProperty("techniquePlan");
        Assert.Equal(scene.GetProperty("id").GetString(), reloadedPlan.GetProperty("palaceSceneId").GetString());
        var bindings = reloadedPlan.GetProperty("palaceBindings").EnumerateArray().ToArray();
        Assert.Equal(10, bindings.Length);
        Assert.Equal(loci.Select(locus => locus.GetProperty("id").GetString()),
            bindings.Select(binding => binding.GetProperty("locusId").GetString()));

        using var archive = await client.PatchAsync($"/v1/memory-sets/{memorySetId}/archive", null);
        Assert.Equal(HttpStatusCode.OK, archive.StatusCode);
        var activeOnly = await client.GetFromJsonAsync<JsonElement>($"/v1/memory-sets?sceneId={sceneId}&excludeArchived=true");
        Assert.Equal(0, activeOnly.GetProperty("pagination").GetProperty("totalCount").GetInt32());
        var withArchived = await client.GetFromJsonAsync<JsonElement>($"/v1/memory-sets?sceneId={sceneId}");
        Assert.Equal(1, withArchived.GetProperty("pagination").GetProperty("totalCount").GetInt32());
    }

    private static void AssertLocus(JsonElement[] loci, string name, decimal x, decimal y)
    {
        var locus = Assert.Single(loci, item => item.GetProperty("name").GetString() == name);
        Assert.Equal(x, locus.GetProperty("xPercent").GetDecimal());
        Assert.Equal(y, locus.GetProperty("yPercent").GetDecimal());
    }
}
