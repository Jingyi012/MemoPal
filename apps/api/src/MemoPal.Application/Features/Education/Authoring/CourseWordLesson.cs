using System.Security.Cryptography;
using System.Text.Json;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;

namespace MemoPal.Application.Features.Education.Authoring;

public static class CourseWordLesson
{
    public static EducationAssessment Create(EducationCourse course, EducationObjective objective, DateTime now)
    {
        var words = objective.StudyItems.Where(x => !x.IsDeleted && x.Status == EducationStudyItemStatus.Published)
            .OrderBy(x => x.Position).ThenBy(x => x.Id, StringComparer.Ordinal).ToArray();
        if (words.Length is 0 or > 100 || words.Any(x => string.IsNullOrWhiteSpace(x.Primary) ||
            x.Primary.Length > 120 || string.IsNullOrWhiteSpace(x.LanguageCode ?? course.LanguageCode)))
            throw new ValidationAppException("Publish 1–100 words with a language and up to 120 characters per word.");
        var revision = JsonSerializer.SerializeToUtf8Bytes(new { objective.Id, objective.Title, course.LanguageCode,
            Words = words.Select(w => new { w.Id, w.ContentVersion, w.Primary, w.Secondary, w.LanguageCode }) });
        var id = "public-word-" + Convert.ToHexStringLower(SHA256.HashData(revision))[..40];
        var lesson = new EducationAssessment { Id = id, CourseId = course.Id, UserId = course.UserId, Title = objective.Title };
        foreach (var word in words)
        {
            var position = lesson.Questions.Count + 1;
            var prompt = PersonalWordQuestionPrompt.Create(word.LanguageCode ?? course.LanguageCode, word.Primary, word.Secondary);
            var question = EducationQuestionSeedFactory.Create(new EducationQuestionRequest(null, prompt, "fill-blank", "text", 1,
                objective.Id, AllowedTextAnswers: [word.Primary], TrimTextAnswers: true, IgnoreCase: true), id, position);
            question.Id = $"{id}-q{position:D2}";
            lesson.Questions.Add(question);
        }
        lesson.Publish(now, true);
        return lesson;
    }
}
