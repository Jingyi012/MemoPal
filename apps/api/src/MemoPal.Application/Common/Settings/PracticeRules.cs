using System.Text.Json;
using System.Text.Json.Serialization;

namespace MemoPal.Application.Common.Settings;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record PracticeRules(
    int ListeningLimit,
    int SpeakingLimit,
    int ListeningChoices,
    int InitialSpellingWords,
    int DictationsBetweenTiles,
    bool IncludePicture,
    bool IncludeMeaning,
    int MatchingChoices = 3)
{
    public static PracticeRules Default { get; } = new(5, 3, 4, 2, 1, true, true);

    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        RespectRequiredConstructorParameters = true,
        NumberHandling = JsonNumberHandling.Strict,
        AllowDuplicateProperties = false
    };

    public static PracticeRules? Parse(string json)
    {
        try
        {
            var rules = JsonSerializer.Deserialize<PracticeRules>(json, Options);
            return rules is
            {
                ListeningLimit: >= 1 and <= 10,
                SpeakingLimit: >= 1 and <= 10,
                ListeningChoices: >= 2 and <= 4,
                MatchingChoices: >= 2 and <= 4,
                InitialSpellingWords: >= 1 and <= 2,
                DictationsBetweenTiles: >= 1 and <= 4
            } ? rules : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
