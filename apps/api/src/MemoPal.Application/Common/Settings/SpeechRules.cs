using System.Text.Json;
using System.Text.Json.Serialization;

namespace MemoPal.Application.Common.Settings;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record SpeechRules(string[] Languages, bool AcceptCloseAlternative)
{
    public static readonly string[] Supported = ["en-US", "en-GB", "zh-CN", "zh-TW", "ms-MY", "ja-JP", "ko-KR",
        "fr-FR", "es-ES", "de-DE", "it-IT", "pt-BR", "id-ID", "th-TH", "vi-VN", "hi-IN", "ar-SA"];
    public static SpeechRules Default => new(Supported, true);

    public static SpeechRules? Parse(string json)
    {
        try
        {
            var rules = JsonSerializer.Deserialize<SpeechRules>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web)
            {
                RespectRequiredConstructorParameters = true, AllowDuplicateProperties = false,
                NumberHandling = JsonNumberHandling.Strict
            });
            return rules is { Languages.Length: > 0 }
                && rules.Languages.Distinct().Count() == rules.Languages.Length
                && rules.Languages.All(Supported.Contains) ? rules : null;
        }
        catch (JsonException) { return null; }
    }
}
