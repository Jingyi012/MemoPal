using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.MemorySets.DTOs;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.MemorySets.Commands;

public sealed record CreateMemorySetCommand(
    string UserId,
    MemorySetUpsertRequest Request) : IRequest<ApiResponse<MemorySetDto>>;

public sealed class CreateMemorySetCommandHandler
    : IRequestHandler<CreateMemorySetCommand, ApiResponse<MemorySetDto>>
{
    private readonly IAppDbContext _db;

    public CreateMemorySetCommandHandler(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<ApiResponse<MemorySetDto>> Handle(
        CreateMemorySetCommand request,
        CancellationToken cancellationToken)
    {
        await AccountRestrictions.RequirePrivateAsync(_db, request.UserId, request.Request.Visibility, cancellationToken);
        var stableId = ClientCreateIdentity.Resolve(request.UserId, request.Request.ClientCreateId);
        if (stableId is not null && await FindExistingAsync(request.UserId, stableId, cancellationToken) is { } existing)
            return ApiResponse<MemorySetDto>.Ok(MemorySetAggregate.ToDto(existing));
        if (stableId is not null && await _db.MemorySets.AnyAsync(set => set.Id == stableId && set.UserId == request.UserId && set.IsDeleted, cancellationToken))
            throw new ConflictAppException("This memory was deleted. Return to your word lists to start again.");
        var entity = await MemorySetCreation.BuildValidatedAsync(
            _db, request.UserId, request.Request, cancellationToken, stableId);
        await _db.MemorySets.AddAsync(entity, cancellationToken);
        try { await _db.SaveChangesAsync(cancellationToken); }
        catch (DbUpdateException) when (stableId is not null)
        {
            if (await FindExistingAsync(request.UserId, stableId, cancellationToken) is { } committed)
                return ApiResponse<MemorySetDto>.Ok(MemorySetAggregate.ToDto(committed));
            throw;
        }
        return ApiResponse<MemorySetDto>.Ok(MemorySetAggregate.ToDto(entity));
    }

    private Task<MemorySet?> FindExistingAsync(string userId, string id, CancellationToken ct) =>
        _db.ForUser(userId).AsNoTracking().WithAggregate().FirstOrDefaultAsync(x => x.Id == id, ct);
}

/// <summary>Shared memory creation validation path, also used by education derivation.</summary>
public static class MemorySetCreation
{
    public static async Task<MemorySet> BuildValidatedAsync(
        IAppDbContext db,
        string userId,
        MemorySetUpsertRequest request,
        CancellationToken cancellationToken,
        string? stableId = null)
    {
        if (request.Visibility != MemorySetVisibilities.Private)
            throw new ValidationAppException("New memories must be private. Use the visibility endpoint after completing the memory.");
        if (request.MemoryFolderId is not null)
        {
            var folderExists = await db.MemoryFolders.AnyAsync(
                x => x.Id == request.MemoryFolderId && x.UserId == userId && !x.IsDeleted,
                cancellationToken);
            if (!folderExists) throw new NotFoundAppException("Memory folder not found.");
        }
        await MemorySetPalaceValidator.ValidateAsync(db, userId, request, cancellationToken);
        await MemorySetAiImageValidator.ValidateAsync(db, userId, request, cancellationToken);
        return MemorySetAggregate.Create(userId, request, stableId);
    }
}
