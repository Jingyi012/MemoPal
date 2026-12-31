using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Common;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record WorkbookJobRequest(WorkbookBatch[] Batches);
public sealed record WorkbookJobStatus(string State, int Completed, int Total, string? Problem);
public sealed record WorkbookJobData(WorkbookBatch[] Batches, Dictionary<string, string[]> Previous);
public sealed record QueueWorkbooksCommand(string UserId, WorkbookJobRequest Request, bool IsAdmin)
    : IRequest<ApiResponse<WorkbookJobStatus>>;
public sealed record LatestWorkbookJobQuery(string UserId, bool IsAdmin) : IRequest<ApiResponse<WorkbookJobStatus>>;

public sealed class WorkbookJobs(IAppDbContext db, ISender sender, IWorkbookQueue queue) :
    IRequestHandler<QueueWorkbooksCommand, ApiResponse<WorkbookJobStatus>>,
    IRequestHandler<LatestWorkbookJobQuery, ApiResponse<WorkbookJobStatus>>
{
    private async Task Authorize(string user, bool admin, CancellationToken ct)
    {
        if (!admin || !queue.Enabled || !await db.Users.AsNoTracking().AnyAsync(u =>
            u.Id == user && !u.IsDeleted && u.Role == UserRoles.Admin && u.AccountMode == AccountMode.Standard, ct))
            throw new AppException("Administrator access required.", 403);
    }

    private async Task<string[]> Snapshot(string id, CancellationToken ct)
    {
        var units = await db.EducationCourseUnits.AsNoTracking().Where(u => u.CourseId == id && !u.IsDeleted)
            .OrderBy(u => u.Position).Select(u => new { u.Id, u.Title, u.Position }).ToListAsync(ct);
        var lessons = await db.EducationObjectives.AsNoTracking().Where(o => o.CourseId == id && !o.IsDeleted)
            .OrderBy(o => o.UnitPosition).Select(o => new { o.Id, o.UnitId, o.UnitPosition, o.Title }).ToListAsync(ct);
        return units.Select(u => System.Text.Json.JsonSerializer.Serialize(new {
            Unit = u, Lessons = lessons.Where(o => o.UnitId == u.Id).ToArray()
        })).ToArray();
    }

    public async Task<ApiResponse<WorkbookJobStatus>> Handle(LatestWorkbookJobQuery query, CancellationToken ct)
    {
        await Authorize(query.UserId, query.IsAdmin, ct);
        return ApiResponse<WorkbookJobStatus>.Ok(await queue.Latest(query.UserId, ct));
    }

    public async Task<ApiResponse<WorkbookJobStatus>> Handle(QueueWorkbooksCommand cmd, CancellationToken ct)
    {
        await Authorize(cmd.UserId, cmd.IsAdmin, ct);
        var batches = cmd.Request.Batches;
        if (batches is not { Length: >= 1 and <= 5 } || batches.Any(b => b is null || !b.ConfirmPublicAppend ||
            b.Books is not { Count: >= 1 and <= 12 }) || batches.Sum(b => b.Books.Count) > 30)
            throw new ValidationAppException("workbook.structure");
        new WorkbookBatch(batches.SelectMany(batch => batch.Books).ToArray(), true).Validate(30);
        var previous = new Dictionary<string, string[]>();
        var next = new Dictionary<string, int>();
        foreach (var batch in batches)
        {
            var preview = (await sender.Send(new PreviewWorkbooksQuery(cmd.UserId, batch, true), ct)).Data!;
            if (preview.MissingPictures.Length != 0) throw new ValidationAppException("workbook.picture");
            for (var i = 0; i < batch.Books.Count; i++)
            {
                var target = preview.Targets[i];
                if (target == null || target.CourseId != batch.Books[i].DestinationId)
                    throw new ConflictAppException("workbook.destination");
                var id = target.CourseId;
                if (!previous.ContainsKey(id)) previous[id] = await Snapshot(id, ct);
                if (next.TryGetValue(id, out var expected) ? target.Number != expected :
                    target.Number > previous[id].Length + 1)
                    throw new ConflictAppException("workbook.sequence");
                next[id] = target.Number + 1;
            }
        }
        return ApiResponse<WorkbookJobStatus>.Ok(await queue.Enqueue(cmd.UserId, new(batches, previous), ct));
    }

    public async Task ExecuteRemaining(string owner, WorkbookJobData job, int index, CancellationToken ct)
    {
        await Authorize(owner, true, ct);
        foreach (var (id, original) in job.Previous)
            if (!(await Snapshot(id, ct)).Take(original.Length).SequenceEqual(original))
                throw new ConflictAppException("workbook.sequence");

        // Older jobs may have committed a prefix. All remaining units now share
        // one transaction, including their exact-retry and destination checks.
        var books = job.Batches.Skip(index).SelectMany(batch => batch.Books).ToArray();
        if (books.Any(book => book.DestinationId is null || !job.Previous.ContainsKey(book.DestinationId)))
            throw new ConflictAppException("workbook.destination");
        await sender.Send(new ImportWorkbooksCommand(owner, new WorkbookBatch(books, true), true)
            { Queued = true }, ct);
    }
}
