using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using Microsoft.Extensions.Caching.Memory;

namespace MemoPal.Application.Features.PalaceAssociations.Commands;

public sealed record RoomCueRequest(string Word, string Place, string Locale);
public sealed record RoomCueResponse(string? Story);
public sealed record GetRoomCue(string UserId, RoomCueRequest Input) : IRequest<ApiResponse<RoomCueResponse>>;

// Placement is part of the lesson. It never creates a credit reservation or a paid generation job.
public sealed class GetRoomCueHandler(IPalaceAssociationGenerator generator, IMemoryCache cache)
    : IRequestHandler<GetRoomCue, ApiResponse<RoomCueResponse>>
{
    private static readonly object CacheLock = new();

    public async Task<ApiResponse<RoomCueResponse>> Handle(GetRoomCue request, CancellationToken ct)
    {
        var word = request.Input.Word?.Trim();
        var place = request.Input.Place?.Trim();
        if (string.IsNullOrWhiteSpace(word) || word.Length > 500 || string.IsNullOrWhiteSpace(place) || place.Length > 200)
            throw new ValidationAppException("Provide a word and a landmark.");
        var locale = request.Input.Locale?.StartsWith("zh", StringComparison.OrdinalIgnoreCase) == true ? "zh" : "en";
        var key = ("room-cue", request.UserId, locale, word, place);
        Lazy<Task<RoomCueResponse>> entry;
        lock (CacheLock)
        {
            if (!cache.TryGetValue(key, out Lazy<Task<RoomCueResponse>>? cached) || cached is null)
            {
                // Bound free provider work per learner. A null story means keep the local cue.
                var budgetKey = ("room-cue-budget", request.UserId);
                var calls = cache.GetOrCreate(budgetKey, value => {
                    value.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(1);
                    return new Counter();
                })!;
                if (calls.Count >= 30) return ApiResponse<RoomCueResponse>.Ok(new(null));
                calls.Count++;
                cached = new(() => Generate(word, place, locale, ct));
                cache.Set(key, cached, TimeSpan.FromMinutes(30));
            }
            entry = cached;
        }
        try
        {
            var result = await entry.Value.WaitAsync(ct);
            if (result.Story is null) cache.Remove(key);
            return ApiResponse<RoomCueResponse>.Ok(result);
        }
        catch
        {
            if (entry.Value.IsCompleted) cache.Remove(key);
            throw;
        }
    }

    private async Task<RoomCueResponse> Generate(string word, string place, string locale, CancellationToken ct)
    {
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
        timeout.CancelAfter(TimeSpan.FromSeconds(5));
        try
        {
            var result = await generator.GenerateAsync([new(1, word, place, null)], locale, "placement", false, timeout.Token);
            var story = result.Suggestions.FirstOrDefault(x => x.Position == 1 && x.IsAi)?.AssociationText?.Trim();
            if (story is not { Length: > 0 and <= 1000 } || !story.Contains(word, StringComparison.OrdinalIgnoreCase) ||
                !story.Contains(place, StringComparison.OrdinalIgnoreCase)) return new(null);
            var action = story.Replace(word, "", StringComparison.OrdinalIgnoreCase)
                .Replace(place, "", StringComparison.OrdinalIgnoreCase);
            if (locale == "zh" ? action.Count(c => c is >= '一' and <= '鿿') < 7 : action.Count(char.IsLetter) < 12)
                return new(null);
            return new(story);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested) { return new(null); }
    }

    private sealed class Counter { public int Count; }
}
