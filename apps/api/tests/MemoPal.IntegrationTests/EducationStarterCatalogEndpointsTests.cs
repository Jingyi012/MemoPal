using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using MemoPal.Api.Security;
using MemoPal.Application.Common.Settings;
using MemoPal.Domain.Common;
using MemoPal.Infrastructure.Persistence;
using MemoPal.IntegrationTests.Fixtures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace MemoPal.IntegrationTests;

public sealed class EducationStarterCatalogEndpointsTests(StarterCatalogWebApplicationFactory factory)
    : IClassFixture<StarterCatalogWebApplicationFactory>
{
    [Theory]
    [InlineData("nature-trip")]
    [InlineData("home-zh")]
    [InlineData("market-ms")]
    public async Task New_courses_have_five_units_ten_lessons_and_playable_progress(string key)
    {
        using var client = factory.CreateClient();
        await RegisterAsync(client);
        var id = "system-v2-" + key;
        using var course = await DataAsync(await client.GetAsync($"/v1/education/public/courses/{id}"));
        var objectives = course.RootElement.GetProperty("objectives").EnumerateArray().ToArray();
        Assert.Equal(10, objectives.Length);
        var units = course.RootElement.GetProperty("units").EnumerateArray().ToArray();
        Assert.Equal(5, units.Length);
        Assert.All(units, unit => Assert.Equal(2, unit.GetProperty("objectiveIds").GetArrayLength()));
        Assert.All(objectives, lesson => Assert.Equal(4, lesson.GetProperty("studyItems").GetArrayLength()));
        using var progress = await DataAsync(await client.GetAsync($"/v1/education/guided/courses/{id}/progress"));
        Assert.NotNull(progress.RootElement.GetProperty("nextRecommendedAssessmentId").GetString());
    }

    [Fact]
    public async Task Starter_game_answers_record_first_attempt_and_complete_the_existing_guided_session()
    {
        using var client = factory.CreateClient();
        await RegisterAsync(client);
        const string courseId = "system-v2-everyday-english";
        using var outline = await DataAsync(await client.GetAsync($"/v1/education/guided/courses/{courseId}/progress"));
        var assessmentId = outline.RootElement.GetProperty("nextRecommendedAssessmentId").GetString()!;
        using var started = await DataAsync(await client.PostAsync($"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", null));
        var sessionId = started.RootElement.GetProperty("sessionId").GetString()!;
        var version = started.RootElement.GetProperty("version").GetInt32();
        var path = $"/v1/education/guided/sessions/{sessionId}/questions";
        var spellingId = $"{assessmentId}-q01";
        var wrong = new { requestId = "game-spell-first", expectedVersion = version, answer = new { type = "text", textValue = "APPEL" } };
        using var first = await DataAsync(await client.PostAsJsonAsync($"{path}/{spellingId}/check", wrong));
        Assert.False(first.RootElement.GetProperty("isCorrect").GetBoolean());
        using var replay = await DataAsync(await client.PostAsJsonAsync($"{path}/{spellingId}/check", wrong));
        Assert.True(replay.RootElement.GetProperty("replayed").GetBoolean());
        Assert.Equal(1, replay.RootElement.GetProperty("progress").GetProperty("attemptCount").GetInt32());
        version = replay.RootElement.GetProperty("sessionVersion").GetInt32();
        using var corrected = await DataAsync(await client.PostAsJsonAsync($"{path}/{spellingId}/check",
            new { requestId = "game-spell-retry", expectedVersion = version, answer = new { type = "text", textValue = "APPLE" } }));
        Assert.True(corrected.RootElement.GetProperty("isCorrect").GetBoolean());
        Assert.False(corrected.RootElement.GetProperty("progress").GetProperty("firstTryCorrect").GetBoolean());
        version = corrected.RootElement.GetProperty("sessionVersion").GetInt32();
        foreach (var (number, option) in new[] { (2, "Cat"), (3, "Book"), (4, "Flower"), (5, "Star"), (6, "Dog"), (7, "Chair"), (8, "Door"), (9, "Sun"), (10, "Water") })
        {
            using var answer = await DataAsync(await client.PostAsJsonAsync($"{path}/{assessmentId}-q{number:D2}/check",
                new { requestId = $"game-meaning-{number}", expectedVersion = version, answer = new { type = "text", textValue = option } }));
            Assert.True(answer.RootElement.GetProperty("isCorrect").GetBoolean());
            version = answer.RootElement.GetProperty("sessionVersion").GetInt32();
        }
        using var resumed = await DataAsync(await client.GetAsync($"/v1/education/guided/sessions/{sessionId}"));
        Assert.True(resumed.RootElement.GetProperty("isComplete").GetBoolean());
        Assert.Equal(2, resumed.RootElement.GetProperty("questions").EnumerateArray().Single(item =>
            item.GetProperty("question").GetProperty("id").GetString() == spellingId).GetProperty("progress").GetProperty("attemptCount").GetInt32());
    }

    [Fact]
    public async Task Campus_starter_can_be_learned_in_order_without_uploading_material()
    {
        using var client = factory.CreateClient();
        await RegisterAsync(client);
        const string courseId = "system-learn-campus-v1";
        using var detail = await DataAsync(await client.GetAsync($"/v1/education/public/courses/{courseId}"));
        Assert.Equal("early-primary", detail.RootElement.GetProperty("learningStage").GetString());
        Assert.Equal(3, detail.RootElement.GetProperty("units")[0].GetProperty("objectiveIds").GetArrayLength());
        Assert.Equal(9, detail.RootElement.GetProperty("objectives").EnumerateArray().Sum(x => x.GetProperty("studyItems").GetArrayLength()));
        object[][] answers = [
            [new { type = "single-choice", optionId = "A" }, new { type = "matching", matches = new[] {
                new { leftOptionId = "L1", matchTargetId = "R1" }, new { leftOptionId = "L2", matchTargetId = "R2" } } }, new { type = "text", textValue = "操场" }],
            [new { type = "single-choice", optionId = "B" }, new { type = "multiple-select", optionIds = new[] { "A", "C", "D" } }, new { type = "text", textValue = "小鸟" }],
            [new { type = "single-choice", optionId = "C" }, new { type = "ordering", orderedOptionIds = new[] { "A", "B", "C" } }, new { type = "text", textValue = "走" }],
            [new { type = "text", textValue = "门口" }, new { type = "text", textValue = "太阳" }, new { type = "text", textValue = "跳" }]
        ];
        var ids = new[] { "lesson1", "lesson2", "lesson3", "challenge" };
        for (var lessonIndex = 0; lessonIndex < ids.Length; lessonIndex++)
        {
            var assessmentId = $"{courseId}-{ids[lessonIndex]}";
            using var progress = await DataAsync(await client.GetAsync($"/v1/education/guided/courses/{courseId}/progress"));
            Assert.Equal(assessmentId, progress.RootElement.GetProperty("nextRecommendedAssessmentId").GetString());
            using var session = await DataAsync(await client.PostAsync($"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", null));
            var sessionId = session.RootElement.GetProperty("sessionId").GetString();
            var version = session.RootElement.GetProperty("version").GetInt32();
            var questions = session.RootElement.GetProperty("questions").EnumerateArray().ToArray();
            Assert.Equal(3, questions.Length);
            for (var index = 0; index < questions.Length; index++)
            {
                var questionId = questions[index].GetProperty("question").GetProperty("id").GetString();
                using var check = await DataAsync(await client.PostAsJsonAsync($"/v1/education/guided/sessions/{sessionId}/questions/{questionId}/check",
                    new { requestId = $"campus-{lessonIndex}-{index}", expectedVersion = version, answer = answers[lessonIndex][index] }));
                Assert.True(check.RootElement.GetProperty("isCorrect").GetBoolean());
                version = check.RootElement.GetProperty("sessionVersion").GetInt32();
            }
        }
        using var completed = await DataAsync(await client.GetAsync($"/v1/education/guided/courses/{courseId}/progress"));
        Assert.Equal(4, completed.RootElement.GetProperty("completedLessonCount").GetInt32());
        Assert.Equal(JsonValueKind.Null, completed.RootElement.GetProperty("nextRecommendedAssessmentId").ValueKind);
    }

    [Theory]
    [InlineData("daily", "chinese", "zh-Hans", "杯子", "洗手", "对不起", "text,text,text")]
    [InlineData("school-things", "english", "en", "eraser", "ruler", "an", "text,text,text")]
    [InlineData("actions", "english", "en", "walk", "draw", "can", "text,text,text")]
    public async Task New_starter_units_expose_teaching_and_grade_their_unaided_challenges(
        string suffix, string subject, string language, string answer1, string answer2, string answer3, string answerTypes)
    {
        using var client = factory.CreateClient();
        await RegisterAsync(client);
        var courseId = $"system-learn-{suffix}-v1";
        using var detail = await DataAsync(await client.GetAsync($"/v1/education/public/courses/{courseId}"));
        Assert.Equal(subject, detail.RootElement.GetProperty("subjectCode").GetString());
        Assert.Equal(language, detail.RootElement.GetProperty("languageCode").GetString());
        var studyItems = detail.RootElement.GetProperty("objectives").EnumerateArray()
            .SelectMany(x => x.GetProperty("studyItems").EnumerateArray()).ToArray();
        Assert.All(studyItems, item => Assert.False(item.TryGetProperty("mediaRef", out _)));
        var illustrations = studyItems.Where(item => item.GetProperty("illustrationCode").ValueKind == JsonValueKind.String)
            .Select(item => item.GetProperty("illustrationCode").GetString()).Order().ToArray();
        string[] expectedIllustrations = suffix switch {
            _ => []
        };
        Assert.Equal(expectedIllustrations.Order(), illustrations);
        Assert.True(detail.RootElement.GetProperty("isMemoPalStarter").GetBoolean());
        Assert.Equal(9, detail.RootElement.GetProperty("objectives").EnumerateArray().Sum(x => x.GetProperty("studyItems").GetArrayLength()));
        using var progress = await DataAsync(await client.GetAsync($"/v1/education/guided/courses/{courseId}/progress"));
        Assert.Equal($"{courseId}-lesson1", progress.RootElement.GetProperty("nextRecommendedAssessmentId").GetString());
        Assert.Equal(new[] { "lesson1", "lesson2", "lesson3", "challenge" }.Select(x => $"{courseId}-{x}"),
            progress.RootElement.GetProperty("lessons").EnumerateArray().Select(x => x.GetProperty("assessmentId").GetString()));
        using var session = await DataAsync(await client.PostAsync($"/v1/education/guided/courses/{courseId}/assessments/{courseId}-challenge/sessions", null));
        var sessionId = session.RootElement.GetProperty("sessionId").GetString();
        var version = session.RootElement.GetProperty("version").GetInt32();
        var questions = session.RootElement.GetProperty("questions").EnumerateArray().ToArray();
        var answers = new[] { answer1, answer2, answer3 };
        var types = answerTypes.Split(',');
        Assert.Equal(3, questions.Length);
        for (var index = 0; index < questions.Length; index++)
        {
            var question = questions[index].GetProperty("question");
            Assert.Equal("fill-blank", question.GetProperty("type").GetString());
            var answer = types[index] == "number"
                ? new MemoPal.Application.Features.Education.Attempts.DTOs.EducationAttemptAnswerInputDto("number", NumericValue: answers[index])
                : new MemoPal.Application.Features.Education.Attempts.DTOs.EducationAttemptAnswerInputDto("text", TextValue: answers[index]);
            using var check = await DataAsync(await client.PostAsJsonAsync($"/v1/education/guided/sessions/{sessionId}/questions/{question.GetProperty("id").GetString()}/check",
                new { requestId = $"unit-{suffix}-{index}", expectedVersion = version, answer }));
            Assert.True(check.RootElement.GetProperty("isCorrect").GetBoolean());
            version = check.RootElement.GetProperty("sessionVersion").GetInt32();
        }
    }

    [Fact]
    public async Task DefaultStarterCatalogIsReadyForAnOrdinaryUserWithoutClassOrMemoryData()
    {
        using var client = factory.CreateClient();
        var userId = await RegisterAsync(client);

        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Empty(await db.EducationMemberships.Where(item => item.UserId == userId).ToListAsync());
            Assert.Empty(await db.MemorySets.Where(item => item.UserId == userId).ToListAsync());
            Assert.Empty(await db.EducationAssignmentRecipients.Where(item => item.StudentUserId == userId).ToListAsync());
        }

        using var catalog = await DataAsync(await client.GetAsync("/v1/education/public/courses"));
        var english = catalog.RootElement.EnumerateArray().Single(course =>
            course.GetProperty("id").GetString() == "system-starter-english-requests-v1");
        Assert.True(english.GetProperty("isMemoPalStarter").GetBoolean());
        Assert.Equal("MemoPal", english.GetProperty("authorDisplayName").GetString());
        var courseId = english.GetProperty("id").GetString()!;

        using var detail = await DataAsync(await client.GetAsync($"/v1/education/public/courses/{courseId}"));
        var objective = detail.RootElement.GetProperty("objectives").EnumerateArray().Single();
        Assert.NotEmpty(objective.GetProperty("studyItems").EnumerateArray());
        Assert.All(objective.GetProperty("studyItems").EnumerateArray(), item =>
        {
            Assert.False(item.TryGetProperty("hint", out _));
            Assert.False(item.TryGetProperty("mediaRef", out _));
        });
        var assessmentId = detail.RootElement.GetProperty("assessments").EnumerateArray().Single().GetProperty("id").GetString()!;

        using var started = await DataAsync(await client.PostAsync(
            $"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", content: null));
        var sessionId = started.RootElement.GetProperty("sessionId").GetString()!;
        var version = started.RootElement.GetProperty("version").GetInt32();
        var questions = started.RootElement.GetProperty("questions").EnumerateArray()
            .Select(item => item.GetProperty("question").Clone()).ToArray();
        Assert.Equal(6, questions.Length);

        for (var index = 0; index < questions.Length; index++)
        {
            var questionId = questions[index].GetProperty("id").GetString()!;
            using var check = await DataAsync(await client.PostAsJsonAsync(
                $"/v1/education/guided/sessions/{sessionId}/questions/{questionId}/check",
                new { requestId = $"starter-{index}", expectedVersion = version, answer = EnglishAnswer(index) }));
            Assert.True(check.RootElement.GetProperty("isCorrect").GetBoolean());
            version = check.RootElement.GetProperty("sessionVersion").GetInt32();
        }

        using var resumed = await DataAsync(await client.PostAsync(
            $"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", content: null));
        Assert.Equal(sessionId, resumed.RootElement.GetProperty("sessionId").GetString());
        Assert.True(resumed.RootElement.GetProperty("isComplete").GetBoolean());
        Assert.All(resumed.RootElement.GetProperty("questions").EnumerateArray(), item =>
        {
            Assert.True(item.GetProperty("progress").GetProperty("solved").GetBoolean());
            Assert.Equal(1, item.GetProperty("progress").GetProperty("attemptCount").GetInt32());
        });
        using (var homeProgress = await DataAsync(await client.GetAsync("/v1/education/guided/courses/home-progress")))
            Assert.Equal(courseId, homeProgress.RootElement.GetProperty("courseId").GetString());

        using var catalogForNext = await DataAsync(await client.GetAsync("/v1/education/public/courses"));
        var mathCourseId = catalogForNext.RootElement.EnumerateArray()
            .Single(item => item.GetProperty("title").GetString() == "Math: Fractions of one whole")
            .GetProperty("id").GetString()!;
        using var mathDetail = await DataAsync(await client.GetAsync($"/v1/education/public/courses/{mathCourseId}"));
        var mathAssessmentId = mathDetail.RootElement.GetProperty("assessments").EnumerateArray().Single()
            .GetProperty("id").GetString()!;
        await DataAsync(await client.PostAsync(
            $"/v1/education/guided/courses/{mathCourseId}/assessments/{mathAssessmentId}/sessions", content: null));
        using (var homeProgress = await DataAsync(await client.GetAsync("/v1/education/guided/courses/home-progress")))
            Assert.Equal(mathCourseId, homeProgress.RootElement.GetProperty("courseId").GetString());
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var course = await db.EducationCourses.SingleAsync(item => item.Id == mathCourseId);
            course.SetModerationHidden(true, "starter progress fallback test", DateTime.UtcNow);
            await db.SaveChangesAsync();
        }
        using (var homeProgress = await DataAsync(await client.GetAsync("/v1/education/guided/courses/home-progress")))
            Assert.Equal(courseId, homeProgress.RootElement.GetProperty("courseId").GetString());
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Empty(await db.EducationMemberships.Where(item => item.UserId == userId).ToListAsync());
            Assert.Empty(await db.MemorySets.Where(item => item.UserId == userId).ToListAsync());
            Assert.Empty(await db.EducationAssignmentRecipients.Where(item => item.StudentUserId == userId).ToListAsync());
        }
    }

    [Fact]
    public async Task RestrictedLearnerDoesNotReceiveThePublicCatalog()
    {
        using var client = factory.CreateClient();
        var userId = await RegisterAsync(client);
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var user = await db.Users.SingleAsync(item => item.Id == userId);
            user.AccountMode = AccountMode.RestrictedLearner;
            await db.SaveChangesAsync();
        }

        var response = await client.GetAsync("/v1/education/public/courses");
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AdminCanManageDatabaseBackedStarterContentAndReseedingDoesNotOverwriteIt()
    {
        using var learner = factory.CreateClient();
        await RegisterAsync(learner);
        using var admin = factory.CreateClient();
        await RegisterAdminAsync(admin);

        using var listed = await DataAsync(await admin.GetAsync("/v1/education/courses"));
        var starter = listed.RootElement.EnumerateArray().Single(course =>
            course.GetProperty("id").GetString() == "system-starter-english-requests-v1");
        Assert.True(starter.GetProperty("isPlatformCourse").GetBoolean());
        var courseId = starter.GetProperty("id").GetString()!;

        using var detail = await DataAsync(await learner.GetAsync($"/v1/education/public/courses/{courseId}"));
        var objective = detail.RootElement.GetProperty("objectives").EnumerateArray().Single();
        var objectiveId = objective.GetProperty("id").GetString()!;
        using var authorItems = await DataAsync(await admin.GetAsync(
            $"/v1/education/courses/{courseId}/objectives/{objectiveId}/study-items"));
        var item = authorItems.RootElement.EnumerateArray().First();
        var itemId = item.GetProperty("id").GetString()!;
        await DataAsync(await admin.PostAsync($"/v1/education/courses/{courseId}/objectives/{objectiveId}/study-items/{itemId}/retract",
            JsonContent.Create(new { })));
        var changedText = "Can I have some water, please? is a polite request for a drink.";
        await DataAsync(await admin.PutAsJsonAsync(
            $"/v1/education/courses/{courseId}/objectives/{objectiveId}/study-items/{itemId}",
            new { stableKey = item.GetProperty("stableKey").GetString(), position = item.GetProperty("position").GetInt32(),
                kind = item.GetProperty("kind").GetString(), primary = changedText, secondary = item.GetProperty("secondary").GetString(),
                phonetic = item.GetProperty("phonetic").GetString(), extra = item.GetProperty("extra").GetString(),
                hint = item.GetProperty("hint").GetString(), mediaRef = item.GetProperty("mediaRef").GetString(),
                languageCode = item.GetProperty("languageCode").GetString() }));
        await DataAsync(await admin.PostAsJsonAsync(
            $"/v1/education/courses/{courseId}/objectives/{objectiveId}/study-items/{itemId}/publish",
            new { notConfidentialExamContent = true }));
        await DataAsync(await admin.PutAsJsonAsync($"/v1/education/courses/{courseId}/title",
            new { title = "English: Polite requests and replies" }));

        using (var scope = factory.Services.CreateAsyncScope())
        {
            var seeder = scope.ServiceProvider.GetRequiredService<EducationStarterCatalogSeeder>();
            await seeder.SeedAsync();
        }

        using var refreshed = await DataAsync(await learner.GetAsync($"/v1/education/public/courses/{courseId}"));
        Assert.Equal("English: Polite requests and replies", refreshed.RootElement.GetProperty("title").GetString());
        Assert.Contains(refreshed.RootElement.GetProperty("objectives").EnumerateArray().Single()
            .GetProperty("studyItems").EnumerateArray(), row => row.GetProperty("primary").GetString() == changedText);
        using var ownCourses = await DataAsync(await learner.GetAsync("/v1/education/courses?isAdmin=true"));
        Assert.DoesNotContain(ownCourses.RootElement.EnumerateArray(), row => row.GetProperty("id").GetString() == courseId);
        Assert.Equal(HttpStatusCode.NotFound, (await learner.PutAsJsonAsync($"/v1/education/courses/{courseId}/title",
            new { title = "Spoofed title", isAdmin = true })).StatusCode);
    }

    [Fact]
    public async Task AdminCanCreateAnImmutableRevisionDraftWithFreshQuestionIds()
    {
        using var learner = factory.CreateClient();
        await RegisterAsync(learner);
        using var admin = factory.CreateClient();
        await RegisterAdminAsync(admin);

        const string sourceAssessmentId = "system-starter-english-requests-v1-lesson-v1";
        using var source = await DataAsync(await admin.GetAsync($"/v1/education/assessments/{sourceAssessmentId}"));
        var sourceVersion = source.RootElement.GetProperty("version").GetInt32();
        var sourceQuestionIds = source.RootElement.GetProperty("questions").EnumerateArray()
            .Select(question => question.GetProperty("id").GetString()).ToArray();
        using var created = await DataAsync(await admin.PostAsJsonAsync(
            $"/v1/education/assessments/{sourceAssessmentId}/revision-draft",
            new { expectedVersion = sourceVersion }));
        var revisionId = created.RootElement.GetProperty("id").GetString()!;
        Assert.NotEqual(sourceAssessmentId, revisionId);
        Assert.Equal("draft", created.RootElement.GetProperty("status").GetString());
        Assert.False(created.RootElement.GetProperty("isPublicPractice").GetBoolean());
        var revisedQuestions = created.RootElement.GetProperty("questions").EnumerateArray().ToArray();
        Assert.Equal(sourceQuestionIds.Length, revisedQuestions.Length);
        Assert.All(revisedQuestions, question => Assert.DoesNotContain(question.GetProperty("id").GetString(), sourceQuestionIds));
        Assert.Equal(source.RootElement.GetProperty("questions").EnumerateArray()
                .Select(question => question.GetProperty("objectiveId").GetString()).ToArray(),
            revisedQuestions.Select(question => question.GetProperty("objectiveId").GetString()).ToArray());

        using var unchanged = await DataAsync(await admin.GetAsync($"/v1/education/assessments/{sourceAssessmentId}"));
        Assert.Equal(sourceVersion, unchanged.RootElement.GetProperty("version").GetInt32());
        Assert.Equal(sourceQuestionIds, unchanged.RootElement.GetProperty("questions").EnumerateArray()
            .Select(question => question.GetProperty("id").GetString()).ToArray());
        var courseId = created.RootElement.GetProperty("courseId").GetString()!;
        using var learnerView = await DataAsync(await learner.GetAsync($"/v1/education/public/courses/{courseId}"));
        Assert.DoesNotContain(learnerView.RootElement.GetProperty("assessments").EnumerateArray(),
            assessment => assessment.GetProperty("id").GetString() == revisionId);

        using var blankDraft = await DataAsync(await admin.PostAsJsonAsync($"/v1/education/courses/{courseId}/assessments",
            new { title = "Unpublished draft" }));
        var draftId = blankDraft.RootElement.GetProperty("id").GetString()!;
        Assert.Equal(HttpStatusCode.Conflict, (await admin.PostAsJsonAsync(
            $"/v1/education/assessments/{draftId}/revision-draft", new { expectedVersion = 1 })).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await admin.PutAsJsonAsync(
            $"/v1/education/assessments/{draftId}/public-practice",
            new { isPublicPractice = true, notConfidentialExamContent = true })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await learner.PostAsJsonAsync(
            $"/v1/education/assessments/{sourceAssessmentId}/revision-draft",
            new { expectedVersion = sourceVersion, isAdmin = true })).StatusCode);
    }

    [Fact]
    public async Task HidingSelfPracticeRevokesGuidedReadsAndReenableResumesStoredProgress()
    {
        using var learner = factory.CreateClient();
        await RegisterAsync(learner);
        using var admin = factory.CreateClient();
        await RegisterAdminAsync(admin);
        const string courseId = "system-starter-english-requests-v1";
        const string assessmentId = "system-starter-english-requests-v1-lesson-v1";
        using var source = await DataAsync(await admin.GetAsync($"/v1/education/assessments/{assessmentId}"));
        var assessmentVersion = source.RootElement.GetProperty("version").GetInt32();
        Assert.True(source.RootElement.GetProperty("isPublicPractice").GetBoolean());
        Assert.Equal(HttpStatusCode.NotFound, (await learner.PutAsJsonAsync(
            $"/v1/education/assessments/{assessmentId}/public-practice",
            new { isPublicPractice = false, isAdmin = true })).StatusCode);

        using var started = await DataAsync(await learner.PostAsync(
            $"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", content: null));
        var sessionId = started.RootElement.GetProperty("sessionId").GetString()!;
        var firstQuestion = started.RootElement.GetProperty("questions").EnumerateArray().First().GetProperty("question");
        Assert.Equal("single-choice", firstQuestion.GetProperty("type").GetString());
        var questionId = firstQuestion.GetProperty("id").GetString()!;
        var optionId = firstQuestion.GetProperty("options").EnumerateArray().First().GetProperty("id").GetString()!;
        using var checkedAnswer = await DataAsync(await learner.PostAsJsonAsync(
            $"/v1/education/guided/sessions/{sessionId}/questions/{questionId}/check",
            new { requestId = "visibility-toggle-check", expectedVersion = started.RootElement.GetProperty("version").GetInt32(),
                answer = new { type = "single-choice", optionId } }));
        var checkedVersion = checkedAnswer.RootElement.GetProperty("sessionVersion").GetInt32();
        var formalAttemptCount = 0;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            formalAttemptCount = await db.EducationAssessmentAttempts.CountAsync(item => item.AssessmentId == assessmentId);
        }

        try
        {
            await DataAsync(await admin.PutAsJsonAsync($"/v1/education/assessments/{assessmentId}/public-practice",
                new { isPublicPractice = false }));
            Assert.Equal(HttpStatusCode.NotFound, (await learner.GetAsync($"/v1/education/public/courses/{courseId}")).StatusCode);
            using (var publicCatalog = await DataAsync(await learner.GetAsync("/v1/education/public/courses")))
                Assert.DoesNotContain(publicCatalog.RootElement.EnumerateArray(), course => course.GetProperty("id").GetString() == courseId);
            Assert.Equal(HttpStatusCode.NotFound, (await learner.GetAsync($"/v1/education/guided/sessions/{sessionId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await learner.PostAsJsonAsync(
                $"/v1/education/guided/sessions/{sessionId}/questions/{questionId}/check",
                new { requestId = "visibility-toggle-check", expectedVersion = started.RootElement.GetProperty("version").GetInt32(),
                    answer = new { type = "single-choice", optionId } })).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await learner.PostAsync(
                $"/v1/education/guided/courses/{courseId}/assessments/{assessmentId}/sessions", content: null)).StatusCode);

            Assert.Equal(HttpStatusCode.BadRequest, (await admin.PutAsJsonAsync(
                $"/v1/education/assessments/{assessmentId}/public-practice",
                new { isPublicPractice = true })).StatusCode);
            await DataAsync(await admin.PutAsJsonAsync($"/v1/education/assessments/{assessmentId}/public-practice",
                new { isPublicPractice = true, notConfidentialExamContent = true }));
            using var resumed = await DataAsync(await learner.GetAsync($"/v1/education/guided/sessions/{sessionId}"));
            Assert.Equal(checkedVersion, resumed.RootElement.GetProperty("version").GetInt32());
            Assert.Equal(1, resumed.RootElement.GetProperty("questions").EnumerateArray().Single(question =>
                question.GetProperty("question").GetProperty("id").GetString() == questionId)
                .GetProperty("progress").GetProperty("attemptCount").GetInt32());
            using var visibleAgain = await DataAsync(await learner.GetAsync($"/v1/education/public/courses/{courseId}"));
            Assert.Contains(visibleAgain.RootElement.GetProperty("assessments").EnumerateArray(),
                assessment => assessment.GetProperty("id").GetString() == assessmentId);
        }
        finally
        {
            using var current = await DataAsync(await admin.GetAsync($"/v1/education/assessments/{assessmentId}"));
            if (!current.RootElement.GetProperty("isPublicPractice").GetBoolean())
                await admin.PutAsJsonAsync($"/v1/education/assessments/{assessmentId}/public-practice",
                    new { isPublicPractice = true, notConfidentialExamContent = true });
        }

        using (var unchanged = await DataAsync(await admin.GetAsync($"/v1/education/assessments/{assessmentId}")))
        {
            Assert.Equal(assessmentVersion, unchanged.RootElement.GetProperty("version").GetInt32());
            Assert.Equal("published", unchanged.RootElement.GetProperty("status").GetString());
        }
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            Assert.Equal(formalAttemptCount, await db.EducationAssessmentAttempts.CountAsync(item => item.AssessmentId == assessmentId));
            var objectiveId = source.RootElement.GetProperty("questions").EnumerateArray().First()
                .GetProperty("objectiveId").GetString()!;
            var privateAssessment = new MemoPal.Domain.Entities.EducationAssessment
            {
                Id = Guid.NewGuid().ToString("D"), CourseId = courseId, UserId = "system", Title = "Manual response only"
            };
            privateAssessment.Questions.Add(new MemoPal.Domain.Entities.EducationQuestion
            {
                Id = Guid.NewGuid().ToString("D"), AssessmentId = privateAssessment.Id, ObjectiveId = objectiveId,
                Prompt = "Draw a plant.", Type = "photo-response", MaxScore = 1, Position = 0,
                OptionsJson = "[]", AnswerKeyJson = "{\"gradingRubric\":\"Show a plant drawing.\"}"
            });
            privateAssessment.Publish(DateTime.UtcNow);
            db.EducationAssessments.Add(privateAssessment);
            await db.SaveChangesAsync();
            var enableManualOnly = await admin.PutAsJsonAsync($"/v1/education/assessments/{privateAssessment.Id}/public-practice",
                new { isPublicPractice = true, notConfidentialExamContent = true });
            Assert.Equal(HttpStatusCode.BadRequest, enableManualOnly.StatusCode);
        }
    }

    private static object EnglishAnswer(int index) => index switch
    {
        0 => new { type = "single-choice", optionId = "A" },
        1 => new { type = "multiple-select", optionIds = new[] { "A", "B" } },
        2 => new { type = "ordering", orderedOptionIds = new[] { "p3", "p6", "p5", "p2", "p4", "p1" } },
        3 => new { type = "matching", matches = new[] {
            new { leftOptionId = "L1", matchTargetId = "R2" }, new { leftOptionId = "L2", matchTargetId = "R1" } } },
        4 => new { type = "true-false", booleanValue = true },
        5 => new { type = "text", textValue = "borrow" },
        _ => throw new ArgumentOutOfRangeException(nameof(index))
    };

    [Fact]
    public async Task Practice_pacing_is_admin_only_and_invalid_updates_preserve_the_previous_rules()
    {
        using var learner = factory.CreateClient();
        using var admin = factory.CreateClient();
        await RegisterAsync(learner);
        await RegisterAdminAsync(admin);

        const string path = "/system-settings/practice-rules";
        const string edit = "/admin/system-settings";
        var rules = PracticeRules.Default with { ListeningLimit = 2, SpeakingLimit = 1, IncludeMeaning = false, MatchingChoices = 2 };
        var payload = new { key = SystemSettingKeys.PracticeRules, value = JsonSerializer.Serialize(rules, JsonSerializerOptions.Web) };
        Assert.Equal(HttpStatusCode.Forbidden, (await learner.PostAsJsonAsync(edit, payload)).StatusCode);
        (await admin.PostAsJsonAsync(edit, payload)).EnsureSuccessStatusCode();

        foreach (var invalid in new[] { "{}", "null", "{", JsonSerializer.Serialize(rules with { MatchingChoices = 5 }), JsonSerializer.Serialize(rules with { ListeningChoices = 1 }) })
        {
            var rejected = await admin.PostAsJsonAsync(edit, new { payload.key, value = invalid });
            Assert.Equal(HttpStatusCode.BadRequest, rejected.StatusCode);
        }

        using var result = await DataAsync(await learner.GetAsync(path));
        Assert.Equal(rules, result.RootElement.Deserialize<PracticeRules>(JsonSerializerOptions.Web));
    }

    [Fact]
    public async Task Anonymous_trial_only_exposes_validated_levels()
    {
        using var guest = factory.CreateClient();
        using var admin = factory.CreateClient();
        await RegisterAdminAsync(admin);
        var level = new TrialLevel([new("cat", "猫", "kucing", "Pet"), new("fish", "鱼", "ikan", "Fins"),
            new("egg", "蛋", "telur", "Shell")], false, true, false, true, true);
        var rules = new TrialRules(level, level, level);
        Task<HttpResponseMessage> Save(TrialRules value) => admin.PostAsJsonAsync("/admin/system-settings",
            new { key = SystemSettingKeys.TrialRules, value = JsonSerializer.Serialize(value, JsonSerializerOptions.Web) });
        (await Save(rules)).EnsureSuccessStatusCode();
        var duplicate = level with { Words = [level.Words[0], level.Words[0], level.Words[1]] };
        Assert.Equal(HttpStatusCode.BadRequest, (await Save(rules with { Some = duplicate })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Save(rules with { Beginner = null! })).StatusCode);
        using var result = await DataAsync(await guest.GetAsync("/system-settings/trial-rules"));
        Assert.False(result.RootElement.GetProperty("beginner").GetProperty("speak").GetBoolean());
        Assert.Equal(3, result.RootElement.GetProperty("some").GetProperty("words").GetArrayLength());
        Assert.Equal(HttpStatusCode.Unauthorized, (await guest.GetAsync("/system-settings/all")).StatusCode);
    }

    private static async Task<string> RegisterAsync(HttpClient client)
    {
        using var envelope = await DataAsync(await client.PostAsJsonAsync("/auth/register", new
        {
            displayName = "Starter learner", email = $"starter-{Guid.NewGuid():N}@example.test",
            password = Guid.NewGuid().ToString("N") + "aA9!"
        }));
        var token = envelope.RootElement.GetProperty("token").GetString()!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return envelope.RootElement.GetProperty("user").GetProperty("id").GetString()!;
    }

    private async Task RegisterAdminAsync(HttpClient client)
    {
        const string password = "password123";
        var email = $"starter-admin-{Guid.NewGuid():N}@example.test";
        using var account = await DataAsync(await client.PostAsJsonAsync("/auth/register", new
        {
            displayName = "Starter catalog admin", email, password
        }));
        var userId = account.RootElement.GetProperty("user").GetProperty("id").GetString()!;
        await using (var scope = factory.Services.CreateAsyncScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Users.SingleAsync(user => user.Id == userId)).Role = UserRoles.Admin;
            await db.SaveChangesAsync();
        }
        using var login = await DataAsync(await client.PostAsJsonAsync("/auth/login", new { email, password }));
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer",
            login.RootElement.GetProperty("token").GetString());
    }

    private static async Task<JsonDocument> DataAsync(HttpResponseMessage response)
    {
        var envelope = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(response.IsSuccessStatusCode, envelope.GetProperty("message").GetString());
        Assert.True(envelope.GetProperty("success").GetBoolean());
        return JsonDocument.Parse(envelope.GetProperty("data").GetRawText());
    }
}
