using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Api.Security;

internal static class EducationV2StarterCatalog
{
    private const string Owner = "system";
    public static async Task AddMissingAsync(AppDbContext db, CancellationToken ct)
    {
        foreach (var seed in StarterCourseCatalog.Courses)
        {
            var id = $"system-v2-{seed.Id}";
            var course = await db.EducationCourses.IgnoreQueryFilters().SingleOrDefaultAsync(c => c.Id == id, ct);
            var now = DateTime.UtcNow;
            if (course is null)
            {
                course = new EducationCourse
                {
                    Id = id, UserId = Owner, Title = seed.Title, Description = seed.Description,
                    SubjectCode = seed.SubjectId, LearningStage = "general", LanguageCode = seed.LanguageCode,
                    OutlineVersion = 1, CreatedBy = Owner, UpdatedBy = Owner
                };
                course.ConfirmNotConfidentialExamContent(Owner, now);
                course.SetPublic(true, now);
                db.EducationCourses.Add(course);
                AddUnits(db, course, seed, 0, now);
                continue;
            }

            if (course.UserId != Owner || course.IsDeleted || course.IsModerationHidden || !course.IsPublic) continue;
            if (string.IsNullOrWhiteSpace(course.Description)) course.Description = seed.Description;
            if (!await IsOriginalOutlineAsync(db, course, seed, ct)) continue;
            AddUnits(db, course, seed, seed.OriginalUnitCount, now);
            course.OutlineVersion++;
        }
    }

    // Only extend an intact first release. Deleted units, changed cards and unpublished
    // assessments belong to the administrator and must not be silently recreated.
    private static async Task<bool> IsOriginalOutlineAsync(AppDbContext db, EducationCourse course,
        CourseSeed seed, CancellationToken ct)
    {
        if (course.Title != seed.Title ||
            course.LanguageCode != seed.LanguageCode || course.SubjectCode != seed.SubjectId) return false;
        var units = await db.EducationCourseUnits.IgnoreQueryFilters().AsNoTracking()
            .Where(u => u.CourseId == course.Id).OrderBy(u => u.Position).ToArrayAsync(ct);
        if (units.Length != seed.OriginalUnitCount) return false;
        var objectives = await db.EducationObjectives.IgnoreQueryFilters().AsNoTracking()
            .Include(o => o.StudyItems).Where(o => o.CourseId == course.Id).ToArrayAsync(ct);
        var assessments = await db.EducationAssessments.IgnoreQueryFilters().AsNoTracking()
            .Where(a => a.CourseId == course.Id).ToArrayAsync(ct);
        var originalCount = seed.Units.Take(units.Length).Sum(u => u.Lessons.Count);
        if (objectives.Length != originalCount) return false;
        // Early installations published one fixed assessment per lesson. Replacing
        // each with a word lesson incremented the outline version once.
        var historicalIds = seed.Units.Take(units.Length).SelectMany(u => u.Lessons)
            .Select(l => $"{course.Id}-{l.Id}").ToHashSet(StringComparer.Ordinal);
        var archived = assessments.Count(a => historicalIds.Contains(a.Id) && !a.IsDeleted && !a.IsPublicPractice
            && a.Status == EducationAssessmentStatuses.Published && a.Version == 2);
        if (course.OutlineVersion != 1 + archived || assessments.Length != originalCount + archived) return false;

        for (var i = 0; i < units.Length; i++)
        {
            var unit = units[i];
            var source = seed.Units[i];
            if (unit.IsDeleted || unit.Position != i || unit.Title != source.Title ||
                unit.Id != $"{course.Id}-unit-{source.Id}") return false;
            for (var j = 0; j < source.Lessons.Count; j++)
            {
                var lesson = source.Lessons[j];
                var objective = objectives.SingleOrDefault(o => o.Id == $"{course.Id}-{lesson.Id}-study");
                if (objective is null || objective.IsDeleted || objective.Title != lesson.Title ||
                    objective.UnitId != unit.Id || objective.UnitPosition != j ||
                    !MatchesWords(objective, lesson)) return false;
                var expected = CourseWordLesson.Create(course, objective, DateTime.UnixEpoch);
                if (!assessments.Any(a => a.Id == expected.Id && !a.IsDeleted && a.IsPublicPractice)) return false;
            }
        }
        return true;
    }

    private static bool MatchesWords(EducationObjective objective, LessonSeed lesson)
    {
        var cards = objective.StudyItems.OrderBy(c => c.Position).ToArray();
        return cards.Length == lesson.Words.Count && cards.Select((card, i) =>
            !card.IsDeleted && card.Status == EducationStudyItemStatus.Published && card.Position == i + 1 &&
            card.StableKey == lesson.Words[i].Id && card.Primary == lesson.Words[i].Name &&
            card.Secondary == lesson.Words[i].Meaning).All(matches => matches);
    }

    private static void AddUnits(AppDbContext db, EducationCourse course, CourseSeed seed, int firstUnit, DateTime now)
    {
        var id = course.Id;
        var subject = seed.SubjectId;
        var language = seed.LanguageCode;
        var kind = EducationMemoryContentType.LanguageItem;
        var lessonIndex = -seed.Units.Skip(firstUnit).Sum(unit => unit.Lessons.Count);
        foreach (var (unit, unitIndex) in seed.Units.Select((item, index) => (item, index)).Skip(firstUnit))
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

                db.EducationObjectives.Add(objective);
                var publishedAt = now.AddMilliseconds(lessonIndex++);
                db.EducationAssessments.Add(CourseWordLesson.Create(course, objective, publishedAt));
            }
        }
    }
}
