using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Api.Security;

/// <summary>Creates source-owned starter courses and fills missing descriptions without restoring deleted or hidden courses.</summary>
public sealed class EducationStarterCatalogSeeder(AppDbContext db)
{
    private const long AdvisoryLockId = 726348192;
    private static readonly SemaphoreSlim ProcessGate = new(1, 1);

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        // Relational hosts coordinate through the transaction-scoped database lock below.
        // Keep the process gate only for non-relational providers that lack that primitive.
        if (!db.Database.IsRelational())
        {
            await ProcessGate.WaitAsync(cancellationToken);
            try
            {
                await SeedCoreAsync(cancellationToken);
            }
            finally
            {
                ProcessGate.Release();
            }
            return;
        }

        await SeedCoreAsync(cancellationToken);
    }

    private async Task SeedCoreAsync(CancellationToken cancellationToken)
    {
        var strategy = db.Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            db.ChangeTracker.Clear();
            await using var transaction = db.Database.IsRelational()
                ? await db.Database.BeginTransactionAsync(cancellationToken)
                : null;
            try
            {
                if (db.Database.ProviderName == "Npgsql.EntityFrameworkCore.PostgreSQL")
                    await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock({AdvisoryLockId})", cancellationToken);

                await EducationV2StarterCatalog.AddMissingAsync(db, cancellationToken);

                await db.SaveChangesAsync(cancellationToken);
                if (transaction is not null) await transaction.CommitAsync(cancellationToken);
            }
            catch
            {
                if (transaction is not null) await transaction.RollbackAsync(cancellationToken);
                throw;
            }
        });
    }

}
