using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.MemorySets.Queries;

public sealed record PalaceRoomSummary(string SceneId, int MemoryCount, int WordCount, string LatestMemoryId, string LatestTitle, DateTime LatestUpdatedAt);
public sealed record GetPalaceRoomSummariesQuery(string UserId, bool IncludeDrafts = true) : IRequest<ApiResponse<IReadOnlyList<PalaceRoomSummary>>>;

public sealed class GetPalaceRoomSummariesQueryHandler(IAppDbContext db)
    : IRequestHandler<GetPalaceRoomSummariesQuery, ApiResponse<IReadOnlyList<PalaceRoomSummary>>>
{
    public async Task<ApiResponse<IReadOnlyList<PalaceRoomSummary>>> Handle(GetPalaceRoomSummariesQuery request, CancellationToken cancellationToken)
    {
        var rows = await BuildQuery(db, request.UserId, request.IncludeDrafts).ToListAsync(cancellationToken);
        return ApiResponse<IReadOnlyList<PalaceRoomSummary>>.Ok(rows);
    }

    public static IQueryable<PalaceRoomSummary> BuildQuery(IAppDbContext db, string userId, bool includeDrafts = true) =>
        db.ForUser(userId).AsNoTracking()
            .Where(set => set.TechniqueKey == MemoryTechniqueKeys.Palace && set.Status != MemorySetStatuses.Archived && (includeDrafts || set.Status != MemorySetStatuses.Draft) &&
                set.TechniquePlan != null && !set.TechniquePlan.IsDeleted && set.TechniquePlan.PalaceSceneId != null)
            .GroupBy(set => set.TechniquePlan!.PalaceSceneId!)
            .Select(group => new PalaceRoomSummary(group.Key, group.Count(), group.Sum(set => set.Items.Count(item => !item.IsDeleted)),
                group.OrderByDescending(set => set.UpdatedAt).ThenByDescending(set => set.Id).Select(set => set.Id).First(),
                group.OrderByDescending(set => set.UpdatedAt).ThenByDescending(set => set.Id).Select(set => set.Title).First(),
                group.Max(set => set.UpdatedAt)));
}
