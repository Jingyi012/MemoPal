using MemoPal.Domain.Entities;
using MemoPal.Domain.Education;
using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.Application.Features.Education.StudyItems;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record GetObjectivesQuery(string UserId, string CourseId, bool IsAdmin = false) : IRequest<ApiResponse<IReadOnlyList<EducationObjectiveDto>>>;

public sealed class GetObjectivesQueryHandler(IAppDbContext db) : IRequestHandler<GetObjectivesQuery, ApiResponse<IReadOnlyList<EducationObjectiveDto>>>
{
    public async Task<ApiResponse<IReadOnlyList<EducationObjectiveDto>>> Handle(GetObjectivesQuery query, CancellationToken ct)
    {
        var course = await AuthoringValidation.OwnedCourse(db, query.UserId, query.CourseId, ct, query.IsAdmin);
        var objectives = await db.EducationObjectives.AsNoTracking()
            .Where(objective => objective.CourseId == query.CourseId && !objective.IsDeleted)
            .OrderBy(objective => db.EducationCourseUnits
                .Where(unit => unit.Id == objective.UnitId && unit.CourseId == query.CourseId && !unit.IsDeleted)
                .Select(unit => (int?)unit.Position).FirstOrDefault() ?? int.MaxValue)
            .ThenBy(objective => objective.UnitPosition)
            .ThenBy(objective => objective.Title)
            .ThenBy(objective => objective.Id)
            .Select(objective => new EducationObjectiveDto(objective.Id, objective.CourseId, objective.Title, objective.CreatedAt,
                objective.RecommendedMemorySetId, objective.MemoryContentType.ToString(), objective.LanguageCode,
                objective.GradeCode, objective.CurriculumCode, objective.SubjectCode,
                objective.ContentOrigin.ToString(), objective.ReviewStatus.ToString(),
                objective.StudyItems.Count(i => !i.IsDeleted),
                objective.StudyItems.Count(i => !i.IsDeleted && i.Status == EducationStudyItemStatus.Published),
                db.EducationQuestions.Any(q => !q.IsDeleted && q.ObjectiveId == objective.Id &&
                    q.Assessment != null && q.Assessment.CourseId == course.Id && q.Assessment.UserId == course.UserId &&
                    !q.Assessment.IsDeleted && q.Assessment.IsPublicPractice &&
                    q.Assessment.Status == EducationAssessmentStatuses.Published)))
            .ToListAsync(ct);
        return ApiResponse<IReadOnlyList<EducationObjectiveDto>>.Ok(objectives);
    }
}
