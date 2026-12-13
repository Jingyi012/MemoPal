using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record PreparePersonalWordPracticeCommand(string UserId, string CourseId) : IRequest<ApiResponse<int>>;

public sealed class PreparePersonalWordPracticeHandler(IAppDbContext db) : IRequestHandler<PreparePersonalWordPracticeCommand, ApiResponse<int>>
{
    public async Task<ApiResponse<int>> Handle(PreparePersonalWordPracticeCommand command, CancellationToken ct)
    {
        var course = await db.EducationCourses.Include(item => item.Objectives).ThenInclude(item => item.StudyItems)
            .Include(item => item.Assessments).ThenInclude(item => item.Questions)
            .SingleOrDefaultAsync(item => item.Id == command.CourseId && item.Id.StartsWith("import-") && item.UserId == command.UserId &&
                !item.IsPublic && !item.IsDeleted && !item.IsModerationHidden, ct)
            ?? throw new NotFoundAppException("Private learning content not found.");
        var allItems = course.Objectives.Where(item => !item.IsDeleted).SelectMany(item => item.StudyItems).Where(item => !item.IsDeleted).ToArray();
        if (allItems.Length == 0 || allItems.Any(item => item.Status != EducationStudyItemStatus.Published)) return ApiResponse<int>.Ok(0);
        if (await RecoverExistingMemoryCourseAnswers.AttachAsync(db, command.UserId, course, ct))
        {
            await db.SaveChangesAsync(ct);
        }
        var count = 0;
        var createdIds = new List<string>();
        foreach (var objective in course.Objectives.Where(item => !item.IsDeleted))
        {
            if (objective.StudyItems.Any(item => !item.IsDeleted && (string.IsNullOrWhiteSpace(item.Primary) ||
                (string.IsNullOrWhiteSpace(item.LanguageCode) && string.IsNullOrWhiteSpace(course.LanguageCode))))) continue;
            var items = objective.StudyItems.Where(item => !item.IsDeleted && !string.IsNullOrWhiteSpace(item.Primary))
                .OrderBy(item => item.Position).ThenBy(item => item.Id)
                .DistinctBy(item => (item.Primary, Prompt: PersonalWordQuestionPrompt.Create(item.LanguageCode ?? course.LanguageCode, item.Primary, item.Secondary)))
                .Take(100).ToArray();
            if (items.Length == 0) continue;
            var id = PersonalWordQuestionPrompt.AssessmentId(course.Id, objective.Id);
            // Keep a fully compatible existing assessment and its progress. Otherwise add a
            // separate word assessment; authored questions and their history remain intact.
            var compatible = course.Assessments.Any(assessment => !assessment.IsDeleted && assessment.Status == EducationAssessmentStatuses.Published &&
                assessment.Questions.Count(question => !question.IsDeleted && question.ObjectiveId == objective.Id) == items.Length &&
                assessment.Questions.All(question => question.IsDeleted || question.ObjectiveId == objective.Id) &&
                items.All(item => assessment.Questions.Count(question => !question.IsDeleted && question.ObjectiveId == objective.Id &&
                    question.Type == "fill-blank" && question.FillMode == "text" && question.Prompt == PersonalWordQuestionPrompt.Create(item.LanguageCode ?? course.LanguageCode, item.Primary, item.Secondary) &&
                    GetPersonalStudyCourseHandler.MatchesWord(question, item.Primary)) == 1));
            if (compatible) continue;
            // A deleted assessment must not be resurrected or replaced with an unrelated session.
            if (await db.EducationAssessments.IgnoreQueryFilters().AnyAsync(item => item.Id == id, ct)) continue;
            var assessment = new EducationAssessment { Id = id, CourseId = course.Id, UserId = command.UserId, Title = objective.Title };
            foreach (var item in items)
            {
                var prompt = PersonalWordQuestionPrompt.Create(item.LanguageCode ?? course.LanguageCode, item.Primary, item.Secondary);
                assessment.Questions.Add(EducationQuestionSeedFactory.Create(new EducationQuestionRequest(null, prompt, "fill-blank", "text", 1,
                    objective.Id, AllowedTextAnswers: [item.Primary], TrimTextAnswers: true, IgnoreCase: true), id, assessment.Questions.Count + 1));
            }
            assessment.Publish(DateTime.UtcNow);
            db.EducationAssessments.Add(assessment);
            createdIds.Add(id);
            count++;
        }
        if (count > 0)
        {
            try { await db.SaveChangesAsync(ct); }
            catch (DbUpdateException)
            {
                db.ClearTracking();
                var existing = await db.EducationAssessments.AsNoTracking().CountAsync(item => createdIds.Contains(item.Id) && item.CourseId == command.CourseId && !item.IsDeleted, ct);
                if (existing != createdIds.Count) throw;
                count = 0;
            }
        }
        return ApiResponse<int>.Ok(count);
    }
}
