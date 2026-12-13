using System.Security.Cryptography;
using System.Text;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

internal static class RecoverExistingMemoryCourseAnswers
{
    public static async Task<bool> AttachAsync(IAppDbContext db, string userId, EducationCourse course, CancellationToken ct)
    {
        var source = await db.MemoryCourseMigrations.AsNoTracking().SingleOrDefaultAsync(x =>
            x.UserId == userId && x.CourseId == course.Id && x.MappingKind == "imported" && !x.IsDeleted, ct);
        if (source is null) return false;
        var objective = course.Objectives.SingleOrDefault(x => x.Id == source.ObjectiveId && !x.IsDeleted);
        if (objective is null) return false;
        var sessionIds = await db.EducationGuidedLearningSessions.AsNoTracking().Where(x => x.UserId == userId && x.CourseId != course.Id && !x.IsDeleted)
            .Select(x => x.CourseId).Distinct().ToArrayAsync(ct);
        var cursorIds = await db.PersonalWordLearningCursors.AsNoTracking().Where(x => x.UserId == userId && x.CourseId != course.Id && !x.IsDeleted)
            .Select(x => x.CourseId).Distinct().ToArrayAsync(ct);
        var predecessors = sessionIds.Concat(cursorIds).Distinct(StringComparer.Ordinal).Where(id => RecoveryId(userId, source.MemorySetId, id) == course.Id).ToArray();
        if (predecessors.Length != 1) return false;
        var oldId = predecessors[0];
        var oldCourse = await db.EducationCourses.IgnoreQueryFilters().AsNoTracking().SingleOrDefaultAsync(x =>
            x.Id == oldId && x.UserId == userId && !x.IsPublic && (x.IsDeleted || x.IsModerationHidden), ct);
        if (oldCourse is null || oldCourse.LanguageCode != course.LanguageCode) return false;
        var recoveredCursor = await AttachCursorAsync(db, userId, oldId, course, objective, ct);
        var objectiveIds = await db.EducationQuestions.AsNoTracking().Where(x => !x.IsDeleted && x.Assessment != null &&
            x.Assessment.CourseId == oldId && !x.Assessment.IsDeleted).Select(x => x.ObjectiveId).Distinct().ToArrayAsync(ct);
        if (objectiveIds.Length != 1) return recoveredCursor;
        var activeAssessments = course.Assessments.Where(x => !x.IsDeleted && x.Questions.Any(q => !q.IsDeleted && q.ObjectiveId == objective.Id)).ToArray();
        if (activeAssessments.Length > 1) return recoveredCursor;
        var recoveredAnswers = await RecoverMemoryCourseAnswers.AttachAsync(db, userId, oldId, objectiveIds[0], course, objective, ct, activeAssessments.SingleOrDefault());
        return recoveredCursor || recoveredAnswers;
    }

    private static async Task<bool> AttachCursorAsync(IAppDbContext db, string userId, string oldId,
        EducationCourse course, EducationObjective objective, CancellationToken ct)
    {
        if (await db.PersonalWordLearningCursors.AnyAsync(x => x.UserId == userId && x.CourseId == course.Id && !x.IsDeleted, ct)) return false;
        var cursor = await db.PersonalWordLearningCursors.AsNoTracking().SingleOrDefaultAsync(x => x.UserId == userId && x.CourseId == oldId && !x.IsDeleted, ct);
        if (cursor is null || cursor.GameVersion != 1) return false;
        var oldItems = await db.EducationObjectiveStudyItems.AsNoTracking().Where(x => x.ObjectiveId == cursor.ObjectiveId && !x.IsDeleted && x.Objective != null && x.Objective.CourseId == oldId && !x.Objective.IsDeleted)
            .OrderBy(x => x.Position).ThenBy(x => x.Id).ToArrayAsync(ct);
        var current = objective.StudyItems.Where(x => !x.IsDeleted).OrderBy(x => x.Position).ThenBy(x => x.Id).ToArray();
        if (oldItems.Length == 0 || oldItems.Length != current.Length || cursor.ReadingPosition < 0 || cursor.ReadingPosition >= current.Length ||
            oldItems.Where((x, i) => x.StableKey != current[i].StableKey || x.Position != current[i].Position ||
                x.Primary != current[i].Primary || x.Secondary != current[i].Secondary || x.Status != EducationStudyItemStatus.Published ||
                x.Kind is not (EducationMemoryContentType.LanguageItem or EducationMemoryContentType.VocabularyPair)).Any()) return false;
        var revision = PersonalWordCursorContent.Revision(oldItems.Select(x => new PersonalWordCursorContent.RevisionItem(x.Id, x.Position, x.ContentVersion, x.Kind, x.Status)));
        if (cursor.ContentRevision != revision) return false;
        var nextRevision = PersonalWordCursorContent.Revision(current.Select(x => new PersonalWordCursorContent.RevisionItem(x.Id, x.Position, x.ContentVersion, x.Kind, x.Status)));
        db.PersonalWordLearningCursors.Add(new PersonalWordLearningCursor { UserId = userId, CourseId = course.Id, ObjectiveId = objective.Id,
            ContentRevision = nextRevision, ReadingPosition = cursor.ReadingPosition, ReadingFinished = cursor.ReadingFinished,
            GameStep = null, GameVersion = cursor.GameVersion });
        return true;
    }

    private static string RecoveryId(string userId, string memoryId, string previousCourseId)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes($"{userId}\u001f{memoryId}\u001f{previousCourseId}"));
        return "import-" + Convert.ToHexStringLower(bytes)[..56];
    }
}
