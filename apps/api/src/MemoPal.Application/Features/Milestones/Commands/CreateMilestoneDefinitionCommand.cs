using Mapster;
using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Milestones.DTOs;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Milestones.Commands;

public sealed record CreateMilestoneDefinitionCommand(MilestoneDefinitionUpsertRequest Request) : IRequest<ApiResponse<MilestoneDefinitionDto>>;

public sealed class CreateMilestoneDefinitionCommandHandler : IRequestHandler<CreateMilestoneDefinitionCommand, ApiResponse<MilestoneDefinitionDto>>
{
    private static readonly IReadOnlySet<string> SupportedConditionTypes = new HashSet<string>(StringComparer.Ordinal)
    {
        "level",
        "lessons_completed",
        "words_learned",
        "streak_days",
        "longest_streak",
        "xp_earned"
    };
    private readonly IAppDbContext _db;

    public CreateMilestoneDefinitionCommandHandler(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<ApiResponse<MilestoneDefinitionDto>> Handle(CreateMilestoneDefinitionCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(request.Request.Key) || string.IsNullOrWhiteSpace(request.Request.Title) || string.IsNullOrWhiteSpace(request.Request.ConditionType))
            throw new ValidationAppException("key, title, and conditionType are required.");

        var normalizedConditionType = request.Request.ConditionType.Trim();
        normalizedConditionType = normalizedConditionType.ToLowerInvariant();
        if (!SupportedConditionTypes.Contains(normalizedConditionType))
            throw new ValidationAppException("conditionType must be level, lessons_completed, words_learned, streak_days, longest_streak, or xp_earned.");
        if (request.Request.ConditionValue < 1)
            throw new ValidationAppException("conditionValue must be at least 1.");

        var image = request.Request.ImagePath?.Trim();
        if (!string.IsNullOrEmpty(image))
        {
            if (Uri.TryCreate(image, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https")
                image = uri.AbsolutePath;
            if (image.StartsWith("/files/content/", StringComparison.Ordinal))
                image = image["/files".Length..];
            if (!System.Text.RegularExpressions.Regex.IsMatch(image, @"\A/content/achievement/[a-z0-9]{1,10}_[0-9a-f]{16}\.(?:jpg|jpeg|png|webp)\z"))
                throw new ValidationAppException("Choose an uploaded achievement image.");
        }

        var now = DateTime.UtcNow;
        var id = string.IsNullOrWhiteSpace(request.Request.Id) ? Guid.NewGuid().ToString("D") : request.Request.Id!;

        var entity = await _db.MilestoneDefinitions.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);
        if (entity is null)
        {
            entity = new MilestoneDefinition
            {
                Id = id,
                CreatedAt = request.Request.CreatedAt ?? now
            };
            await _db.MilestoneDefinitions.AddAsync(entity, cancellationToken);
        }

        if (image is not null) entity.ImagePath = image.Length == 0 ? null : image;
        entity.Key = request.Request.Key.Trim();
        entity.Title = request.Request.Title.Trim();
        entity.Description = request.Request.Description;
        entity.ConditionType = normalizedConditionType;
        entity.ConditionValue = request.Request.ConditionValue;
        entity.UpdatedAt = request.Request.UpdatedAt ?? now;
        entity.IsDeleted = request.Request.IsDeleted ?? false;
        entity.DeletedAt = request.Request.DeletedAt;

        await _db.SaveChangesAsync(cancellationToken);
        var result = entity.Adapt<MilestoneDefinitionDto>();
        return ApiResponse<MilestoneDefinitionDto>.Ok(result);
    }
}
