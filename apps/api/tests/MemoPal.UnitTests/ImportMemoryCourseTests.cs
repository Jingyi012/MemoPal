using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.UnitTests;

public sealed class ImportMemoryCourseTests
{
    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Existing_recovered_course_backfills_cursor_only_for_matching_words(bool changed)
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var memory = new MemorySet { UserId = "owner", Title = "Words", TechniqueKey = MemoryTechniqueKeys.Palace };
        memory.Items.Add(new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple" });
        db.MemorySets.Add(memory); await db.SaveChangesAsync();
        var importer = new ImportMemoryCourseHandler(db);
        var oldId = (await importer.Handle(new("owner", memory.Id, "en"), default)).Data!.CourseId;
        var item = await db.EducationObjectiveStudyItems.SingleAsync();
        await new SavePersonalWordCursorHandler(db).Handle(new("owner", oldId,
            new SavePersonalWordCursorRequest(item.ObjectiveId, 0, true, 1, 1, 0,
                [new PersonalWordCursorItemVersion(item.Id, item.Position, item.ContentVersion)])), default);
        (await db.EducationCourses.SingleAsync(x => x.Id == oldId)).IsDeleted = true;
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        var newId = (await importer.Handle(new("owner", memory.Id, "en"), default)).Data!.CourseId;
        db.PersonalWordLearningCursors.Remove(await db.PersonalWordLearningCursors.SingleAsync(x => x.CourseId == newId));
        if (changed) (await db.EducationObjectiveStudyItems.SingleAsync(x => x.Objective!.CourseId == newId)).Primary = "pear";
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        await new PreparePersonalWordPracticeHandler(db).Handle(new("owner", newId), default);
        var result = (await new GetPersonalWordCursorHandler(db).Handle(new("owner", newId), default)).Data;
        if (changed) Assert.Null(result);
        else { Assert.NotNull(result); Assert.True(result.ContentCurrent); Assert.True(result.ReadingFinished); Assert.Null(result.GameStep); }
    }

