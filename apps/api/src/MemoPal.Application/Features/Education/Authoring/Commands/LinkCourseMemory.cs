using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Entities;
using MemoPal.Domain.Education;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record CourseMemoryItemLinkRequest(string StudyItemId, string MemoryItemId, int ContentVersion);
public sealed record LinkCourseMemoryRequest(string MemorySetId, string ObjectiveId, IReadOnlyList<CourseMemoryItemLinkRequest> Items, string? AssessmentId = null);
public sealed record LinkCourseMemoryCommand(string UserId, string CourseId, LinkCourseMemoryRequest Request) : IRequest<ApiResponse<bool>>;

/// <summary>Links a room saved from a course without replacing either source or its review history.</summary>
public sealed class LinkCourseMemoryHandler(IAppDbContext db) : IRequestHandler<LinkCourseMemoryCommand, ApiResponse<bool>>
{
    public async Task<ApiResponse<bool>> Handle(LinkCourseMemoryCommand command, CancellationToken ct)
    {
        var request = command.Request;
        if (request.Items is null || request.Items.Count is < 1 or > 100 ||
            request.Items.Any(x => x is null || string.IsNullOrWhiteSpace(x.StudyItemId) || string.IsNullOrWhiteSpace(x.MemoryItemId)) ||
            request.Items.Select(x => x.StudyItemId).Distinct(StringComparer.Ordinal).Count() != request.Items.Count ||
            request.Items.Select(x => x.MemoryItemId).Distinct(StringComparer.Ordinal).Count() != request.Items.Count)
            throw new ValidationAppException("Provide one unique room item for each course item.");
        var course = await db.EducationCourses.AsNoTracking().SingleOrDefaultAsync(x => x.Id == command.CourseId &&
            !x.IsDeleted && !x.IsModerationHidden && ((x.UserId == command.UserId && !x.IsPublic) ||
                (x.IsPublic && x.PubliclyPublishedAt != null)), ct)
            ?? throw new NotFoundAppException("Learning content not found.");
        var objective = await db.EducationObjectives.AsNoTracking().SingleOrDefaultAsync(x => x.Id == request.ObjectiveId &&
            x.CourseId == course.Id && !x.IsDeleted, ct) ?? throw new NotFoundAppException("Learning unit not found.");
        if (course.IsPublic && !await db.EducationQuestions.AnyAsync(x => x.ObjectiveId == objective.Id && !x.IsDeleted &&
            x.Assessment != null && x.Assessment.CourseId == course.Id && !x.Assessment.IsDeleted &&
            x.Assessment.Status == EducationAssessmentStatuses.Published && x.Assessment.IsPublicPractice, ct))
            throw new NotFoundAppException("Learning unit not found.");
        if (request.AssessmentId is not null && !await db.EducationAssessments.AnyAsync(x => x.Id == request.AssessmentId && x.CourseId == course.Id &&
            !x.IsDeleted && x.Status == EducationAssessmentStatuses.Published && (!course.IsPublic || x.IsPublicPractice) &&
            x.Questions.Any(question => question.ObjectiveId == objective.Id && !question.IsDeleted), ct))
            throw new NotFoundAppException("Learning lesson not found.");
        var memory = await db.MemorySets.AsNoTracking().Include(x => x.Items).Include(x => x.TechniquePlan)!.ThenInclude(x => x!.PalaceBindings).SingleOrDefaultAsync(x => x.Id == request.MemorySetId &&
            x.UserId == command.UserId && !x.IsDeleted, ct) ?? throw new NotFoundAppException("Memory not found.");
        if (memory.TechniqueKey != MemoryTechniqueKeys.Palace || memory.TechniquePlan is not { IsDeleted: false, PalaceSceneId: not null } plan ||
            plan.TechniqueKey != MemoryTechniqueKeys.Palace)
            throw new ValidationAppException("Choose a completed memory room.");
        var existing = await db.MemoryCourseMigrations.AsNoTracking().Include(x => x.Items).SingleOrDefaultAsync(x =>
            x.UserId == command.UserId && x.MemorySetId == memory.Id && !x.IsDeleted, ct);
        if (existing is not null) return ApiResponse<bool>.Ok(Matches(existing, command));
        var studyItems = await db.EducationObjectiveStudyItems.AsNoTracking().Where(x => x.ObjectiveId == objective.Id && !x.IsDeleted &&
            x.Status == EducationStudyItemStatus.Published).ToListAsync(ct);
        var roomItems = memory.Items.Where(x => !x.IsDeleted).ToDictionary(x => x.Id, StringComparer.Ordinal);
        if (studyItems.Count != request.Items.Count || roomItems.Count != request.Items.Count)
            throw new ConflictAppException("The course or room changed. Reload and try again.");
        var bindings = plan.PalaceBindings.Where(x => !x.IsDeleted).ToArray();
        if (bindings.Length != roomItems.Count || bindings.Select(x => x.MemoryItemId).Distinct(StringComparer.Ordinal).Count() != roomItems.Count ||
            bindings.Select(x => x.LocusId).Distinct(StringComparer.Ordinal).Count() != roomItems.Count || bindings.Any(x => !roomItems.ContainsKey(x.MemoryItemId)))
            throw new ValidationAppException("Every word must have a place in the room.");
        var locusIds = bindings.Select(x => x.LocusId).ToArray();
        if (await db.PalaceLoci.CountAsync(x => locusIds.Contains(x.Id) && x.PalaceSceneId == plan.PalaceSceneId && !x.IsDeleted, ct) != locusIds.Length)
            throw new ValidationAppException("The room contains an invalid place.");
        var studyById = studyItems.ToDictionary(x => x.Id, StringComparer.Ordinal);
        foreach (var link in request.Items)
        {
            if (!studyById.TryGetValue(link.StudyItemId, out var study) || !roomItems.TryGetValue(link.MemoryItemId, out var room) ||
                study.ContentVersion != link.ContentVersion || study.Position != room.Position || study.Primary != room.Answer ||
                (course.IsPublic ? MemoryItem.ResolvePrompt(study.Secondary, study.Primary) != room.Prompt
                                 : Normalize(study.Secondary) != Normalize(room.Hint)))
                throw new ConflictAppException("The course or room changed. Reload and try again.");
        }
        var migration = new MemoryCourseMigration { UserId = command.UserId, CourseId = course.Id, ObjectiveId = objective.Id,
            MemorySetId = memory.Id, AssessmentId = request.AssessmentId, MappingKind = course.IsPublic ? "public" : "placed" };
        foreach (var item in request.Items)
            migration.Items.Add(new MemoryCourseItemLink { StudyItemId = item.StudyItemId, MemoryItemId = item.MemoryItemId });
        db.MemoryCourseMigrations.Add(migration);
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException)
        {
            db.ClearTracking();
            var winner = await db.MemoryCourseMigrations.AsNoTracking().Include(x => x.Items).SingleOrDefaultAsync(x =>
                x.UserId == command.UserId && x.MemorySetId == memory.Id && !x.IsDeleted, ct);
            if (winner is null) throw;
            return ApiResponse<bool>.Ok(Matches(winner, command));
        }
        return ApiResponse<bool>.Ok(true);
    }

    private static bool Matches(MemoryCourseMigration existing, LinkCourseMemoryCommand command)
    {
        var items = existing.Items.Where(x => !x.IsDeleted).ToArray();
        if (existing.CourseId != command.CourseId || existing.ObjectiveId != command.Request.ObjectiveId || existing.AssessmentId != command.Request.AssessmentId || existing.MappingKind is not ("placed" or "public") ||
            items.Length != command.Request.Items.Count || command.Request.Items.Any(item =>
                !items.Any(link => link.StudyItemId == item.StudyItemId && link.MemoryItemId == item.MemoryItemId)))
            throw new ConflictAppException("This room is already linked to different learning content.");
        return true;
    }

    private static string? Normalize(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
