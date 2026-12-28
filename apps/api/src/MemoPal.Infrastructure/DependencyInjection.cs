using MemoPal.Application.Common.Settings;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Infrastructure.Auth;
using MemoPal.Infrastructure.AI;
using MemoPal.Infrastructure.Education;
using MemoPal.Infrastructure.Persistence;
using MemoPal.Infrastructure.Security;
using MemoPal.Infrastructure.Storage;
using MemoPal.Application.Features.Education.MemoryBridge;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace MemoPal.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration,
        bool productionEnvironment = false)
    {
        var useInMemoryDatabase = configuration.GetValue<bool>("UseInMemoryDatabase");

        services.AddDbContext<AppDbContext>(options =>
        {
            if (useInMemoryDatabase)
            {
                options.UseInMemoryDatabase(configuration["Database:InMemoryName"] ?? "MemoPalDb");
            }
            else
            {
                options.UseNpgsql(
                    configuration.GetConnectionString("DefaultConnection"),
                    npgsql =>
                    {
                        npgsql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName);
                        npgsql.EnableRetryOnFailure();
                        npgsql.UseQuerySplittingBehavior(QuerySplittingBehavior.SplitQuery);
                    });
            }
        });

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());
        services.AddSingleton<IEducationMemoryBridgeLock, StripedEducationMemoryBridgeLock>();
        services.AddOptions<AiCreditOptions>()
            .Validate(x => x.TextCost is > 0 and <= 10000 && x.ImageCost is > 0 and <= 10000, "AI credit costs must be between 1 and 10000.")
            .ValidateOnStart();
        services.AddScoped<AiCreditService>();
        var protection = services.AddDataProtection();
        if (configuration["DataProtection:KeyDirectory"] is { Length: > 0 } keys)
            protection.PersistKeysToFileSystem(new DirectoryInfo(keys));
        services.AddScoped<Billing.StoreBilling>();
        services.AddOptions<Billing.StripeOptions>()
            .Bind(configuration.GetSection("Stripe"))
            .Validate(options => !options.HasCredentials || options.ReadyFor(productionEnvironment),
                productionEnvironment
                    ? "Production Stripe requires a live-mode secret, webhook signing secret, and valid HTTPS origin."
                    : "Non-production Stripe requires a test-mode secret, webhook signing secret, and valid origin.")
            .ValidateOnStart();
        services.AddHttpClient("StripeCheckout", client => client.Timeout = TimeSpan.FromSeconds(15))
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false })
            .RemoveAllLoggers();
        services.AddScoped<Billing.IStripeGateway, Billing.StripeGateway>();
        services.AddScoped<IWebBilling, Billing.WebBilling>();
        services.AddScoped<IStoreBilling>(sp => sp.GetRequiredService<Billing.StoreBilling>());
        services.Configure<Billing.StoreOptions>(configuration.GetSection("Store"));
        services.AddScoped<Billing.StoreDelivery>();
        services.AddScoped<IAppleNotifications, Billing.AppleNotifications>();
        services.AddHostedService<Billing.StoreDeliveryWorker>();
        services.AddScoped<IStoreVerifier>(sp => sp.GetRequiredService<Billing.StoreVerifier>());
        services.AddScoped<Billing.IPlayPublisher>(sp => sp.GetRequiredService<Billing.StoreVerifier>());
        services.AddHttpClient<Billing.StoreVerifier>(client => client.Timeout = TimeSpan.FromSeconds(15))
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false })
            .RemoveAllLoggers();
        services.AddScoped<DatabaseAiSettings>();
        services.AddScoped<IOptions<AiCreditOptions>>(sp => sp.GetRequiredService<DatabaseAiSettings>().Read(AiSettings.Credits, sp.GetRequiredService<IOptionsFactory<AiCreditOptions>>()));
        services.AddScoped<IOptions<AiImageGenerationOptions>>(sp => sp.GetRequiredService<DatabaseAiSettings>().Read(AiSettings.Images, sp.GetRequiredService<IOptionsFactory<AiImageGenerationOptions>>()));
        services.AddScoped<IOptions<AiTextGenerationOptions>>(sp => sp.GetRequiredService<DatabaseAiSettings>().Read(AiSettings.Text, sp.GetRequiredService<IOptionsFactory<AiTextGenerationOptions>>()));
        services.AddScoped<IAiCredits>(sp => sp.GetRequiredService<AiCreditService>());
        services.AddHttpClient<NumberPegImageGenerator>(client =>
        {
            client.Timeout = TimeSpan.FromMinutes(3);
            client.MaxResponseContentBufferSize = 10_000_000;
        }).RemoveAllLoggers();
        services.AddHostedService<AiImageWorker>();
        services.AddHostedService<SubscriptionCreditWorker>();
        services.AddHostedService<LeaderboardRewardWorker>();

        var jwtOptions = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
        var socialAuthOptions = configuration.GetSection(SocialAuthOptions.SectionName).Get<SocialAuthOptions>() ?? new SocialAuthOptions();
        services.AddSingleton(Options.Create(jwtOptions));
        services.AddSingleton(Options.Create(socialAuthOptions));

        var fileStorageOptions = configuration.GetSection(FileStorageOptions.SectionName).Get<FileStorageOptions>() ?? new FileStorageOptions();
        services.AddSingleton(Options.Create(fileStorageOptions));

        services.AddScoped<IPasswordHasher, PasswordHasher>();
        services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddScoped<IFileStorageService, LocalFileStorageService>();
        services.AddSingleton<IPrivateAttachmentStorage, LocalPrivateAttachmentStorage>();
        services.AddHostedService<EducationAttachmentOrphanCleanupWorker>();

        services.AddScoped<IGoogleTokenValidator, GoogleTokenValidator>();
        services.AddHttpClient<IFacebookTokenValidator, FacebookTokenValidator>();

        // Provider settings are database-backed and scoped per request. The
        // HttpClient factory runs from the root provider, so keep transport
        // timeout configuration independent from scoped AI settings.
        services.AddHttpClient<IPalaceAssociationGenerator, PalaceAssociationGenerator>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(120);
        }).RemoveAllLoggers();
        services.AddHttpClient<INumberPegStoryGenerator, NumberPegStoryGenerator>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(120);
        }).RemoveAllLoggers();
        services.AddHttpClient<IEducationCourseAiGenerator, EducationCourseAiGenerator>(client =>
        {
            client.Timeout = TimeSpan.FromSeconds(120);
        }).RemoveAllLoggers();

        return services;
    }
}
