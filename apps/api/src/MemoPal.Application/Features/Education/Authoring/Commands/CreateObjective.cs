using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.Domain.Entities;
using MemoPal.Domain.Education;
using MemoPal.Application.Features.Education.StudyItems;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record CreateObjectiveCommand(string UserId, string CourseId, CreateObjectiveRequest Request, bool IsAdmin = false) : IRequest<ApiResponse<EducationObjectiveDto>>;

public sealed class CreateObjectiveCommandHandler(IAppDbContext db) : IRequestHandler<CreateObjectiveCommand, ApiResponse<EducationObjectiveDto>>
{
    public async Task<ApiResponse<EducationObjectiveDto>> Handle(CreateObjectiveCommand command, CancellationToken ct)
    {
        var course = await AuthoringValidation.OwnedCourse(db, command.UserId, command.CourseId, ct, command.IsAdmin);
        var memorySetId = await AuthoringValidation.RecommendableMemorySetId(db, command.Request.RecommendedMemorySetId, ct);
        var objective = new EducationObjective
        {
            CourseId = command.CourseId,
            Title = EducationStudyItemValidation.Clean(command.Request.Title, 200, "Objective title", true),
            MemoryContentType = command.Request.WordLesson ? EducationMemoryContentType.LanguageItem : EducationMemoryContentType.NotApplicable,
            LanguageCode = command.Request.WordLesson ? course.LanguageCode : null,
            RecommendedMemorySetId = memorySetId
        };
        db.EducationObjectives.Add(objective);
        await db.SaveChangesAsync(ct);
        return ApiResponse<EducationObjectiveDto>.Ok(new(objective.Id, objective.CourseId, objective.Title, objective.CreatedAt, objective.RecommendedMemorySetId, objective.MemoryContentType.ToString(), objective.LanguageCode));
    }
}
