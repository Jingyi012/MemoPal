using MemoPal.Api.Security;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.UnitTests;

public sealed class EducationStarterCatalogSeederTests
{
    [Theory]
    [InlineData("system-v2-school-science")]
    [InlineData("system-learn-patterns-v1")]
    [InlineData("system-learn-campus-v1")]
    [InlineData("system-starter-english-requests-v1")]
    public async Task RetiredCourseAndLearnerProgressAlreadyInDatabaseArePreserved(string courseId)
    {
        var root = new Microsoft.EntityFrameworkCore.Storage.InMemoryDatabaseRoot();
        await using var db = CreateContext($"retired-v2-{Guid.NewGuid():N}", root);
        var course = new EducationCourse { Id = courseId, UserId = "system", Title = "Existing course" };
        course.SetPublic(true, DateTime.UtcNow);
        db.EducationCourses.Add(course);
        var progress = new EducationGuidedLearningSession { UserId = "learner", CourseId = courseId, AssessmentId = "existing-lesson", Version = 5 };
        db.EducationGuidedLearningSessions.Add(progress);
        await db.SaveChangesAsync();

        await new EducationStarterCatalogSeeder(db).SeedAsync();
        await new EducationStarterCatalogSeeder(db).SeedAsync();

        var preserved = await db.EducationCourses.SingleAsync(x => x.Id == course.Id);
        Assert.Equal("Existing course", preserved.Title);
        Assert.True(preserved.IsPublic);
        Assert.False(preserved.IsDeleted);
        Assert.Equal(5, (await db.EducationGuidedLearningSessions.SingleAsync(x => x.Id == progress.Id)).Version);
    }

    [Fact]
    public async Task SeedsVocabularyCoursesAndIsIdempotentAcrossConcurrentHostsInOneProcess()
    {
        var name = $"starter-catalog-{Guid.NewGuid():N}";
        var root = new Microsoft.EntityFrameworkCore.Storage.InMemoryDatabaseRoot();
        await using var first = CreateContext(name, root);
        await first.Database.EnsureCreatedAsync();
        await using var second = CreateContext(name, root);

        await Task.WhenAll(
            new EducationStarterCatalogSeeder(first).SeedAsync(),
            new EducationStarterCatalogSeeder(second).SeedAsync());

        await using var verify = CreateContext(name, root);
        var courses = await verify.EducationCourses.AsNoTracking().Where(x => x.Id.StartsWith("system-starter-")).ToListAsync();
        var assessments = await verify.EducationAssessments.AsNoTracking().Where(x => x.CourseId.StartsWith("system-starter-")).Include(x => x.Questions).ToListAsync();
        Assert.Empty(courses);
        Assert.Empty(assessments);

        var featuredCourse = await verify.EducationCourses.SingleAsync(x => x.Id == "system-v2-everyday-english");
        Assert.Equal("Useful words for home, school and daily life.", featuredCourse.Description);
        featuredCourse.Description = null;
        await verify.SaveChangesAsync();

        await new EducationStarterCatalogSeeder(verify).SeedAsync();
        Assert.Equal("Useful words for home, school and daily life.",
            (await verify.EducationCourses.SingleAsync(x => x.Id == "system-v2-everyday-english")).Description);
        Assert.Equal(9, await verify.EducationCourses.CountAsync());
        Assert.Equal(371, await verify.EducationQuestions.CountAsync());
        Assert.False(await verify.EducationCourses.AnyAsync(x => x.Id == "system-v2-memory-foundations" || x.Id == "system-v2-school-science"));
        Assert.False(await verify.EducationCourses.AnyAsync(x => x.Id == "system-learn-fractions-v1" || x.Id == "system-learn-patterns-v1"));
    }

    [Fact]
    public async Task ExistingDeletedOrHiddenSeedCourseIsNotResurrectedOrFilledIn()
    {
        const string seedCourseId = "system-starter-english-requests-v1";
        var options = new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase($"starter-course-withdrawn-{Guid.NewGuid():N}").Options;
        await using var db = new AppDbContext(options);
        db.EducationCourses.Add(new EducationCourse
        {
            Id = seedCourseId,
            UserId = "system",
            Title = "Withdrawn starter",
            IsDeleted = true,
            CreatedBy = "system",
            UpdatedBy = "system"
        });
        db.EducationCourses.Local.Single().SetModerationHidden(true, "withdrawn seed", DateTime.UtcNow);
        await db.SaveChangesAsync();

        await new EducationStarterCatalogSeeder(db).SeedAsync();

        var existing = await db.EducationCourses.IgnoreQueryFilters().SingleAsync(x => x.Id == seedCourseId);
        Assert.True(existing.IsDeleted);
        Assert.True(existing.IsModerationHidden);
        Assert.Equal("Withdrawn starter", existing.Title);
        Assert.Empty(await db.EducationAssessments.Where(x => x.CourseId == seedCourseId).ToListAsync());
        Assert.Equal(9, await db.EducationCourses.CountAsync(x => !x.IsDeleted));
        Assert.Equal(10, await db.EducationCourses.IgnoreQueryFilters().CountAsync());
    }

