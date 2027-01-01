using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using static MemoPal.Application.Features.Education.Authoring.CourseWorkbook;

namespace MemoPal.Application.Features.Education.Authoring;

internal static class WorkbookAppend
{
    internal static async Task<EducationCourse> ResolveCourse(IAppDbContext db, string userId, CourseWorkbook book,
        WorkbookDestination target, CancellationToken ct)
    {
        var candidates = await db.EducationCourses.Where(c => !c.IsDeleted && c.IsPublic && !c.IsModerationHidden &&
            (c.UserId == userId || c.UserId == AuthoringValidation.SystemOwnerId) && c.LanguageCode == book.LanguageCode)
            .ToListAsync(ct);
        var matches = candidates.Where(c => Canonical(c.Title) == Canonical(target.Course)).ToArray();
        if (matches.Length != 1) throw new ConflictAppException("workbook.destination");
        return matches[0];
    }

    internal static async Task<WorkbookResult> Apply(IAppDbContext db, string userId, CourseWorkbook book,
        WorkbookDestination target, Dictionary<string, string> links, Dictionary<string, string?> existingLinks, CancellationToken ct)
    {
        var course = await ResolveCourse(db, userId, book, target, ct);
        if (course.Id != book.DestinationId) throw new ConflictAppException("workbook.destination");
        var units = await db.EducationCourseUnits.Where(u => u.CourseId == course.Id && !u.IsDeleted)
            .OrderBy(u => u.Position).ToListAsync(ct);
        var objectives = await db.EducationObjectives.Where(o => o.CourseId == course.Id && !o.IsDeleted)
            .OrderBy(o => o.UnitPosition).ToListAsync(ct);
        if (units.Count < target.Number - 1 ||
            units.Take(target.Number - 1).Any(u => Canonical(u.Title) == Canonical(target.Unit) ||
                !objectives.Any(o => o.UnitId == u.Id)))
            throw new ConflictAppException("workbook.sequence");

        if (units.Count >= target.Number)
        {
            // The client may have lost the response after commit. Never replace an existing unit.
            var existing = units[target.Number - 1];
            var lessons = objectives.Where(o => o.UnitId == existing.Id).ToArray();
            if (existing.Title != target.Unit || lessons.Length != book.Units.Count)
                throw new ConflictAppException("workbook.conflict");
            for (var i = 0; i < lessons.Length; i++)
                await VerifyRetry(db, lessons[i], book, target.Number, i, existingLinks, ct);
            return new(course.Id, true);
        }

        var unit = new EducationCourseUnit { CourseId = course.Id, Position = units.Count == 0 ? 1 : units[^1].Position + 1, Title = target.Unit };
        db.EducationCourseUnits.Add(unit);
        var now = DateTime.UtcNow;
        for (var i = 0; i < book.Units.Count; i++)
        {
            var lesson = book.Units[i];
            if (objectives.Any(o => Canonical(o.Title) == Canonical(lesson.Title)))
                throw new ConflictAppException("workbook.conflict");
            var objective = new EducationObjective
            {
                CourseId = course.Id, UnitId = unit.Id, UnitPosition = i, Title = lesson.Title.Trim(),
                LanguageCode = course.LanguageCode, SubjectCode = course.SubjectCode,
                MemoryContentType = EducationMemoryContentType.LanguageItem, ContentOrigin = EducationContentOrigin.Imported
            };
            for (var index = 0; index < lesson.Entries.Count; index++)
            {
                var word = lesson.Entries[index];
                var data = word.Normalize(Key(target.Number, i, index), index + 1, book.LanguageCode);
                var item = new EducationObjectiveStudyItem
                {
                    ObjectiveId = objective.Id, StableKey = data.StableKey!, Position = data.Position,
                    Kind = objective.MemoryContentType, Primary = data.Primary, Secondary = data.Secondary,
                    Phonetic = data.Phonetic, Extra = data.Extra, Hint = data.Hint, LanguageCode = data.LanguageCode
                };
                item.SetPublished(true, userId, now);
                objective.StudyItems.Add(item);
                if (!string.IsNullOrEmpty(word.PictureKey) && !links.TryAdd(item.Id, word.PictureKey))
                    throw new ConflictAppException("workbook.conflict");
            }
            db.EducationObjectives.Add(objective);
            db.EducationAssessments.Add(CourseWordLesson.Create(course, objective, now));
        }
        course.OutlineVersion++;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new ConflictAppException("workbook.conflict"); }
        return new(course.Id, false);
    }

    private static string Key(int number, int lesson, int word) => $"unit-{number}-lesson-{lesson + 1}-{word + 1}";

    private static async Task VerifyRetry(IAppDbContext db, EducationObjective objective, CourseWorkbook book,
        int number, int index, Dictionary<string, string?> existingLinks, CancellationToken ct)
    {
        var lesson = book.Units[index];
        var items = await db.EducationObjectiveStudyItems.Where(x => x.ObjectiveId == objective.Id && !x.IsDeleted)
            .OrderBy(x => x.Position).ToArrayAsync(ct);
        if (objective.Title != lesson.Title.Trim() || items.Length != lesson.Entries.Count)
            throw new ConflictAppException("workbook.conflict");
        for (var j = 0; j < items.Length; j++)
        {
            var item = items[j];
            var word = lesson.Entries[j];
            var expected = word.Normalize(Key(number, index, j), j + 1, book.LanguageCode);
            if (item.Status != EducationStudyItemStatus.Published || (item.StableKey != expected.StableKey && !(number == 1 && book.Title.StartsWith("三年级数学 · 1 · ", StringComparison.Ordinal) && item.StableKey == $"entry-{book.Units.Take(index).Sum(x => x.Entries.Count) + j + 1}")) ||
                item.Position != expected.Position || item.Primary != expected.Primary || item.Secondary != expected.Secondary ||
                item.Phonetic != expected.Phonetic || item.Hint != expected.Hint || item.Extra != expected.Extra ||
                item.LanguageCode != expected.LanguageCode)
                throw new ConflictAppException("workbook.conflict");
            if (!existingLinks.TryAdd(item.Id, string.IsNullOrEmpty(word.PictureKey) ? null : word.PictureKey))
                throw new ConflictAppException("workbook.conflict");
        }
    }
}
