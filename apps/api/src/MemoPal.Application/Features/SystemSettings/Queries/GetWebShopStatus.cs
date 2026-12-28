using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.SystemSettings.Queries;

public sealed record GetWebShopStatus : IRequest<ApiResponse<WebShopStatus>>;

public sealed class GetWebShopStatusHandler(IWebBilling billing)
    : IRequestHandler<GetWebShopStatus, ApiResponse<WebShopStatus>>
{
    public async Task<ApiResponse<WebShopStatus>> Handle(GetWebShopStatus request, CancellationToken ct)
        => ApiResponse<WebShopStatus>.Ok(await billing.ShopStatusAsync(ct));
}
