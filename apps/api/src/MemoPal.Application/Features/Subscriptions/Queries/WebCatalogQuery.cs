using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.Subscriptions.Queries;

public sealed record WebCatalogQuery(string UserId) : IRequest<ApiResponse<WebCatalog>>;
public sealed class WebCatalogHandler(IWebBilling billing) : IRequestHandler<WebCatalogQuery, ApiResponse<WebCatalog>>
{
    public async Task<ApiResponse<WebCatalog>> Handle(WebCatalogQuery query, CancellationToken ct) =>
        ApiResponse<WebCatalog>.Ok(await billing.CatalogAsync(query.UserId, ct));
}
