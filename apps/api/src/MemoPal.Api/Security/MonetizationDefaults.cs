using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Api.Security;

internal static class MonetizationDefaults
{
    public static async Task SeedAsync(IAppDbContext db, CancellationToken ct)
    {
        var defaults = new Dictionary<string, string>
        {
            [SystemSettingKeys.GrowthReferralProgramConfig] = "referrals",
            [AiSettings.Credits] = "credits",
            [AiSettings.Rewards] = "rewards",
            [SystemSettingKeys.PremiumSubscription] = "premium"
        };
        var keys = defaults.Keys.ToArray();
        var existing = await db.SystemSettings.IgnoreQueryFilters().Where(x => keys.Contains(x.Key))
            .Select(x => x.Key).ToListAsync(ct);
        foreach (var (key, file) in defaults)
        {
            if (existing.Contains(key)) continue;
            using var stream = typeof(MonetizationDefaults).Assembly.GetManifestResourceStream($"Monetization.{file}.json")
                ?? throw new InvalidOperationException($"Missing {file} defaults.");
            using var reader = new StreamReader(stream);
            var json = await reader.ReadToEndAsync(ct);
            if (key.StartsWith("ai.", StringComparison.Ordinal)) AiSettings.Validate(key, json);
            db.SystemSettings.Add(new SystemSetting
            {
                Id = Guid.NewGuid().ToString("N"), Key = key, Value = json, CreatedBy = "system", UpdatedBy = "system"
            });
        }
    }
}
