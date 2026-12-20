using MemoPal.Application.Common.Settings;

namespace MemoPal.Application.SeedData.Monetization;

public static class MonetizationDefaults
{
    private static readonly Dictionary<string, string> Files = new(StringComparer.Ordinal)
    {
        [AiSettings.Credits] = "credits",
        [AiSettings.Rewards] = "rewards",
        [SystemSettingKeys.PremiumSubscription] = "premium",
        [SystemSettingKeys.GrowthReferralProgramConfig] = "referrals"
    };

    public static IEnumerable<string> Keys => Files.Keys;

    public static string Read(string key)
    {
        var file = Files[key];
        using var stream = typeof(MonetizationDefaults).Assembly.GetManifestResourceStream($"Monetization.{file}.json")
            ?? throw new InvalidOperationException($"Missing {file} defaults.");
        using var reader = new StreamReader(stream);
        var json = reader.ReadToEnd();
        if (key is AiSettings.Credits or AiSettings.Rewards) AiSettings.Validate(key, json);
        if (key == SystemSettingKeys.PremiumSubscription && PremiumOffers.Validate(json) is { } error)
            throw new InvalidOperationException(error);
        return json;
    }
}
