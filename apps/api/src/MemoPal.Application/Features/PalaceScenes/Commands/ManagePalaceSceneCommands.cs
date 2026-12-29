using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Application.Features.PalaceScenes.DTOs;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.PalaceScenes.Commands;

public sealed record CreatePalaceSceneCommand(PalaceSceneUpsertRequest Request) : IRequest<ApiResponse<PalaceSceneDto>>;
public sealed record UpdatePalaceSceneCommand(string SceneId, PalaceSceneUpsertRequest Request) : IRequest<ApiResponse<PalaceSceneDto>>;
public sealed record DeletePalaceSceneCommand(string SceneId) : IRequest<ApiResponse<bool>>;
public sealed record CreateCustomPalaceSceneCommand(string UserId, PalaceSceneUpsertRequest Request) : IRequest<ApiResponse<PalaceSceneDto>>;
public sealed record UpdateCustomPalaceSceneCommand(string UserId, string SceneId, PalaceSceneUpsertRequest Request) : IRequest<ApiResponse<PalaceSceneDto>>;
public sealed record DeleteCustomPalaceSceneCommand(string UserId, string SceneId) : IRequest<ApiResponse<bool>>;

public sealed class CreatePalaceSceneCommandHandler(IAppDbContext db)
    : IRequestHandler<CreatePalaceSceneCommand, ApiResponse<PalaceSceneDto>>
{
    public async Task<ApiResponse<PalaceSceneDto>> Handle(CreatePalaceSceneCommand request, CancellationToken cancellationToken)
    {
        var scene = PalaceSceneAggregate.Create(request.Request);
        await db.PalaceScenes.AddAsync(scene, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
        return ApiResponse<PalaceSceneDto>.Ok(PalaceSceneMapper.ToDto(scene));
    }
}

public sealed class UpdatePalaceSceneCommandHandler(IAppDbContext db)
    : IRequestHandler<UpdatePalaceSceneCommand, ApiResponse<PalaceSceneDto>>
{
    public async Task<ApiResponse<PalaceSceneDto>> Handle(UpdatePalaceSceneCommand request, CancellationToken cancellationToken)
    {
        var scene = await db.PalaceScenes.Include(x => x.Loci)
            .FirstOrDefaultAsync(x => x.Id == request.SceneId && !x.IsDeleted, cancellationToken)
            ?? throw new NotFoundAppException("Palace scene not found.");
        if (request.Request.ExpectedVersion is null)
            throw new ValidationAppException("ExpectedVersion is required when updating a Palace scene.");
        if (request.Request.ExpectedVersion != scene.Version)
            throw new ConflictAppException($"This Palace scene changed. Reload version {scene.Version} before saving.");

        PalaceSceneAggregate.Validate(request.Request);
        await PalaceScenePositionCoordinator.StageExistingPositionsAsync(db, scene, cancellationToken);
        PalaceSceneAggregate.Update(scene, request.Request);
        await db.SaveChangesAsync(cancellationToken);
        return ApiResponse<PalaceSceneDto>.Ok(PalaceSceneMapper.ToDto(scene));
    }
}

public sealed class DeletePalaceSceneCommandHandler(IAppDbContext db)
    : IRequestHandler<DeletePalaceSceneCommand, ApiResponse<bool>>
{
    public async Task<ApiResponse<bool>> Handle(DeletePalaceSceneCommand request, CancellationToken cancellationToken)
    {
        var scene = await db.PalaceScenes.Include(x => x.Loci)
            .FirstOrDefaultAsync(x => x.Id == request.SceneId && !x.IsDeleted, cancellationToken)
            ?? throw new NotFoundAppException("Palace scene not found.");
        if (await db.TechniquePlans.AnyAsync(x => x.PalaceSceneId == scene.Id && !x.IsDeleted, cancellationToken))
            throw new ConflictAppException("Archive this scene instead; it is used by an active memory set.");
        foreach (var locus in scene.Loci.Where(x => !x.IsDeleted)) db.PalaceLoci.Remove(locus);
        db.PalaceScenes.Remove(scene);
        await db.SaveChangesAsync(cancellationToken);
        return ApiResponse<bool>.Ok(true);
    }
}

public sealed class CreateCustomPalaceSceneCommandHandler(IAppDbContext db)
    : IRequestHandler<CreateCustomPalaceSceneCommand, ApiResponse<PalaceSceneDto>>
{
    public async Task<ApiResponse<PalaceSceneDto>> Handle(
        CreateCustomPalaceSceneCommand request,
        CancellationToken cancellationToken)
    {
        var user = await db.Users.AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == request.UserId && !x.IsDeleted, cancellationToken)
            ?? throw new NotFoundAppException("User account is unavailable.");
        var stableId = ClientCreateIdentity.Resolve(request.UserId, request.Request.ClientCreateId);
        if (stableId is not null && await FindExistingAsync(request.UserId, stableId, cancellationToken) is { } existing)
            return ApiResponse<PalaceSceneDto>.Ok(PalaceSceneMapper.ToDto(existing));
        if (stableId is not null && await db.PalaceScenes.AnyAsync(scene => scene.Id == stableId && scene.UserId == request.UserId && scene.IsDeleted, cancellationToken))
            throw new ConflictAppException("This room was deleted. Start a new room to save it again.");
        var palaceLimit = await db.GetCustomPalaceLimitAsync(user.IsPremium, cancellationToken);
        var existingCount = await db.PalaceScenes.CountAsync(
            x => x.UserId == request.UserId && !x.IsTemplate && !x.IsDeleted,
            cancellationToken);
        if (existingCount >= palaceLimit)
            throw new ConflictAppException("Custom room limit reached. Use an existing room or review your plan.");

        var locationLimit = await db.GetCustomLocationsPerPalaceLimitAsync(user.IsPremium, cancellationToken);
        if (request.Request.Loci.Count > locationLimit)
            throw new ValidationAppException($"This plan allows up to {locationLimit} loci in a custom Palace.");

        var scene = PalaceSceneAggregate.CreateCustom(request.UserId, request.Request, stableId);
        await db.PalaceScenes.AddAsync(scene, cancellationToken);
        try { await db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException) when (stableId is not null)
        {
            if (await FindExistingAsync(request.UserId, stableId, cancellationToken) is { } committed)
                return ApiResponse<PalaceSceneDto>.Ok(PalaceSceneMapper.ToDto(committed));
            throw;
        }
        return ApiResponse<PalaceSceneDto>.Ok(PalaceSceneMapper.ToDto(scene));
    }

    private Task<PalaceScene?> FindExistingAsync(string userId, string id, CancellationToken ct) => db.PalaceScenes.AsNoTracking()
        .Include(x => x.Loci.Where(locus => !locus.IsDeleted))
        .FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId && !x.IsTemplate && !x.IsDeleted, ct);
}

