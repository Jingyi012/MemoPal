using System.Text.Json;
using System.Text.Json.Serialization;

namespace MemoPal.Application.Common.Settings;

public sealed record TrialWord(string English, string Chinese, string Malay, string Clue)
{
    internal bool Valid() => ValidText(English, 32) && ValidText(Chinese, 32)
        && ValidText(Malay, 32) && ValidText(Clue, 100)
        && !StringComparer.OrdinalIgnoreCase.Equals(English, Clue);

    private static bool ValidText(string value, int max) =>
        !string.IsNullOrWhiteSpace(value) && value.Length <= max && value.Trim() == value && !value.Any(char.IsControl);
}

public sealed record TrialLevel(TrialWord[] Words, bool Speak, bool Picture, bool Meaning, bool Spell, bool Write)
{
    internal bool Valid() => Words is { Length: >= 3 and <= 5 }
        && Words.All(word => word?.Valid() == true)
        && Unique(w => w.English) && Unique(w => w.Chinese) && Unique(w => w.Malay) && Unique(w => w.Clue);

    private bool Unique(Func<TrialWord, string> field) =>
        Words.Select(field).Distinct(StringComparer.OrdinalIgnoreCase).Count() == Words.Length;
}

public sealed record TrialRules(TrialLevel Beginner, TrialLevel Some, TrialLevel Confident)
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        RespectRequiredConstructorParameters = true,
        AllowDuplicateProperties = false
    };

    public static TrialRules? Parse(string json)
    {
        try
        {
            var rules = JsonSerializer.Deserialize<TrialRules>(json, Options);
            return rules?.Beginner?.Valid() == true && rules.Some?.Valid() == true
                && rules.Confident?.Valid() == true ? rules : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
