using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.AiCredits.Queries;

public sealed record GetStoreAvailability(string UserId) : IRequest<ApiResponse<StoreAvailability>>;
public sealed class GetStoreAvailabilityHandler(IStoreBilling store)
    : IRequestHandler<GetStoreAvailability, ApiResponse<StoreAvailability>>
{
    public Task<ApiResponse<StoreAvailability>> Handle(GetStoreAvailability query, CancellationToken ct) =>
        Task.FromResult(ApiResponse<StoreAvailability>.Ok(store.Availability(query.UserId)));
}
