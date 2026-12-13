using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record PublishCourseWordLessonCommand(string UserId, string CourseId, string ObjectiveId, bool IsAdmin)
    : IRequest<ApiResponse<string>>;

public sealed class PublishCourseWordLessonHandler(IAppDbContext db) : IRequestHandler<PublishCourseWordLessonCommand, ApiResponse<string>>
{
    public async Task<ApiResponse<string>> Handle(PublishCourseWordLessonCommand command, CancellationToken ct)
    {
        var course = await AuthoringValidation.OwnedCourse(db, command.UserId, command.CourseId, ct, command.IsAdmin);
        if (course.IsModerationHidden) throw new ConflictAppException("This course is hidden.");
        var objective = await db.EducationObjectives.Include(x => x.StudyItems).SingleOrDefaultAsync(x =>
            x.CourseId == course.Id && x.Id == command.ObjectiveId && !x.IsDeleted, ct) ?? throw new NotFoundAppException("Objective not found.");
        var lesson = CourseWordLesson.Create(course, objective, DateTime.UtcNow);
        var previous = await db.EducationAssessments.Include(x => x.Questions).Where(x =>
            x.CourseId == course.Id && !x.IsDeleted && (x.IsPublicPractice || x.Id == lesson.Id)).ToListAsync(ct);
        var existing = previous.SingleOrDefault(x => x.Id == lesson.Id);
        if (existing is null) db.EducationAssessments.Add(lesson);
        else existing.SetPublicPractice(true);
        foreach (var old in previous.Where(x => x.Id != lesson.Id && x.IsPublicPractice &&
            x.Questions.Any(q => !q.IsDeleted) && x.Questions.All(q => q.IsDeleted || q.ObjectiveId == objective.Id)))
            old.SetPublicPractice(false);
        if (existing is null)
            course.OutlineVersion++;
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException) { throw new ConflictAppException("The lesson changed. Reload and publish again."); }
        return ApiResponse<string>.Ok(lesson.Id);
    }
}

