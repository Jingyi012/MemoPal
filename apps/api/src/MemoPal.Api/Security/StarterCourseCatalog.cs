using System.Text.Json;
using System.Text.Json.Serialization;

namespace MemoPal.Api.Security;

internal sealed record CourseSeed(string Id, string Title, string SubjectId, string Language,
    IReadOnlyList<UnitSeed> Units, string Description, int OriginalUnitCount)
{
    public string LanguageCode => (SubjectId, Language) switch
    {
        ("english", "en-US" or "en") => "en",
        ("chinese", "zh-CN" or "zh-Hans") => "zh-Hans",
        ("malay", "ms-MY" or "ms") => "ms",
        _ => throw new InvalidDataException($"Unsupported language in starter course {Id}.")
    };
}
internal sealed record UnitSeed(string Id, string Title, IReadOnlyList<LessonSeed> Lessons);
internal sealed record LessonSeed(string Id, string Title, IReadOnlyList<WordSeed> Words);
internal sealed record WordSeed(string Id, string Name, string Meaning);

internal static class StarterCourseCatalog
{
    private const string Prefix = "MemoPal.Api.Security.StarterCourses.";
    public static IReadOnlyList<CourseSeed> Courses { get; } = Load();

    private static List<CourseSeed> Load()
    {
        var assembly = typeof(StarterCourseCatalog).Assembly;
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web)
        {
            RespectRequiredConstructorParameters = true,
            RespectNullableAnnotations = true,
            AllowDuplicateProperties = false,
            UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow
        };
        var courses = new List<CourseSeed>();
        foreach (var name in assembly.GetManifestResourceNames().Where(n => n.StartsWith(Prefix, StringComparison.Ordinal))
                     .Order(StringComparer.Ordinal))
        {
            using var stream = assembly.GetManifestResourceStream(name)!;
            var course = JsonSerializer.Deserialize<CourseSeed>(stream, options);
            if (course is null || name != $"{Prefix}{course.Id}.json")
                throw new InvalidDataException($"Invalid starter course resource {name}.");
            Validate(course);
            courses.Add(course);
        }
        return courses.Count > 0 ? courses : throw new InvalidDataException("Missing starter courses.");
    }

    private static void Validate(CourseSeed course)
    {
        var id = $"system-v2-{course.Id}";
        _ = course.LanguageCode;
        void Require(bool valid, string field)
        {
            if (!valid) throw new InvalidDataException($"Invalid {field} in {id}.");
        }
        Require(Text(course.Title, 200) && Text(course.Description, 500), "metadata");
        Require(course.OriginalUnitCount > 0 && course.OriginalUnitCount < course.Units.Count, "original outline");
        var unitIds = new HashSet<string>();
        var lessonIds = new HashSet<string>();
        var titles = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var unit in course.Units)
        {
            Require(Text(unit.Id, 64) && unitIds.Add(unit.Id) && $"{id}-unit-{unit.Id}".Length <= 64 &&
                Text(unit.Title, 200) && unit.Lessons.Count > 0, "unit");
            foreach (var lesson in unit.Lessons)
            {
                Require(Text(lesson.Id, 64) && lessonIds.Add(lesson.Id) && $"{id}-{lesson.Id}-study-01".Length <= 64 &&
                    Text(lesson.Title, 200) && titles.Add(lesson.Title), "lesson");
                Require(lesson.Words.Count is >= 2 and <= 10, "room capacity");
                var keys = new HashSet<string>();
                var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                foreach (var word in lesson.Words)
                    Require(Text(word.Id, 64) && keys.Add(word.Id) && Text(word.Name, 120) &&
                        names.Add(word.Name) && Text(word.Meaning, 200), $"word in {lesson.Id}");
            }
        }
        Require(lessonIds.Count == 10, "lesson count");
    }

    private static bool Text(string value, int max) =>
        !string.IsNullOrWhiteSpace(value) && value.Length <= max && value.Trim() == value;
}
