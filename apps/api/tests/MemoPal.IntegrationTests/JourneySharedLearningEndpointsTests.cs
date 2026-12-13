using System.Net;
using System.Net.Http.Json;
using MemoPal.Application.Common;
using MemoPal.Application.Features.MemorySets.DTOs;
using MemoPal.Application.Features.PalaceScenes.DTOs;
using MemoPal.Application.Features.PracticeAttempts.DTOs;
using MemoPal.Application.Features.PracticeAttempts.Queries;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Text.Json;

namespace MemoPal.IntegrationTests;

public sealed class JourneySharedLearningEndpointsTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task AccountClientsShareListsRoomsAndReviewScheduleWithoutDuplicatingWrites()
    {
        const string password = "Local-fixture-Journey-3";
        var email = $"shared-{Guid.NewGuid():N}@example.test";
        using var first = factory.CreateClient();
        using var second = factory.CreateClient();
        using var stranger = factory.CreateClient();
        await Authorize(first, "register", email, password, "device-one");
        await Authorize(second, "login", email, password, "device-two");
        await Authorize(stranger, "register", $"other-{Guid.NewGuid():N}@example.test", password, "other-device");
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Users.SingleAsync(user => user.Email == email)).IsPremium = true;
            await db.SaveChangesAsync();
        }

        var roomInput = new PalaceSceneUpsertRequest
        {
            ClientCreateId = "room-request", Name = "The shared room", ImageUrl = "/assets/journey/media/room-living.png", Status = "published",
            Loci = [new PalaceLocusInput { Name = "Window", Position = 1, XPercent = 72, YPercent = 32 }]
        };
        var room = await Data<PalaceSceneDto>(await first.PostAsJsonAsync("/v1/palace-scenes", roomInput));
        Assert.Equal(room.Id, (await Data<PalaceSceneDto>(await second.PostAsJsonAsync("/v1/palace-scenes", roomInput))).Id);
        Assert.Equal(room.Loci[0].Id, (await Data<PalaceSceneDto>(await second.GetAsync($"/v1/palace-scenes/{room.Id}"))).Loci[0].Id);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/v1/palace-scenes/{room.Id}")).StatusCode);

        var setInput = new MemorySetUpsertRequest
        {
            ClientCreateId = "set-request", Title = "Shared words", TechniqueKey = "palace",
            Items = [new MemoryItemInput { Position = 1, Prompt = "orchard", Answer = "fruit garden" }],
            TechniquePlan = new TechniquePlanInput { PalaceSceneId = room.Id }
        };
        var set = await Data<MemorySetDto>(await first.PostAsJsonAsync("/v1/memory-sets", setInput));
        var retriedSet = await Data<MemorySetDto>(await second.PostAsJsonAsync("/v1/memory-sets", setInput));
        Assert.Equal(set.Id, retriedSet.Id);
        Assert.Equal(set.Items[0].Id, retriedSet.Items[0].Id);
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/v1/memory-sets/{set.Id}")).StatusCode);

        setInput.ExpectedVersion = set.Version;
        setInput.Status = "ready";
        setInput.TechniquePlan.PalaceBindings = [new PalaceBindingInput { ItemPosition = 1, LocusId = room.Loci[0].Id, AssociationText = "The window looks onto a fruit garden." }];
        var updated = await Data<MemorySetDto>(await second.PutAsJsonAsync($"/v1/memory-sets/{set.Id}", setInput));
        Assert.Equal(set.Items[0].Id, updated.Items[0].Id);
        var listed = Assert.Single(await Data<MemorySetDto[]>(await first.GetAsync("/v1/memory-sets")));
        Assert.Equal(room.Loci[0].Id, Assert.Single(listed.TechniquePlan!.PalaceBindings).LocusId);

        var attempt = new PracticeAttemptBatchRequest { Attempts = [new PracticeAttemptInput
        {
            ClientAttemptId = "shared-recall", MemorySetId = set.Id, Responses = [new PracticeResponseInput { MemoryItemId = set.Items[0].Id, IsCorrect = true }]
        }] };
        var saved = Assert.Single(await Data<PracticeAttemptDto[]>(await second.PostAsJsonAsync("/v1/practice-attempts/batch", attempt)));
        var retry = Assert.Single(await Data<PracticeAttemptDto[]>(await first.PostAsJsonAsync("/v1/practice-attempts/batch", attempt)));
        Assert.Equal(saved.Id, retry.Id);
        Assert.Equal(saved.TotalXp, retry.TotalXp);
        var scheduled = Assert.Single(await Data<DueMemoryReviewDto[]>(await first.GetAsync("/v1/reviews/upcoming?days=30")));
        Assert.Equal(set.Items[0].Id, scheduled.MemoryItemId);
        Assert.True(scheduled.DueAt > saved.CompletedAt);
        var range = $"from={Uri.EscapeDataString(saved.CompletedAt.AddMinutes(-1).ToString("O"))}&until={Uri.EscapeDataString(saved.CompletedAt.AddMinutes(1).ToString("O"))}";
        var activity = Assert.Single(await Data<PracticeActivityDto[]>(await first.GetAsync("/v1/practice-attempts/activity?" + range)));
        Assert.Equal(saved.CompletedAt, activity.CompletedAt);
        Assert.Equal("practice", activity.Kind);
        Assert.Empty(await Data<PracticeActivityDto[]>(await stranger.GetAsync("/v1/practice-attempts/activity?" + range)));
        Assert.Equal(HttpStatusCode.BadRequest, (await first.GetAsync("/v1/practice-attempts/activity?from=2025-01-01&until=2025-03-01")).StatusCode);

        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.MemoryReviewSchedules.SingleAsync(item => item.Id == scheduled.Id)).DueAt = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
        }
        attempt.Attempts[0].ClientAttemptId = "shared-due-review";
        var review = Assert.Single(await Data<PracticeAttemptDto[]>(await second.PostAsJsonAsync("/v1/practice-attempts/batch", attempt)));
        var typedActivity = await Data<PracticeActivityDto[]>(await first.GetAsync(
            $"/v1/practice-attempts/activity?from={Uri.EscapeDataString(saved.CompletedAt.AddMinutes(-1).ToString("O"))}" +
            $"&until={Uri.EscapeDataString(review.CompletedAt.AddMinutes(1).ToString("O"))}&includeLessons=true"));
        Assert.Collection(typedActivity, item => Assert.Equal("practice", item.Kind), item => Assert.Equal("review", item.Kind));
    }

    private static async Task Authorize(HttpClient client, string action, string email, string password, string deviceId)
    {
        var data = await Data<JsonElement>(await client.PostAsJsonAsync($"/auth/{action}", new { email, password, deviceId, displayName = "Local test learner" }));
        client.DefaultRequestHeaders.Authorization = new("Bearer", data.GetProperty("token").GetString());
    }

    private static async Task<T> Data<T>(HttpResponseMessage response)
    {
        Assert.True(response.IsSuccessStatusCode, await response.Content.ReadAsStringAsync());
        return (await response.Content.ReadFromJsonAsync<ApiResponse<T>>())!.Data!;
    }
}
