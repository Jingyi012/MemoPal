using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.AiCredits.Commands;

public sealed record RedeemStorePurchase(string UserId, StorePurchase Purchase) : IRequest<ApiResponse<bool>>;
public sealed class RedeemStorePurchaseHandler(IStoreBilling store)
    : IRequestHandler<RedeemStorePurchase, ApiResponse<bool>>
{
    public async Task<ApiResponse<bool>> Handle(RedeemStorePurchase request, CancellationToken ct)
    {
        await store.RedeemAsync(request.UserId, request.Purchase, ct);
        return ApiResponse<bool>.Ok(true);
    }
}