public sealed class UpdateCustomPalaceSceneCommandHandler(IAppDbContext db)
    : IRequestHandler<UpdateCustomPalaceSceneCommand, ApiResponse<PalaceSceneDto>>
{
    public async Task<ApiResponse<PalaceSceneDto>> Handle(
        UpdateCustomPalaceSceneCommand request,
        CancellationToken cancellationToken)
    {
        var scene = await db.PalaceScenes.Include(x => x.Loci)
            .FirstOrDefaultAsync(
                x => x.Id == request.SceneId && x.UserId == request.UserId && !x.IsTemplate && !x.IsDeleted,
                cancellationToken)
            ?? throw new NotFoundAppException("Custom Palace not found.");
        if (request.Request.ExpectedVersion is null)
            throw new ValidationAppException("ExpectedVersion is required when updating a custom Palace.");
        if (request.Request.ExpectedVersion != scene.Version)
            throw new ConflictAppException($"This Palace changed. Reload version {scene.Version} before saving.");

        var user = await db.Users.AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == request.UserId && !x.IsDeleted, cancellationToken)
            ?? throw new NotFoundAppException("User account is unavailable.");
        var locationLimit = await db.GetCustomLocationsPerPalaceLimitAsync(user.IsPremium, cancellationToken);
        // A downgrade must not force removal of existing landmarks to rename a room.
        if (request.Request.Loci.Count > Math.Max(locationLimit, scene.Loci.Count(x => !x.IsDeleted)))
            throw new ValidationAppException($"This plan allows up to {locationLimit} loci in a custom Palace.");

        PalaceSceneAggregate.Validate(request.Request);
        await PalaceScenePositionCoordinator.StageExistingPositionsAsync(db, scene, cancellationToken);
        PalaceSceneAggregate.UpdateCustom(scene, request.Request);
        await db.SaveChangesAsync(cancellationToken);
        return ApiResponse<PalaceSceneDto>.Ok(PalaceSceneMapper.ToDto(scene));
    }
}

/// <summary>
/// Prevents PostgreSQL unique-index conflicts when an update reorders loci.
/// EF Core can send a swap (1 -> 2, 2 -> 1) as two UPDATE statements while
/// the unique (scene, position) index is checked after each statement. Move
/// tracked active loci to a unique temporary range first, persist that phase,
/// then let the aggregate apply the requested positions.
/// </summary>
internal static class PalaceScenePositionCoordinator
{
    public static async Task StageExistingPositionsAsync(
        IAppDbContext db,
        PalaceScene scene,
        CancellationToken cancellationToken)
    {
        var activeLoci = scene.Loci
            .Where(locus => !locus.IsDeleted)
            .OrderBy(locus => locus.Id, StringComparer.Ordinal)
            .ToArray();

        for (var index = 0; index < activeLoci.Length; index++)
            activeLoci[index].Position = -(index + 1);

        if (activeLoci.Length > 0)
            await db.SaveChangesAsync(cancellationToken);
    }
}

public sealed class DeleteCustomPalaceSceneCommandHandler(IAppDbContext db)
    : IRequestHandler<DeleteCustomPalaceSceneCommand, ApiResponse<bool>>
{
    public async Task<ApiResponse<bool>> Handle(
        DeleteCustomPalaceSceneCommand request,
        CancellationToken cancellationToken)
    {
        var scene = await db.PalaceScenes.Include(x => x.Loci)
            .FirstOrDefaultAsync(
                x => x.Id == request.SceneId && x.UserId == request.UserId && !x.IsTemplate && !x.IsDeleted,
                cancellationToken)
            ?? throw new NotFoundAppException("Custom Palace not found.");
        if (await db.TechniquePlans.AnyAsync(x => x.PalaceSceneId == scene.Id && !x.IsDeleted, cancellationToken))
            throw new ConflictAppException("This Palace is used by a memory. Archive it after that memory is finished.");

        foreach (var locus in scene.Loci.Where(x => !x.IsDeleted)) db.PalaceLoci.Remove(locus);
        db.PalaceScenes.Remove(scene);
        await db.SaveChangesAsync(cancellationToken);
        return ApiResponse<bool>.Ok(true);
    }
}
