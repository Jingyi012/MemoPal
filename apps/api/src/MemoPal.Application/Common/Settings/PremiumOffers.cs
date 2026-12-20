using System.Text.Json;
using System.Text.RegularExpressions;

namespace MemoPal.Application.Common.Settings;

public static partial class PremiumOffers
{
    // Trial claims are generated from a verified store offer, never from static marketing copy.
    [GeneratedRegex(@"free[ -]?trial|trial.{0,8}days?|\d+[- ]*days?\s+free|免费试用|试用期|\d+\s*天免费", RegexOptions.IgnoreCase)]
    private static partial Regex TrialClaim();

    public static string? Validate(string value)
    {
        if (CreditRewards.MonthlyCredits(value) is null)
            return "Monthly credits must be a whole number from 0 to 1,000,000.";
        using var json = JsonDocument.Parse(value);
        var root = json.RootElement;
        if (ContainsClaim(root)) return "Remove trial promises from static copy. Use trial days on each plan.";
        var enabled = root.TryGetProperty("subscribeButton", out var button) && button.ValueKind == JsonValueKind.Object &&
            button.TryGetProperty("enabled", out var toggle) && toggle.ValueKind == JsonValueKind.True;
        var active = false;
        if (root.TryGetProperty("plans", out var plans))
        {
            if (plans.ValueKind != JsonValueKind.Array) return "Invalid plans.";
            var ids = new HashSet<string>(StringComparer.Ordinal);
            foreach (var plan in plans.EnumerateArray())
            {
                if (plan.ValueKind != JsonValueKind.Object) return "Invalid plan.";
                foreach (var field in new[] { "key", "name", "price", "label" })
                    if (!plan.TryGetProperty(field, out var text) || text.ValueKind != JsonValueKind.String ||
                        string.IsNullOrWhiteSpace(text.GetString())) return $"Missing plan {field}.";
                var id = plan.GetProperty("key").GetString()!;
                if (id != id.Trim() || id.Length > 128 || !ids.Add(id)) return "Invalid or duplicate product ID.";
                if (plan.TryGetProperty("trialDays", out var trial) && (trial.ValueKind != JsonValueKind.Number ||
                    !trial.TryGetInt32(out var days) || days is < 0 or > 365)) return "Trial days must be an integer from 0 to 365.";
                active |= plan.TryGetProperty("isActive", out var visible) && visible.ValueKind == JsonValueKind.True;
            }
        }
        return enabled && !active ? "Enable at least one plan before enabling checkout." : null;
    }

    private static bool ContainsClaim(JsonElement item) => item.ValueKind switch
    {
        JsonValueKind.Object => item.EnumerateObject().Any(p => p.Name is not ("key" or "androidOfferId" or "androidBasePlanId") && ContainsClaim(p.Value)),
        JsonValueKind.Array => item.EnumerateArray().Any(ContainsClaim),
        JsonValueKind.String => TrialClaim().IsMatch(item.GetString()!),
        _ => false
    };
}
