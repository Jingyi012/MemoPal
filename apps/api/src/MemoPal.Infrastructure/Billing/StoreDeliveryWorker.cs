using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace MemoPal.Infrastructure.Billing;

internal sealed class StoreDeliveryWorker(IServiceScopeFactory scopes, ILogger<StoreDeliveryWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(5));
        var nextCheck = DateTime.MinValue;
        do
        {
            try
            {
                using var scope = scopes.CreateScope();
                var delivery = scope.ServiceProvider.GetRequiredService<StoreDelivery>();
                await delivery.RetryAsync(DateTime.UtcNow, ct);
                if (DateTime.UtcNow < nextCheck) continue;
                await delivery.CheckVoidsAsync(ct);
                nextCheck = DateTime.UtcNow.AddHours(1);
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                logger.LogWarning("Store reconciliation deferred ({Type})", ex.GetType().Name);
            }
        } while (await timer.WaitForNextTickAsync(ct));
    }
}
