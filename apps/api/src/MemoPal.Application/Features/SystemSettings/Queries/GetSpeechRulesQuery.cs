using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.SystemSettings.Queries;

public sealed record GetSpeechRulesQuery : IRequest<ApiResponse<SpeechRules>>;

public sealed class GetSpeechRulesQueryHandler(IAppDbContext db)
    : IRequestHandler<GetSpeechRulesQuery, ApiResponse<SpeechRules>>
{
    public async Task<ApiResponse<SpeechRules>> Handle(GetSpeechRulesQuery request, CancellationToken cancellationToken)
    {
        var json = await db.SystemSettings.AsNoTracking()
            .Where(s => !s.IsDeleted && s.Key == SystemSettingKeys.SpeechRules)
            .Select(s => s.Value)
            .SingleOrDefaultAsync(cancellationToken);
        var rules = json is null ? null : SpeechRules.Parse(json);
        return ApiResponse<SpeechRules>.Ok(rules ?? SpeechRules.Default);
    }
}
