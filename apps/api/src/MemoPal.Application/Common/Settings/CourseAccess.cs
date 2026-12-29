using System.Text.Json;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Common.Settings;

public sealed record CourseAccess(bool MultiLessonPremiumOnly = false, bool WordPhotosPremiumOnly = false,
    bool CustomCoverPremiumOnly = false)
{
    public static async Task<CourseAccess> RulesAsync(IAppDbContext db, CancellationToken ct)
    {
        var raw = await db.SystemSettings.AsNoTracking().Where(x => !x.IsDeleted && x.Key == SystemSettingKeys.FeatureLimits)
            .Select(x => x.Value).FirstOrDefaultAsync(ct);
        return raw is null ? new CourseAccess() : Parse(raw);
    }

    public static async Task<CourseAccess> ForUserAsync(IAppDbContext db, string userId, CancellationToken ct)
    {
        var rules = await RulesAsync(db, ct);
        if (rules == new CourseAccess() || !await HasSubscriptionAsync(db, userId, ct)) return rules;
        return new CourseAccess();
    }

    public static CourseAccess Parse(string value)
    {
        using var doc = JsonDocument.Parse(value);
        var root = doc.RootElement;
        if (root.ValueKind == JsonValueKind.String) return ParseObject(root.GetString()!);
        return ParseObject(value);
    }

    private static CourseAccess ParseObject(string value) =>
        JsonSerializer.Deserialize<CourseAccess>(value, new JsonSerializerOptions(JsonSerializerDefaults.Web))
            ?? throw new JsonException();

    public static async Task<bool> HasSubscriptionAsync(IAppDbContext db, string userId, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        return await db.UserSubscriptions.AnyAsync(x => x.UserId == userId && !x.IsDeleted &&
            x.StartedAt <= now && (x.Status == "active" || x.Status == "canceled") && (!x.ExpiresAt.HasValue || x.ExpiresAt > now), ct);
    }

    public void Check(bool multiple, bool photos, bool cover)
    {
        var feature = multiple && MultiLessonPremiumOnly ? "Creating multiple lessons"
            : photos && WordPhotosPremiumOnly ? "Adding word photos"
            : cover && CustomCoverPremiumOnly ? "Uploading a course cover" : null;
        if (feature is not null)
            throw new AppException(feature + " requires Premium.", 403);
    }
}
