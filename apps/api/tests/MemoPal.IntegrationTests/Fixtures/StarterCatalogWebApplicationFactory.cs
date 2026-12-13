using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using MemoPal.Infrastructure.Persistence;

namespace MemoPal.IntegrationTests.Fixtures;

public sealed class StarterCatalogWebApplicationFactory : CustomWebApplicationFactory
{
    protected override IHost CreateHost(IHostBuilder builder)
    {
        var host = base.CreateHost(builder);
        using var scope = host.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        new LegacyStarterCatalogFixture(db).SeedAsync().GetAwaiter().GetResult();
        LegacyStarterUnitCatalogFixture.AddMissingAsync(db, CancellationToken.None).GetAwaiter().GetResult();
        db.SaveChanges();
        return host;
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.ConfigureAppConfiguration((_, configuration) =>
            configuration.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["EducationStarterCatalog:Enabled"] = "true"
            }));
    }
}
