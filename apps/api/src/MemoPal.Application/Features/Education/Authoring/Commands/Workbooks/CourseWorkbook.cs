using System.Text;
using System.Text.RegularExpressions;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Features.Education.Authoring.DTOs;
using MemoPal.Application.Features.Education.StudyItems;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record WorkbookBatch(IReadOnlyList<CourseWorkbook> Books, bool ConfirmPublicAppend = false)
{
    internal WorkbookDestination?[] Validate()
    {
        if (Books is null or { Count: 0 or > 12 } || Books.Any(b => b is null))
            throw new ValidationAppException("workbook.structure");
        var destinations = Books.Select(book => book.Validate()).ToArray();
        if (destinations.Any(target => (target is null) != (destinations[0] is null)))
            throw new ValidationAppException("workbook.confirm");
        if (Books.Select(b => CourseWorkbook.Canonical(b.Title)).Distinct().Count() != Books.Count)
            throw new ValidationAppException("workbook.duplicate");
        return destinations;
    }
}
public sealed record WorkbookResult(string CourseId, bool AlreadyExists);
public sealed record WorkbookLesson(string Title, bool ContinueUnit, IReadOnlyList<WorkbookWord> Entries, string? UnitTitle = null);
public sealed record WorkbookWord(string Text, string? Meaning = null, string? PictureKey = null,
    string? Phonetic = null, string? Extra = null, string? Hint = null)
{
    internal EducationObjectiveStudyItemRequest Normalize(string key, int position, string language) =>
        EducationStudyItemValidation.Normalize(new(key, position, "LanguageItem", Text, Meaning,
            Phonetic, Extra, Hint, LanguageCode: language));
}

public sealed record CourseWorkbook(string Title, string LanguageCode, IReadOnlyList<WorkbookLesson> Units,
    string? SubjectCode = null, string? LearningStage = null, string? DestinationId = null)
{
    internal static string Canonical(string value) => value.Normalize(NormalizationForm.FormKC).Trim().ToLowerInvariant();

    internal WorkbookDestination? Validate()
    {
        AuthoringValidation.Title(Title, "Course");
        if (EducationStudyItemValidation.Language(LanguageCode) is null ||
            Units is null or { Count: 0 or > 50 } ||
            Units.Any(u => u is null || u.Entries is null or { Count: 0 or > 50 }) ||
            Units[0].ContinueUnit || Units.Sum(u => u.Entries.Count) > 50)
            throw new ValidationAppException("workbook.structure");

        var words = new HashSet<string>();
        foreach (var lesson in Units)
        {
            AuthoringValidation.Title(lesson.Title, "Lesson");
            if (lesson.UnitTitle is not null) AuthoringValidation.Title(lesson.UnitTitle, "Unit");
            foreach (var word in lesson.Entries)
            {
                if (word is null || string.IsNullOrWhiteSpace(word.Text) || !words.Add(Canonical(word.Text)))
                    throw new ValidationAppException("workbook.words");
            }
        }

        var match = Regex.Match(Title, @"^(.+?)\s*·\s*([0-9]+)\s*·\s*(.+)$");
        if (!match.Success) return null;
        if (!int.TryParse(match.Groups[2].Value, out var number) || number is < 1 or > 50)
            throw new ValidationAppException("workbook.sequence");
        if (number == 1) return null;
        var course = match.Groups[1].Value.Trim();
        var unit = AuthoringValidation.Title(match.Groups[3].Value, "Unit");
        if (Units.Skip(1).Any(u => !u.ContinueUnit) || Regex.IsMatch(unit, @"\(\d+/\d+\)$") ||
            Units.Select(u => Canonical(u.Title)).Distinct().Count() != Units.Count)
            throw new ValidationAppException("workbook.structure");
        // Legacy Year 3 workbooks include the school type in the subject name.
        return new(course == "Bahasa Melayu Tahun 3 SJK" ? "Bahasa Melayu Tahun 3" : course, number, unit);
    }
}

internal sealed record WorkbookDestination(string Course, int Number, string Unit);

public interface IWorkbookPictures
{
    Task<string[]> MissingAsync(string[] keys, CancellationToken ct);
    Task VerifyAsync(IReadOnlyDictionary<string, string?> expected, CancellationToken ct);
    Task AssignAsync(IReadOnlyDictionary<string, string> links, CancellationToken ct);
}
