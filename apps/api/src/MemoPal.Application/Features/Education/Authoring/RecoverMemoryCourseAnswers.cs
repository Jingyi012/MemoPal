using System.Text.Json;
using System.Text.Json.Nodes;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

internal static class RecoverMemoryCourseAnswers
{
    public static async Task<bool> AttachAsync(IAppDbContext db, string userId, string oldCourseId, string oldObjectiveId,
        EducationCourse course, EducationObjective objective, CancellationToken ct, EducationAssessment? existingAssessment = null)
    {
        var oldCourse = await db.EducationCourses.IgnoreQueryFilters().AsNoTracking().SingleOrDefaultAsync(x =>
            x.Id == oldCourseId && x.UserId == userId && !x.IsPublic, ct);
        if (oldCourse?.LanguageCode != course.LanguageCode) return false;
        var items = objective.StudyItems.OrderBy(x => x.Position).ThenBy(x => x.Id)
            .DistinctBy(x => (x.Primary, Prompt: PersonalWordQuestionPrompt.Create(course.LanguageCode, x.Primary, x.Secondary))).Take(100).ToArray();
        if (items.Length == 0) return false;
        var assessmentId = PersonalWordQuestionPrompt.AssessmentId(course.Id, objective.Id);
        var assessment = new EducationAssessment { Id = assessmentId, CourseId = course.Id, UserId = userId, Title = objective.Title };
        foreach (var item in items)
        {
            var prompt = PersonalWordQuestionPrompt.Create(course.LanguageCode, item.Primary, item.Secondary);
            assessment.Questions.Add(EducationQuestionSeedFactory.Create(new EducationQuestionRequest(null, prompt, "fill-blank", "text", 1,
                objective.Id, AllowedTextAnswers: [item.Primary], TrimTextAnswers: true, IgnoreCase: true), assessmentId, assessment.Questions.Count + 1));
        }
        if (existingAssessment is not null)
        {
            if (existingAssessment.Id != assessmentId || existingAssessment.Status != EducationAssessmentStatuses.Published ||
                existingAssessment.Questions.Count(x => !x.IsDeleted) != assessment.Questions.Count ||
                assessment.Questions.Any(q => existingAssessment.Questions.Count(x => !x.IsDeleted && x.ObjectiveId == objective.Id && Equivalent(x, q)) != 1) ||
                await db.EducationGuidedLearningSessions.AnyAsync(x => x.UserId == userId && x.AssessmentId == assessmentId && !x.IsDeleted, ct)) return false;
            assessment = existingAssessment;
        }
        var oldAssessments = await db.EducationAssessments.AsNoTracking().Include(x => x.Questions).Where(x =>
            x.CourseId == oldCourseId && !x.IsDeleted && x.Status == EducationAssessmentStatuses.Published).ToListAsync(ct);
        var sessions = await db.EducationGuidedLearningSessions.AsNoTracking().Include(x => x.Questions).Where(x =>
            x.UserId == userId && x.CourseId == oldCourseId && !x.IsDeleted).ToListAsync(ct);
        var matches = new List<(EducationGuidedLearningSession Session, Dictionary<string, EducationGuidedLearningQuestionProgress> Progress)>();
        foreach (var oldAssessment in oldAssessments)
        {
            var oldQuestions = oldAssessment.Questions.Where(x => !x.IsDeleted && x.ObjectiveId == oldObjectiveId).ToArray();
            if (oldQuestions.Length != assessment.Questions.Count || oldAssessment.Questions.Count(x => !x.IsDeleted) != oldQuestions.Length) continue;
            var session = sessions.SingleOrDefault(x => x.AssessmentId == oldAssessment.Id && x.AssessmentVersion == oldAssessment.Version);
            if (session is null) continue;
            var map = new Dictionary<string, EducationGuidedLearningQuestionProgress>(StringComparer.Ordinal);
            foreach (var question in assessment.Questions)
            {
                var same = oldQuestions.Where(old => Equivalent(old, question)).ToArray();
                if (same.Length != 1) break;
                var progress = session.Questions.SingleOrDefault(x => !x.IsDeleted && x.QuestionId == same[0].Id);
                if (progress is null) break;
                map[question.Id] = progress;
            }
            if (map.Count == assessment.Questions.Count && session.Questions.Count(x => !x.IsDeleted) == map.Count) matches.Add((session, map));
        }
        if (matches.Count != 1) return false;
        if (existingAssessment is null) assessment.Publish(DateTime.UtcNow);
        var match = matches[0];
        var recovered = new EducationGuidedLearningSession { UserId = userId, CourseId = course.Id,
            AssessmentId = assessment.Id, AssessmentVersion = assessment.Version, StartedAtUtc = match.Session.StartedAtUtc,
            CompletedAtUtc = match.Session.CompletedAtUtc };
        foreach (var question in assessment.Questions.OrderBy(x => x.Position))
        {
            var previous = match.Progress[question.Id];
            recovered.Questions.Add(new EducationGuidedLearningQuestionProgress { QuestionId = question.Id,
                Position = question.Position - 1, AttemptCount = previous.AttemptCount, FirstTryCorrect = previous.FirstTryCorrect,
                Missed = previous.Missed, Solved = previous.Solved, LatestCorrect = previous.LatestCorrect });
        }
        if (existingAssessment is null) course.Assessments.Add(assessment);
        db.EducationGuidedLearningSessions.Add(recovered);
        return true;
    }

    private static bool Equivalent(EducationQuestion old, EducationQuestion current) => old.Type == current.Type &&
        old.FillMode == current.FillMode && old.Prompt == current.Prompt && old.MaxScore == current.MaxScore &&
        JsonEquivalent(old.OptionsJson, current.OptionsJson) && JsonEquivalent(old.AnswerKeyJson, current.AnswerKeyJson) && old.Explanation == current.Explanation;

    private static bool JsonEquivalent(string left, string right)
    {
        try { return JsonNode.DeepEquals(JsonNode.Parse(left), JsonNode.Parse(right)); }
        catch (JsonException) { return false; }
    }
}
