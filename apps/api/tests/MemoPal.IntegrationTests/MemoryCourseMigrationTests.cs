using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Domain.Entities;
using MemoPal.Domain.Education;
using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public sealed class MemoryCourseMigrationTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    [Fact]
    public async Task Empty_memory_can_be_completed_and_imported_without_losing_its_room()
    {
        using var owner = factory.CreateClient(); using var other = factory.CreateClient();
        var ownerId = await Register(owner); await Register(other);
        string memoryId, sceneId; int version;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var scene = new PalaceScene { UserId = ownerId, Name = "Saved room" };
            var memory = new MemorySet { UserId = ownerId, Title = "Empty memory", TechniqueKey = MemoryTechniqueKeys.Palace,
                Status = MemorySetStatuses.Draft, TechniquePlan = new TechniquePlan { TechniqueKey = MemoryTechniqueKeys.Palace, PalaceSceneId = scene.Id, SchemaVersion = 1 } };
            db.PalaceScenes.Add(scene); db.MemorySets.Add(memory); await db.SaveChangesAsync();
            memoryId = memory.Id; sceneId = scene.Id; version = memory.Version;
        }
        var path = $"/v1/memory-sets/{memoryId}";
        var input = new { title = "Empty memory", goalType = "custom", techniqueKey = "palace", status = "draft", visibility = "private", expectedVersion = version,
            items = new[] { new { position = 1, prompt = "apple", answer = "apple" } },
            techniquePlan = new { schemaVersion = 1, palaceSceneId = sceneId, pegBindings = Array.Empty<object>(), palaceBindings = Array.Empty<object>() } };
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync(path, input)).StatusCode);
        var updated = await Data(await owner.PutAsJsonAsync(path, input));
        Assert.Equal(memoryId, updated.GetProperty("id").GetString());
        Assert.Equal(sceneId, updated.GetProperty("techniquePlan").GetProperty("palaceSceneId").GetString());
        Assert.Equal(HttpStatusCode.Conflict, (await owner.PutAsJsonAsync(path, input)).StatusCode);
        var imported = await Data(await owner.PostAsJsonAsync($"/v1/education/my-courses/from-memory/{memoryId}", new { languageCode = "en" }));
        var course = await Data(await owner.GetAsync($"/v1/education/my-courses/{imported.GetProperty("courseId").GetString()}"));
        Assert.Equal(sceneId, course.GetProperty("memorySources")[0].GetProperty("palaceSceneId").GetString());
    }
    [Fact]
    public async Task Reimport_recovers_deleted_course_without_losing_room_or_review()
    {
        using var owner = factory.CreateClient(); using var other = factory.CreateClient();
        var ownerId = await Register(owner); await Register(other);
        string memoryId, itemId, sceneId, locusId;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var scene = new PalaceScene { UserId = ownerId, Name = "Saved room" };
            var locus = new PalaceLocus { PalaceSceneId = scene.Id, Name = "Chair", Position = 1 };
            var memory = new MemorySet { UserId = ownerId, Title = "Saved words", TechniqueKey = MemoryTechniqueKeys.Palace };
            var item = new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple" };
            var plan = new TechniquePlan { MemorySetId = memory.Id, TechniqueKey = MemoryTechniqueKeys.Palace, PalaceSceneId = scene.Id };
            plan.PalaceBindings.Add(new PalaceBinding { TechniquePlanId = plan.Id, MemoryItemId = item.Id, LocusId = locus.Id, AssociationText = "apple on chair" });
            memory.Items.Add(item); memory.TechniquePlan = plan;
            db.PalaceScenes.Add(scene); db.PalaceLoci.Add(locus); db.MemorySets.Add(memory);
            db.MemoryReviewSchedules.Add(new MemoryReviewSchedule { UserId = ownerId, MemorySetId = memory.Id, MemoryItemId = item.Id,
                ReviewCount = 3, IntervalDays = 7, DueAt = new DateTime(2030, 1, 2, 0, 0, 0, DateTimeKind.Utc) });
            await db.SaveChangesAsync(); memoryId = memory.Id; itemId = item.Id; sceneId = scene.Id; locusId = locus.Id;
        }
        var path = $"/v1/education/my-courses/from-memory/{memoryId}";
        var oldId = (await Data(await owner.PostAsJsonAsync(path, new { languageCode = "en" }))).GetProperty("courseId").GetString();
        await Data(await owner.PostAsync($"/v1/education/my-courses/{oldId}/prepare-word-practice", null));
        var oldCourse = await Data(await owner.GetAsync($"/v1/education/my-courses/{oldId}"));
        var assessmentId = oldCourse.GetProperty("units")[0].GetProperty("assessmentId").GetString();
        var session = await Data(await owner.PostAsync($"/v1/education/guided/courses/{oldId}/assessments/{assessmentId}/sessions", null));
        var questionId = session.GetProperty("questions")[0].GetProperty("question").GetProperty("id").GetString();
        var check = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = session.GetProperty("version").GetInt32(), answer = new { type = "text", textValue = "apple" } };
        Assert.True((await Data(await owner.PostAsJsonAsync($"/v1/education/guided/sessions/{session.GetProperty("sessionId").GetString()}/questions/{questionId}/check", check))).GetProperty("isCorrect").GetBoolean());
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.EducationCourses.SingleAsync(x => x.Id == oldId)).IsDeleted = true;
            (await db.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId)).DueAt = new DateTime(2020, 1, 2, 0, 0, 0, DateTimeKind.Utc);
            await db.SaveChangesAsync();
        }
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync(path, new { languageCode = "en" })).StatusCode);
        var recovered = await Data(await owner.PostAsJsonAsync(path, new { languageCode = "en" }));
        var newId = recovered.GetProperty("courseId").GetString();
        Assert.NotEqual(oldId, newId);
        Assert.False(recovered.GetProperty("alreadyExists").GetBoolean());
        Assert.Equal(newId, (await Data(await owner.PostAsJsonAsync(path, new { languageCode = "en" }))).GetProperty("courseId").GetString());
        var course = await Data(await owner.GetAsync($"/v1/education/my-courses/{newId}"));
        var newAssessmentId = course.GetProperty("units")[0].GetProperty("assessmentId").GetString();
        Assert.False(string.IsNullOrEmpty(newAssessmentId));
        var newSession = await Data(await owner.PostAsync($"/v1/education/guided/courses/{newId}/assessments/{newAssessmentId}/sessions", null));
        Assert.True(newSession.GetProperty("questions")[0].GetProperty("progress").GetProperty("solved").GetBoolean());
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var recoveredSession = await db.EducationGuidedLearningSessions.Include(x => x.Questions).SingleAsync(x => x.CourseId == newId);
            db.EducationGuidedLearningSessions.Remove(recoveredSession);
            await db.SaveChangesAsync();
        }
        await Data(await owner.PostAsync($"/v1/education/my-courses/{newId}/prepare-word-practice", null));
        var backfilled = await Data(await owner.PostAsync($"/v1/education/guided/courses/{newId}/assessments/{newAssessmentId}/sessions", null));
        Assert.True(backfilled.GetProperty("questions")[0].GetProperty("progress").GetProperty("solved").GetBoolean());
        await Data(await owner.PostAsync($"/v1/education/my-courses/{newId}/prepare-word-practice", null));
        Assert.Equal(backfilled.GetProperty("sessionId").GetString(), (await Data(await owner.PostAsync($"/v1/education/guided/courses/{newId}/assessments/{newAssessmentId}/sessions", null))).GetProperty("sessionId").GetString());
        var source = course.GetProperty("memorySources")[0];
        Assert.Equal(sceneId, source.GetProperty("palaceSceneId").GetString());
        Assert.Equal(3, source.GetProperty("reviews")[0].GetProperty("reviewCount").GetInt32());
        Assert.Contains((await Data(await owner.GetAsync("/v1/reviews/due"))).EnumerateArray(), row =>
            row.GetProperty("memorySetId").GetString() == memoryId && row.GetProperty("courseId").GetString() == newId);
        await using var verifyScope = factory.Services.CreateAsyncScope();
        var verify = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(locusId, (await verify.PalaceBindings.SingleAsync(x => x.MemoryItemId == itemId)).LocusId);
        Assert.Equal("apple on chair", (await verify.PalaceBindings.SingleAsync(x => x.MemoryItemId == itemId)).AssociationText);
        Assert.Equal(7, (await verify.MemoryReviewSchedules.SingleAsync(x => x.MemoryItemId == itemId)).IntervalDays);
        Assert.True((await verify.EducationCourses.IgnoreQueryFilters().SingleAsync(x => x.Id == oldId)).IsDeleted);
    }

    [Fact]
    public async Task Public_course_room_is_private_to_learner_and_due_review_returns_to_public_lesson()
    {
        using var author = factory.CreateClient(); using var learner = factory.CreateClient(); using var other = factory.CreateClient();
        var authorId = await Register(author); var learnerId = await Register(learner); await Register(other);
        string courseId, objectiveId, assessmentId, studyId, memoryId, memoryItemId;
        int itemVersion;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var course = new EducationCourse { UserId = authorId, Title = "Public words", LanguageCode = "en" };
            course.SetPublic(true, DateTime.UtcNow);
            var unit = new EducationCourseUnit { CourseId = course.Id, Title = "Words", Position = 0 };
            var objective = new EducationObjective { CourseId = course.Id, UnitId = unit.Id, Title = "Words", MemoryContentType = EducationMemoryContentType.LanguageItem };
            var study = new EducationObjectiveStudyItem { ObjectiveId = objective.Id, Position = 1, StableKey = "word-1", Primary = "apple", Secondary = "fruit", Kind = EducationMemoryContentType.LanguageItem, LanguageCode = "en" };
            study.SetPublished(true, authorId, DateTime.UtcNow); objective.StudyItems.Add(study); course.Objectives.Add(objective);
            var assessment = new EducationAssessment { CourseId = course.Id, UserId = authorId, Title = "Words" };
            assessment.Questions.Add(EducationQuestionSeedFactory.Create(new EducationQuestionRequest(null, "Spell the word for this meaning: fruit", "fill-blank", "text", 1, objective.Id,
                AllowedTextAnswers: ["apple"], TrimTextAnswers: true, IgnoreCase: true), assessment.Id, 1));
            assessment.Questions.Add(EducationQuestionSeedFactory.Create(new EducationQuestionRequest(null, "Which word matches this meaning? fruit", "single-choice", null, 1, objective.Id,
                Options: [new("a", "apple"), new("b", "pear")], CorrectOptionId: "a"), assessment.Id, 2));
            assessment.Publish(DateTime.UtcNow, isPublicPractice: true); course.Assessments.Add(assessment);
            var scene = new PalaceScene { UserId = learnerId, Name = "Room" };
            var locus = new PalaceLocus { PalaceSceneId = scene.Id, Name = "Chair", Position = 1 };
            var memory = new MemorySet { UserId = learnerId, Title = "Public words", TechniqueKey = MemoryTechniqueKeys.Palace };
            var memoryItem = new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple" };
            var plan = new TechniquePlan { MemorySetId = memory.Id, TechniqueKey = MemoryTechniqueKeys.Palace, PalaceSceneId = scene.Id };
            plan.PalaceBindings.Add(new PalaceBinding { TechniquePlanId = plan.Id, MemoryItemId = memoryItem.Id, LocusId = locus.Id, AssociationText = "apple on chair" });
            memory.Items.Add(memoryItem); memory.TechniquePlan = plan;
            db.EducationCourses.Add(course); db.EducationCourseUnits.Add(unit); db.PalaceScenes.Add(scene); db.PalaceLoci.Add(locus); db.MemorySets.Add(memory);
            db.MemoryReviewSchedules.Add(new MemoryReviewSchedule { UserId = learnerId, MemorySetId = memory.Id, MemoryItemId = memoryItem.Id,
                ReviewCount = 2, IntervalDays = 3, DueAt = DateTime.UtcNow.AddDays(-1) });
            await db.SaveChangesAsync();
            courseId = course.Id; objectiveId = objective.Id; assessmentId = assessment.Id; studyId = study.Id;
            memoryId = memory.Id; memoryItemId = memoryItem.Id; itemVersion = study.ContentVersion;
        }
        var request = new { memorySetId = memoryId, objectiveId, assessmentId, items = new[] { new { studyItemId = studyId, memoryItemId, contentVersion = itemVersion } } };
        var path = $"/v1/education/my-courses/{courseId}/memory-rooms";
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync(path, request)).StatusCode);
        Assert.True((await Data(await learner.PostAsJsonAsync(path, request))).GetBoolean());
        var linkedMemory = await Data(await learner.GetAsync($"/v1/memory-sets/{memoryId}"));
        Assert.Equal(courseId, linkedMemory.GetProperty("courseLink").GetProperty("courseId").GetString());
        Assert.True(linkedMemory.GetProperty("courseLink").GetProperty("isPublic").GetBoolean());
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/v1/memory-sets/{memoryId}")).StatusCode);
        var learnerCourse = await Data(await learner.GetAsync($"/v1/education/public/courses/{courseId}"));
        Assert.Equal(memoryId, learnerCourse.GetProperty("memorySources")[0].GetProperty("memorySetId").GetString());
        Assert.Empty((await Data(await other.GetAsync($"/v1/education/public/courses/{courseId}"))).GetProperty("memorySources").EnumerateArray());
        var due = await Data(await learner.GetAsync("/v1/reviews/due"));
        var row = due.EnumerateArray().Single(x => x.GetProperty("memorySetId").GetString() == memoryId);
        Assert.True(row.GetProperty("courseIsPublic").GetBoolean());
        Assert.Equal(assessmentId, row.GetProperty("assessmentId").GetString());
        var session = await Data(await learner.PostAsync($"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", null));
        var check = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = session.GetProperty("version").GetInt32(), answer = new { type = "text", textValue = "apple" } };
        var sessionId = session.GetProperty("sessionId").GetString();
        var questions = session.GetProperty("questions").EnumerateArray().Select(x => x.GetProperty("question")).ToArray();
        var spellingId = questions.Single(x => x.GetProperty("type").GetString() == "fill-blank").GetProperty("id").GetString();
        var choiceId = questions.Single(x => x.GetProperty("type").GetString() == "single-choice").GetProperty("id").GetString();
        var preparePath = $"/v1/education/guided/sessions/{sessionId}/questions/{spellingId}/check";
        var prepare = new { requestId = Guid.NewGuid().ToString("N"), check.expectedVersion, check.answer, deferToRoomRecall = true };
        var prepared = await Data(await learner.PostAsJsonAsync(preparePath, prepare));
        Assert.True(prepared.GetProperty("isCorrect").GetBoolean());
        Assert.True((await Data(await learner.PostAsJsonAsync(preparePath, prepare))).GetProperty("replayed").GetBoolean());
        Assert.Contains((await Data(await learner.GetAsync("/v1/reviews/due"))).EnumerateArray(),
            entry => entry.GetProperty("memorySetId").GetString() == memoryId);
        check = new { check.requestId, expectedVersion = prepared.GetProperty("sessionVersion").GetInt32(), check.answer };
        var spelling = await Data(await learner.PostAsJsonAsync($"/v1/education/guided/sessions/{sessionId}/questions/{spellingId}/check", check));
        Assert.True(spelling.GetProperty("isCorrect").GetBoolean());
        await using (var dueScope = factory.Services.CreateAsyncScope())
        {
            var db = dueScope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId)).DueAt = DateTime.UtcNow.AddDays(-1);
            await db.SaveChangesAsync();
        }
        var choice = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = spelling.GetProperty("sessionVersion").GetInt32(), answer = new { type = "single-choice", optionId = "a" } };
        Assert.True((await Data(await learner.PostAsJsonAsync($"/v1/education/guided/sessions/{sessionId}/questions/{choiceId}/check", choice))).GetProperty("isCorrect").GetBoolean());
        await using var verifyScope = factory.Services.CreateAsyncScope();
        var verify = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(4, (await verify.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId)).ReviewCount);
    }

    [Fact]
    public async Task Course_room_link_checks_ownership_and_versions_and_creates_review_on_first_answer()
    {
        using var owner = factory.CreateClient(); using var other = factory.CreateClient();
        var ownerId = await Register(owner); await Register(other);
        var created = await Data(await owner.PostAsJsonAsync("/v1/education/course-drafts/from-study-list", new {
            title = "Room course", languageCode = "en", startLearning = true, ensureWordPractice = true,
            entries = new[] { new { text = "apple", meaning = "fruit" } }
        }));
        var courseId = created.GetProperty("courseId").GetString()!;
        var course = await Data(await owner.GetAsync($"/v1/education/my-courses/{courseId}"));
        var unit = course.GetProperty("units")[0];
        var objectiveId = unit.GetProperty("objectiveId").GetString()!;
        var study = unit.GetProperty("studyItems")[0];
        var studyId = study.GetProperty("id").GetString()!;
        var version = study.GetProperty("contentVersion").GetInt32();
        string memoryId, memoryItemId;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var scene = new PalaceScene { UserId = ownerId, Name = "Room" };
            var locus = new PalaceLocus { PalaceSceneId = scene.Id, Name = "Chair", Position = 1 };
            var memory = new MemorySet { UserId = ownerId, Title = "Room course", TechniqueKey = MemoryTechniqueKeys.Palace };
            var memoryItem = new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "Recall locus 1", Answer = "apple", Hint = "fruit" };
            var plan = new TechniquePlan { MemorySetId = memory.Id, TechniqueKey = MemoryTechniqueKeys.Palace, PalaceSceneId = scene.Id };
            plan.PalaceBindings.Add(new PalaceBinding { TechniquePlanId = plan.Id, MemoryItemId = memoryItem.Id, LocusId = locus.Id, AssociationText = "apple on chair" });
            memory.Items.Add(memoryItem); memory.TechniquePlan = plan;
            db.PalaceScenes.Add(scene); db.PalaceLoci.Add(locus); db.MemorySets.Add(memory);
            await db.SaveChangesAsync(); memoryId = memory.Id; memoryItemId = memoryItem.Id;
        }
        var path = $"/v1/education/my-courses/{courseId}/memory-rooms";
        var stale = new { memorySetId = memoryId, objectiveId, items = new[] { new { studyItemId = studyId, memoryItemId, contentVersion = version - 1 } } };
        var request = new { memorySetId = memoryId, objectiveId, items = new[] { new { studyItemId = studyId, memoryItemId, contentVersion = version } } };
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync(path, request)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await owner.PostAsJsonAsync(path, stale)).StatusCode);
        Assert.True((await Data(await owner.PostAsJsonAsync(path, request))).GetBoolean());
        Assert.True((await Data(await owner.PostAsJsonAsync(path, request))).GetBoolean());
        var linkedMemory = await Data(await owner.GetAsync($"/v1/memory-sets/{memoryId}"));
        Assert.Equal(courseId, linkedMemory.GetProperty("courseLink").GetProperty("courseId").GetString());
        Assert.False(linkedMemory.GetProperty("courseLink").GetProperty("isPublic").GetBoolean());
        string secondMemoryId;
        string secondItemId;
        await using (var secondScope = factory.Services.CreateAsyncScope())
        {
            var db = secondScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var scene = await db.PalaceScenes.SingleAsync(x => x.UserId == ownerId && x.Name == "Room");
            var locus = await db.PalaceLoci.SingleAsync(x => x.PalaceSceneId == scene.Id);
            var memory = new MemorySet { UserId = ownerId, Title = "Second room", TechniqueKey = MemoryTechniqueKeys.Palace };
            var item = new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "Recall locus 1", Answer = "apple", Hint = "fruit" };
            var plan = new TechniquePlan { MemorySetId = memory.Id, TechniqueKey = MemoryTechniqueKeys.Palace, PalaceSceneId = scene.Id };
            plan.PalaceBindings.Add(new PalaceBinding { TechniquePlanId = plan.Id, MemoryItemId = item.Id, LocusId = locus.Id, AssociationText = "apple on chair" });
            memory.Items.Add(item); memory.TechniquePlan = plan; db.MemorySets.Add(memory);
            await db.SaveChangesAsync(); secondMemoryId = memory.Id; secondItemId = item.Id;
        }
        var secondRequest = new { memorySetId = secondMemoryId, objectiveId, items = new[] { new { studyItemId = studyId, memoryItemId = secondItemId, contentVersion = version } } };
        Assert.True((await Data(await owner.PostAsJsonAsync(path, secondRequest))).GetBoolean());
        course = await Data(await owner.GetAsync($"/v1/education/my-courses/{courseId}"));
        Assert.Equal(2, course.GetProperty("memorySources").GetArrayLength());
        Assert.Contains(course.GetProperty("memorySources").EnumerateArray(), source => source.GetProperty("memorySetId").GetString() == memoryId);
        await Data(await owner.PostAsync($"/v1/education/my-courses/{courseId}/prepare-word-practice", null));
        course = await Data(await owner.GetAsync($"/v1/education/my-courses/{courseId}"));
        var assessmentId = course.GetProperty("units")[0].GetProperty("assessmentId").GetString();
        var session = await Data(await owner.PostAsync($"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", null));
        var sessionId = session.GetProperty("sessionId").GetString();
        var questionId = session.GetProperty("questions")[0].GetProperty("question").GetProperty("id").GetString();
        var check = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = session.GetProperty("version").GetInt32(), answer = new { type = "text", textValue = "apple" } };
        Assert.True((await Data(await owner.PostAsJsonAsync($"/v1/education/guided/sessions/{sessionId}/questions/{questionId}/check", check))).GetProperty("isCorrect").GetBoolean());
        await using var verifyScope = factory.Services.CreateAsyncScope();
        var verify = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();
        var schedule = await verify.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId);
        Assert.Equal(1, schedule.ReviewCount);
        Assert.Equal(memoryItemId, schedule.MemoryItemId);
        Assert.Equal(1, (await verify.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == secondMemoryId)).ReviewCount);
    }

    [Fact]
    public async Task Owner_can_import_once_without_moving_or_erasing_original_records()
    {
        using var owner = factory.CreateClient();
        using var other = factory.CreateClient();
        var ownerId = await Register(owner);
        await Register(other);
        string memoryId;
        string itemId;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var memory = new MemorySet { UserId = ownerId, Title = "Imported memory", TechniqueKey = MemoryTechniqueKeys.Palace };
            var item = new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple", Hint = "red" };
            memory.Items.Add(item);
            db.MemorySets.Add(memory);
            db.MemoryReviewSchedules.Add(new MemoryReviewSchedule { UserId = ownerId, MemorySetId = memory.Id, MemoryItemId = item.Id,
                ReviewCount = 2, IntervalDays = 3, DueAt = new DateTime(2020, 1, 1, 0, 0, 0, DateTimeKind.Utc) });
            await db.SaveChangesAsync();
            memoryId = memory.Id;
            itemId = item.Id;
        }
        var path = $"/v1/education/my-courses/from-memory/{memoryId}";
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync(path, new { languageCode = "en" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PostAsJsonAsync(path, new { languageCode = "invalid" })).StatusCode);
        var first = await Data(await owner.PostAsJsonAsync(path, new { languageCode = "en" }));
        var second = await Data(await owner.PostAsJsonAsync(path, new { languageCode = "en" }));
        var courseId = first.GetProperty("courseId").GetString();
        Assert.False(first.GetProperty("alreadyExists").GetBoolean());
        Assert.True(second.GetProperty("alreadyExists").GetBoolean());
        Assert.Equal(courseId, second.GetProperty("courseId").GetString());
        var course = await Data(await owner.GetAsync($"/v1/education/my-courses/{courseId}"));
        Assert.Equal("apple", course.GetProperty("units")[0].GetProperty("studyItems")[0].GetProperty("primary").GetString());
        var source = course.GetProperty("memorySources")[0];
        Assert.Equal(memoryId, source.GetProperty("memorySetId").GetString());
        Assert.Equal(course.GetProperty("units")[0].GetProperty("studyItems")[0].GetProperty("id").GetString(),
            source.GetProperty("reviews")[0].GetProperty("studyItemId").GetString());
        Assert.Equal(2, source.GetProperty("reviews")[0].GetProperty("reviewCount").GetInt32());
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync($"/v1/education/my-courses/{courseId}")).StatusCode);
        var due = await Data(await owner.GetAsync("/v1/reviews/due"));
        Assert.Contains(due.EnumerateArray(), row => row.GetProperty("memorySetId").GetString() == memoryId && row.GetProperty("courseId").GetString() == courseId);
        Assert.DoesNotContain((await Data(await other.GetAsync("/v1/reviews/due"))).EnumerateArray(), row => row.GetProperty("memorySetId").GetString() == memoryId);
        await Data(await owner.PostAsync($"/v1/education/my-courses/{courseId}/prepare-word-practice", null));
        course = await Data(await owner.GetAsync($"/v1/education/my-courses/{courseId}"));
        var assessmentId = course.GetProperty("units")[0].GetProperty("assessmentId").GetString();
        var session = await Data(await owner.PostAsync($"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", null));
        var sessionId = session.GetProperty("sessionId").GetString();
        var questionId = session.GetProperty("questions")[0].GetProperty("question").GetProperty("id").GetString();
        var checkPath = $"/v1/education/guided/sessions/{sessionId}/questions/{questionId}/check";
        var check = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = session.GetProperty("version").GetInt32(), answer = new { type = "text", textValue = "apple" } };
        var firstCheck = await Data(await owner.PostAsJsonAsync(checkPath, check));
        Assert.True(firstCheck.GetProperty("isCorrect").GetBoolean());
        Assert.True((await Data(await owner.PostAsJsonAsync(checkPath, check))).GetProperty("replayed").GetBoolean());
        await using (var dueScope = factory.Services.CreateAsyncScope())
        {
            var db = dueScope.ServiceProvider.GetRequiredService<AppDbContext>();
            var schedule = await db.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId);
            schedule.DueAt = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
        }
        var wrong = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = firstCheck.GetProperty("sessionVersion").GetInt32(), answer = new { type = "text", textValue = "wrong" } };
        var wrongResult = await Data(await owner.PostAsJsonAsync(checkPath, wrong));
        Assert.False(wrongResult.GetProperty("isCorrect").GetBoolean());
        var retry = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = wrongResult.GetProperty("sessionVersion").GetInt32(), answer = new { type = "text", textValue = "apple" } };
        var retryResult = await Data(await owner.PostAsJsonAsync(checkPath, retry));
        Assert.True(retryResult.GetProperty("isCorrect").GetBoolean());
        await using (var changedScope = factory.Services.CreateAsyncScope())
        {
            var db = changedScope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.MemoryItems.SingleAsync(x => x.Id == itemId)).Answer = "edited";
            (await db.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId)).DueAt = DateTime.UtcNow.AddMinutes(-1);
            await db.SaveChangesAsync();
        }
        var changed = new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = retryResult.GetProperty("sessionVersion").GetInt32(), answer = new { type = "text", textValue = "apple" } };
        Assert.True((await Data(await owner.PostAsJsonAsync(checkPath, changed))).GetProperty("isCorrect").GetBoolean());
        await using var verifyScope = factory.Services.CreateAsyncScope();
        var verify = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.Equal(itemId, (await verify.EducationObjectiveStudyItems.SingleAsync(x => x.Objective!.CourseId == courseId)).StableKey);
        Assert.Equal(memoryId, (await verify.MemoryCourseMigrations.SingleAsync(x => x.CourseId == courseId)).MemorySetId);
        Assert.Equal(itemId, (await verify.MemoryCourseItemLinks.SingleAsync(x => x.MemoryItemId == itemId)).MemoryItemId);
        Assert.Equal(3, (await verify.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId)).ReviewCount);
        Assert.Equal(0, (await verify.MemoryReviewSchedules.SingleAsync(x => x.MemorySetId == memoryId)).IntervalDays);
        Assert.Equal(2, await verify.PracticeAttempts.CountAsync(x => x.MemorySetId == memoryId));
        Assert.Equal("red", (await verify.MemoryItems.SingleAsync(x => x.Id == itemId)).Hint);
    }

    private static async Task<string> Register(HttpClient client)
    {
        var data = await Data(await client.PostAsJsonAsync("/auth/register", new { displayName = "Learner", email = $"migration-{Guid.NewGuid():N}@example.com", password = "password123" }));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", data.GetProperty("token").GetString());
        return data.GetProperty("user").GetProperty("id").GetString()!;
    }

    private static async Task<JsonElement> Data(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").Clone();
    }
}
