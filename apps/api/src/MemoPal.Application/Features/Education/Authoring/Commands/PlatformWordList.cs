using MemoPal.Application.Common.Exceptions;

namespace MemoPal.Application.Features.Education.Authoring;

// The administrator endpoint accepts plain words only. Never transfer a private
// draft, generation, study folder or personal word image to the shared catalog.
public sealed record PlatformWordList(string Title, string LanguageCode, IReadOnlyList<PlatformWord> Entries,
    int? GroupSize = null, string? CoverImagePath = null)
{
    public CreateStudyCourseDraftCommand ToDraft()
    {
        if (Entries is null || Entries.Any(word => word is null))
            throw new ValidationAppException("Provide a valid word list.");
        return new(AuthoringValidation.SystemOwnerId, new(Title, LanguageCode,
            Entries.Select(word => new StudyCourseDraftEntry(word.Text, word.Meaning)).ToArray(),
            GroupSize, StartLearning: true, EnsureWordPractice: true, CoverImagePath: CoverImagePath));
    }
}

public sealed record PlatformWord(string Text, string? Meaning);
