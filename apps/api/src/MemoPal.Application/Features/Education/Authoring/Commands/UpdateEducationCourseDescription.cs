using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring.DTOs;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record UpdateEducationCourseDescriptionCommand(string UserId, string CourseId, string? Description, bool IsAdmin = false)
    : IRequest<ApiResponse<EducationCourseDto>>;

public sealed class UpdateEducationCourseDescriptionHandler(IAppDbContext db)
    : IRequestHandler<UpdateEducationCourseDescriptionCommand, ApiResponse<EducationCourseDto>>
{
    public async Task<ApiResponse<EducationCourseDto>> Handle(UpdateEducationCourseDescriptionCommand command, CancellationToken ct)
    {
        var description = command.Description?.Trim();
        if (description?.Length > 500)
            throw new ValidationAppException("Course description must be 500 characters or fewer.");

        var course = await AuthoringValidation.OwnedCourse(db, command.UserId, command.CourseId, ct, command.IsAdmin);
        course.Description = string.IsNullOrEmpty(description) ? null : description;
        await db.SaveChangesAsync(ct);
        return ApiResponse<EducationCourseDto>.Ok(new(course.Id, course.Title, course.CreatedAt, course.IsPublic,
            course.PubliclyPublishedAt, course.UserId == AuthoringValidation.SystemOwnerId, course.SubjectCode,
            course.LearningStage, course.LanguageCode, course.Description, course.CoverImagePath));
    }
}
