using MemoPal.Application.Features.Education.Authoring;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace MemoPal.Infrastructure.Persistence;

public sealed class WorkbookWorker(IServiceScopeFactory scopes, ILogger<WorkbookWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            try
            {
                await using var scope = scopes.CreateAsyncScope();
                var services = scope.ServiceProvider;
                if (await services.GetRequiredService<WorkbookQueue>()
                    .ProcessOne(services.GetRequiredService<WorkbookJobs>(), ct)) continue;
            }
            catch (Exception) when (!ct.IsCancellationRequested)
            {
                logger.LogWarning("Workbook queue unavailable. Retrying after delay.");
            }
            await Task.Delay(TimeSpan.FromSeconds(10), ct);
        }
    }
}