    [Fact]
    public async Task Reimport_does_not_copy_results_from_a_different_question()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var memory = new MemorySet { UserId = "owner", Title = "Words", TechniqueKey = MemoryTechniqueKeys.Palace };
        memory.Items.Add(new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple" });
        db.MemorySets.Add(memory); await db.SaveChangesAsync();
        var importer = new ImportMemoryCourseHandler(db);
        var oldId = (await importer.Handle(new("owner", memory.Id, "en"), default)).Data!.CourseId;
        await new PreparePersonalWordPracticeHandler(db).Handle(new("owner", oldId), default);
        var assessment = await db.EducationAssessments.Include(x => x.Questions).SingleAsync(x => x.CourseId == oldId);
        var question = assessment.Questions.Single(); question.Prompt = "A different question";
        db.EducationGuidedLearningSessions.Add(new EducationGuidedLearningSession { UserId = "owner", CourseId = oldId,
            AssessmentId = assessment.Id, AssessmentVersion = assessment.Version, CompletedAtUtc = DateTime.UtcNow,
            Questions = [new EducationGuidedLearningQuestionProgress { QuestionId = question.Id, Position = 0,
                AttemptCount = 1, Solved = true, LatestCorrect = true }] });
        (await db.EducationCourses.SingleAsync(x => x.Id == oldId)).IsDeleted = true;
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        var newId = (await importer.Handle(new("owner", memory.Id, "en"), default)).Data!.CourseId;
        Assert.False(await db.EducationGuidedLearningSessions.AnyAsync(x => x.CourseId == newId));
        Assert.True(await db.EducationGuidedLearningSessions.AnyAsync(x => x.CourseId == oldId));
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task Reimport_restores_reading_position_only_when_content_is_unchanged(bool changed)
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var memory = new MemorySet { UserId = "owner", Title = "Words", TechniqueKey = MemoryTechniqueKeys.Palace };
        memory.Items.Add(new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple" });
        memory.Items.Add(new MemoryItem { MemorySetId = memory.Id, Position = 2, Prompt = "animal", Answer = "cat" });
        db.MemorySets.Add(memory); await db.SaveChangesAsync();
        var importer = new ImportMemoryCourseHandler(db);
        var oldId = (await importer.Handle(new("owner", memory.Id, "en"), default)).Data!.CourseId;
        var study = await db.EducationObjectiveStudyItems.OrderBy(x => x.Position).ToArrayAsync();
        var request = new SavePersonalWordCursorRequest(study[0].ObjectiveId, 1, true, 3, 1, 0,
            study.Select(x => new PersonalWordCursorItemVersion(x.Id, x.Position, x.ContentVersion)).ToArray());
        await new SavePersonalWordCursorHandler(db).Handle(new("owner", oldId, request), default);
        (await db.EducationCourses.SingleAsync(x => x.Id == oldId)).IsDeleted = true;
        if (changed) (await db.MemoryItems.SingleAsync(x => x.Answer == "cat")).Answer = "dog";
        await db.SaveChangesAsync(); db.ChangeTracker.Clear();
        var newId = (await importer.Handle(new("owner", memory.Id, "en"), default)).Data!.CourseId;
        var cursor = (await new GetPersonalWordCursorHandler(db).Handle(new("owner", newId), default)).Data;
        if (changed) { Assert.Null(cursor); return; }
        Assert.NotNull(cursor);
        Assert.True(cursor.ContentCurrent); Assert.Equal(1, cursor.ReadingPosition); Assert.True(cursor.ReadingFinished);
        Assert.Null(cursor.GameStep);
        Assert.True(await db.PersonalWordLearningCursors.AnyAsync(x => x.CourseId == oldId));
    }

    [Fact]
    public async Task Import_is_owned_and_idempotent_and_keeps_source_items_and_review_schedule()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var memory = new MemorySet { UserId = "owner", Title = "My words", TechniqueKey = MemoryTechniqueKeys.Palace };
        var item = new MemoryItem { MemorySetId = memory.Id, Position = 1, Prompt = "fruit", Answer = "apple", Hint = "red" };
        memory.Items.Add(item);
        var schedule = new MemoryReviewSchedule { UserId = "owner", MemorySetId = memory.Id, MemoryItemId = item.Id,
            ReviewCount = 3, IntervalDays = 7, DueAt = new DateTime(2030, 1, 2, 0, 0, 0, DateTimeKind.Utc) };
        db.MemorySets.Add(memory);
        db.MemoryReviewSchedules.Add(schedule);
        await db.SaveChangesAsync();
        var handler = new ImportMemoryCourseHandler(db);
        await Assert.ThrowsAsync<NotFoundAppException>(() => handler.Handle(new("other", memory.Id, "en"), default));

        var first = (await handler.Handle(new("owner", memory.Id, "en"), default)).Data!;
        var second = (await handler.Handle(new("owner", memory.Id, "en"), default)).Data!;
        Assert.False(first.AlreadyExists);
        Assert.True(second.AlreadyExists);
        Assert.Equal(first.CourseId, second.CourseId);
        var link = await db.MemoryCourseMigrations.SingleAsync();
        var study = await db.EducationObjectiveStudyItems.SingleAsync();
        Assert.Equal(memory.Id, link.MemorySetId);
        Assert.Equal(item.Id, study.StableKey);
        var itemLink = await db.MemoryCourseItemLinks.SingleAsync();
        Assert.Equal(study.Id, itemLink.StudyItemId);
        Assert.Equal(item.Id, itemLink.MemoryItemId);
        Assert.Equal("apple", study.Primary);
        Assert.Equal("fruit", study.Secondary);
        Assert.Equal("red", (await db.MemoryItems.SingleAsync()).Hint);
        var preserved = await db.MemoryReviewSchedules.SingleAsync();
        Assert.Equal(3, preserved.ReviewCount);
        Assert.Equal(7, preserved.IntervalDays);
        Assert.Equal(schedule.DueAt, preserved.DueAt);
    }
}
