using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record ImportWorkbooksCommand(string UserId, WorkbookBatch Batch, bool IsAdmin)
    : IRequest<ApiResponse<WorkbookResult[]>>
{
    // Set by the worker only. HTTP requests always use the interactive limit.
    internal bool Queued { get; init; }
}

public sealed class ImportWorkbooksHandler(IAppDbContext db, ISender sender, IWorkbookPictures pictures)
    : IRequestHandler<ImportWorkbooksCommand, ApiResponse<WorkbookResult[]>>
{
    public async Task<ApiResponse<WorkbookResult[]>> Handle(ImportWorkbooksCommand command, CancellationToken ct)
    {
        if (!command.IsAdmin) throw new AppException("Administrator access required.", 403);
        var batch = command.Batch;
        var destinations = batch.Validate(command.Queued ? 30 : 12);
        if (batch.ConfirmPublicAppend != (destinations[0] != null))
            throw new ValidationAppException("workbook.confirm");

        // Never fall back to independent saves. Draft creation and picture links share this context.
        return await db.CreateExecutionStrategy().ExecuteAsync(async ct =>
        {
            await using var transaction = await db.BeginTransactionIfSupportedAsync(ct)
                ?? throw new InvalidOperationException("Workbook imports require a transactional database.");
            try
            {
                var results = new List<WorkbookResult>();
                var links = new Dictionary<string, string>();
                var existingLinks = new Dictionary<string, string?>();
                foreach (var (book, target) in batch.Books.Zip(destinations))
                {
                    ct.ThrowIfCancellationRequested();
                    results.Add(target is null
                        ? await CreateDraft(AuthoringValidation.SystemOwnerId, book, links, ct)
                        : await WorkbookAppend.Apply(db, command.UserId, book, target, links, existingLinks, ct));
                }
                await pictures.VerifyAsync(existingLinks, ct);
                await pictures.AssignAsync(links, ct);
                ct.ThrowIfCancellationRequested();
                await transaction.CommitAsync(ct);
                return ApiResponse<WorkbookResult[]>.Ok(results.ToArray());
            }
            finally
            {
                // A retry must not reuse entities from a rolled-back attempt.
                db.ClearTracking();
            }
        }, ct);
    }

    private async Task<WorkbookResult> CreateDraft(string userId, CourseWorkbook book,
        Dictionary<string, string> links, CancellationToken ct)
    {
        var units = book.Units.Select(lesson => new StudyCourseDraftUnit(lesson.Title,
            lesson.Entries.Select(w => new StudyCourseDraftEntry(w.Text, w.Meaning)).ToArray(),
            ContinueUnit: lesson.ContinueUnit)).ToArray();
        var response = await sender.Send(new CreateStudyCourseDraftCommand(userId,
            new(book.Title, book.LanguageCode, Units: units, EnsureWordPractice: true)), ct);
        var draft = response.Data ?? throw new ConflictAppException("workbook.draft");
        if (draft.AlreadyExists) return new(draft.CourseId, true);

        if (!string.IsNullOrWhiteSpace(book.SubjectCode) || !string.IsNullOrWhiteSpace(book.LearningStage))
            await sender.Send(new UpdateEducationCourseAudienceCommand(userId, draft.CourseId,
                new(book.SubjectCode, book.LearningStage, book.LanguageCode)), ct);

        // The shared draft builder initially names each unit after its first lesson.
        var titles = book.Units.Where(u => !u.ContinueUnit).Select(u => u.UnitTitle ?? u.Title).ToArray();
        var savedUnits = await db.EducationCourseUnits.Where(u => u.CourseId == draft.CourseId && !u.IsDeleted)
            .OrderBy(u => u.Position).ToListAsync(ct);
        if (savedUnits.Count != titles.Length) throw new ConflictAppException("workbook.draft");
        for (var i = 0; i < titles.Length; i++)
            savedUnits[i].Title = AuthoringValidation.Title(titles[i], "Unit");

        var items = await db.EducationObjectiveStudyItems.Where(x => x.Objective != null &&
            x.Objective.CourseId == draft.CourseId && !x.IsDeleted).ToDictionaryAsync(x => x.StableKey, ct);
        var index = 0;
        foreach (var word in book.Units.SelectMany(u => u.Entries))
        {
            var item = items[$"entry-{++index}"];
            var data = word.Normalize(item.StableKey, item.Position, book.LanguageCode);
            item.Phonetic = data.Phonetic;
            item.Extra = data.Extra;
            item.Hint = data.Hint;
            if (!string.IsNullOrEmpty(word.PictureKey)) links.Add(item.Id, word.PictureKey);
        }
        await db.SaveChangesAsync(ct);
        return new(draft.CourseId, false);
    }
}
