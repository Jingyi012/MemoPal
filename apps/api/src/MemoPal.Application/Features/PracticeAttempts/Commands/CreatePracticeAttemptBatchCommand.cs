using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Common.Settings;
using MemoPal.Application.Features.PracticeAttempts.DTOs;
using MemoPal.Application.Features.XpEvents;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.PracticeAttempts.Commands;

public sealed record CreatePracticeAttemptBatchCommand(
    string UserId,
    PracticeAttemptBatchRequest Request)
    : IRequest<ApiResponse<IReadOnlyList<PracticeAttemptDto>>>;

public sealed class CreatePracticeAttemptBatchCommandHandler
    : IRequestHandler<CreatePracticeAttemptBatchCommand, ApiResponse<IReadOnlyList<PracticeAttemptDto>>>
{
    private readonly IAppDbContext _db;

    public CreatePracticeAttemptBatchCommandHandler(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<ApiResponse<IReadOnlyList<PracticeAttemptDto>>> Handle(
        CreatePracticeAttemptBatchCommand request,
        CancellationToken cancellationToken)
    {
        var inputs = request.Request.Attempts ?? [];
        if (inputs.Count is < 1 or > 20)
        {
            throw new ValidationAppException("Provide between 1 and 20 practice attempts.");
        }

        var duplicateClientId = inputs
            .GroupBy(x => x.ClientAttemptId, StringComparer.Ordinal)
            .FirstOrDefault(group => group.Count() > 1)?.Key;
        if (!string.IsNullOrWhiteSpace(duplicateClientId))
        {
            throw new ValidationAppException("clientAttemptId must be unique within a batch.");
        }

        var results = new List<PracticeAttemptDto>(inputs.Count);
        foreach (var input in inputs)
        {
            results.Add(await CreateOrResolveAsync(request.UserId, input, cancellationToken));
        }

        await _db.SaveChangesAsync(cancellationToken);
        return ApiResponse<IReadOnlyList<PracticeAttemptDto>>.Ok(results);
    }

    private async Task<PracticeAttemptDto> CreateOrResolveAsync(
        string userId,
        PracticeAttemptInput input,
        CancellationToken cancellationToken)
    {
        ValidateInput(input);

        var existing = await _db.PracticeAttempts
            .AsNoTracking()
            .Include(x => x.Responses)
            .FirstOrDefaultAsync(
                x => x.UserId == userId && x.ClientAttemptId == input.ClientAttemptId,
                cancellationToken);
        if (existing is not null)
        {
            var existingResponseItemIds = existing.Responses.Select(response => response.MemoryItemId).ToList();
            var existingNextDue = await _db.MemoryReviewSchedules
                .AsNoTracking()
                .Where(x => x.UserId == userId &&
                            x.MemorySetId == existing.MemorySetId &&
                            existingResponseItemIds.Contains(x.MemoryItemId) &&
                            !x.IsDeleted)
                .Select(x => (DateTime?)x.DueAt)
                .MinAsync(cancellationToken);
            var existingAward = await GetAttemptAwardAsync(userId, existing.Id, cancellationToken);
            return ToDto(existing, existingNextDue, existingAward);
        }

        var memorySet = await _db.MemorySets
            .AsNoTracking()
            .Include(x => x.Items.Where(item => !item.IsDeleted))
            .FirstOrDefaultAsync(
                x => x.Id == input.MemorySetId && x.UserId == userId && !x.IsDeleted,
                cancellationToken)
            ?? throw new NotFoundAppException("Memory set not found.");

        var itemById = memorySet.Items.ToDictionary(x => x.Id, StringComparer.Ordinal);
        var responseIds = input.Responses.Select(x => x.MemoryItemId).ToList();
        if (responseIds.Any(string.IsNullOrWhiteSpace) || responseIds.Distinct(StringComparer.Ordinal).Count() != responseIds.Count)
        {
            throw new ValidationAppException("Each memory item can appear only once in an attempt.");
        }
        if (responseIds.Any(id => !itemById.ContainsKey(id)))
        {
            throw new ValidationAppException("Every response must belong to the selected memory set.");
        }

        var isFirstCompletedRecall = input.Mode == PracticeModes.Recall &&
            !await _db.PracticeAttempts
                .AsNoTracking()
                .AnyAsync(
                    x => x.UserId == userId &&
                         x.MemorySetId == memorySet.Id &&
                         x.Mode == PracticeModes.Recall &&
                         !x.IsDeleted,
                    cancellationToken);

        var now = DateTime.UtcNow;
        var attempt = new PracticeAttempt
        {
            Id = Guid.NewGuid().ToString("D"),
            UserId = userId,
            MemorySetId = memorySet.Id,
            ClientAttemptId = input.ClientAttemptId.Trim(),
            TechniqueKey = memorySet.TechniqueKey,
            Mode = input.Mode,
            StartedAt = input.StartedAt ?? now,
            CompletedAt = now,
            DurationMs = input.DurationMs,
            CorrectCount = input.Responses.Count(x => x.IsCorrect),
            FirstAttemptCorrectCount = input.Responses.Count(x => x.IsCorrect && x.AttemptCount == 1 && x.HintCount == 0),
            TotalCount = input.Responses.Count,
            Responses = input.Responses.Select(response => new PracticeResponse
            {
                Id = Guid.NewGuid().ToString("D"),
                MemoryItemId = response.MemoryItemId,
                IsCorrect = response.IsCorrect,
                AttemptCount = response.AttemptCount,
                HintCount = response.HintCount,
                ResponseMs = response.ResponseMs
            }).ToList()
        };

        await _db.PracticeAttempts.AddAsync(attempt, cancellationToken);
        var schedules = await _db.MemoryReviewSchedules
            .Where(x => x.UserId == userId && responseIds.Contains(x.MemoryItemId) && !x.IsDeleted)
            .ToListAsync(cancellationToken);
        var hasDueItems = input.Mode == PracticeModes.Recall && schedules.Any(schedule => schedule.DueAt <= now);

        DateTime? nextReviewAt = schedules.Count == 0 ? null : schedules.Min(schedule => schedule.DueAt);
        if (input.Mode == PracticeModes.Recall)
        {
            foreach (var response in input.Responses)
            {
                var schedule = schedules.FirstOrDefault(x => x.MemoryItemId == response.MemoryItemId);
                var savedResponse = attempt.Responses.First(x => x.MemoryItemId == response.MemoryItemId);
                savedResponse.WasDueAtSubmission = schedule is not null && schedule.DueAt <= now;
                if (schedule is null)
                {
                    schedule = new MemoryReviewSchedule
                    {
                        Id = Guid.NewGuid().ToString("D"),
                        UserId = userId,
                        MemorySetId = memorySet.Id,
                        MemoryItemId = response.MemoryItemId
                    };
                    await _db.MemoryReviewSchedules.AddAsync(schedule, cancellationToken);
                    schedules.Add(schedule);
                }

                schedule.RecordRecall(attempt.Id, response.IsCorrect, response.AttemptCount, response.HintCount, now);
            }
            // Calculate after every item has been rescheduled; the old minimum
            // may already be overdue and must not leak into the result screen.
            nextReviewAt = schedules.Min(schedule => schedule.DueAt);
        }

        // A completed practice attempt is the authoritative learning activity
        // event. Update the persisted streak here so every client (including a
        // freshly logged-in device) sees the same value on the next profile
        // request; relying on client-side counters made the Home banner stay at
        // zero after a successful session.
        await UpdateUserProgressAsync(userId, responseIds, now, cancellationToken);
        await AwardCompanionBondAsync(userId, attempt, now, cancellationToken);
        var xpAward = await AwardPracticeXpAsync(
            userId,
            attempt,
            itemById.Count,
            isFirstCompletedRecall,
            hasDueItems,
            now,
            cancellationToken);

        await _db.SaveChangesAsync(cancellationToken);
        return ToDto(attempt, nextReviewAt, xpAward);
    }

    private async Task AwardCompanionBondAsync(string userId, PracticeAttempt attempt, DateTime now, CancellationToken ct)
    {
        var user = await _db.Users.Where(x => x.Id == userId && !x.IsDeleted)
            .Select(x => new { x.CompanionAvatarId, x.Level }).FirstOrDefaultAsync(ct);
        var avatarId = await MemoPal.Application.Features.Companion.Queries.GetCompanionQueryHandler
            .ResolveAvatarId(_db, user?.CompanionAvatarId, user?.Level ?? 1, ct);
        if (string.IsNullOrWhiteSpace(avatarId)) return;
        var bond = await _db.CompanionBonds.FirstOrDefaultAsync(
            x => x.UserId == userId && x.AvatarId == avatarId && !x.IsDeleted, ct);
        if (bond is null)
        {
            bond = new CompanionBond { Id = Guid.NewGuid().ToString("D"), UserId = userId, AvatarId = avatarId };
            await _db.CompanionBonds.AddAsync(bond, ct);
        }
        var priorBondPoints = bond.BondPoints;
        var sharedPracticeCount = await _db.CompanionMemories.AsNoTracking().CountAsync(
            x => x.UserId == userId && x.AvatarId == avatarId && x.Type == CompanionMemoryTypes.Practice && !x.IsDeleted, ct);
        bond.BondPoints += 5;
        var day = now.ToString("yyyyMMdd", System.Globalization.CultureInfo.InvariantCulture);
        await _db.CompanionMemories.AddAsync(new CompanionMemory
        {
            Id = Guid.NewGuid().ToString("D"), UserId = userId, AvatarId = avatarId, Type = CompanionMemoryTypes.Practice,
            OccurredAt = now, SourceId = $"practice:{day}:{attempt.Id}",
            SummaryEn = "You practiced together today.",
            SummaryZh = "你们今天一起练习了。"
        }, ct);

        if (sharedPracticeCount == 0)
            await AddCompanionMilestoneAsync(userId, avatarId, "first-practice", CompanionMemoryTypes.FirstPracticeMilestone,
                now, "Your first practice together.", "你们一起完成了第一次练习。", ct);
        if (sharedPracticeCount == 9)
            await AddCompanionMilestoneAsync(userId, avatarId, "practice-10", CompanionMemoryTypes.TenthPracticeMilestone,
                now, "You completed 10 practices together.", "你们一起完成了10次练习。", ct);

        var bondStages = await CompanionBondStageSettings.GetAsync(_db, ct);
        foreach (var stageMilestone in bondStages.Skip(1))
        {
            if (priorBondPoints < stageMilestone.Points && bond.BondPoints >= stageMilestone.Points)
                await AddCompanionMilestoneAsync(userId, avatarId, $"bond-stage:{stageMilestone.Key.Replace('_', '-')}",
                    CompanionMemoryTypes.BondStageMilestone, now, stageMilestone.MessageEn, stageMilestone.MessageZh, ct);
        }
    }

    private async Task AddCompanionMilestoneAsync(
        string userId, string avatarId, string milestoneKey, string type, DateTime now,
        string summaryEn, string summaryZh, CancellationToken ct)
    {
        var sourceId = $"milestone:{milestoneKey}";
        var exists = await _db.CompanionMemories.AsNoTracking().AnyAsync(
            x => x.UserId == userId && x.AvatarId == avatarId && x.SourceId == sourceId && !x.IsDeleted, ct);
        if (exists) return;
        await _db.CompanionMemories.AddAsync(new CompanionMemory
        {
            Id = Guid.NewGuid().ToString("D"), UserId = userId, AvatarId = avatarId,
            Type = type, OccurredAt = now, SourceId = sourceId, SummaryEn = summaryEn, SummaryZh = summaryZh
        }, ct);
    }

    private async Task<PracticeXpAward> AwardPracticeXpAsync(
        string userId,
        PracticeAttempt attempt,
        int wordCount,
        bool isFirstCompletedRecall,
        bool hasDueItems,
        DateTime now,
        CancellationToken cancellationToken)
    {
        var user = await _db.Users
            .FirstOrDefaultAsync(x => x.Id == userId && !x.IsDeleted, cancellationToken)
            ?? throw new NotFoundAppException("User not found.");
        var previousLevel = Math.Max(1, user.Level);
        var config = await _db.GetXpAwardConfigAsync(cancellationToken);

        string sourceType;
        string clientEventId;
        int xpAmount;

        if (isFirstCompletedRecall)
        {
            sourceType = XpSourceTypes.MemoryLearned;
            clientEventId = $"memory-learned:{attempt.MemorySetId}";
            xpAmount = config.MemoryLearnedXp;
        }
        else if (hasDueItems)
        {
            sourceType = XpSourceTypes.DueReviewCompleted;
            clientEventId = $"due-review:{attempt.Id}";
            xpAmount = config.DueReviewXp;
        }
        else
        {
            sourceType = XpSourceTypes.ExtraPracticeCompleted;
            var dayToken = now.ToString("yyyyMMdd", System.Globalization.CultureInfo.InvariantCulture);
            var dailyPrefix = $"extra-practice:{attempt.MemorySetId}:{dayToken}:";
            var awardsToday = await _db.XpEvents
                .AsNoTracking()
                .CountAsync(
                    x => x.UserId == userId &&
                         x.SourceType == XpSourceTypes.ExtraPracticeCompleted &&
                         x.ClientEventId.StartsWith(dailyPrefix) &&
                         !x.IsDeleted,
                    cancellationToken);

            if (config.ExtraPracticeDailyLimit <= 0 || awardsToday >= config.ExtraPracticeDailyLimit)
            {
                return new PracticeXpAward(0, null, user.TotalXp, previousLevel, previousLevel);
            }

            clientEventId = $"{dailyPrefix}{awardsToday + 1}";
            xpAmount = config.ExtraPracticeXp;
        }

        if (xpAmount <= 0)
        {
            return new PracticeXpAward(0, null, user.TotalXp, previousLevel, previousLevel);
        }

        // Tie the bonus to the same idempotent event. Early repeats cannot farm it.
        if ((isFirstCompletedRecall || hasDueItems) && attempt.TotalCount > 0 &&
            attempt.FirstAttemptCorrectCount == attempt.TotalCount && attempt.TotalCount == wordCount)
            xpAmount += config.PerfectRecallBonus;

        var alreadyAwarded = await _db.XpEvents
            .AsNoTracking()
            .AnyAsync(
                x => x.UserId == userId && x.ClientEventId == clientEventId && !x.IsDeleted,
                cancellationToken);
        if (alreadyAwarded)
        {
            return new PracticeXpAward(0, null, user.TotalXp, previousLevel, previousLevel);
        }

        await _db.XpEvents.AddAsync(new XpEvent
        {
            Id = Guid.NewGuid().ToString("D"),
            UserId = userId,
            SourceType = sourceType,
            SourceId = attempt.Id,
            XpAmount = xpAmount,
            ClientEventId = clientEventId,
            IsDeleted = false,
            CreatedAt = now,
            UpdatedAt = now
        }, cancellationToken);

        user.TotalXp = Math.Max(0, user.TotalXp + xpAmount);
        user.Level = await _db.ResolveLevelByXpAsync(user.TotalXp, cancellationToken);
        user.UpdatedAt = now;

        return new PracticeXpAward(xpAmount, sourceType, user.TotalXp, previousLevel, user.Level);
    }

    private async Task<PracticeXpAward> GetAttemptAwardAsync(
        string userId,
        string attemptId,
        CancellationToken cancellationToken)
    {
        var user = await _db.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == userId && !x.IsDeleted, cancellationToken)
            ?? throw new NotFoundAppException("User not found.");
        var xpEvent = await _db.XpEvents
            .AsNoTracking()
            .FirstOrDefaultAsync(
                x => x.UserId == userId && x.SourceId == attemptId && !x.IsDeleted,
                cancellationToken);
        var level = Math.Max(1, user.Level);
        return new PracticeXpAward(
            xpEvent?.XpAmount ?? 0,
            xpEvent?.SourceType,
            user.TotalXp,
            level,
            level);
    }

    private async Task UpdateUserProgressAsync(
        string userId,
        IReadOnlyCollection<string> practicedItemIds,
        DateTime now,
        CancellationToken cancellationToken)
    {
        var stats = await _db.UserStats
            .FirstOrDefaultAsync(x => x.UserId == userId, cancellationToken);

        if (stats is null)
        {
            stats = new UserStats
            {
                UserId = userId,
                CreatedAt = now,
                UpdatedAt = now
            };
            await _db.UserStats.AddAsync(stats, cancellationToken);
        }

        var lastActiveDay = stats.LastActiveDate?.Date;
        var dayGap = lastActiveDay is null ? null : (int?)(now.Date - lastActiveDay.Value).TotalDays;
        stats.CurrentStreak = dayGap switch
        {
            null => 1,
            <= 0 => Math.Max(1, stats.CurrentStreak),
            1 => Math.Max(1, stats.CurrentStreak + 1),
            _ => 1
        };
        stats.LongestStreak = Math.Max(stats.LongestStreak, stats.CurrentStreak);
        var previouslyLearnedItemIds = await _db.PracticeAttempts
            .AsNoTracking()
            .Where(attempt => attempt.UserId == userId && !attempt.IsDeleted)
            .SelectMany(attempt => attempt.Responses)
            .Where(response => practicedItemIds.Contains(response.MemoryItemId) && !response.IsDeleted)
            .Select(response => response.MemoryItemId)
            .Distinct()
            .ToListAsync(cancellationToken);
        stats.LessonsCompleted = Math.Max(0, stats.LessonsCompleted) + 1;
        stats.WordsLearned = Math.Max(0, stats.WordsLearned) + practicedItemIds
            .Distinct(StringComparer.Ordinal)
            .Count(itemId => !previouslyLearnedItemIds.Contains(itemId, StringComparer.Ordinal));
        stats.LastActiveDate = now;
        stats.UpdatedAt = now;
        stats.IsDeleted = false;
        stats.DeletedAt = null;
    }

    private static void ValidateInput(PracticeAttemptInput input)
    {
        if (string.IsNullOrWhiteSpace(input.ClientAttemptId) || input.ClientAttemptId.Trim().Length > 64)
            throw new ValidationAppException("clientAttemptId is required and must be at most 64 characters.");
        if (string.IsNullOrWhiteSpace(input.MemorySetId))
            throw new ValidationAppException("memorySetId is required.");
        if (!PracticeModes.All.Contains(input.Mode))
            throw new ValidationAppException("mode must be recall or rehearsal.");
        if (input.DurationMs is < 0 or > 86_400_000)
            throw new ValidationAppException("durationMs must be between 0 and 86400000.");
        if (input.Responses.Count is < 1 or > 100)
            throw new ValidationAppException("Provide between 1 and 100 responses.");
        if (input.Responses.Any(x => x.AttemptCount < 1 || x.HintCount is < 0 or > 3 || x.ResponseMs < 0))
            throw new ValidationAppException("attemptCount must be positive, hintCount must be between 0 and 3, and responseMs cannot be negative.");
        if (input.StartedAt is { } startedAt && startedAt > DateTime.UtcNow.AddMinutes(5))
            throw new ValidationAppException("startedAt cannot be in the future.");
    }

    private static PracticeAttemptDto ToDto(
        PracticeAttempt attempt,
        DateTime? nextReviewAt,
        PracticeXpAward xpAward) => new(
        attempt.Id,
        attempt.ClientAttemptId,
        attempt.MemorySetId,
        attempt.TechniqueKey,
        attempt.Mode,
        attempt.StartedAt,
        attempt.CompletedAt,
        attempt.DurationMs,
        attempt.CorrectCount,
        attempt.FirstAttemptCorrectCount,
        attempt.TotalCount,
        nextReviewAt,
        xpAward.XpEarned,
        xpAward.SourceType,
        xpAward.TotalXp,
        xpAward.PreviousLevel,
        xpAward.CurrentLevel,
        attempt.Responses.Select(response => new PracticeResponseDto(
            response.Id,
            response.MemoryItemId,
            response.IsCorrect,
            response.AttemptCount,
            response.HintCount,
            response.ResponseMs,
            response.CreatedAt,
            response.UpdatedAt,
            response.CreatedBy,
            response.UpdatedBy)).ToList(),
        attempt.CreatedAt,
        attempt.UpdatedAt,
        attempt.CreatedBy,
        attempt.UpdatedBy);

    private sealed record PracticeXpAward(
        int XpEarned,
        string? SourceType,
        int TotalXp,
        int PreviousLevel,
        int CurrentLevel);
}
