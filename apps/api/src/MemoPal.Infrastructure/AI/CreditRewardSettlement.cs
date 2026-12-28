using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Infrastructure.AI;

// Called inside the wallet lock. Stable references survive retries, policy changes and expiry.
internal sealed class CreditRewardSettlement(AppDbContext db, string userId, DateTime now)
{
    private readonly List<AiRewardGoal> goals = [];
    private readonly HashSet<string> issued = new(StringComparer.Ordinal);
    private string Reference(string key) => $"benefit:{userId}:{key}";

    internal async Task<IReadOnlyList<AiRewardGoal>> ApplyAsync(
        CreditRewards rules, int monthly, CancellationToken ct)
    {
        var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(x => x.Id == userId && !x.IsDeleted, ct);
        if (user is null) return goals;
        issued.UnionWith(await db.AiCreditGrants.IgnoreQueryFilters()
            .Where(g => g.UserId == userId && g.Reference.StartsWith("benefit:"))
            .Select(g => g.Reference).ToListAsync(ct));

        await SettlePremiumAsync(rules, monthly, ct);
        if (!rules.Enabled) return goals;

        void Once(string key, int amount, bool qualified)
        {
            if (amount == 0) return;
            if (qualified) Issue(key, amount, now.AddDays(rules.RewardDays), key);
            var earned = issued.Contains(Reference(key));
            goals.Add(new(key, amount, earned ? 1 : 0, 1, earned));
        }

        Once("welcome", rules.Welcome, true);
        Once("onboarding", rules.Onboarding, user.OnboardingStatus == OnboardingStatuses.Completed);
        var recalls = db.PracticeAttempts.AsNoTracking().Where(a => a.UserId == userId && !a.IsDeleted &&
            a.Mode == PracticeModes.Recall && a.TotalCount > 0);
        Once("firstRecall", rules.FirstRecall, issued.Contains(Reference("firstRecall")) || await recalls.AnyAsync(ct));
        Once("firstReview", rules.FirstReview, issued.Contains(Reference("firstReview")) ||
            await recalls.AnyAsync(a => a.Responses.Any(r => r.WasDueAtSubmission && !r.IsDeleted), ct));
        Once("firstCourse", rules.FirstCourse, issued.Contains(Reference("firstCourse")) ||
            (rules.FirstCourse > 0 && await CompletedCourseAsync(ct)));

        if (rules.Achievement > 0)
        {
            var badges = await db.UserMilestones.AsNoTracking()
                .Where(m => m.UserId == userId && !m.IsDeleted && m.AchievedAt != null)
                .Select(m => m.MilestoneId).ToListAsync(ct);
            foreach (var badge in badges)
                Issue("badge:" + badge, rules.Achievement, now.AddDays(rules.RewardDays), "achievement");
            goals.Add(new("achievement", rules.Achievement, badges.Count, 0, false));
        }

        if (rules.SevenDays > 0 || rules.ThirtyDays > 0)
        {
            var dates = await recalls.Select(a => a.CreatedAt.Date).Distinct().OrderBy(d => d).ToListAsync(ct);
            var run = 0;
            DateTime? previous = null;
            foreach (var date in dates)
            {
                run = previous?.AddDays(1) == date ? run + 1 : 1;
                previous = date;
                if (run % 7 == 0) Issue($"week:{date:yyyyMMdd}", rules.SevenDays, date.AddDays(rules.RewardDays), "sevenDays");
                if (run % 30 == 0) Issue($"month:{date:yyyyMMdd}", rules.ThirtyDays, date.AddDays(rules.RewardDays), "thirtyDays");
            }
            if (previous < now.Date.AddDays(-1)) run = 0;
            if (rules.SevenDays > 0) goals.Add(new("sevenDays", rules.SevenDays, run % 7, 7, false));
            if (rules.ThirtyDays > 0) goals.Add(new("thirtyDays", rules.ThirtyDays, run % 30, 30, false));
        }
        return goals;
    }

    private Task<bool> CompletedCourseAsync(CancellationToken ct)
    {
        var sessions = db.EducationGuidedLearningSessions.Where(s =>
            s.UserId == userId && !s.IsDeleted && s.CompletedAtUtc != null);
        var lessons = db.EducationAssessments.Where(a => !a.IsDeleted && a.Status == EducationAssessmentStatuses.Published
            && (a.IsPublicPractice || a.UserId == userId));
        return lessons.AnyAsync(a => sessions.Any(s => s.AssessmentId == a.Id) &&
            !lessons.Any(other => other.CourseId == a.CourseId &&
                !sessions.Any(s => s.AssessmentId == other.Id && s.AssessmentVersion == other.Version)), ct);
    }

    internal async Task SettlePremiumAsync(CreditRewards rules, int monthly, CancellationToken ct, string? providerReference = null)
    {
        if (monthly > 0)
        {
            var starts = await db.UserSubscriptions.AsNoTracking()
                .Where(s => s.UserId == userId && !s.IsDeleted && s.Provider != "referral" && s.StartedAt <= now &&
                    (providerReference == null || s.ProviderReference == providerReference) &&
                    (s.Status == "active" || s.Status == "canceled") && (s.ExpiresAt == null || s.ExpiresAt > now))
                .OrderBy(s => s.StartedAt).ThenBy(s => s.Id).Select(s => new { s.StartedAt, s.Id }).Take(1).ToListAsync(ct);
            if (starts.Count == 0) return;
            if (issued.Count == 0)
                issued.UnionWith(await db.AiCreditGrants.IgnoreQueryFilters()
                    .Where(g => g.UserId == userId && g.Source == "subscription")
                    .Select(g => g.Reference).ToListAsync(ct));
            GrantMonths(starts[0].Id, starts[0].StartedAt, monthly, rules.SubscriptionDays);
        }
    }

    private void GrantMonths(string subscriptionId, DateTime start, int amount, int days)
    {
        var months = (now.Year - start.Year) * 12 + now.Month - start.Month;
        for (var i = months; i >= 0; i--)
        {
            var due = start.AddMonths(i);
            if (due > now) continue;
            if (due.AddDays(days) <= now) break;
            Issue($"premium:{due:yyyyMM}", amount, due.AddDays(days), "subscription", subscriptionId, due);
        }
    }

    private void Issue(string key, int amount, DateTime expiry, string kind, string? subscriptionId = null, DateTime? due = null)
    {
        var reference = Reference(key);
        if (amount <= 0 || expiry <= now || !issued.Add(reference)) return;
        db.AiCreditGrants.Add(new AiCreditGrant
        {
            Id = Guid.NewGuid().ToString("N"), UserId = userId, Reference = reference,
            SubscriptionId = subscriptionId, AwardedForUtc = due,
            Source = kind == "subscription" ? kind : "reward", Amount = amount, Remaining = amount, ExpiresAt = expiry
        });
        db.AiCreditEntries.Add(new AiCreditEntry
        {
            Id = Guid.NewGuid().ToString("N"), UserId = userId, Reference = reference, Kind = kind, Amount = amount
        });
    }
}
