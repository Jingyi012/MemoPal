using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.AiCredits.Queries;

public sealed record GetStoreAvailability(string UserId) : IRequest<ApiResponse<StoreAvailability>>;
public sealed class GetStoreAvailabilityHandler(IStoreBilling store, IAppDbContext db)
    : IRequestHandler<GetStoreAvailability, ApiResponse<StoreAvailability>>
{
    public async Task<ApiResponse<StoreAvailability>> Handle(GetStoreAvailability query, CancellationToken ct)
    {
        var products = await StoreCatalog.LoadAsync(db, ct);
        var past = await db.UserSubscriptions.Where(s => s.UserId == query.UserId && !s.IsDeleted &&
            (s.Provider == "ios" || s.Provider == "android")).Select(s => s.PlanId).Distinct().ToListAsync(ct);
        return ApiResponse<StoreAvailability>.Ok(store.Availability(query.UserId) with
        {
            Plans = products.Where(p => p.Value == null).Select(p => p.Key).Union(past).ToArray(),
            Packs = products.Where(p => p.Value != null).Select(p => p.Key).ToArray(),
            ServerDelivery = true
        });
    }
}
