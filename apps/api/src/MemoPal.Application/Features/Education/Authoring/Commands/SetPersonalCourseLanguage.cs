using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.StudyItems;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record SetPersonalCourseLanguageRequest(string LanguageCode);
public sealed record SetPersonalCourseLanguageCommand(string UserId, string CourseId, string LanguageCode) : IRequest<ApiResponse<bool>>;

public sealed class SetPersonalCourseLanguageHandler(IAppDbContext db) : IRequestHandler<SetPersonalCourseLanguageCommand, ApiResponse<bool>>
{
    public async Task<ApiResponse<bool>> Handle(SetPersonalCourseLanguageCommand command, CancellationToken ct)
    {
        var language = EducationStudyItemValidation.Language(command.LanguageCode) ?? throw new ValidationAppException("Choose a content language.");
        var course = await db.EducationCourses.SingleOrDefaultAsync(x => x.Id == command.CourseId && x.Id.StartsWith("import-") &&
            x.UserId == command.UserId && !x.IsPublic && !x.IsDeleted && !x.IsModerationHidden, ct)
            ?? throw new NotFoundAppException("Private learning content not found.");
        if (course.LanguageCode == language) return ApiResponse<bool>.Ok(true);
        if (!string.IsNullOrWhiteSpace(course.LanguageCode)) throw new ConflictAppException("The course already has a language.");
        course.LanguageCode = language;
        course.OutlineVersion++;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateConcurrencyException) { throw new ConflictAppException("The course changed. Reload it and try again."); }
        return ApiResponse<bool>.Ok(true);
    }
}