    [Fact]
    public async Task Vocabulary_catalog_has_published_lessons_and_respects_administrator_edits()
    {
        var root = new Microsoft.EntityFrameworkCore.Storage.InMemoryDatabaseRoot();
        await using var db = CreateContext($"vocabulary-{Guid.NewGuid():N}", root);
        await new EducationStarterCatalogSeeder(db).SeedAsync();
        var courses = await db.EducationCourses.Where(x => x.Id.StartsWith("system-v2-")).ToListAsync();
        Assert.Equal(9, courses.Count);
        Assert.Equal(5, courses.Count(x => x.SubjectCode == "english"));
        Assert.Equal(2, courses.Count(x => x.SubjectCode == "chinese"));
        Assert.Equal(2, courses.Count(x => x.SubjectCode == "malay"));
        Assert.Equal(90, await db.EducationAssessments.CountAsync());
        Assert.Equal(371, await db.EducationObjectiveStudyItems.CountAsync());
        Assert.All(await db.EducationAssessments.Include(x => x.Questions).ToListAsync(), lesson => {
            Assert.True(lesson.IsPublicPractice);
            Assert.NotEmpty(lesson.Questions);
            Assert.All(lesson.Questions, question => Assert.Equal("fill-blank", question.Type));
        });
        foreach (var course in courses)
        {
            var lessons = await db.EducationAssessments.Where(a => a.CourseId == course.Id).ToListAsync();
            Assert.Equal(10, lessons.Select(l => l.Title).Distinct().Count());
            Assert.All(lessons, l => Assert.False(string.IsNullOrWhiteSpace(l.Title)));
        }
        var edited = courses.First();
        edited.Title = "Edited by an administrator";
        edited.SetPublic(false, DateTime.UtcNow);
        await db.SaveChangesAsync();
        await new EducationStarterCatalogSeeder(db).SeedAsync();
        var preserved = await db.EducationCourses.SingleAsync(x => x.Id == edited.Id);
        Assert.Equal("Edited by an administrator", preserved.Title);
        Assert.False(preserved.IsPublic);
    }

    [Theory]
    [InlineData(false, false, 10)]
    [InlineData(true, false, 1)]
    [InlineData(false, true, 10)]
    [InlineData(true, true, 1)]
    public async Task Only_extends_an_unmodified_original_outline(bool edited, bool migrated, int expectedLessons)
    {
        const string id = "system-v2-cafe-english";
        await using var source = CreateContext("full", new());
        await new EducationStarterCatalogSeeder(source).SeedAsync();
        source.ChangeTracker.Clear();

        // Build the original one-unit installation in an independent database.
        await using var original = CreateContext("original", new());
        var course = await source.EducationCourses.AsNoTracking().SingleAsync(c => c.Id == id);
        var unit = await source.EducationCourseUnits.AsNoTracking().SingleAsync(u => u.CourseId == id && u.Position == 0);
        var objective = await source.EducationObjectives.AsNoTracking().Include(o => o.StudyItems)
            .SingleAsync(o => o.UnitId == unit.Id);
        var lesson = await source.EducationAssessments.AsNoTracking().Include(a => a.Questions)
            .SingleAsync(a => a.CourseId == id && a.Title == objective.Title);
        if (edited) objective.StudyItems.First().Secondary = "An administrator's clue";
        original.AddRange(course, unit, objective, lesson);
        if (migrated)
        {
            course.OutlineVersion++;
            var archived = new EducationAssessment
                { Id = $"{id}-tea-break", CourseId = id, UserId = "system", Title = lesson.Title };
            archived.Questions.Add(new EducationQuestion { Id = $"{archived.Id}-q01", AssessmentId = archived.Id });
            archived.Publish(DateTime.UtcNow);
            original.EducationAssessments.Add(archived);
        }
        original.EducationGuidedLearningSessions.Add(new EducationGuidedLearningSession
            { UserId = "learner", CourseId = id, AssessmentId = lesson.Id, Version = 7 });
        await original.SaveChangesAsync();

        await new EducationStarterCatalogSeeder(original).SeedAsync();
        await new EducationStarterCatalogSeeder(original).SeedAsync();
        Assert.Equal(expectedLessons, await original.EducationAssessments.CountAsync(a => a.CourseId == id && a.IsPublicPractice));
        Assert.Equal(expectedLessons, await original.EducationObjectives.CountAsync(o => o.CourseId == id));
        Assert.Equal(7, (await original.EducationGuidedLearningSessions.SingleAsync(s => s.AssessmentId == lesson.Id)).Version);
        if (edited) Assert.True(await original.EducationObjectiveStudyItems.AnyAsync(c => c.Secondary == "An administrator's clue"));
    }

    private static AppDbContext CreateContext(string name,
        Microsoft.EntityFrameworkCore.Storage.InMemoryDatabaseRoot root) =>
        new(new DbContextOptionsBuilder<AppDbContext>().UseInMemoryDatabase(name, root).Options);
}
