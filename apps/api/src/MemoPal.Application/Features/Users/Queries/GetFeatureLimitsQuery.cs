using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Application.Features.Users.DTOs;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Users.Queries;

public sealed record GetFeatureLimitsQuery(string UserId) : IRequest<ApiResponse<FeatureLimitsDto>>;

public sealed class GetFeatureLimitsQueryHandler : IRequestHandler<GetFeatureLimitsQuery, ApiResponse<FeatureLimitsDto>>
{
    private readonly IAppDbContext _db;

    public GetFeatureLimitsQueryHandler(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<ApiResponse<FeatureLimitsDto>> Handle(GetFeatureLimitsQuery request, CancellationToken cancellationToken)
    {
        var user = await _db.Users.FirstOrDefaultAsync(x => x.Id == request.UserId && !x.IsDeleted, cancellationToken)
            ?? throw new NotFoundAppException("User not found.");

        var config = await _db.GetFeatureLimitsConfigAsync(cancellationToken);
        int Current(SystemSettingExtensions.FeatureLimitTier tier) => user.IsPremium ? tier.Premium : tier.Free;
        var used = await _db.PalaceScenes.CountAsync(
            scene => scene.UserId == user.Id && !scene.IsTemplate && !scene.IsDeleted, cancellationToken);
        var rooms = new RoomAllowanceDto(used, config.CustomPalaces.Free, config.CustomPalaces.Premium,
            config.CustomLocationsPerPalace.Free, config.CustomLocationsPerPalace.Premium);
        var rules = await CourseAccess.RulesAsync(_db, cancellationToken);
        var access = await CourseAccess.HasSubscriptionAsync(_db, user.Id, cancellationToken) ? new CourseAccess() : rules;
        var dto = new FeatureLimitsDto(user.IsPremium, Current(config.CustomPalaces),
            Current(config.CustomLessonsPerPalace), Current(config.CustomLocationsPerPalace),
            Current(config.CustomWordsPerLesson), access.MultiLessonPremiumOnly, access.WordPhotosPremiumOnly,
            access.CustomCoverPremiumOnly, rooms, rules);

        return ApiResponse<FeatureLimitsDto>.Ok(dto);
    }
}
