using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.PracticeAttempts.Queries;

public sealed record PracticeActivityDto(DateTime CompletedAt, int? DurationMs, string Kind);
public sealed record GetPracticeActivityQuery(string UserId, DateTimeOffset From, DateTimeOffset Until, bool IncludeLessons = false)
    : IRequest<ApiResponse<IReadOnlyList<PracticeActivityDto>>>;

public sealed class GetPracticeActivityQueryHandler(IAppDbContext db)
    : IRequestHandler<GetPracticeActivityQuery, ApiResponse<IReadOnlyList<PracticeActivityDto>>>
{
    public async Task<ApiResponse<IReadOnlyList<PracticeActivityDto>>> Handle(GetPracticeActivityQuery request, CancellationToken ct)
    {
        var from = request.From.UtcDateTime;
        var until = request.Until.UtcDateTime;
        if (from == DateTime.MinValue || from >= until || until - from > TimeSpan.FromDays(32))
            throw new ValidationAppException("Choose an activity range of up to 32 days.");
        var activities = await db.PracticeAttempts.AsNoTracking()
            .Where(attempt => attempt.UserId == request.UserId && !attempt.IsDeleted && attempt.CompletedAt >= from && attempt.CompletedAt < until)
            .OrderBy(attempt => attempt.CompletedAt)
            .Select(attempt => new PracticeActivityDto(attempt.CompletedAt, attempt.DurationMs,
                attempt.Mode == PracticeModes.Recall && attempt.Responses.Any(response => !response.IsDeleted && response.WasDueAtSubmission)
                    ? "review" : "practice"))
            .ToListAsync(ct);
        if (request.IncludeLessons)
        {
            var lessons = await db.EducationGuidedLearningSessions.AsNoTracking()
                .Where(session => session.UserId == request.UserId && !session.IsDeleted &&
                    session.CompletedAtUtc >= from && session.CompletedAtUtc < until)
                .Select(session => new PracticeActivityDto(session.CompletedAtUtc!.Value, null, "lesson"))
                .ToListAsync(ct);
            activities.AddRange(lessons);
            activities = activities.OrderBy(activity => activity.CompletedAt).ToList();
        }
        return ApiResponse<IReadOnlyList<PracticeActivityDto>>.Ok(activities);
    }
}
