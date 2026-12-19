using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Attempts;
using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Application.Features.Education.GuidedLearning.DTOs;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.GuidedLearning.Commands;

public sealed record CheckEducationGuidedLearningAnswerCommand(
    string UserId,
    string SessionId,
    string QuestionId,
    EducationGuidedLearningCheckRequest Request,
    string? ClassroomId = null)
    : IRequest<ApiResponse<EducationGuidedLearningCheckDto>>;

public sealed class CheckEducationGuidedLearningAnswerHandler(IAppDbContext db)
    : IRequestHandler<CheckEducationGuidedLearningAnswerCommand, ApiResponse<EducationGuidedLearningCheckDto>>
{
    public async Task<ApiResponse<EducationGuidedLearningCheckDto>> Handle(CheckEducationGuidedLearningAnswerCommand command, CancellationToken ct)
    {
        var requestId = command.Request.RequestId?.Trim();
        if (string.IsNullOrWhiteSpace(requestId) || requestId.Length > 100)
            throw new ValidationAppException("A request ID of at most 100 characters is required.");
        if (command.Request.ExpectedVersion < 1)
            throw new ValidationAppException("Expected session version must be positive.");

        var session = await LoadOwnedSessionAsync(command.UserId, command.SessionId, ct);
        var content = await EducationGuidedLearningContentReader.ReadLessonAsync(db, command.UserId,
            session.CourseId, session.AssessmentId, ct, command.ClassroomId);
        EducationGuidedLearningContentReader.ValidateSessionContent(session, content);
        var question = content.Questions.FirstOrDefault(item => item.Id == command.QuestionId)
            ?? throw new NotFoundAppException("Guided learning question not found.");
        var questionProgress = session.Questions.FirstOrDefault(item => item.QuestionId == question.Id && !item.IsDeleted)
            ?? throw new NotFoundAppException("Guided learning question not found.");

        var existingReceipt = await FindReceiptAsync(session.Id, requestId, ct);
        if (existingReceipt is not null)
        {
            if (existingReceipt.QuestionId != command.QuestionId)
                throw new ConflictAppException("This request ID was already used for a different question.");
            return ApiResponse<EducationGuidedLearningCheckDto>.Ok(ReceiptResult(session, questionProgress, question,
                session.Questions, existingReceipt, replayed: true));
        }

        if (command.Request.ExpectedVersion != session.Version)
            throw new ConflictAppException("This learning session changed. Reload it and try again.");

        var answer = EducationAttemptMapping.ParseAnswer(command.Request.Answer, question);
        ObjectiveQuestionGrade grade;
        try { grade = ObjectiveQuestionScorer.Grade(EducationAttemptMapping.Definition(question), answer); }
        catch (ArgumentException ex) { throw new ValidationAppException(ex.Message); }

        questionProgress.AttemptCount++;
        questionProgress.FirstTryCorrect ??= grade.IsCorrect;
        questionProgress.Missed |= !grade.IsCorrect;
        questionProgress.Solved |= grade.IsCorrect;
        questionProgress.LatestCorrect = grade.IsCorrect;
        session.Version++;
        if (session.CompletedAtUtc is null && session.Questions.Where(item => !item.IsDeleted).All(item => item.AttemptCount > 0))
            session.CompletedAtUtc = DateTime.UtcNow;
        var receipt = new EducationGuidedLearningCheckReceipt
        {
            SessionId = session.Id,
            RequestId = requestId,
            QuestionId = question.Id,
            IsCorrect = grade.IsCorrect
        };
        db.EducationGuidedLearningCheckReceipts.Add(receipt);
        // A room lesson grades several exercises before the single recall attempt.
        // Do not consume its due items or update other rooms during those exercises.
        if (!command.Request.DeferToRoomRecall)
            await RecordDueMemoryReviewAsync(command.UserId, session, question, requestId, grade.IsCorrect, ct);

        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException)
        {
            db.ClearTracking();
            var winner = await LoadOwnedSessionAsync(command.UserId, command.SessionId, ct);
            var winnerReceipt = await FindReceiptAsync(winner.Id, requestId, ct);
            if (winnerReceipt is not null)
                return await BuildReplayAsync(winner, winnerReceipt, command.QuestionId, command.ClassroomId, ct);
            throw new ConflictAppException("This learning session changed. Reload it and try again.");
        }
        catch (DbUpdateException)
        {
            db.ClearTracking();
            var winner = await LoadOwnedSessionAsync(command.UserId, command.SessionId, ct);
            var winnerContent = await EducationGuidedLearningContentReader.ReadLessonAsync(db, command.UserId,
                winner.CourseId, winner.AssessmentId, ct, command.ClassroomId);
            EducationGuidedLearningContentReader.ValidateSessionContent(winner, winnerContent);
            var competingReceipt = await FindReceiptAsync(winner.Id, requestId, ct);
            if (competingReceipt is null) throw;
            if (competingReceipt.QuestionId != command.QuestionId)
                throw new ConflictAppException("This request ID was already used for a different question.");
            var winnerQuestion = winnerContent.Questions.Single(item => item.Id == command.QuestionId);
            var winnerProgress = winner.Questions.Single(item => item.QuestionId == command.QuestionId && !item.IsDeleted);
            return ApiResponse<EducationGuidedLearningCheckDto>.Ok(ReceiptResult(winner, winnerProgress,
                winnerQuestion, winner.Questions, competingReceipt, replayed: true));
        }

        return ApiResponse<EducationGuidedLearningCheckDto>.Ok(EducationGuidedLearningMapper.ToCheckDto(
            session, questionProgress, question, grade.IsCorrect, session.Questions));
    }

    private Task<EducationGuidedLearningSession?> FindSessionAsync(string userId, string sessionId, CancellationToken ct) =>
        db.EducationGuidedLearningSessions.Include(item => item.Questions).FirstOrDefaultAsync(item =>
            item.Id == sessionId && item.UserId == userId && !item.IsDeleted, ct);

    private async Task RecordDueMemoryReviewAsync(string userId, EducationGuidedLearningSession session,
        EducationQuestion question, string requestId, bool correct, CancellationToken ct)
    {
        // Only a uniquely matched, server-graded word question can update the original recall schedule.
        var migrations = await db.MemoryCourseMigrations.AsNoTracking().Where(x =>
            x.UserId == userId && x.CourseId == session.CourseId && x.ObjectiveId == question.ObjectiveId && !x.IsDeleted).ToListAsync(ct);
        if (migrations.Count == 0) return;
        var course = await db.EducationCourses.AsNoTracking().SingleAsync(x => x.Id == session.CourseId && !x.IsDeleted, ct);
        var candidates = await db.EducationObjectiveStudyItems.AsNoTracking().Where(x => x.ObjectiveId == question.ObjectiveId && !x.IsDeleted).ToListAsync(ct);
        var definition = EducationAttemptMapping.Definition(question);
        EducationObjectiveStudyItem[] matches;
        if (question.Type == "fill-blank" && question.FillMode == "text" && definition.TrimTextAnswers &&
            definition.TextCasePolicy == TextAnswerCasePolicy.Insensitive && definition.AllowedTextAnswers.Count == 1)
        {
            matches = candidates.Where(item => (course.IsPublic
                    ? !question.Prompt.Contains(item.Primary, StringComparison.OrdinalIgnoreCase)
                    : question.Prompt == PersonalWordQuestionPrompt.Create(item.LanguageCode ?? course.LanguageCode, item.Primary, item.Secondary)) &&
                definition.AllowedTextAnswers[0] == item.Primary).ToArray();
        }
        else if (course.IsPublic && question.Type == "single-choice")
        {
            var correctOption = definition.Options.SingleOrDefault(option => option.Id == definition.CorrectOptionId);
            if (correctOption is null || definition.Options.Count(option => option.Text == correctOption.Text) != 1) return;
            matches = candidates.Where(item => item.Primary == correctOption.Text && !string.IsNullOrWhiteSpace(item.Secondary) &&
                !question.Prompt.Contains(item.Primary, StringComparison.OrdinalIgnoreCase) && question.Prompt == PublicMeaningPrompt(course.LanguageCode, item.Secondary)).ToArray();
        }
        else return;
        if (matches.Length != 1) return;
        var item = matches[0];
        foreach (var migration in migrations)
        {
            var itemLink = await db.MemoryCourseItemLinks.AsNoTracking().SingleOrDefaultAsync(x =>
                x.MigrationId == migration.Id && x.StudyItemId == item.Id && !x.IsDeleted, ct);
            if (itemLink is null) continue;
            var original = await db.MemoryItems.AsNoTracking().SingleOrDefaultAsync(x => x.Id == itemLink.MemoryItemId &&
                x.MemorySetId == migration.MemorySetId && !x.IsDeleted, ct);
            if (original is null || original.Answer != item.Primary ||
                (migration.MappingKind is "imported" or "public" ? NormalizeOptional(original.Prompt) != NormalizeOptional(item.Secondary) : NormalizeOptional(original.Hint) != NormalizeOptional(item.Secondary))) continue;
            var now = DateTime.UtcNow;
            var schedule = await db.MemoryReviewSchedules.SingleOrDefaultAsync(x => x.UserId == userId && x.MemorySetId == migration.MemorySetId &&
                x.MemoryItemId == original.Id && !x.IsDeleted, ct);
            // A retry before the next due time must not advance a review stage.
            if (schedule is not null && schedule.DueAt > now) continue;
            var memory = await db.MemorySets.AsNoTracking().SingleOrDefaultAsync(x => x.Id == migration.MemorySetId && x.UserId == userId && !x.IsDeleted, ct);
            if (memory is null) continue;
            var wasDue = schedule is not null;
            if (schedule is null)
            {
                schedule = new MemoryReviewSchedule { UserId = userId, MemorySetId = memory.Id, MemoryItemId = original.Id };
                db.MemoryReviewSchedules.Add(schedule);
            }
            var clientId = Convert.ToHexStringLower(System.Security.Cryptography.SHA256.HashData(
                System.Text.Encoding.UTF8.GetBytes($"course-review\u001f{session.Id}\u001f{requestId}\u001f{memory.Id}")));
            var attempt = new PracticeAttempt { UserId = userId, MemorySetId = memory.Id, ClientAttemptId = clientId,
                TechniqueKey = memory.TechniqueKey, Mode = PracticeModes.Recall, StartedAt = now, CompletedAt = now,
                CorrectCount = correct ? 1 : 0, FirstAttemptCorrectCount = correct ? 1 : 0, TotalCount = 1,
                Responses = [new PracticeResponse { MemoryItemId = original.Id, IsCorrect = correct, AttemptCount = 1, WasDueAtSubmission = wasDue }] };
            db.PracticeAttempts.Add(attempt);
            schedule.RecordRecall(attempt.Id, correct, 1, 0, now);
        }
    }

    private static string? NormalizeOptional(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private static string PublicMeaningPrompt(string? language, string meaning) => language switch
    {
        "zh-Hans" => $"哪一个词符合这个意思？{meaning}",
        "ms" => $"Perkataan manakah yang sepadan dengan maksud ini? {meaning}",
        _ => $"Which word matches this meaning? {meaning}"
    };

    private async Task<EducationGuidedLearningSession> LoadOwnedSessionAsync(string userId, string sessionId, CancellationToken ct) =>
        await FindSessionAsync(userId, sessionId, ct)
        ?? throw new NotFoundAppException("Guided learning session not found.");

    private async Task<ApiResponse<EducationGuidedLearningCheckDto>> BuildReplayAsync(
        EducationGuidedLearningSession session, EducationGuidedLearningCheckReceipt receipt, string requestedQuestionId,
        string? classroomId,
        CancellationToken ct)
    {
        if (receipt.QuestionId != requestedQuestionId)
            throw new ConflictAppException("This request ID was already used for a different question.");
        var content = await EducationGuidedLearningContentReader.ReadLessonAsync(db, session.UserId,
            session.CourseId, session.AssessmentId, ct, classroomId);
        EducationGuidedLearningContentReader.ValidateSessionContent(session, content);
        var question = content.Questions.Single(item => item.Id == requestedQuestionId);
        var progress = session.Questions.Single(item => item.QuestionId == requestedQuestionId && !item.IsDeleted);
        return ApiResponse<EducationGuidedLearningCheckDto>.Ok(ReceiptResult(session, progress, question,
            session.Questions, receipt, replayed: true));
    }

    private Task<EducationGuidedLearningCheckReceipt?> FindReceiptAsync(string sessionId, string requestId, CancellationToken ct) =>
        db.EducationGuidedLearningCheckReceipts.AsNoTracking().FirstOrDefaultAsync(item =>
            item.SessionId == sessionId && item.RequestId == requestId && !item.IsDeleted, ct);

    private static EducationGuidedLearningCheckDto ReceiptResult(
        EducationGuidedLearningSession session,
        EducationGuidedLearningQuestionProgress progress,
        EducationQuestion question,
        IEnumerable<EducationGuidedLearningQuestionProgress> allProgress,
        EducationGuidedLearningCheckReceipt receipt,
        bool replayed) =>
        EducationGuidedLearningMapper.ToCheckDto(session, progress, question, receipt.IsCorrect, allProgress, replayed);
}
