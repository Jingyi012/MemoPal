using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.SeedData.Monetization;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Api.Security;

internal static class MonetizationSeeder
{
    public static async Task SeedAsync(IAppDbContext db, CancellationToken ct)
    {
        var keys = MonetizationDefaults.Keys.ToArray();
        var existing = await db.SystemSettings.IgnoreQueryFilters().Where(x => keys.Contains(x.Key))
            .Select(x => x.Key).ToListAsync(ct);
        foreach (var key in keys)
        {
            if (existing.Contains(key)) continue;
            var json = MonetizationDefaults.Read(key);
            db.SystemSettings.Add(new SystemSetting
            {
                Id = Guid.NewGuid().ToString("N"), Key = key, Value = json, CreatedBy = "system", UpdatedBy = "system"
            });
        }
    }
}
