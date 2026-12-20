using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.SystemSettings.Queries;

public sealed record GetTrialRulesQuery : IRequest<ApiResponse<TrialRules?>>;

public sealed class GetTrialRulesQueryHandler(IAppDbContext db)
    : IRequestHandler<GetTrialRulesQuery, ApiResponse<TrialRules?>>
{
    public async Task<ApiResponse<TrialRules?>> Handle(GetTrialRulesQuery request, CancellationToken cancellationToken)
    {
        var json = await db.SystemSettings.AsNoTracking()
            .Where(s => !s.IsDeleted && s.Key == SystemSettingKeys.TrialRules)
            .Select(s => s.Value)
            .SingleOrDefaultAsync(cancellationToken);
        var rules = json is null ? null : TrialRules.Parse(json);
        return ApiResponse<TrialRules?>.Ok(rules);
    }
}
