using System.Text.Json;
using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Api.Security;

internal static class EducationV2StarterCatalog
{
    private const string Owner = "system";
    private static readonly IReadOnlyList<CourseSeed> Courses = Load();

    public static async Task AddMissingAsync(AppDbContext db, CancellationToken ct)
    {
        foreach (var seed in Courses)
        {
            // Only vocabulary courses belong in the current starter catalog.
            // Existing retired courses and their learner history are left intact.
            if (seed.SubjectId is not ("english" or "chinese" or "malay")) continue;
            var id = $"system-v2-{seed.Id}";
            var existing = await db.EducationCourses.IgnoreQueryFilters().FirstOrDefaultAsync(course => course.Id == id, ct);
            if (existing is not null)
            {
                if (existing.UserId == Owner && !existing.IsDeleted && !existing.IsModerationHidden &&
                    string.IsNullOrWhiteSpace(existing.Description) && !string.IsNullOrWhiteSpace(seed.Description))
                    existing.Description = seed.Description;
                continue;
            }

            var now = DateTime.UtcNow;
            var subject = seed.SubjectId;
            var language = seed.Language switch { "en-US" => "en", "zh-CN" => "zh-Hans", "ms-MY" => "ms", _ => seed.Language };
            var kind = EducationMemoryContentType.LanguageItem;
            var course = new EducationCourse { Id = id, UserId = Owner, Title = seed.Title, Description = seed.Description,
                SubjectCode = subject, LearningStage = "general", LanguageCode = language,
                OutlineVersion = 1, CreatedBy = Owner, UpdatedBy = Owner };
            course.ConfirmNotConfidentialExamContent(Owner, now);
            course.SetPublic(true, now);
            db.EducationCourses.Add(course);

            var lessonIndex = -seed.Units.Sum(unit => unit.Lessons.Count);
            foreach (var (unit, unitIndex) in seed.Units.Select((item, index) => (item, index)))
            {
                var unitId = $"{id}-unit-{unit.Id}";
                db.EducationCourseUnits.Add(new EducationCourseUnit { Id = unitId, CourseId = id,
                    Title = unit.Title, Position = unitIndex, CreatedBy = Owner, UpdatedBy = Owner });
                foreach (var (lesson, position) in unit.Lessons.Select((item, index) => (item, index)))
                {
                    var lessonId = $"{id}-{lesson.Id}";
                    var objectiveId = $"{lessonId}-study";
                    var objective = new EducationObjective { Id = objectiveId, CourseId = id, UnitId = unitId,
                        UnitPosition = position, Title = lesson.Title, MemoryContentType = kind,
                        LanguageCode = language, SubjectCode = subject, ContentOrigin = EducationContentOrigin.Original,
                        CreatedBy = Owner, UpdatedBy = Owner };
                    foreach (var (word, wordIndex) in lesson.Words.Select((item, index) => (item, index)))
                    {
                        var card = new EducationObjectiveStudyItem { Id = $"{objectiveId}-{wordIndex + 1:D2}",
                            ObjectiveId = objectiveId, StableKey = word.Id, Position = wordIndex + 1, Kind = kind,
                            Primary = word.Name, Secondary = word.Meaning, LanguageCode = language,
                            CreatedBy = Owner, UpdatedBy = Owner };
                        card.SetPublished(true, Owner, now);
                        objective.StudyItems.Add(card);
                    }

                    course.Objectives.Add(objective);
                    var publishedAt = now.AddMilliseconds(lessonIndex++);
                    course.Assessments.Add(CourseWordLesson.Create(course, objective, publishedAt));
                }
            }
        }
    }

    private static IReadOnlyList<CourseSeed> Load()
    {
        using var source = typeof(EducationV2StarterCatalog).Assembly.GetManifestResourceStream("MemoPal.Api.Security.EducationV2Starter.v1.json")
            ?? throw new InvalidOperationException("The V2 starter catalog is missing.");
        return JsonSerializer.Deserialize<CatalogSeed>(source, new JsonSerializerOptions(JsonSerializerDefaults.Web))?.Courses
            ?? throw new InvalidOperationException("The V2 starter catalog is invalid.");
    }

    private sealed record CatalogSeed(IReadOnlyList<CourseSeed> Courses);
    private sealed record CourseSeed(string Id, string Title, string SubjectId, string Language, IReadOnlyList<UnitSeed> Units,
        string? Description = null);
    private sealed record UnitSeed(string Id, string Title, IReadOnlyList<LessonSeed> Lessons);
    private sealed record LessonSeed(string Id, string Title, IReadOnlyList<WordSeed> Words);
    private sealed record WordSeed(string Id, string Name, string Meaning);
}
