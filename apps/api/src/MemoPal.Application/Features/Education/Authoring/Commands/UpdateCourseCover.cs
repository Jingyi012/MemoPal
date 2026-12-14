using MemoPal.Application.Common.Settings;
using System.Text.RegularExpressions;
using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record CourseCoverRequest(string? CoverImagePath);
public sealed record UpdateCourseCoverCommand(string UserId, string CourseId, CourseCoverRequest Request, bool IsAdmin)
    : IRequest<ApiResponse<bool>>;

public sealed class UpdateCourseCoverHandler(IAppDbContext db)
    : IRequestHandler<UpdateCourseCoverCommand, ApiResponse<bool>>
{
    public async Task<ApiResponse<bool>> Handle(UpdateCourseCoverCommand command, CancellationToken ct)
    {
        var course = await AuthoringValidation.OwnedCourse(db, command.UserId, command.CourseId, ct, command.IsAdmin);
        var cover = CourseCover.Normalize(command.Request.CoverImagePath);
        if (!command.IsAdmin && cover != course.CoverImagePath && cover?.StartsWith("/content/course-cover/", StringComparison.Ordinal) == true)
            (await CourseAccess.ForUserAsync(db, command.UserId, ct)).Check(false, false, true);
        course.CoverImagePath = cover;
        await db.SaveChangesAsync(ct);
        return ApiResponse<bool>.Ok(true);
    }
}

public static partial class CourseCover
{
    // Persist portable media keys only. Never send user-supplied remote URLs to learners.
    [GeneratedRegex(@"\A(?:/assets/journey/(?:bedroom|castle|classroom|garden|kitchen|memory-room|office)\.webp|/assets/journey/words/(?:apple|book|cat|chair|dog|door|flower|star|sun|water)\.webp|/content/course-cover/[a-z0-9]{1,10}_[0-9a-f]{16}\.(?:jpg|jpeg|png|webp))\z")]
    private static partial Regex AllowedPath();

    public static string? Normalize(string? path)
    {
        if (string.IsNullOrWhiteSpace(path)) return null;
        if (path.Length > 200 || !AllowedPath().IsMatch(path))
            throw new ValidationAppException("Choose a course cover or upload an image.");
        return path;
    }
}
