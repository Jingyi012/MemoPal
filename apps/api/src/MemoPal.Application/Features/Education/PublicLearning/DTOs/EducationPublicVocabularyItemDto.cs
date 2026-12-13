namespace MemoPal.Application.Features.Education.PublicLearning.DTOs;

public sealed record EducationPublicVocabularyItemDto(
    string StudyItemId, string CourseId, string CourseTitle, string Word, string? Meaning, string? LanguageCode);
