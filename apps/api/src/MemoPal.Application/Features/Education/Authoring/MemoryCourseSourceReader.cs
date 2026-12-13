using MemoPal.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record PersonalMemoryReview(string StudyItemId, string MemoryItemId, DateTime DueAt, int ReviewCount, int IntervalDays, bool LastResultCorrect);
public sealed record PersonalMemorySource(string MemorySetId, string ObjectiveId, string TechniqueKey, string? PalaceSceneId, IReadOnlyList<PersonalMemoryReview> Reviews);

internal static class MemoryCourseSourceReader
{
    public static async Task<IReadOnlyList<PersonalMemorySource>> ReadAsync(IAppDbContext db, string userId, string courseId, CancellationToken ct)
    {
        var migrations = await db.MemoryCourseMigrations.AsNoTracking().Where(x => x.UserId == userId && x.CourseId == courseId && !x.IsDeleted).ToListAsync(ct);
        if (migrations.Count == 0) return [];
        var ids = migrations.Select(x => x.Id).ToArray();
        var memoryIds = migrations.Select(x => x.MemorySetId).ToArray();
        var memories = await db.MemorySets.AsNoTracking().Include(x => x.TechniquePlan).Where(x =>
            memoryIds.Contains(x.Id) && x.UserId == userId && !x.IsDeleted).ToDictionaryAsync(x => x.Id, ct);
        var links = await (from link in db.MemoryCourseItemLinks.AsNoTracking()
            join study in db.EducationObjectiveStudyItems.AsNoTracking() on link.StudyItemId equals study.Id
            join migration in db.MemoryCourseMigrations.AsNoTracking() on link.MigrationId equals migration.Id
            where ids.Contains(link.MigrationId) && !link.IsDeleted && !study.IsDeleted && study.ObjectiveId == migration.ObjectiveId
            select link).ToListAsync(ct);
        var schedules = await db.MemoryReviewSchedules.AsNoTracking().Where(x => x.UserId == userId &&
            memoryIds.Contains(x.MemorySetId) && !x.IsDeleted).ToListAsync(ct);
        var result = new List<PersonalMemorySource>();
        foreach (var migration in migrations)
        {
            if (!memories.TryGetValue(migration.MemorySetId, out var memory)) continue;
            var sourceItems = links.Where(x => x.MigrationId == migration.Id).ToDictionary(x => x.MemoryItemId, x => x.StudyItemId);
            var reviews = schedules.Where(x => x.MemorySetId == memory.Id && sourceItems.ContainsKey(x.MemoryItemId)).Select(x =>
                new PersonalMemoryReview(sourceItems[x.MemoryItemId], x.MemoryItemId, x.DueAt, x.ReviewCount, x.IntervalDays, x.LastResultCorrect)).ToArray();
            result.Add(new(memory.Id, migration.ObjectiveId, memory.TechniqueKey,
                memory.TechniquePlan is { IsDeleted: false } plan ? plan.PalaceSceneId : null, reviews));
        }
        return result;
    }
}
