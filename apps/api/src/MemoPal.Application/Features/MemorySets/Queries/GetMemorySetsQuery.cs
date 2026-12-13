using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.MemorySets.DTOs;
using Microsoft.EntityFrameworkCore;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Domain.Entities;

namespace MemoPal.Application.Features.MemorySets.Queries;

public sealed record GetMemorySetsQuery(string UserId) : IRequest<ApiResponse<IReadOnlyList<MemorySetDto>>>;
public sealed record GetPagedMemorySetsQuery(
    string UserId,
    int PageNumber = 1,
    int PageSize = 20,
    string? FolderId = null,
    bool Unfiled = false,
    string? SceneId = null,
    bool ExcludeArchived = false) : IRequest<PaginatedResponse<MemorySetDto>>;

public sealed class GetMemorySetsQueryHandler
    : IRequestHandler<GetMemorySetsQuery, ApiResponse<IReadOnlyList<MemorySetDto>>>
{
    private readonly IAppDbContext _db;

    public GetMemorySetsQueryHandler(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<ApiResponse<IReadOnlyList<MemorySetDto>>> Handle(
        GetMemorySetsQuery request,
        CancellationToken cancellationToken)
    {
        var entities = await _db.ForUser(request.UserId)
            .WithAggregate()
            .OrderByDescending(x => x.UpdatedAt)
            .ToListAsync(cancellationToken);

        return ApiResponse<IReadOnlyList<MemorySetDto>>.Ok(await MemorySetCourseLinks.AttachAsync(
            _db, request.UserId, entities.Select(MemorySetAggregate.ToDto).ToArray(), cancellationToken));
    }
}

public sealed class GetPagedMemorySetsQueryHandler(IAppDbContext db)
    : IRequestHandler<GetPagedMemorySetsQuery, PaginatedResponse<MemorySetDto>>
{
    public async Task<PaginatedResponse<MemorySetDto>> Handle(GetPagedMemorySetsQuery request, CancellationToken cancellationToken)
    {
        if (request.Unfiled && !string.IsNullOrWhiteSpace(request.FolderId))
            throw new ValidationAppException("Choose either a folder or unfiled memory sets, not both.");

        var pageNumber = Math.Max(1, request.PageNumber);
        var pageSize = Math.Clamp(request.PageSize, 1, 50);
        var query = db.ForUser(request.UserId);
        if (!string.IsNullOrWhiteSpace(request.FolderId))
        {
            var folderExists = await db.MemoryFolders.AnyAsync(
                x => x.Id == request.FolderId && x.UserId == request.UserId && !x.IsDeleted,
                cancellationToken);
            if (!folderExists)
                throw new NotFoundAppException("Memory folder not found.");

            query = query.Where(x => x.MemoryFolderId == request.FolderId);
        }
        else if (request.Unfiled)
        {
            query = query.Where(x => x.MemoryFolderId == null);
        }

        if (!string.IsNullOrWhiteSpace(request.SceneId))
            query = query.Where(x => x.TechniquePlan != null && !x.TechniquePlan.IsDeleted && x.TechniquePlan.PalaceSceneId == request.SceneId);
        if (request.ExcludeArchived)
            query = query.Where(x => x.Status != MemorySetStatuses.Archived);

        var aggregateQuery = query.WithAggregate().OrderByDescending(x => x.UpdatedAt).ThenByDescending(x => x.Id);
        var totalCount = await aggregateQuery.CountAsync(cancellationToken);
        var entities = await aggregateQuery.Skip((pageNumber - 1) * pageSize).Take(pageSize).ToListAsync(cancellationToken);
        var rows = await MemorySetCourseLinks.AttachAsync(db, request.UserId, entities.Select(MemorySetAggregate.ToDto).ToArray(), cancellationToken);
        return PaginatedResponse<MemorySetDto>.Ok(rows, pageNumber, pageSize, totalCount);
    }
}
