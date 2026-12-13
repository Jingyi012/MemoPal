using System.Security.Cryptography;
using System.Text;
using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.StudyItems;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record ImportMemoryCourseRequest(string LanguageCode);
public sealed record ImportMemoryCourseResult(string CourseId, bool AlreadyExists);
public sealed record ImportMemoryCourseCommand(string UserId, string MemorySetId, string? LanguageCode, bool DeferLanguageSelection = false)
    : IRequest<ApiResponse<ImportMemoryCourseResult>>;

/// <summary>Creates a private course while retaining the original memory, bindings and review history.</summary>
public sealed class ImportMemoryCourseHandler(IAppDbContext db)
    : IRequestHandler<ImportMemoryCourseCommand, ApiResponse<ImportMemoryCourseResult>>
{
    public async Task<ApiResponse<ImportMemoryCourseResult>> Handle(ImportMemoryCourseCommand command, CancellationToken ct)
    {
        var source = await db.MemorySets.AsNoTracking().Include(x => x.Items)
            .SingleOrDefaultAsync(x => x.Id == command.MemorySetId && x.UserId == command.UserId && !x.IsDeleted, ct)
            ?? throw new NotFoundAppException("Memory not found.");
        var migration = await db.MemoryCourseMigrations.Include(x => x.Items).SingleOrDefaultAsync(x =>
            x.UserId == command.UserId && x.MemorySetId == command.MemorySetId && !x.IsDeleted, ct);
        var existing = await FindExisting(command, ct);
        if (existing is not null) return ApiResponse<ImportMemoryCourseResult>.Ok(existing);
        if (migration is not null && await db.EducationCourses.AnyAsync(x => x.Id == migration.CourseId &&
            !x.IsDeleted && !x.IsModerationHidden && x.IsPublic && x.PubliclyPublishedAt != null, ct))
            throw new ConflictAppException("This memory is already linked to an available public course.");

        var language = EducationStudyItemValidation.Language(command.LanguageCode);
        if (language is null && !command.DeferLanguageSelection)
            throw new ValidationAppException("Choose a content language.");
        var items = source.Items.Where(x => !x.IsDeleted).OrderBy(x => x.Position).ThenBy(x => x.Id).ToArray();
        if (items.Length is < 1 or > 100)
            throw new ValidationAppException("The memory must contain between 1 and 100 items.");
        if (items.Any(x => string.IsNullOrWhiteSpace(x.Answer)))
            throw new ValidationAppException("Every memory item needs an answer before it can be imported.");
        var oldCursor = migration is null ? null : await ReadCompatibleCursor(command.UserId, migration, language, items, ct);
        var oldCourseId = migration?.CourseId;
        var oldObjectiveId = migration?.ObjectiveId;

        // The deterministic identity prevents duplicate courses across retries and concurrent requests.
        var identity = $"{command.UserId}\u001f{source.Id}";
        if (migration is not null) identity += $"\u001f{migration.CourseId}";
        var hash = Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(identity)));
        var courseId = "import-" + hash[..56];
        if (await db.EducationCourses.IgnoreQueryFilters().AnyAsync(x => x.Id == courseId, ct))
        {
            existing = await FindExisting(command, ct);
            return existing is not null
                ? ApiResponse<ImportMemoryCourseResult>.Ok(existing)
                : throw new ConflictAppException("This memory course is no longer available.");
        }
        var course = new EducationCourse { Id = courseId, UserId = command.UserId, Title = source.Title,
            Description = source.Description, LanguageCode = language, MemoryFolderId = source.MemoryFolderId,
            SubjectCode = language is null ? null : language.StartsWith("zh", StringComparison.Ordinal) ? "chinese" : language == "en" ? "english" : "malay", OutlineVersion = 1 };
        var unit = new EducationCourseUnit { CourseId = courseId, Title = source.Title, Position = 0 };
        var objective = new EducationObjective { CourseId = courseId, UnitId = unit.Id, UnitPosition = 0,
            Title = source.Title, MemoryContentType = EducationMemoryContentType.LanguageItem, LanguageCode = language,
            SubjectCode = course.SubjectCode, ContentOrigin = EducationContentOrigin.Imported };
        if (migration is null)
        {
            migration = new MemoryCourseMigration { UserId = command.UserId, MemorySetId = source.Id };
            db.MemoryCourseMigrations.Add(migration);
        }
        migration.CourseId = courseId;
        migration.ObjectiveId = objective.Id;
        migration.AssessmentId = null;
        migration.MappingKind = "imported";
        var previousLinks = migration.Items.Where(x => !x.IsDeleted).ToDictionary(x => x.MemoryItemId, StringComparer.Ordinal);
        var sourceIds = items.Select(x => x.Id).ToHashSet(StringComparer.Ordinal);
        foreach (var oldLink in previousLinks.Values.Where(x => !sourceIds.Contains(x.MemoryItemId))) oldLink.IsDeleted = true;
        var now = DateTime.UtcNow;
        for (var index = 0; index < items.Length; index++)
        {
            var sourceItem = items[index];
            var studyItem = new EducationObjectiveStudyItem { ObjectiveId = objective.Id, StableKey = sourceItem.Id,
                Position = index + 1, Kind = EducationMemoryContentType.LanguageItem, Primary = sourceItem.Answer,
                Secondary = sourceItem.Prompt, LanguageCode = language };
            studyItem.SetPublished(true, command.DeferLanguageSelection ? null : command.UserId, now);
            objective.StudyItems.Add(studyItem);
            if (previousLinks.TryGetValue(sourceItem.Id, out var oldLink)) oldLink.StudyItemId = studyItem.Id;
            else migration.Items.Add(new MemoryCourseItemLink { StudyItemId = studyItem.Id, MemoryItemId = sourceItem.Id });
        }
        course.Objectives.Add(objective);
        if (oldCourseId is not null && oldObjectiveId is not null)
            await RecoverMemoryCourseAnswers.AttachAsync(db, command.UserId, oldCourseId, oldObjectiveId, course, objective, ct);
        if (oldCursor is not null)
        {
            var revisionItems = objective.StudyItems.OrderBy(x => x.Position).ThenBy(x => x.Id)
                .Select(x => new PersonalWordCursorContent.RevisionItem(x.Id, x.Position, x.ContentVersion, x.Kind, x.Status)).ToArray();
            db.PersonalWordLearningCursors.Add(new PersonalWordLearningCursor { UserId = command.UserId, CourseId = courseId,
                ObjectiveId = objective.Id, ContentRevision = PersonalWordCursorContent.Revision(revisionItems),
                ReadingPosition = oldCursor.ReadingPosition, ReadingFinished = oldCursor.ReadingFinished,
                GameStep = null, GameVersion = oldCursor.GameVersion });
        }
        db.EducationCourses.Add(course);
        db.EducationCourseUnits.Add(unit);
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            db.ClearTracking();
            existing = await FindExisting(command, ct);
            if (existing is null) throw;
            return ApiResponse<ImportMemoryCourseResult>.Ok(existing);
        }
        return ApiResponse<ImportMemoryCourseResult>.Ok(new(courseId, false));
    }

    private async Task<PersonalWordLearningCursor?> ReadCompatibleCursor(string userId, MemoryCourseMigration migration,
        string? language, IReadOnlyList<MemoryItem> items, CancellationToken ct)
    {
        var oldCourse = await db.EducationCourses.IgnoreQueryFilters().AsNoTracking().SingleOrDefaultAsync(x =>
            x.Id == migration.CourseId && x.UserId == userId && !x.IsPublic, ct);
        if (oldCourse?.LanguageCode != language) return null;
        var cursor = await db.PersonalWordLearningCursors.AsNoTracking().SingleOrDefaultAsync(x =>
            x.UserId == userId && x.CourseId == migration.CourseId && x.ObjectiveId == migration.ObjectiveId && !x.IsDeleted, ct);
        if (cursor is null || cursor.GameVersion != 1 || cursor.ReadingPosition < 0 || cursor.ReadingPosition >= items.Count) return null;
        var oldItems = await db.EducationObjectiveStudyItems.AsNoTracking().Where(x => x.ObjectiveId == migration.ObjectiveId && !x.IsDeleted)
            .OrderBy(x => x.Position).ThenBy(x => x.Id).ToArrayAsync(ct);
        var links = migration.Items.Where(x => !x.IsDeleted).ToDictionary(x => x.MemoryItemId, x => x.StudyItemId, StringComparer.Ordinal);
        if (oldItems.Length != items.Count || oldItems.Where((x, i) => !links.TryGetValue(items[i].Id, out var id) || id != x.Id ||
            x.Position != i + 1 || x.Primary != items[i].Answer || x.Secondary != items[i].Prompt ||
            x.Status != EducationStudyItemStatus.Published || x.Kind is not (EducationMemoryContentType.LanguageItem or EducationMemoryContentType.VocabularyPair)).Any()) return null;
        var revision = PersonalWordCursorContent.Revision(oldItems.Select(x => new PersonalWordCursorContent.RevisionItem(x.Id, x.Position, x.ContentVersion, x.Kind, x.Status)));
        return cursor.ContentRevision == revision ? cursor : null;
    }

    private async Task<ImportMemoryCourseResult?> FindExisting(ImportMemoryCourseCommand command, CancellationToken ct)
    {
        var link = await db.MemoryCourseMigrations.AsNoTracking().SingleOrDefaultAsync(x =>
            x.UserId == command.UserId && x.MemorySetId == command.MemorySetId && !x.IsDeleted, ct);
        if (link is null) return null;
        return await db.EducationCourses.AnyAsync(x => x.Id == link.CourseId && x.UserId == command.UserId && !x.IsDeleted && !x.IsPublic && !x.IsModerationHidden, ct)
            ? new(link.CourseId, true) : null;
    }
}
