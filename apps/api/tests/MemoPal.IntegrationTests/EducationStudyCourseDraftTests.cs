using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Domain.Common;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.IntegrationTests.Fixtures;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public sealed class EducationStudyCourseDraftTests(CustomWebApplicationFactory factory) : IClassFixture<CustomWebApplicationFactory>
{
    private const string Route = "/v1/education/course-drafts/from-study-list";

    [Fact]
    public async Task Lessons_in_one_unit_have_distinct_practice_and_stable_parent()
    {
        using var owner = factory.CreateClient();
        await Register(owner);
        async Task<string> Save(bool grouped)
        {
            var result = await Data(await owner.PostAsJsonAsync(Route, new {
                title = "Weekend", languageCode = "en", startLearning = true, ensureWordPractice = true,
                units = new[] {
                    new { title = "Park", continueUnit = false, entries = new[] { new { text = "tree", meaning = "树" } } },
                    new { title = "Picnic", continueUnit = grouped, entries = new[] { new { text = "bread", meaning = "面包" } } }
                }
            }));
            return result.GetProperty("courseId").GetString()!;
        }
        var id = await Save(true);
        Assert.NotEqual(id, await Save(false));
        var lessons = (await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"))).GetProperty("units");
        Assert.Equal(2, lessons.GetArrayLength());
        Assert.Equal("Picnic", lessons[1].GetProperty("title").GetString());
        Assert.Equal(lessons[0].GetProperty("parentUnitId").GetString(), lessons[1].GetProperty("parentUnitId").GetString());
        foreach (var key in new[] { "id", "objectiveId", "assessmentId" })
            Assert.NotEqual(lessons[0].GetProperty(key).GetString(), lessons[1].GetProperty(key).GetString());
    }

    [Fact]
    public async Task Mixed_language_items_use_their_own_prompts_and_remain_scoreable()
    {
        using var owner = factory.CreateClient(); await Register(owner);
        var saved = await Data(await owner.PostAsJsonAsync(Route, new { title = "Mixed", languageCode = "en", startLearning = true,
            entries = new[] { new { text = "apple", meaning = (string?)null }, new { text = "book", meaning = (string?)null } } }));
        var id = saved.GetProperty("courseId").GetString()!;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var item = await db.EducationObjectiveStudyItems.SingleAsync(x => x.Objective!.CourseId == id && x.Position == 2);
            item.Primary = "书"; item.Secondary = "book"; item.LanguageCode = "zh-Hans";
            await db.SaveChangesAsync();
        }
        Assert.Equal(1, (await Data(await owner.PostAsync($"/v1/education/my-courses/{id}/prepare-word-practice", null))).GetInt32());
        var course = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        var unit = course.GetProperty("units")[0];
        Assert.Equal(2, unit.GetProperty("wordQuestions").GetArrayLength());
        var assessment = unit.GetProperty("assessmentId").GetString();
        var session = await Data(await owner.PostAsync($"/v1/education/guided/courses/{id}/assessments/{assessment}/sessions", null));
        var sessionId = session.GetProperty("sessionId").GetString(); var version = session.GetProperty("version").GetInt32();
        foreach (var entry in session.GetProperty("questions").EnumerateArray())
        {
            var question = entry.GetProperty("question");
            var answer = question.GetProperty("prompt").GetString()!.StartsWith("根据提示", StringComparison.Ordinal) ? "书" : "apple";
            var result = await Data(await owner.PostAsJsonAsync($"/v1/education/guided/sessions/{sessionId}/questions/{question.GetProperty("id").GetString()}/check",
                new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = version, answer = new { type = "text", textValue = answer } }));
            Assert.True(result.GetProperty("isCorrect").GetBoolean()); version = result.GetProperty("sessionVersion").GetInt32();
        }
    }

    [Fact]
    public async Task Missing_course_language_can_be_set_by_owner_without_changing_existing_metadata()
    {
        using var owner = factory.CreateClient(); using var other = factory.CreateClient();
        await Register(owner); await Register(other);
        var saved = await Data(await owner.PostAsJsonAsync(Route, new { title = "Old course", languageCode = "en", startLearning = true,
            entries = new[] { new { text = "apple", meaning = (string?)null } } }));
        var id = saved.GetProperty("courseId").GetString()!;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var course = await db.EducationCourses.SingleAsync(x => x.Id == id);
            course.LanguageCode = null; course.SubjectCode = "science"; course.LearningStage = "general";
            (await db.EducationObjectiveStudyItems.SingleAsync(x => x.Objective!.CourseId == id)).LanguageCode = null;
            await db.SaveChangesAsync();
        }
        var path = $"/v1/education/my-courses/{id}/language";
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync(path, new { languageCode = "en" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync(path, new { languageCode = "invalid" })).StatusCode);
        Assert.True((await Data(await owner.PutAsJsonAsync(path, new { languageCode = "en" }))).GetBoolean());
        Assert.True((await Data(await owner.PutAsJsonAsync(path, new { languageCode = "en" }))).GetBoolean());
        Assert.Equal(HttpStatusCode.Conflict, (await owner.PutAsJsonAsync(path, new { languageCode = "ms" })).StatusCode);
        await using var verifyScope = factory.Services.CreateAsyncScope();
        var result = await verifyScope.ServiceProvider.GetRequiredService<AppDbContext>().EducationCourses.SingleAsync(x => x.Id == id);
        Assert.Equal("science", result.SubjectCode); Assert.Equal("general", result.LearningStage); Assert.Equal("en", result.LanguageCode);
    }

    [Fact]
    public async Task Missing_course_language_does_not_override_an_items_language()
    {
        using var owner = factory.CreateClient(); await Register(owner);
        var saved = await Data(await owner.PostAsJsonAsync(Route, new { title = "Old course", languageCode = "en", startLearning = true,
            entries = new[] { new { text = "apple", meaning = (string?)null } } }));
        var id = saved.GetProperty("courseId").GetString()!;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.EducationCourses.SingleAsync(x => x.Id == id)).LanguageCode = null;
            (await db.EducationObjectiveStudyItems.SingleAsync(x => x.Objective!.CourseId == id)).LanguageCode = "zh-Hans";
            await db.SaveChangesAsync();
        }
        var path = $"/v1/education/my-courses/{id}/language";
        Assert.True((await Data(await owner.PutAsJsonAsync(path, new { languageCode = "en" }))).GetBoolean());
        await using var verifyScope = factory.Services.CreateAsyncScope();
        Assert.Equal("zh-Hans", (await verifyScope.ServiceProvider.GetRequiredService<AppDbContext>().EducationObjectiveStudyItems.SingleAsync(x => x.Objective!.CourseId == id)).LanguageCode);
    }

    [Theory]
    [InlineData("LanguageItem")]
    [InlineData("VerbatimText")]
    [InlineData("ConceptUnderstanding")]
    public async Task Legacy_word_assessment_is_replaced_in_learning_flow_without_deleting_history(string kind)
    {
        using var owner = factory.CreateClient(); var ownerId = await Register(owner);
        var saved = await Data(await owner.PostAsJsonAsync(Route, new { title = "Words", languageCode = "en", startLearning = true,
            entries = new[] { new { text = "apple", meaning = (string?)null } } }));
        var id = saved.GetProperty("courseId").GetString()!;
        var before = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        var objectiveId = before.GetProperty("units")[0].GetProperty("objectiveId").GetString()!;
        string legacyId;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            if (kind != "LanguageItem")
            {
                var contentType = Enum.Parse<EducationMemoryContentType>(kind);
                (await db.EducationObjectives.SingleAsync(x => x.Id == objectiveId)).MemoryContentType = contentType;
                (await db.EducationObjectiveStudyItems.SingleAsync(x => x.ObjectiveId == objectiveId)).Kind = contentType;
            }
            var assessment = new EducationAssessment { CourseId = id, UserId = ownerId, Title = "Old practice" };
            assessment.Questions.Add(EducationQuestionSeedFactory.Create(new EducationQuestionRequest(null, "Is apple a fruit?", "true-false", null, 1, objectiveId, CorrectBooleanAnswer: true), assessment.Id, 1));
            assessment.Publish(DateTime.UtcNow); db.EducationAssessments.Add(assessment);
            db.EducationGuidedLearningSessions.Add(new EducationGuidedLearningSession { UserId = ownerId, CourseId = id, AssessmentId = assessment.Id,
                AssessmentVersion = assessment.Version, CompletedAtUtc = DateTime.UtcNow,
                Questions = [new EducationGuidedLearningQuestionProgress { QuestionId = assessment.Questions.Single().Id, Position = 0, AttemptCount = 1, Solved = true, LatestCorrect = true }] });
            await db.SaveChangesAsync(); legacyId = assessment.Id;
        }
        Assert.Equal(1, (await Data(await owner.PostAsync($"/v1/education/my-courses/{id}/prepare-word-practice", null))).GetInt32());
        var after = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        var unit = after.GetProperty("units")[0];
        Assert.NotEqual(legacyId, unit.GetProperty("assessmentId").GetString());
        Assert.Single(unit.GetProperty("wordQuestions").EnumerateArray());
        Assert.Equal(0, (await Data(await owner.PostAsync($"/v1/education/my-courses/{id}/prepare-word-practice", null))).GetInt32());
        await using var verifyScope = factory.Services.CreateAsyncScope();
        var verify = verifyScope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.True(await verify.EducationAssessments.AnyAsync(x => x.Id == legacyId && !x.IsDeleted));
        Assert.True((await verify.EducationGuidedLearningSessions.Include(x => x.Questions).SingleAsync(x => x.AssessmentId == legacyId)).Questions.Single().Solved);
    }

    [Theory]
    [InlineData("LanguageItem")]
    [InlineData("VocabularyPair")]
    public async Task Existing_word_list_preparation_is_owned_idempotent_and_preserves_content(string memoryContentType)
    {
        using var owner = factory.CreateClient(); using var stranger = factory.CreateClient();
        await Register(owner); await Register(stranger);
        var saved = await Data(await owner.PostAsJsonAsync(Route, new { title = "Legacy words", languageCode = "en", memoryContentType, startLearning = true,
            entries = new[] { new { text = "apple", meaning = (string?)null }, new { text = "pear", meaning = (string?)null } } }));
        var id = saved.GetProperty("courseId").GetString();
        var detail = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        var itemId = detail.GetProperty("units")[0].GetProperty("studyItems")[0].GetProperty("id").GetString();
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var item = await db.EducationObjectiveStudyItems.SingleAsync(item => item.Id == itemId);
            item.Secondary = "fruit";
            await db.SaveChangesAsync();
        }
        var path = $"/v1/education/my-courses/{id}/prepare-word-practice";
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.PostAsync(path, null)).StatusCode);
        Assert.Equal(1, (await Data(await owner.PostAsync(path, null))).GetInt32());
        Assert.Equal(0, (await Data(await owner.PostAsync(path, null))).GetInt32());
        detail = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        var unit = detail.GetProperty("units")[0];
        Assert.Equal(itemId, unit.GetProperty("studyItems")[0].GetProperty("id").GetString());
        Assert.Equal(2, unit.GetProperty("wordQuestions").GetArrayLength());
        var items = unit.GetProperty("studyItems").EnumerateArray().Select(item => new {
            id = item.GetProperty("id").GetString(), position = item.GetProperty("position").GetInt32(), contentVersion = item.GetProperty("contentVersion").GetInt32() }).ToArray();
        var cursor = new { objectiveId = unit.GetProperty("objectiveId").GetString(), readingPosition = 0, readingFinished = true, gameStep = (int?)1, gameVersion = 1, expectedVersion = 0, items };
        Assert.Equal(HttpStatusCode.OK, (await owner.PutAsJsonAsync($"/v1/education/my-courses/{id}/word-cursor", cursor)).StatusCode);
        var assessment = unit.GetProperty("assessmentId").GetString();
        var session = await Data(await owner.PostAsync($"/v1/education/guided/courses/{id}/assessments/{assessment}/sessions", null));
        Assert.Equal(2, session.GetProperty("questions").GetArrayLength());
        Assert.Contains(session.GetProperty("questions").EnumerateArray(), item => item.GetProperty("question").GetProperty("prompt").GetString() == "Listen and write the word.");
        var sessionId = session.GetProperty("sessionId").GetString();
        Assert.Equal(0, (await Data(await owner.PostAsync(path, null))).GetInt32());
        var resumed = await Data(await owner.PostAsync($"/v1/education/guided/courses/{id}/assessments/{assessment}/sessions", null));
        Assert.Equal(sessionId, resumed.GetProperty("sessionId").GetString());
        var version = resumed.GetProperty("version").GetInt32();
        foreach (var item in resumed.GetProperty("questions").EnumerateArray())
        {
            var question = item.GetProperty("question");
            var answer = question.GetProperty("prompt").GetString() == "Listen and write the word." ? "pear" : "apple";
            var checkedAnswer = await Data(await owner.PostAsJsonAsync($"/v1/education/guided/sessions/{sessionId}/questions/{question.GetProperty("id").GetString()}/check",
                new { requestId = Guid.NewGuid().ToString("N"), expectedVersion = version, answer = new { type = "text", textValue = answer } }));
            Assert.True(checkedAnswer.GetProperty("isCorrect").GetBoolean());
            version = checkedAnswer.GetProperty("sessionVersion").GetInt32();
        }
        var complete = await Data(await owner.GetAsync($"/v1/education/guided/sessions/{sessionId}"));
        Assert.True(complete.GetProperty("isComplete").GetBoolean());
    }

    [Fact]
    public async Task Word_practice_preparation_does_not_publish_drafts_or_replace_existing_assessments()
    {
        using var owner = factory.CreateClient(); await Register(owner);
        var entries = new[] { new { text = "apple", meaning = "fruit" } };
        var draft = await Data(await owner.PostAsJsonAsync(Route, new { title = "Draft words", languageCode = "en", entries }));
        var draftId = draft.GetProperty("courseId").GetString();
        Assert.Equal(0, (await Data(await owner.PostAsync($"/v1/education/my-courses/{draftId}/prepare-word-practice", null))).GetInt32());
        var draftDetail = await Data(await owner.GetAsync($"/v1/education/my-courses/{draftId}"));
        Assert.False(draftDetail.GetProperty("readyToLearn").GetBoolean());
        Assert.Equal(JsonValueKind.Null, draftDetail.GetProperty("units")[0].GetProperty("assessmentId").ValueKind);
        var ready = await Data(await owner.PostAsJsonAsync(Route, new { title = "Existing practice", languageCode = "en", startLearning = true, entries }));
        var readyId = ready.GetProperty("courseId").GetString();
        var before = await Data(await owner.GetAsync($"/v1/education/my-courses/{readyId}"));
        var assessment = before.GetProperty("units")[0].GetProperty("assessmentId").GetString();
        Assert.Equal(0, (await Data(await owner.PostAsync($"/v1/education/my-courses/{readyId}/prepare-word-practice", null))).GetInt32());
        var after = await Data(await owner.GetAsync($"/v1/education/my-courses/{readyId}"));
        Assert.Equal(assessment, after.GetProperty("units")[0].GetProperty("assessmentId").GetString());
    }

    [Fact]
    public async Task Generated_word_practice_reuses_matching_question_and_skips_words_without_meaning()
    {
        using var owner = factory.CreateClient();
        using var stranger = factory.CreateClient();
        var ownerId = await Register(owner); await Register(stranger);
        var input = new EducationCourseAiInput("Word practice", "en", "zh-Hans", "basic",
            [new("unit-a", "Words", [new("entry-a", "apple", "fruit"), new("entry-b", "pear", null)])]);
        var output = new EducationCourseAiOutput([], [new("unit-a", "entry-a", "Write the word for this clue: fruit", "fill-blank", [], 0, "apple", null)]);
        var generationId = Guid.NewGuid().ToString("N");
        var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.AiGenerations.Add(new AiGeneration { Id = generationId, UserId = ownerId, RequestId = Guid.NewGuid().ToString("N"),
                RequestHash = "fingerprint", Kind = "education-course-text", Status = "completed", InputJson = JsonSerializer.Serialize(new { Input = input, InputHash = "hash" }, json),
                ResultJson = JsonSerializer.Serialize(new StudyCourseGenerationResult("", "completed", output, 1, "hash"), json), Charged = 1 });
            await db.SaveChangesAsync();
        }
        var request = new { title = "Word practice", languageCode = "en", meaningLanguageCode = "zh-Hans", difficulty = "basic",
            generationId, startLearning = true, ensureWordPractice = true, includedQuestionIndexes = new[] { 0 }, units = new[] {
                new { stableId = "unit-a", title = "Words", entries = new[] { new { stableId = "entry-a", text = "apple", meaning = "fruit" }, new { stableId = "entry-b", text = "pear", meaning = (string?)null } } } } };
        var saved = await Data(await owner.PostAsJsonAsync(Route, request));
        Assert.Equal(1, saved.GetProperty("practiceQuestionCount").GetInt32());
        var courseId = saved.GetProperty("courseId").GetString();
        var detail = await Data(await owner.GetAsync($"/v1/education/my-courses/{courseId}"));
        var unit = detail.GetProperty("units")[0];
        Assert.Equal(1, unit.GetProperty("wordQuestions").GetArrayLength());
        var assessmentId = unit.GetProperty("assessmentId").GetString();
        var path = $"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions";
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.PostAsync(path, null)).StatusCode);
        var session = await Data(await owner.PostAsync(path, null));
        Assert.Equal(1, session.GetProperty("questions").GetArrayLength());
        var repeated = await Data(await owner.PostAsJsonAsync(Route, request));
        Assert.Equal(courseId, repeated.GetProperty("courseId").GetString());
        Assert.True(repeated.GetProperty("alreadyExists").GetBoolean());
    }

    [Fact]
    public async Task Personal_word_question_links_require_an_unambiguous_matching_answer()
    {
        using var owner = factory.CreateClient();
        using var other = factory.CreateClient();
        await Register(owner); await Register(other);
        var saved = await Data(await owner.PostAsJsonAsync(Route, new { title = "Word question links", languageCode = "en", startLearning = true,
            entries = new[] { new { text = "apple", meaning = "fruit" }, new { text = "pear", meaning = "fruit" }, new { text = "star", meaning = "sky" } } }));
        var courseId = saved.GetProperty("courseId").GetString()!;
        var path = $"/v1/education/my-courses/{courseId}";
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(path)).StatusCode);
        var unit = (await Data(await owner.GetAsync(path))).GetProperty("units")[0];
        var items = unit.GetProperty("studyItems").EnumerateArray().ToArray();
        var links = unit.GetProperty("wordQuestions").EnumerateArray().ToArray();
        Assert.Equal(3, links.Length);
        Assert.Equal(3, links.Select(link => link.GetProperty("questionId").GetString()).Distinct().Count());
        Assert.All(links, link => Assert.Contains(items, item => item.GetProperty("id").GetString() == link.GetProperty("studyItemId").GetString()));
        var starId = items.Single(item => item.GetProperty("primary").GetString() == "star").GetProperty("id").GetString();
        var starQuestionId = links.Single(link => link.GetProperty("studyItemId").GetString() == starId).GetProperty("questionId").GetString();
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var question = await db.EducationQuestions.SingleAsync(item => item.Id == starQuestionId);
            question.AnswerKeyJson = question.AnswerKeyJson.Replace("star", "moon", StringComparison.Ordinal);
            await db.SaveChangesAsync();
        }
        var revisedLinks = (await Data(await owner.GetAsync(path))).GetProperty("units")[0].GetProperty("wordQuestions").EnumerateArray().ToArray();
        Assert.DoesNotContain(revisedLinks, link => link.GetProperty("studyItemId").GetString() == starId);
    }

    [Fact]
    public async Task Personal_word_cursor_is_owned_versioned_and_invalidated_by_content_changes()
    {
        using var owner = factory.CreateClient(); using var other = factory.CreateClient();
        await Register(owner); await Register(other);
        var created = await Data(await owner.PostAsJsonAsync(Route, new { title = "Resume words", languageCode = "en", startLearning = true,
            entries = new[] { new { text = "apple", meaning = (string?)null }, new { text = "pear", meaning = (string?)null } } }));
        var courseId = created.GetProperty("courseId").GetString()!;
        var detail = await Data(await owner.GetAsync($"/v1/education/my-courses/{courseId}"));
        var objectiveId = detail.GetProperty("units")[0].GetProperty("objectiveId").GetString()!;
        var itemId = detail.GetProperty("units")[0].GetProperty("studyItems")[0].GetProperty("id").GetString()!;
        var items = detail.GetProperty("units")[0].GetProperty("studyItems").EnumerateArray().Select(item => new {
            id = item.GetProperty("id").GetString(), position = item.GetProperty("position").GetInt32(),
            contentVersion = item.GetProperty("contentVersion").GetInt32() }).ToArray();
        var path = $"/v1/education/my-courses/{courseId}/word-cursor";
        Assert.Equal(JsonValueKind.Null, (await Data(await owner.GetAsync(path))).ValueKind);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(path)).StatusCode);
        var first = new { objectiveId, readingPosition = 1, readingFinished = false, gameStep = (int?)null, gameVersion = 1, expectedVersion = 0, items };
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync(path, first)).StatusCode);
        var saved = await Data(await owner.PutAsJsonAsync(path, first));
        Assert.Equal(1, saved.GetProperty("version").GetInt32());
        Assert.True(saved.GetProperty("contentCurrent").GetBoolean());
        Assert.Equal(1, (await Data(await owner.PutAsJsonAsync(path, first))).GetProperty("version").GetInt32());
        var advanced = new { objectiveId, readingPosition = 1, readingFinished = true, gameStep = (int?)3, gameVersion = 1, expectedVersion = 1, items };
        Assert.Equal(2, (await Data(await owner.PutAsJsonAsync(path, advanced))).GetProperty("version").GetInt32());
        var longLesson = new { objectiveId, readingPosition = 1, readingFinished = true, gameStep = (int?)110, gameVersion = 1, expectedVersion = 2, items };
        Assert.Equal(110, (await Data(await owner.PutAsJsonAsync(path, longLesson))).GetProperty("gameStep").GetInt32());
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync(path, new { objectiveId, readingPosition = 1, readingFinished = true, gameStep = (int?)201, gameVersion = 1, expectedVersion = 3, items })).StatusCode);
        var stale = new { objectiveId, readingPosition = 0, readingFinished = false, gameStep = (int?)null, gameVersion = 1, expectedVersion = 1, items };
        Assert.Equal(HttpStatusCode.Conflict, (await owner.PutAsJsonAsync(path, stale)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync(path, new { objectiveId, readingPosition = 99, readingFinished = false, gameStep = (int?)null, gameVersion = 1, expectedVersion = 2, items })).StatusCode);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var item = await db.EducationObjectiveStudyItems.SingleAsync(x => x.Id == itemId);
            item.ContentVersion++;
            await db.SaveChangesAsync();
        }
        var changed = await Data(await owner.GetAsync(path));
        Assert.False(changed.GetProperty("contentCurrent").GetBoolean());
        Assert.Equal(3, changed.GetProperty("version").GetInt32());
        Assert.Equal(HttpStatusCode.Conflict, (await owner.PutAsJsonAsync(path, new { objectiveId, readingPosition = 0, readingFinished = false, gameStep = (int?)null, gameVersion = 1, expectedVersion = 2, items })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await owner.DeleteAsync($"/v1/education/my-courses/{courseId}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync(path)).StatusCode);
    }

    [Fact]
    public async Task Word_list_remembers_owned_destination_until_folder_is_deleted()
    {
        using var owner = factory.CreateClient();
        using var other = factory.CreateClient();
        await Register(owner); await Register(other);
        var folder = await Data(await owner.PostAsJsonAsync("/v1/memory-folders", new { name = "Words", emoji = "📚" }));
        var folderId = folder.GetProperty("id").GetString()!;
        var input = new { title = "Folder words", languageCode = "en", startLearning = true, memoryFolderId = folderId,
            entries = new[] { new { text = "apple", meaning = "苹果" } } };
        Assert.Equal(HttpStatusCode.NotFound, (await other.PostAsJsonAsync(Route, input)).StatusCode);
        var saved = await Data(await owner.PostAsJsonAsync(Route, input));
        var courseId = saved.GetProperty("courseId").GetString()!;
        var retry = await Data(await owner.PostAsJsonAsync(Route, input));
        Assert.Equal(courseId, retry.GetProperty("courseId").GetString());
        var unfiled = await Data(await owner.PostAsJsonAsync(Route, new { title = input.title, languageCode = input.languageCode,
            startLearning = true, entries = input.entries }));
        Assert.NotEqual(courseId, unfiled.GetProperty("courseId").GetString());
        var detailUrl = $"/v1/education/my-courses/{courseId}";
        var detail = await Data(await owner.GetAsync(detailUrl));
        Assert.Equal(folderId, detail.GetProperty("memoryFolderId").GetString());
        var summaries = await Data(await owner.GetAsync("/v1/education/my-courses"));
        Assert.Equal(folderId, summaries.EnumerateArray().Single(item => item.GetProperty("id").GetString() == courseId).GetProperty("memoryFolderId").GetString());
        Assert.DoesNotContain((await Data(await other.GetAsync("/v1/education/my-courses"))).EnumerateArray(), item => item.GetProperty("id").GetString() == courseId);
        Assert.Equal(HttpStatusCode.NotFound, (await other.GetAsync(detailUrl)).StatusCode);
        var memory = await Data(await owner.PostAsJsonAsync("/v1/memory-sets", new {
            title = "Folder memory", goalType = "facts", techniqueKey = "number-peg", status = "draft", visibility = "private",
            memoryFolderId = detail.GetProperty("memoryFolderId").GetString(), items = Array.Empty<object>() }));
        Assert.Equal(folderId, memory.GetProperty("memoryFolderId").GetString());
        Assert.Equal(HttpStatusCode.OK, (await owner.DeleteAsync($"/v1/memory-folders/{folderId}")).StatusCode);
        detail = await Data(await owner.GetAsync(detailUrl));
        Assert.Equal(JsonValueKind.Null, detail.GetProperty("memoryFolderId").ValueKind);
        summaries = await Data(await owner.GetAsync("/v1/education/my-courses"));
        Assert.Equal(JsonValueKind.Null, summaries.EnumerateArray().Single(item => item.GetProperty("id").GetString() == courseId).GetProperty("memoryFolderId").ValueKind);
    }

    [Fact]
    public async Task Adopts_owned_preview_and_invalidates_questions_when_an_entry_meaning_changes()
    {
        using var owner = factory.CreateClient(); using var stranger = factory.CreateClient();
        var ownerId = await Register(owner); await Register(stranger);
        var input = new EducationCourseAiInput("Animals", "en", "zh-Hans", "basic",
            [new("unit-a", "Animals", [new("entry-a", "cat", null), new("entry-b", "dog", "狗")])]);
        const string hash = "input-hash";
        var output = new EducationCourseAiOutput([new("entry-a", "猫", false)],
            [new("unit-a", "entry-a", "What does cat mean?", "single-choice", ["猫", "狗"], 0, null, "Cat means 猫.")]);
        var generationId = Guid.NewGuid().ToString("N");
        var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            db.AiGenerations.Add(new AiGeneration { Id = generationId, UserId = ownerId, RequestId = Guid.NewGuid().ToString("N"),
                RequestHash = "fingerprint", Kind = "education-course-text", Status = "completed", InputJson = JsonSerializer.Serialize(new { Input = input, InputHash = hash }, json),
                ResultJson = JsonSerializer.Serialize(new StudyCourseGenerationResult("", "completed", output, 1, hash), json), Charged = 1 });
            await db.SaveChangesAsync();
        }
        var wrongOwner = await stranger.PostAsJsonAsync(Route, new { title = "Animals", languageCode = "en", meaningLanguageCode = "zh-Hans", difficulty = "basic",
            generationId, startLearning = true, units = new[] { new { stableId = "unit-a", title = "Animals", entries = new[] { new { stableId = "entry-a", text = "cat", meaning = "猫" }, new { stableId = "entry-b", text = "dog", meaning = "狗" } } } } });
        Assert.Equal(HttpStatusCode.NotFound, wrongOwner.StatusCode);
        var saved = await Data(await owner.PostAsJsonAsync(Route, new { title = "Animals", languageCode = "en", meaningLanguageCode = "zh-Hans", difficulty = "basic",
            generationId, startLearning = true, includedQuestionIndexes = new[] { 0 }, units = new[] { new { stableId = "unit-a", title = "Animals", entries = new[] { new { stableId = "entry-a", text = "cat", meaning = "猫" }, new { stableId = "entry-b", text = "dog", meaning = "puppy" } } } } }));
        Assert.Equal(2, saved.GetProperty("studyItemCount").GetInt32());
        Assert.Equal(0, saved.GetProperty("practiceQuestionCount").GetInt32());
        var detail = await Data(await owner.GetAsync($"/v1/education/my-courses/{saved.GetProperty("courseId").GetString()}"));
        Assert.Equal(2, detail.GetProperty("units")[0].GetProperty("studyItems").GetArrayLength());
        await using var verify = factory.Services.CreateAsyncScope();
        Assert.Equal(JsonValueKind.Null, detail.GetProperty("units")[0].GetProperty("assessmentId").ValueKind);
        Assert.False(await verify.ServiceProvider.GetRequiredService<AppDbContext>().EducationAssessments.AnyAsync(x => x.CourseId == saved.GetProperty("courseId").GetString()));
        var withWordPractice = await Data(await owner.PostAsJsonAsync(Route, new { title = "Animals", languageCode = "en", meaningLanguageCode = "zh-Hans", difficulty = "basic",
            generationId, startLearning = true, ensureWordPractice = true, includedQuestionIndexes = new[] { 0 }, units = new[] { new { stableId = "unit-a", title = "Animals", entries = new[] { new { stableId = "entry-a", text = "cat", meaning = "猫" }, new { stableId = "entry-b", text = "dog", meaning = "puppy" } } } } }));
        Assert.Equal(2, withWordPractice.GetProperty("practiceQuestionCount").GetInt32());
        var practiceId = withWordPractice.GetProperty("courseId").GetString();
        var practiceDetail = await Data(await owner.GetAsync($"/v1/education/my-courses/{practiceId}"));
        Assert.Equal(2, practiceDetail.GetProperty("units")[0].GetProperty("wordQuestions").GetArrayLength());
        Assert.NotEqual(saved.GetProperty("courseId").GetString(), practiceId);
        var mixed = await Data(await owner.PostAsJsonAsync(Route, new { title = "Animals", languageCode = "en", meaningLanguageCode = "zh-Hans", difficulty = "basic",
            generationId, startLearning = true, ensureWordPractice = true, includedQuestionIndexes = new[] { 0 }, units = new[] { new { stableId = "unit-a", title = "Animals", entries = new[] { new { stableId = "entry-a", text = "cat", meaning = "猫" }, new { stableId = "entry-b", text = "dog", meaning = "狗" } } } } }));
        var mixedId = mixed.GetProperty("courseId").GetString();
        var mixedDetail = await Data(await owner.GetAsync($"/v1/education/my-courses/{mixedId}"));
        var mixedUnit = mixedDetail.GetProperty("units")[0];
        var mixedSession = await Data(await owner.PostAsync($"/v1/education/guided/courses/{mixedId}/assessments/{mixedUnit.GetProperty("assessmentId").GetString()}/sessions", null));
        Assert.Contains(mixedSession.GetProperty("questions").EnumerateArray(), item => item.GetProperty("question").GetProperty("type").GetString() == "single-choice");
        Assert.True(mixedSession.GetProperty("questions").GetArrayLength() > mixedUnit.GetProperty("wordQuestions").GetArrayLength());
    }

    [Fact]
    public async Task Creates_private_reviewable_lessons_and_retries_without_overwriting_edits()
    {
        using var parent = factory.CreateClient();
        using var other = factory.CreateClient();
        var owner = await Register(parent);
        await Register(other);
        var input = new { title = "School words", languageCode = "en", entries = new[] {
            new { text = "school", meaning = "学校" }, new { text = "book", meaning = "书" },
            new { text = "pencil", meaning = "铅笔" }, new { text = "pen", meaning = "钢笔" },
            new { text = "bag", meaning = "书包" }, new { text = "ruler", meaning = "ruler (answer in clue)" },
            new { text = "eraser", meaning = (string?)null } } };
        var result = await Data(await parent.PostAsJsonAsync(Route, input));
        var id = result.GetProperty("courseId").GetString()!;
        Assert.Equal(7, result.GetProperty("studyItemCount").GetInt32());
        Assert.Equal(5, result.GetProperty("practiceQuestionCount").GetInt32());
        Assert.False(result.GetProperty("alreadyExists").GetBoolean());
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var course = await db.EducationCourses.Include(x => x.Objectives).ThenInclude(x => x.StudyItems)
                .Include(x => x.Assessments).ThenInclude(x => x.Questions).SingleAsync(x => x.Id == id);
            Assert.Equal(owner, course.UserId);
            Assert.False(course.IsPublic);
            Assert.Null(course.NotConfidentialExamContentConfirmedAtUtc);
            Assert.Single(course.Objectives);
            Assert.All(course.Objectives, objective => {
                Assert.Equal(EducationContentOrigin.Imported, objective.ContentOrigin);
                Assert.Equal(EducationContentReviewStatus.Unreviewed, objective.ReviewStatus);
                Assert.Equal(7, objective.StudyItems.Count);
                Assert.Equal(Enumerable.Range(1, 7), objective.StudyItems.OrderBy(x => x.Position).Select(x => x.Position));
                Assert.All(objective.StudyItems, item => Assert.Equal(EducationStudyItemStatus.Draft, item.Status));
            });
            var assessment = Assert.Single(course.Assessments);
            Assert.Equal(MemoPal.Domain.Entities.EducationAssessmentStatuses.Draft, assessment.Status);
            Assert.All(assessment.Questions, question => Assert.Equal("fill-blank", question.Type));
            Assert.Equal(1, await db.EducationCourseUnits.CountAsync(x => x.CourseId == id));
            course.Title = "Parent edited the course";
            await db.SaveChangesAsync();
        }
        var repeated = await Data(await parent.PostAsJsonAsync(Route, input));
        Assert.Equal(id, repeated.GetProperty("courseId").GetString());
        Assert.True(repeated.GetProperty("alreadyExists").GetBoolean());
        var otherResult = await Data(await other.PostAsJsonAsync(Route, input));
        Assert.NotEqual(id, otherResult.GetProperty("courseId").GetString());
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var course = await db.EducationCourses.SingleAsync(x => x.Id == id);
            Assert.Equal("Parent edited the course", course.Title);
            course.IsDeleted = true;
            await db.SaveChangesAsync();
        }
        Assert.Equal(HttpStatusCode.Conflict, (await parent.PostAsJsonAsync(Route, input)).StatusCode);
    }

    [Theory]
    [InlineData(1, 7)]
    [InlineData(3, 3)]
    [InlineData(10, 1)]
    public async Task Requested_group_size_creates_real_units_and_preserves_all_entries(int groupSize, int expectedUnits)
    {
        using var client = factory.CreateClient();
        await Register(client);
        var entries = Enumerable.Range(1, 7).Select(i => new { text = $"word-{i}", meaning = $"clue-{i}" }).ToArray();
        var input = new { title = "Grouped words", languageCode = "en", entries, groupSize };
        var created = await Data(await client.PostAsJsonAsync(Route, input));
        var courseId = created.GetProperty("courseId").GetString()!;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var units = await db.EducationCourseUnits.Where(x => x.CourseId == courseId).OrderBy(x => x.Position).ToListAsync();
            Assert.Equal(expectedUnits, units.Count);
            var objectives = await db.EducationObjectives.Where(x => x.CourseId == courseId).Include(x => x.StudyItems).ToListAsync();
            Assert.Equal(7, objectives.Sum(x => x.StudyItems.Count));
            foreach (var (unit, index) in units.Select((unit, index) => (unit, index)))
            {
                var objective = Assert.Single(objectives, x => x.UnitId == unit.Id);
                Assert.Equal(index, unit.Position);
                Assert.Equal(0, objective.UnitPosition);
                var items = objective.StudyItems.OrderBy(x => x.Position).ToArray();
                Assert.Equal(Enumerable.Range(1, items.Length), items.Select(x => x.Position));
                Assert.Equal(entries.Skip(index * groupSize).Take(groupSize).Select(x => x.text), items.Select(x => x.Primary));
                Assert.Equal(items.Length, await db.EducationQuestions.CountAsync(x => x.ObjectiveId == objective.Id));
            }
        }
        var retry = await Data(await client.PostAsJsonAsync(Route, input));
        Assert.Equal(courseId, retry.GetProperty("courseId").GetString());
        Assert.True(retry.GetProperty("alreadyExists").GetBoolean());
        var together = await Data(await client.PostAsJsonAsync(Route, new { input.title, input.languageCode, entries }));
        if (groupSize < entries.Length) Assert.NotEqual(courseId, together.GetProperty("courseId").GetString());
        else Assert.Equal(courseId, together.GetProperty("courseId").GetString());
    }

    [Fact]
    public async Task Named_units_preserve_titles_membership_order_and_retry_identity()
    {
        using var client = factory.CreateClient();
        await Register(client);
        var first = new { title = "Directions", entries = new[] { new { text = "North", meaning = "北" }, new { text = "South", meaning = "南" } } };
        var second = new { title = "Up and down", entries = new[] { new { text = "Up", meaning = "上" } } };
        var input = new { title = "Earth", languageCode = "en", units = new[] { first, second } };
        var created = await Data(await client.PostAsJsonAsync(Route, input));
        var courseId = created.GetProperty("courseId").GetString()!;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var units = await db.EducationCourseUnits.Where(x => x.CourseId == courseId).OrderBy(x => x.Position).ToListAsync();
            Assert.Equal(new[] { "Directions", "Up and down" }, units.Select(x => x.Title));
            var objectives = await db.EducationObjectives.Where(x => x.CourseId == courseId).Include(x => x.StudyItems).ToListAsync();
            Assert.Equal(new[] { "North", "South" }, Assert.Single(objectives, x => x.UnitId == units[0].Id).StudyItems.OrderBy(x => x.Position).Select(x => x.Primary));
            Assert.Equal("Up", Assert.Single(Assert.Single(objectives, x => x.UnitId == units[1].Id).StudyItems).Primary);
        }
        var retry = await Data(await client.PostAsJsonAsync(Route, input));
        Assert.Equal(courseId, retry.GetProperty("courseId").GetString());
        Assert.True(retry.GetProperty("alreadyExists").GetBoolean());
        var reordered = await Data(await client.PostAsJsonAsync(Route, new { input.title, input.languageCode, units = new[] { second, first } }));
        Assert.NotEqual(courseId, reordered.GetProperty("courseId").GetString());
        var renamed = await Data(await client.PostAsJsonAsync(Route, new { input.title, input.languageCode, units = new[] { new { title = "Renamed", first.entries }, second } }));
        Assert.NotEqual(courseId, renamed.GetProperty("courseId").GetString());
    }

    [Fact]
    public async Task Named_units_reject_empty_duplicate_oversized_and_ambiguous_content()
    {
        using var client = factory.CreateClient();
        var owner = await Register(client);
        var word = new { text = "book", meaning = "书" };
        object[] invalid = [
            new { title = "Words", languageCode = "en", units = Array.Empty<object>() },
            new { title = "Words", languageCode = "en", units = new[] { new { title = "Empty", entries = Array.Empty<object>() } } },
            new { title = "Words", languageCode = "en", units = new[] { new { title = " ", entries = new[] { word } } } },
            new { title = "Words", languageCode = "en", units = new[] { new { title = "Unit", entries = new[] { word, word } } } },
            new { title = "Words", languageCode = "en", units = new[] { new { title = "Unit", entries = Enumerable.Range(1, 51).Select(i => new { text = $"word-{i}", meaning = "clue" }).ToArray() } } },
            new { title = "Words", languageCode = "en", entries = new[] { word }, units = new[] { new { title = "Unit", entries = new[] { word } } } }
        ];
        foreach (var input in invalid) Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(Route, input)).StatusCode);
        await using var scope = factory.Services.CreateAsyncScope();
        Assert.False(await scope.ServiceProvider.GetRequiredService<AppDbContext>().EducationCourses.AnyAsync(x => x.UserId == owner));
    }

    [Fact]
    public async Task Rejects_invalid_entries_and_restricted_authors_without_creating_courses()
    {
        using var client = factory.CreateClient();
        var id = await Register(client);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(Route, new { title = "Words", languageCode = "en",
            entries = new[] { new { text = "book", meaning = "书" }, new { text = " BOOK ", meaning = "书" } } })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(Route, new { title = "Words", languageCode = "en", entries = Array.Empty<object>() })).StatusCode);
        foreach (var size in new[] { 0, -1, 51 })
            Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync(Route, new { title = "Words", languageCode = "en", groupSize = size,
                entries = new[] { new { text = "book", meaning = "书" } } })).StatusCode);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.False(await db.EducationCourses.AnyAsync(x => x.UserId == id));
            (await db.Users.SingleAsync(x => x.Id == id)).AccountMode = AccountMode.RestrictedLearner;
            await db.SaveChangesAsync();
        }
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsJsonAsync(Route, new { title = "Words", languageCode = "en", entries = new[] { new { text = "book", meaning = "书" } } })).StatusCode);
    }

    [Fact]
    public async Task Private_content_can_start_immediately_without_publication_and_only_owner_can_learn()
    {
        using var owner = factory.CreateClient(); using var stranger = factory.CreateClient();
        await Register(owner); await Register(stranger);
        var payload = new { title = "Private spelling", languageCode = "en", startLearning = true,
            units = new[] { new { title = "School", entries = new[] { new { text = "book", meaning = "书" } } } } };
        var result = await Data(await owner.PostAsJsonAsync(Route, payload));
        var id = result.GetProperty("courseId").GetString()!;
        Assert.True(result.GetProperty("readyToLearn").GetBoolean());
        var detail = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        var unit = detail.GetProperty("units")[0];
        Assert.True(detail.GetProperty("readyToLearn").GetBoolean());
        Assert.Equal("book", unit.GetProperty("studyItems")[0].GetProperty("primary").GetString());
        var assessmentId = unit.GetProperty("assessmentId").GetString()!;
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.GetAsync($"/v1/education/my-courses/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync($"/v1/education/public/courses/{id}")).StatusCode);
        var publicList = await Data(await stranger.GetAsync("/v1/education/public/courses"));
        Assert.DoesNotContain(publicList.EnumerateArray(), x => x.GetProperty("id").GetString() == id);
        var privateList = await Data(await owner.GetAsync("/v1/education/my-courses"));
        Assert.Contains(privateList.EnumerateArray(), x => x.GetProperty("id").GetString() == id);
        var path = $"/v1/education/guided/courses/{id}/assessments/{assessmentId}/sessions";
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.PostAsync(path, null)).StatusCode);
        var session = await Data(await owner.PostAsync(path, null));
        var sid = session.GetProperty("sessionId").GetString()!;
        Assert.True(session.GetProperty("isPersonalCourse").GetBoolean());
        Assert.True((await Data(await owner.GetAsync($"/v1/education/guided/sessions/{sid}"))).GetProperty("isPersonalCourse").GetBoolean());
        var qid = session.GetProperty("questions")[0].GetProperty("question").GetProperty("id").GetString()!;
        Assert.Equal(qid, unit.GetProperty("wordQuestions")[0].GetProperty("questionId").GetString());
        var checkPath = $"/v1/education/guided/sessions/{sid}/questions/{qid}/check";
        var wrong = new { requestId = "private-first", expectedVersion = 1, answer = new { type = "text", textValue = "boox" } };
        var first = await Data(await owner.PostAsJsonAsync(checkPath, wrong));
        Assert.False(first.GetProperty("isCorrect").GetBoolean());
        Assert.False(first.GetProperty("progress").GetProperty("firstTryCorrect").GetBoolean());
        var replay = await Data(await owner.PostAsJsonAsync(checkPath, wrong));
        Assert.True(replay.GetProperty("replayed").GetBoolean());
        var checkedAnswer = await Data(await owner.PostAsJsonAsync($"/v1/education/guided/sessions/{sid}/questions/{qid}/check",
            new { requestId = "private-once", expectedVersion = 2, answer = new { type = "text", textValue = "book" } }));
        Assert.True(checkedAnswer.GetProperty("isCorrect").GetBoolean());
        Assert.False(checkedAnswer.GetProperty("progress").GetProperty("firstTryCorrect").GetBoolean());
        Assert.True(checkedAnswer.GetProperty("isComplete").GetBoolean());
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var course = await db.EducationCourses.SingleAsync(x => x.Id == id);
        Assert.False(course.IsPublic); Assert.Null(course.PubliclyPublishedAt);
        Assert.False((await db.EducationAssessments.SingleAsync(x => x.Id == assessmentId)).IsPublicPractice);
        var retry = await Data(await owner.PostAsJsonAsync(Route, payload));
        Assert.Equal(id, retry.GetProperty("courseId").GetString());
    }

    [Fact]
    public async Task Saved_drafts_reopen_and_promote_in_place_without_becoming_public()
    {
        using var owner = factory.CreateClient(); await Register(owner);
        var units = new[] { new { title = "Words", entries = new[] { new { text = "hello", meaning = (string?)null } } } };
        var draft = await Data(await owner.PostAsJsonAsync(Route, new { title = "Personal", languageCode = "en", units }));
        var id = draft.GetProperty("courseId").GetString()!;
        Assert.False(draft.GetProperty("readyToLearn").GetBoolean());
        var detail = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        Assert.False(detail.GetProperty("readyToLearn").GetBoolean());
        var input = new { title = "Personal", languageCode = "en", units, sourceDraftId = id, startLearning = true };
        var ready = await Data(await owner.PostAsJsonAsync(Route, input));
        Assert.Equal(id, ready.GetProperty("courseId").GetString());
        Assert.True(ready.GetProperty("readyToLearn").GetBoolean());
        var retry = await Data(await owner.PostAsJsonAsync(Route, input));
        Assert.Equal(id, retry.GetProperty("courseId").GetString());
        var loaded = await Data(await owner.GetAsync($"/v1/education/my-courses/{id}"));
        Assert.True(loaded.GetProperty("readyToLearn").GetBoolean());
        Assert.Equal(JsonValueKind.Null, loaded.GetProperty("units")[0].GetProperty("assessmentId").ValueKind);
    }

    [Fact]
    public async Task Editing_a_draft_replaces_its_list_entry_but_preserves_ready_courses_and_ownership()
    {
        using var owner = factory.CreateClient(); using var stranger = factory.CreateClient();
        await Register(owner); await Register(stranger);
        var entries = new[] { new { text = "word", meaning = (string?)null } };
        var draft = await Data(await owner.PostAsJsonAsync(Route, new { title = "Draft", languageCode = "en", entries }));
        var id = draft.GetProperty("courseId").GetString()!;
        var editedInput = new { title = "Edited draft", languageCode = "en", entries, sourceDraftId = id };
        Assert.Equal(HttpStatusCode.NotFound, (await stranger.PostAsJsonAsync(Route, editedInput)).StatusCode);
        var edited = await Data(await owner.PostAsJsonAsync(Route, editedInput));
        var editedId = edited.GetProperty("courseId").GetString()!;
        var list = await Data(await owner.GetAsync("/v1/education/my-courses"));
        Assert.DoesNotContain(list.EnumerateArray(), x => x.GetProperty("id").GetString() == id);
        Assert.Contains(list.EnumerateArray(), x => x.GetProperty("id").GetString() == editedId);
        var retry = await Data(await owner.PostAsJsonAsync(Route, editedInput));
        Assert.Equal(editedId, retry.GetProperty("courseId").GetString());
        await Data(await owner.PostAsJsonAsync(Route, new { title = "Edited draft", languageCode = "en", entries, sourceDraftId = editedId, startLearning = true }));
        Assert.Equal(HttpStatusCode.Conflict, (await owner.PostAsJsonAsync(Route, new { title = "Replace ready", languageCode = "en", entries, sourceDraftId = editedId })).StatusCode);
    }

    [Fact]
    public async Task Owner_can_edit_name_and_cover_without_replacing_lessons_or_resetting_progress()
    {
        using var owner = factory.CreateClient();
        using var other = factory.CreateClient();
        await Register(owner);
        await Register(other);
        var created = await Data(await owner.PostAsJsonAsync(Route, new {
            title = "Before", languageCode = "en", startLearning = true, ensureWordPractice = true,
            entries = new[] { new { text = "book", meaning = "书" }, new { text = "water", meaning = "水" } }
        }));
        var id = created.GetProperty("courseId").GetString()!;
        var path = $"/v1/education/my-courses/{id}";
        var edit = $"/v1/education/courses/{id}";
        var unit = (await Data(await owner.GetAsync(path))).GetProperty("units")[0];
        var items = unit.GetProperty("studyItems").EnumerateArray().Select(item => new {
            id = item.GetProperty("id").GetString(), position = item.GetProperty("position").GetInt32(),
            contentVersion = item.GetProperty("contentVersion").GetInt32()
        }).ToArray();
        var cursor = new { objectiveId = unit.GetProperty("objectiveId").GetString(), readingPosition = 1,
            readingFinished = true, gameStep = 1, gameVersion = 1, expectedVersion = 0, items };
        await Data(await owner.PutAsJsonAsync($"{path}/word-cursor", cursor));

        var rename = new { title = "  Reading  " };
        var cover = new { coverImagePath = "/assets/journey/garden.webp" };
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync($"{edit}/title", rename)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await other.PutAsJsonAsync($"{edit}/cover", cover)).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await owner.PutAsJsonAsync($"{edit}/title", new { title = " " })).StatusCode);
        var renamed = await Data(await owner.PutAsJsonAsync($"{edit}/title", rename));
        Assert.Equal(id, renamed.GetProperty("id").GetString());
        Assert.True((await Data(await owner.PutAsJsonAsync($"{edit}/cover", cover))).GetBoolean());
        var updated = await Data(await owner.GetAsync(path));
        Assert.Equal("Reading", updated.GetProperty("title").GetString());
        Assert.Equal(cover.coverImagePath, updated.GetProperty("coverImagePath").GetString());
        Assert.Equal(unit.GetRawText(), updated.GetProperty("units")[0].GetRawText());
        var saved = await Data(await owner.GetAsync($"{path}/word-cursor"));
        Assert.Equal(1, saved.GetProperty("gameStep").GetInt32());
        Assert.True(saved.GetProperty("contentCurrent").GetBoolean());
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Owner_can_delete_private_content_idempotently_without_exposing_or_erasing_its_children(bool ready)
    {
        using var owner = factory.CreateClient(); using var other = factory.CreateClient();
        await Register(owner); await Register(other);
        var created = await Data(await owner.PostAsJsonAsync(Route, new {
            title = "Remove my spelling", languageCode = "en", startLearning = ready,
            entries = new[] { new { text = "book", meaning = "书" } }
        }));
        var id = created.GetProperty("courseId").GetString()!;
        var path = $"/v1/education/my-courses/{id}";
        var detail = await Data(await owner.GetAsync(path));
        var assessment = detail.GetProperty("units")[0].GetProperty("assessmentId").GetString();
        Assert.Equal(HttpStatusCode.NotFound, (await other.DeleteAsync(path)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await owner.GetAsync(path)).StatusCode);
        Assert.True((await Data(await owner.DeleteAsync(path))).GetBoolean());
        Assert.True((await Data(await owner.DeleteAsync(path))).GetBoolean());
        Assert.Equal(HttpStatusCode.NotFound, (await owner.GetAsync(path)).StatusCode);
        var list = await Data(await owner.GetAsync("/v1/education/my-courses"));
        Assert.DoesNotContain(list.EnumerateArray(), x => x.GetProperty("id").GetString() == id);
        if (assessment is not null)
            Assert.Equal(HttpStatusCode.NotFound, (await owner.PostAsync($"/v1/education/guided/courses/{id}/assessments/{assessment}/sessions", null)).StatusCode);
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.True((await db.EducationCourses.IgnoreQueryFilters().SingleAsync(x => x.Id == id)).IsDeleted);
        Assert.True(await db.EducationObjectives.AnyAsync(x => x.CourseId == id));
        Assert.True(await db.EducationQuestions.AnyAsync(x => x.Assessment!.CourseId == id));
    }

    [Fact]
    public async Task Personal_delete_does_not_remove_general_authored_courses_or_unknown_content()
    {
        using var owner = factory.CreateClient(); await Register(owner);
        var created = await Data(await owner.PostAsJsonAsync("/v1/education/courses", new { title = "Author workspace" }));
        var id = created.GetProperty("id").GetString()!;
        Assert.Equal(HttpStatusCode.NotFound, (await owner.DeleteAsync($"/v1/education/my-courses/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await owner.DeleteAsync("/v1/education/my-courses/import-missing")).StatusCode);
        await using var scope = factory.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        Assert.False((await db.EducationCourses.SingleAsync(x => x.Id == id)).IsDeleted);
    }

    private static async Task<string> Register(HttpClient client)
    {
        var data = await Data(await client.PostAsJsonAsync("/auth/register", new { displayName = "Parent", email = $"draft-{Guid.NewGuid():N}@example.com", password = "password123" }));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", data.GetProperty("token").GetString());
        return data.GetProperty("user").GetProperty("id").GetString()!;
    }
    private static async Task<JsonElement> Data(HttpResponseMessage response)
    {
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("data").Clone();
    }
}
