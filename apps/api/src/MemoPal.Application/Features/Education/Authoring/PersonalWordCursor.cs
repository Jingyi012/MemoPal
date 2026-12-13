using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record SavePersonalWordCursorRequest(string ObjectiveId, int ReadingPosition, bool ReadingFinished,
    int? GameStep, int GameVersion, int ExpectedVersion, IReadOnlyList<PersonalWordCursorItemVersion> Items);
public sealed record PersonalWordCursorItemVersion(string Id, int Position, int ContentVersion);
public sealed record PersonalWordCursorDto(string ObjectiveId, int ReadingPosition, bool ReadingFinished,
    int? GameStep, int GameVersion, int Version, bool ContentCurrent);
public sealed record GetPersonalWordCursorQuery(string UserId, string CourseId) : IRequest<ApiResponse<PersonalWordCursorDto?>>;
public sealed record SavePersonalWordCursorCommand(string UserId, string CourseId, SavePersonalWordCursorRequest Request)
    : IRequest<ApiResponse<PersonalWordCursorDto>>;

internal static class PersonalWordCursorContent
{
    internal sealed record RevisionItem(string Id, int Position, int ContentVersion, EducationMemoryContentType Kind, EducationStudyItemStatus Status);

    public static string Revision(IEnumerable<RevisionItem> items) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(items))));

    public static async Task CheckCourse(IAppDbContext db, string userId, string courseId, CancellationToken ct)
    {
        if (!await db.EducationCourses.AsNoTracking().AnyAsync(x => x.Id == courseId && x.Id.StartsWith("import-") &&
            x.UserId == userId && !x.IsPublic && !x.IsDeleted && !x.IsModerationHidden, ct))
            throw new NotFoundAppException("Private learning content not found.");
    }

    public static async Task<(string Revision, IReadOnlyList<PersonalWordCursorItemVersion> Items)> ReadObjective(IAppDbContext db, string courseId, string objectiveId, CancellationToken ct)
    {
        var items = await db.EducationObjectiveStudyItems.AsNoTracking().Where(x => !x.IsDeleted && x.ObjectiveId == objectiveId &&
            x.Objective != null && !x.Objective.IsDeleted && x.Objective.CourseId == courseId)
            .OrderBy(x => x.Position).ThenBy(x => x.Id)
            .Select(x => new RevisionItem(x.Id, x.Position, x.ContentVersion, x.Kind, x.Status)).ToArrayAsync(ct);
        if (items.Length == 0 || items.Any(x => x.Status != EducationStudyItemStatus.Published))
            throw new NotFoundAppException("Published word list not found.");
        var revision = Revision(items);
        return (revision, items.Select(x => new PersonalWordCursorItemVersion(x.Id, x.Position, x.ContentVersion)).ToArray());
    }
    public static PersonalWordCursorDto Map(PersonalWordLearningCursor cursor, bool current) =>
        new(cursor.ObjectiveId, cursor.ReadingPosition, cursor.ReadingFinished, cursor.GameStep, cursor.GameVersion, cursor.Version, current);
}

public sealed class GetPersonalWordCursorHandler(IAppDbContext db) : IRequestHandler<GetPersonalWordCursorQuery, ApiResponse<PersonalWordCursorDto?>>
{
    public async Task<ApiResponse<PersonalWordCursorDto?>> Handle(GetPersonalWordCursorQuery query, CancellationToken ct)
    {
        await PersonalWordCursorContent.CheckCourse(db, query.UserId, query.CourseId, ct);
        var cursor = await db.PersonalWordLearningCursors.AsNoTracking().SingleOrDefaultAsync(x =>
            x.UserId == query.UserId && x.CourseId == query.CourseId && !x.IsDeleted, ct);
        if (cursor is null) return ApiResponse<PersonalWordCursorDto?>.Ok(null);
        var current = false;
        try { current = (await PersonalWordCursorContent.ReadObjective(db, query.CourseId, cursor.ObjectiveId, ct)).Revision == cursor.ContentRevision; }
        catch (NotFoundAppException) { /* The course changed; return the version so the stale cursor can be replaced. */ }
        return ApiResponse<PersonalWordCursorDto?>.Ok(PersonalWordCursorContent.Map(cursor, current));
    }
}

public sealed class SavePersonalWordCursorHandler(IAppDbContext db) : IRequestHandler<SavePersonalWordCursorCommand, ApiResponse<PersonalWordCursorDto>>
{
    public async Task<ApiResponse<PersonalWordCursorDto>> Handle(SavePersonalWordCursorCommand command, CancellationToken ct)
    {
        var request = command.Request;
        if (request.ExpectedVersion < 0 || request.GameVersion != 1 || request.ReadingPosition < 0 || request.GameStep is < 0 or > 200 ||
            string.IsNullOrWhiteSpace(request.ObjectiveId) || request.ObjectiveId.Length > 64 || request.Items is null || request.Items.Count > 100)
            throw new ValidationAppException("Invalid word learning position.");
        await PersonalWordCursorContent.CheckCourse(db, command.UserId, command.CourseId, ct);
        var content = await PersonalWordCursorContent.ReadObjective(db, command.CourseId, request.ObjectiveId, ct);
        if (request.ReadingPosition >= content.Items.Count) throw new ValidationAppException("Invalid word learning position.");
        if (!request.Items.SequenceEqual(content.Items)) throw new ConflictAppException("Word list changed. Reload it and try again.");
        var cursor = await db.PersonalWordLearningCursors.SingleOrDefaultAsync(x =>
            x.UserId == command.UserId && x.CourseId == command.CourseId && !x.IsDeleted, ct);
        if (cursor is not null && cursor.ObjectiveId == request.ObjectiveId && cursor.ContentRevision == content.Revision &&
            cursor.ReadingPosition == request.ReadingPosition && cursor.ReadingFinished == request.ReadingFinished &&
            cursor.GameStep == request.GameStep && cursor.GameVersion == request.GameVersion)
            return ApiResponse<PersonalWordCursorDto>.Ok(PersonalWordCursorContent.Map(cursor, true));
        if ((cursor?.Version ?? 0) != request.ExpectedVersion) throw new ConflictAppException("Learning position changed. Reload it and try again.");
        var creating = cursor is null;
        if (cursor is null)
        {
            cursor = new PersonalWordLearningCursor { UserId = command.UserId, CourseId = command.CourseId };
            db.PersonalWordLearningCursors.Add(cursor);
        }
        else cursor.Version++;
        cursor.ObjectiveId = request.ObjectiveId;
        cursor.ContentRevision = content.Revision;
        cursor.ReadingPosition = request.ReadingPosition;
        cursor.ReadingFinished = request.ReadingFinished;
        cursor.GameStep = request.GameStep;
        cursor.GameVersion = request.GameVersion;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new ConflictAppException("Learning position changed. Reload it and try again."); }
        catch (DbUpdateException) when (creating)
        {
            db.ClearTracking();
            if (await db.PersonalWordLearningCursors.AnyAsync(x => x.UserId == command.UserId && x.CourseId == command.CourseId && !x.IsDeleted, ct))
                throw new ConflictAppException("Learning position changed. Reload it and try again.");
            throw;
        }
        return ApiResponse<PersonalWordCursorDto>.Ok(PersonalWordCursorContent.Map(cursor, true));
    }
}
