using System.Text.Json;

namespace MemoPal.Application.Common.Settings;

public static class WebCheckoutSettings
{
    public static bool IsEnabled(string? json) => Read(json) == true;

    public static bool IsValid(string json) => Read(json).HasValue;

    private static bool? Read(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object || root.EnumerateObject().Count() != 1 ||
                !root.TryGetProperty("enabled", out var enabled)) return null;
            return enabled.ValueKind is JsonValueKind.True or JsonValueKind.False ? enabled.GetBoolean() : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
