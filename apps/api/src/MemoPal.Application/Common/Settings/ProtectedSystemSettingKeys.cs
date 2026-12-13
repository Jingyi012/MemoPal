namespace MemoPal.Application.Common.Settings;

public static class ProtectedSystemSettingKeys
{
    public const string LegacyJourneyPublication = "journey.publication";
    public const string PrivateLearningSettingsPrefix = "private.learning-settings.";

    public static bool IsPrivateLearningSetting(string key) =>
        key.StartsWith(PrivateLearningSettingsPrefix, StringComparison.OrdinalIgnoreCase);
}
