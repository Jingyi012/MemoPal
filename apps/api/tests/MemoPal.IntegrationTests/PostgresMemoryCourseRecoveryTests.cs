using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace MemoPal.IntegrationTests;

public sealed class PostgresMemoryCourseRecoveryTests
{
    private sealed class PostgresEducationFactAttribute : FactAttribute
    {
        public PostgresEducationFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("MEMOPAL_CREDIT_TEST_CONNECTION")))
                Skip = "PostgreSQL test connection is not configured.";
        }
    }

    [PostgresEducationFact]
    public async Task Reimport_repoints_item_links_atomically_on_postgres()
    {
        var connection = Environment.GetEnvironmentVariable("MEMOPAL_CREDIT_TEST_CONNECTION")!;
        var name = "memopal_recovery_" + Guid.NewGuid().ToString("N");
        await using var admin = new NpgsqlConnection(connection);
        await admin.OpenAsync();
        await using (var create = new NpgsqlCommand($"CREATE DATABASE \"{name}\"", admin))
            await create.ExecuteNonQueryAsync();
        try
        {
            var isolated = new NpgsqlConnectionStringBuilder(connection) { Database = name, Pooling = false };
            var options = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(isolated.ConnectionString).Options;
            await using var db = new AppDbContext(options);
            await db.Database.MigrateAsync();
            await VerifyRecoveryAsync(db);
        }
        finally
        {
            await using var drop = new NpgsqlCommand($"DROP DATABASE \"{name}\" WITH (FORCE)", admin);
            await drop.ExecuteNonQueryAsync();
        }
    }

    private static async Task VerifyRecoveryAsync(AppDbContext db)
    {
        await using var transaction = await db.Database.BeginTransactionAsync();
        var userId = Guid.NewGuid().ToString("D");
        db.Users.Add(new User { Id = userId, Email = $"{userId}@example.test", DisplayName = "Test", PasswordHash = "test" });
        var memory = new MemorySet { UserId = userId, Title = "Saved words", TechniqueKey = MemoryTechniqueKeys.Palace };
        var item = new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple" };
        memory.Items.Add(item); db.MemorySets.Add(memory);
        db.MemoryReviewSchedules.Add(new MemoryReviewSchedule { UserId = userId, MemorySetId = memory.Id,
            MemoryItemId = item.Id, ReviewCount = 3, IntervalDays = 7, DueAt = DateTime.UtcNow });
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        var handler = new ImportMemoryCourseHandler(db);
        var oldId = (await handler.Handle(new(userId, memory.Id, "en"), default)).Data!.CourseId;
        await new PreparePersonalWordPracticeHandler(db).Handle(new(userId, oldId), default);
        var oldAssessment = await db.EducationAssessments.Include(x => x.Questions).SingleAsync(x => x.CourseId == oldId);
        db.EducationGuidedLearningSessions.Add(new EducationGuidedLearningSession { UserId = userId, CourseId = oldId,
            AssessmentId = oldAssessment.Id, AssessmentVersion = oldAssessment.Version, CompletedAtUtc = DateTime.UtcNow,
            Questions = [new EducationGuidedLearningQuestionProgress { QuestionId = oldAssessment.Questions.Single().Id,
                Position = 0, AttemptCount = 1, FirstTryCorrect = true, Solved = true, LatestCorrect = true }] });
        await db.SaveChangesAsync();
        var oldStudy = await db.EducationObjectiveStudyItems.SingleAsync(x => x.Objective!.CourseId == oldId);
        await new SavePersonalWordCursorHandler(db).Handle(new(userId, oldId,
            new SavePersonalWordCursorRequest(oldStudy.ObjectiveId, 0, true, 2, 1, 0,
                [new PersonalWordCursorItemVersion(oldStudy.Id, oldStudy.Position, oldStudy.ContentVersion)])), default);
        (await db.EducationCourses.SingleAsync(x => x.Id == oldId)).IsDeleted = true;
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        var recovered = (await handler.Handle(new(userId, memory.Id, "en"), default)).Data!;
        Assert.NotEqual(oldId, recovered.CourseId);
        var recoveredSession = await db.EducationGuidedLearningSessions.Include(x => x.Questions).SingleAsync(x => x.CourseId == recovered.CourseId);
        Assert.True(Assert.Single(recoveredSession.Questions).Solved);
        Assert.NotNull(recoveredSession.CompletedAtUtc);
        db.EducationGuidedLearningSessions.Remove(recoveredSession);
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        await new PreparePersonalWordPracticeHandler(db).Handle(new(userId, recovered.CourseId), default);
        var restoredSession = await db.EducationGuidedLearningSessions.Include(x => x.Questions).SingleAsync(x => x.CourseId == recovered.CourseId && !x.IsDeleted);
        Assert.True(Assert.Single(restoredSession.Questions).Solved);
        var cursor = (await new GetPersonalWordCursorHandler(db).Handle(new(userId, recovered.CourseId), default)).Data;
        Assert.NotNull(cursor); Assert.True(cursor.ContentCurrent); Assert.True(cursor.ReadingFinished); Assert.Null(cursor.GameStep);
        var recoveredCursor = await db.PersonalWordLearningCursors.SingleAsync(x => x.CourseId == recovered.CourseId && !x.IsDeleted);
        db.PersonalWordLearningCursors.Remove(recoveredCursor); await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        await new PreparePersonalWordPracticeHandler(db).Handle(new(userId, recovered.CourseId), default);
        var restoredCursor = (await new GetPersonalWordCursorHandler(db).Handle(new(userId, recovered.CourseId), default)).Data;
        Assert.NotNull(restoredCursor); Assert.True(restoredCursor.ContentCurrent); Assert.True(restoredCursor.ReadingFinished); Assert.Null(restoredCursor.GameStep);
        (await db.PersonalWordLearningCursors.SingleAsync(x => x.CourseId == recovered.CourseId && !x.IsDeleted)).ReadingFinished = false;
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        await new PreparePersonalWordPracticeHandler(db).Handle(new(userId, recovered.CourseId), default);
        Assert.False((await new GetPersonalWordCursorHandler(db).Handle(new(userId, recovered.CourseId), default)).Data!.ReadingFinished);
        db.ChangeTracker.Clear();
        var link = await db.MemoryCourseMigrations.Include(x => x.Items).SingleAsync(x => x.MemorySetId == memory.Id);
        Assert.Equal(recovered.CourseId, link.CourseId);
        var itemLink = Assert.Single(link.Items.Where(x => !x.IsDeleted));
        Assert.Equal(item.Id, itemLink.MemoryItemId);
        Assert.Equal(link.ObjectiveId, (await db.EducationObjectiveStudyItems.SingleAsync(x => x.Id == itemLink.StudyItemId)).ObjectiveId);
        Assert.Equal(3, (await db.MemoryReviewSchedules.SingleAsync(x => x.MemoryItemId == item.Id)).ReviewCount);
        await transaction.RollbackAsync();
    }
}
