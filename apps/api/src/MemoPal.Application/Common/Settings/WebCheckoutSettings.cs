using System.Text.Json;

namespace MemoPal.Application.Common.Settings;

public sealed record WebCheckoutSettings(bool Enabled, string AndroidProvider)
{
    public static bool IsEnabled(string? json) => Parse(json)?.Enabled == true;
    public static bool IsValid(string json) => Parse(json) != null;
    public static WebCheckoutSettings FromJson(string? json) => Parse(json) ?? new(false, "googlePlay");

    private static WebCheckoutSettings? Parse(string? json)
    {
        if (string.IsNullOrWhiteSpace(json)) return null;
        try
        {
            using var doc = JsonDocument.Parse(json);
            var root = doc.RootElement;
            if (root.ValueKind != JsonValueKind.Object ||
                !root.TryGetProperty("enabled", out var enabled) ||
                enabled.ValueKind is not (JsonValueKind.True or JsonValueKind.False)) return null;

            var hasProvider = root.TryGetProperty("androidProvider", out var channel);
            if (root.EnumerateObject().Count() != (hasProvider ? 2 : 1)) return null;
            if (!hasProvider) return new(enabled.GetBoolean(), "googlePlay");
            if (channel.ValueKind != JsonValueKind.String || channel.GetString() is not ("stripe" or "googlePlay"))
                return null;
            return new(enabled.GetBoolean(), channel.GetString()!);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
