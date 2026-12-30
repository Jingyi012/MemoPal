using System.Text.Json;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Infrastructure.Persistence;

public sealed class WorkbookQueue(AppDbContext db, bool enabled) : IWorkbookQueue
{
    public bool Enabled => enabled;

    public async Task<WorkbookJobStatus> Latest(string owner, CancellationToken ct) =>
        await db.Database.SqlQuery<WorkbookJobStatus>($"""
            SELECT state AS "State", completed AS "Completed", total AS "Total", problem AS "Problem"
            FROM workbook_job WHERE owner_id = {owner} ORDER BY created_at DESC LIMIT 1
            """).SingleOrDefaultAsync(ct) ?? new WorkbookJobStatus("idle", 0, 0, null);

    public async Task<WorkbookJobStatus> Enqueue(string owner, WorkbookJobData job, CancellationToken ct)
    {
        if (!Enabled) throw new AppException("UAT only", 403);
        var payload = JsonSerializer.Serialize(job);
        var id = Guid.NewGuid();
        var inserted = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO workbook_job (id, owner_id, state, total, payload)
            VALUES ({id}, {owner}, 'queued', {job.Batches.Length}, {payload})
            ON CONFLICT DO NOTHING
            """, ct);
        if (inserted != 1) throw new ConflictAppException("workbook.busy");
        return new("queued", 0, job.Batches.Length, null);
    }

    private sealed record Claim(string Owner, string Payload, int Completed, int Attempts);

    public async Task<bool> ProcessOne(WorkbookJobs jobs, CancellationToken ct)
    {
        if (!Enabled) return false;
        var token = Guid.NewGuid();
        var claimed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            UPDATE workbook_job SET state='running', lease={token}, attempts=attempts+1,
                updated_at=now(), available_at=now()+interval '5 minutes'
            WHERE id=(SELECT id FROM workbook_job WHERE state IN ('queued','running') AND available_at<=now()
                ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED)
            """, ct);
        if (claimed == 0) return false;
        var row = await db.Database.SqlQuery<Claim>($"""
            SELECT owner_id AS "Owner", payload AS "Payload", completed AS "Completed", attempts AS "Attempts"
            FROM workbook_job WHERE lease={token}
            """).SingleAsync(ct);
        try
        {
            using var budget = CancellationTokenSource.CreateLinkedTokenSource(ct);
            budget.CancelAfter(TimeSpan.FromMinutes(3));
            var data = JsonSerializer.Deserialize<WorkbookJobData>(row.Payload)!;
            await jobs.ExecuteBatch(row.Owner, data, row.Completed, budget.Token);
            // A lost acknowledgement can repeat this batch. ImportWorkbooks verifies exact replays.
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE workbook_job SET completed=completed+1, attempts=0, updated_at=now(),
                    state=CASE WHEN completed+1=total THEN 'done' ELSE 'queued' END,
                    payload=CASE WHEN completed+1=total THEN NULL ELSE payload END,
                    available_at=now(), lease=NULL WHERE lease={token}
                """, ct);
        }
        catch (Exception error) when (!ct.IsCancellationRequested)
        {
            var retry = error is not AppException && row.Attempts < 3;
            var problem = error is AppException ? "check_access_or_content" : "processing_error";
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                UPDATE workbook_job SET state=CASE WHEN {retry} THEN 'queued' ELSE 'failed' END,
                    payload=CASE WHEN {retry} THEN payload ELSE NULL END,
                    problem=CASE WHEN {retry} THEN NULL ELSE {problem} END,
                    available_at=now()+interval '30 seconds', updated_at=now(), lease=NULL WHERE lease={token}
                """, ct);
        }
        return true;
    }
}
