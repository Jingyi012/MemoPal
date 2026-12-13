using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.MemorySets.DTOs;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.MemorySets.Queries;

internal static class MemorySetCourseLinks
{
    public static async Task<IReadOnlyList<MemorySetDto>> AttachAsync(IAppDbContext db, string userId,
        IReadOnlyList<MemorySetDto> items, CancellationToken ct)
    {
        var ids = items.Select(x => x.Id).ToArray();
        if (ids.Length == 0) return items;
        var links = await (from link in db.MemoryCourseMigrations.AsNoTracking()
            join course in db.EducationCourses.AsNoTracking() on link.CourseId equals course.Id
            where link.UserId == userId && !link.IsDeleted && ids.Contains(link.MemorySetId) && !course.IsDeleted &&
                !course.IsModerationHidden && ((course.UserId == userId && !course.IsPublic) ||
                    (course.IsPublic && course.PubliclyPublishedAt != null))
            select new { link.MemorySetId, course.Id, course.IsPublic }).ToDictionaryAsync(x => x.MemorySetId, ct);
        return items.Select(item => links.TryGetValue(item.Id, out var link)
            ? item with { CourseLink = new MemorySetCourseDto(link.Id, link.IsPublic) } : item).ToArray();
    }
}
