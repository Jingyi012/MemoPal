using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.SystemSettings.Queries;

public sealed record GetPracticeRulesQuery : IRequest<ApiResponse<PracticeRules>>;

public sealed class GetPracticeRulesQueryHandler(IAppDbContext db)
    : IRequestHandler<GetPracticeRulesQuery, ApiResponse<PracticeRules>>
{
    public async Task<ApiResponse<PracticeRules>> Handle(GetPracticeRulesQuery request, CancellationToken cancellationToken)
    {
        var json = await db.SystemSettings.AsNoTracking()
            .Where(s => !s.IsDeleted && s.Key == SystemSettingKeys.PracticeRules)
            .Select(s => s.Value)
            .SingleOrDefaultAsync(cancellationToken);
        var rules = json is null ? null : PracticeRules.Parse(json);
        return ApiResponse<PracticeRules>.Ok(rules ?? PracticeRules.Default);
    }
}
