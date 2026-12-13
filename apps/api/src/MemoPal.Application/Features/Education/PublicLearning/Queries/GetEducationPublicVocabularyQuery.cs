using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Attempts;
using MemoPal.Application.Features.Education.PublicLearning.DTOs;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.PublicLearning.Queries;

public sealed record GetEducationPublicVocabularyQuery(string UserId, int PageNumber, int PageSize)
    : IRequest<PaginatedResponse<EducationPublicVocabularyItemDto>>;

public sealed class GetEducationPublicVocabularyHandler(IAppDbContext db)
    : IRequestHandler<GetEducationPublicVocabularyQuery, PaginatedResponse<EducationPublicVocabularyItemDto>>
{
    public async Task<PaginatedResponse<EducationPublicVocabularyItemDto>> Handle(
        GetEducationPublicVocabularyQuery request, CancellationToken ct)
    {
        var pageNumber = Math.Max(1, request.PageNumber);
        var pageSize = Math.Clamp(request.PageSize, 1, 50);
        var supportedTypes = EducationPracticeQuestionTypes.SupportedCodes.ToArray();

        var guided = from progress in db.EducationGuidedLearningQuestionProgress.AsNoTracking()
            join session in db.EducationGuidedLearningSessions.AsNoTracking() on progress.SessionId equals session.Id
            join assessment in db.EducationAssessments.AsNoTracking() on session.AssessmentId equals assessment.Id
            where session.UserId == request.UserId && !session.IsDeleted && !progress.IsDeleted && progress.AttemptCount > 0 &&
                session.AssessmentVersion == assessment.Version
            select new { session.CourseId, session.AssessmentId, progress.QuestionId };
        var legacy = db.EducationPublicPracticeProgress.AsNoTracking()
            .Where(progress => progress.UserId == request.UserId && !progress.IsDeleted)
            .Select(progress => new { progress.CourseId, progress.AssessmentId, progress.QuestionId });

        // Checks track objectives through questions. Cards belong to the objective as a whole.
        var practicedObjectives = (from check in guided.Union(legacy)
            join assessment in db.EducationAssessments.AsNoTracking() on check.AssessmentId equals assessment.Id
            join question in db.EducationQuestions.AsNoTracking() on check.QuestionId equals question.Id
            where assessment.CourseId == check.CourseId && !assessment.IsDeleted && assessment.IsPublicPractice &&
                assessment.Status == EducationAssessmentStatuses.Published && question.AssessmentId == assessment.Id &&
                !question.IsDeleted && supportedTypes.Contains(question.Type)
            select new { check.CourseId, question.ObjectiveId, assessment.UserId }).Distinct();

        var vocabulary = from practiced in practicedObjectives
            join course in db.EducationCourses.AsNoTracking() on practiced.CourseId equals course.Id
            join objective in db.EducationObjectives.AsNoTracking() on practiced.ObjectiveId equals objective.Id
            join item in db.EducationObjectiveStudyItems.AsNoTracking() on objective.Id equals item.ObjectiveId
            where practiced.UserId == course.UserId && course.IsPublic && course.PubliclyPublishedAt != null &&
                !course.IsDeleted && !course.IsModerationHidden &&
                objective.CourseId == course.Id && !objective.IsDeleted && !item.IsDeleted &&
                item.Status == EducationStudyItemStatus.Published &&
                (item.Kind == EducationMemoryContentType.LanguageItem || item.Kind == EducationMemoryContentType.VocabularyPair)
            orderby course.Title, course.Id, item.ObjectiveId, item.Position, item.Id
            select new EducationPublicVocabularyItemDto(item.Id, course.Id, course.Title, item.Primary,
                item.Secondary, item.LanguageCode ?? course.LanguageCode);

        var totalCount = await vocabulary.CountAsync(ct);
        var offset = (long)(pageNumber - 1) * pageSize;
        var items = offset < totalCount
            ? await vocabulary.Skip((int)offset).Take(pageSize).ToListAsync(ct)
            : [];
        return PaginatedResponse<EducationPublicVocabularyItemDto>.Ok(items, pageNumber, pageSize, totalCount);
    }
}
