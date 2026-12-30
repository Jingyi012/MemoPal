using MemoPal.Application.Features.Education.Authoring;

namespace MemoPal.Application.Common.Interfaces;

public interface IWorkbookQueue
{
    bool Enabled { get; }
    Task<WorkbookJobStatus> Latest(string owner, CancellationToken ct);
    Task<WorkbookJobStatus> Enqueue(string owner, WorkbookJobData job, CancellationToken ct);
}
