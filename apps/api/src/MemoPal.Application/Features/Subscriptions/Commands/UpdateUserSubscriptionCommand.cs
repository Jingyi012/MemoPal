using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Subscriptions.Admin.Contracts;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Subscriptions.Commands;

public sealed record UpdateUserSubscriptionCommand(string SubscriptionId, UpdateSubscriptionRequest Request)
    : IRequest<ApiResponse<UserSubscriptionView>>;

public sealed class UpdateUserSubscriptionCommandHandler
    : IRequestHandler<UpdateUserSubscriptionCommand, ApiResponse<UserSubscriptionView>>
{
    private readonly IAppDbContext _db;

    public UpdateUserSubscriptionCommandHandler(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<ApiResponse<UserSubscriptionView>> Handle(UpdateUserSubscriptionCommand request, CancellationToken cancellationToken)
    {
        var entity = await _db.UserSubscriptions.FirstOrDefaultAsync(x => x.Id == request.SubscriptionId && !x.IsDeleted, cancellationToken);
        if (entity is null)
            return ApiResponse<UserSubscriptionView>.Fail("Subscription not found.");

        if (!string.IsNullOrWhiteSpace(request.Request.Status))
        {
            var status = SubscriptionValidation.NormalizeAndValidateStatus(request.Request.Status);
            entity.Status = status == "cancelled" ? "canceled" : status;
        }

        if (request.Request.ExpiresAt.HasValue)
            entity.ExpiresAt = request.Request.ExpiresAt;

        if (request.Request.AutoRenew.HasValue)
            entity.AutoRenew = request.Request.AutoRenew.Value;

        if (request.Request.LastVerifiedAt.HasValue)
            entity.LastVerifiedAt = request.Request.LastVerifiedAt;

        if (entity.Status == "canceled")
            entity.AutoRenew = false;

        var user = await _db.Users.FirstOrDefaultAsync(x => x.Id == entity.UserId, cancellationToken);
        if (user is not null)
        {
            var now = DateTime.UtcNow;
            // Evaluate the pending edit alongside other plans before committing both records together.
            var otherPlans = await _db.UserSubscriptions.AsNoTracking()
                .Where(x => x.UserId == entity.UserId && x.Id != entity.Id && !x.IsDeleted)
                .ToListAsync(cancellationToken);
            user.IsPremium = entity.GrantsPremiumAt(now) || otherPlans.Any(x => x.GrantsPremiumAt(now));
        }

        await _db.SaveChangesAsync(cancellationToken);

        var dto = new UserSubscriptionView(
            entity.Id,
            entity.UserId,
            entity.PlanId,
            entity.Provider,
            entity.ProviderReference,
            entity.Status,
            entity.StartedAt,
            entity.ExpiresAt,
            entity.AutoRenew,
            entity.LastVerifiedAt,
            entity.CreatedAt,
            entity.UpdatedAt,
            user?.Email,
            user?.DisplayName
        );

        return ApiResponse<UserSubscriptionView>.Ok(dto);
    }
}
