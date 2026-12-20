using System.Text.Json;
using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.SeedData.Monetization;

namespace MemoPal.Application.Features.SystemSettings.Queries;

public sealed record GetMonetizationDefaultQuery(string Key) : IRequest<ApiResponse<JsonElement?>>;

public sealed class GetMonetizationDefaultHandler : IRequestHandler<GetMonetizationDefaultQuery, ApiResponse<JsonElement?>>
{
    public Task<ApiResponse<JsonElement?>> Handle(GetMonetizationDefaultQuery request, CancellationToken cancellationToken)
    {
        if (!MonetizationDefaults.Keys.Contains(request.Key))
            return Task.FromResult(ApiResponse<JsonElement?>.Fail("Setting not found."));

        var data = JsonSerializer.Deserialize<JsonElement>(MonetizationDefaults.Read(request.Key));
        return Task.FromResult(ApiResponse<JsonElement?>.Ok(data));
    }
}
