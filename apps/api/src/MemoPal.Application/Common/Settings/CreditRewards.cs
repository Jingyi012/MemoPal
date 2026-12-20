using System.Text.Json;
using System.Text.Json.Serialization;

namespace MemoPal.Application.Common.Settings;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record CreditRewards(bool Enabled, int Welcome, int Onboarding, int FirstCourse,
    int FirstRecall, int FirstReview, int Achievement, int SevenDays, int ThirtyDays, int RewardDays, int SubscriptionDays)
{
    public static CreditRewards? Parse(string json)
    {
        try
        {
            var value = JsonSerializer.Deserialize<CreditRewards>(json, JsonSerializerOptions.Web);
            if (value is not { RewardDays: >= 1 and <= 365, SubscriptionDays: >= 1 and <= 365 }) return null;
            int[] amounts = [value.Welcome, value.Onboarding, value.FirstCourse, value.FirstRecall,
                value.FirstReview, value.Achievement, value.SevenDays, value.ThirtyDays];
            return amounts.All(x => x is >= 0 and <= 10000) ? value : null;
        }
        catch (JsonException) { return null; }
    }

    public static int? MonthlyCredits(string json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            return doc.RootElement.ValueKind == JsonValueKind.Object &&
                doc.RootElement.TryGetProperty("monthlyAiCredits", out var amount) &&
                amount.ValueKind == JsonValueKind.Number && amount.TryGetInt32(out var value) &&
                value is >= 0 and <= 1_000_000 ? value : null;
        }
        catch (JsonException) { return null; }
    }
}
