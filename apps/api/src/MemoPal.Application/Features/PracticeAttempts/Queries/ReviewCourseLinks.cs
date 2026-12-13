using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.PracticeAttempts.DTOs;
using Microsoft.EntityFrameworkCore;
using MemoPal.Domain.Entities;

namespace MemoPal.Application.Features.PracticeAttempts.Queries;

internal static class ReviewCourseLinks
{
    public static async Task<IReadOnlyList<DueMemoryReviewDto>> AttachAsync(IAppDbContext db, string userId,
        IReadOnlyList<DueMemoryReviewDto> items, CancellationToken ct)
    {
        var memoryIds = items.Select(item => item.MemorySetId).Distinct().ToArray();
        var linkedCourses = await (from migration in db.MemoryCourseMigrations.AsNoTracking()
            join course in db.EducationCourses.AsNoTracking() on migration.CourseId equals course.Id
            where migration.UserId == userId && !migration.IsDeleted && memoryIds.Contains(migration.MemorySetId) &&
                !course.IsDeleted && !course.IsModerationHidden &&
                ((course.UserId == userId && !course.IsPublic) || (course.IsPublic && course.PubliclyPublishedAt != null))
            select new { migration.MemorySetId, migration.CourseId, migration.ObjectiveId, migration.AssessmentId, course.IsPublic }).ToListAsync(ct);
        var byMemory = linkedCourses.ToDictionary(x => x.MemorySetId);
        var objectiveIds = linkedCourses.Select(x => x.ObjectiveId).Distinct().ToArray();
        var publicObjectiveIds = linkedCourses.Where(x => x.IsPublic).Select(x => x.ObjectiveId).Distinct().ToArray();
        var assessments = await (from question in db.EducationQuestions.AsNoTracking()
            join assessment in db.EducationAssessments.AsNoTracking() on question.AssessmentId equals assessment.Id
            where question.ObjectiveId != null && objectiveIds.Contains(question.ObjectiveId) && !question.IsDeleted &&
                !assessment.IsDeleted && assessment.Status == EducationAssessmentStatuses.Published &&
                (!publicObjectiveIds.Contains(question.ObjectiveId) || assessment.IsPublicPractice)
            orderby assessment.PublishedAt, assessment.Id
            select new { question.ObjectiveId, assessment.Id }).ToListAsync(ct);
        var byObjective = assessments.GroupBy(x => x.ObjectiveId!).ToDictionary(x => x.Key, x => x.First().Id);
        var availableAssessments = assessments.Select(x => (x.ObjectiveId, x.Id)).ToHashSet();
        return items.Select(item => byMemory.TryGetValue(item.MemorySetId, out var link)
            ? item with { CourseId = link.CourseId, CourseIsPublic = link.IsPublic, ObjectiveId = link.ObjectiveId,
                AssessmentId = link.AssessmentId is not null && availableAssessments.Contains((link.ObjectiveId, link.AssessmentId))
                    ? link.AssessmentId : byObjective.GetValueOrDefault(link.ObjectiveId) }
            : item).ToArray();
    }
}
