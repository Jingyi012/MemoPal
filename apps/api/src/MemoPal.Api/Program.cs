using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using MemoPal.Api.Middleware;
using MemoPal.Api.Options;
using MemoPal.Api.Security;
using MemoPal.Api.Extensions;
using MemoPal.Application;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Infrastructure;
using MemoPal.Infrastructure.Billing;
using MemoPal.Infrastructure.Security;
using MemoPal.Infrastructure.Storage;
using Microsoft.Extensions.FileProviders;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);
if (builder.Environment.IsDevelopment())
{
    var local = new ConfigurationBuilder().SetBasePath(builder.Environment.ContentRootPath)
        .AddJsonFile("appsettings.Stripe.local.json", optional: true).Build();
    // Keep sandbox settings local and let explicit environment variables and user secrets take precedence.
    foreach (var (key, value) in local.GetSection("Stripe").AsEnumerable())
        if (!string.IsNullOrWhiteSpace(value) && string.IsNullOrWhiteSpace(builder.Configuration[key]))
            builder.Configuration[key] = value.Trim();
}
var allowedCorsOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>()?
    .Where(origin => !string.IsNullOrWhiteSpace(origin))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray() ?? [];
var allowedCorsOriginSet = new HashSet<string>(allowedCorsOrigins, StringComparer.OrdinalIgnoreCase);

static bool IsPrivateNetworkIp(IPAddress ip)
{
    if (IPAddress.IsLoopback(ip))
    {
        return true;
    }

    if (ip.AddressFamily == AddressFamily.InterNetwork)
    {
        var bytes = ip.GetAddressBytes();
        return bytes[0] == 10 ||
               (bytes[0] == 172 && bytes[1] is >= 16 and <= 31) ||
               (bytes[0] == 192 && bytes[1] == 168);
    }

    if (ip.AddressFamily == AddressFamily.InterNetworkV6)
    {
        return ip.IsIPv6LinkLocal || ip.IsIPv6SiteLocal;
    }

    return false;
}

static bool IsDevelopmentOriginAllowed(string origin)
{
    if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri))
    {
        return false;
    }

    if (!string.Equals(uri.Scheme, Uri.UriSchemeHttp, StringComparison.OrdinalIgnoreCase) &&
        !string.Equals(uri.Scheme, Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase))
    {
        return false;
    }

    if (string.Equals(uri.Host, "localhost", StringComparison.OrdinalIgnoreCase) ||
        string.Equals(uri.Host, "127.0.0.1", StringComparison.OrdinalIgnoreCase) ||
        string.Equals(uri.Host, "::1", StringComparison.OrdinalIgnoreCase))
    {
        return true;
    }

    return IPAddress.TryParse(uri.Host, out var ip) && IsPrivateNetworkIp(ip);
}

builder.Services
    .AddControllers(options => options.Filters.Add<RestrictedLearnerFilter>())
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.Never;
    });
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "MemoPal Backend API",
        Version = "v1",
        Description = "MemoPal Clean Architecture backend API"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using Bearer. Example: \"Bearer {token}\"",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    });

    options.AddSecurityRequirement(document =>
    {
        return new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", document, null)] = new List<string>()
        };
    });

    var xmlFile = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
    var xmlPath = Path.Combine(AppContext.BaseDirectory, xmlFile);
    if (File.Exists(xmlPath))
    {
        options.IncludeXmlComments(xmlPath, includeControllerXmlComments: true);
    }
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUserAccessor, HttpContextCurrentUserAccessor>();
builder.Services.Configure<BillingWebhookOptions>(builder.Configuration.GetSection(BillingWebhookOptions.SectionName));
builder.Services.Configure<MediaUrlOptions>(builder.Configuration.GetSection(MediaUrlOptions.SectionName));

builder.Services.AddCors(options =>
{
    options.AddPolicy("MemoPalCors", policy =>
    {
        var isDevelopment = builder.Environment.IsDevelopment();

        if (allowedCorsOriginSet.Count > 0 || isDevelopment)
        {
            policy.SetIsOriginAllowed(origin =>
                allowedCorsOriginSet.Contains(origin) ||
                (isDevelopment && IsDevelopmentOriginAllowed(origin)));
        }

        policy.AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var adminBootstrapOptions = builder.Configuration.GetSection(AdminBootstrapOptions.SectionName).Get<AdminBootstrapOptions>() ?? new AdminBootstrapOptions();
builder.Services.AddSingleton(Microsoft.Extensions.Options.Options.Create(adminBootstrapOptions));
builder.Services.AddScoped<MemoPal.Application.Features.Education.Authoring.IWorkbookPictures>(services =>
    new MemoPal.Infrastructure.Persistence.WorkbookPictures(
        services.GetRequiredService<MemoPal.Infrastructure.Persistence.AppDbContext>(),
        MemoPal.Api.Controllers.SchoolPictures.All.Select(p => p.Key).ToHashSet()));
builder.Services.AddScoped<MemoPal.Infrastructure.Persistence.WordPictureCatalog>();
var workbookQueueEnabled = builder.Configuration.GetValue("Workbooks:QueueEnabled", true);
builder.Services.AddScoped<MemoPal.Application.Features.Education.Authoring.IContentAssets, MemoPal.Infrastructure.Persistence.ContentAssets>();
builder.Services.AddScoped(sp => new MemoPal.Infrastructure.Persistence.WorkbookQueue(
    sp.GetRequiredService<MemoPal.Infrastructure.Persistence.AppDbContext>(), workbookQueueEnabled));
builder.Services.AddScoped<IWorkbookQueue>(sp => sp.GetRequiredService<MemoPal.Infrastructure.Persistence.WorkbookQueue>());
builder.Services.AddScoped<MemoPal.Application.Features.Education.Authoring.WorkbookJobs>();
if (workbookQueueEnabled) builder.Services.AddHostedService<MemoPal.Infrastructure.Persistence.WorkbookWorker>();
builder.Services.AddScoped<AdminBootstrapper>();
var seedEducationStarterCatalog = builder.Configuration.GetValue(
    $"{EducationStarterCatalogOptions.SectionName}:Enabled", true);
builder.Services.AddScoped<EducationStarterCatalogSeeder>();

builder.Services.AddMemoryCache();
builder.Services.AddApplication(builder.Configuration);
builder.Services.AddInfrastructure(builder.Configuration, builder.Environment.IsProduction());

var jwtOptions = builder.Configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>() ?? new JwtOptions();
var secret = string.IsNullOrWhiteSpace(jwtOptions.Secret)
    ? "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_KEY_AT_LEAST_32_CHARS"
    : jwtOptions.Secret;

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtOptions.Issuer,
            ValidAudience = jwtOptions.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret)),
            ClockSkew = TimeSpan.FromMinutes(1)
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();
var stripeSettings = app.Configuration.GetSection("Stripe").Get<StripeOptions>() ?? new StripeOptions();
var stripeConfiguredForEnvironment = stripeSettings.ReadyFor(app.Environment.IsProduction());
var hostedStripeEnabled = (app.Environment.IsEnvironment("UAT") || app.Environment.IsProduction()) &&
    stripeConfiguredForEnvironment;

await app.ApplyDatabaseMigrationsAsync();

if (args.Contains("--backfill-memory-courses", StringComparer.Ordinal))
{
    await MemoryCourseBackfill.RunAsync(app.Services);
    return;
}

if (seedEducationStarterCatalog)
{
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<EducationStarterCatalogSeeder>().SeedAsync();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "MemoPal Backend API v1");
        options.DocumentTitle = "MemoPal Backend API Docs";
    });
}

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment() || app.Environment.IsEnvironment("Testing") || hostedStripeEnabled)
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
}
else
{
    app.Use(async (context, next) =>
    {
        if (context.Request.Path.StartsWithSegments("/billing/web") || context.Request.Path.StartsWithSegments("/shop"))
            context.Response.StatusCode = 404;
        else await next();
    });
}
app.UseRouting();
app.UseCors("MemoPalCors");

var fileStorage = builder.Configuration.GetSection(FileStorageOptions.SectionName).Get<FileStorageOptions>() ?? new FileStorageOptions();
var fileRoot = Path.GetFullPath(fileStorage.RootPath);
Directory.CreateDirectory(fileRoot);
_ = app.Services.GetRequiredService<IPrivateAttachmentStorage>();
Directory.CreateDirectory(Path.GetFullPath(fileStorage.PrivateRootPath));
var palaceAssetRoot = Path.Combine(AppContext.BaseDirectory, "Assets", "PalaceScenes");
var companionAssetRoot = Path.Combine(AppContext.BaseDirectory, "Assets", "Companions");
var journeyAssetRoot = Path.Combine(AppContext.BaseDirectory, "Assets", "Journey", "Media");
if (Directory.Exists(journeyAssetRoot))
{
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(journeyAssetRoot),
        RequestPath = "/assets/journey"
    });
}
if (Directory.Exists(palaceAssetRoot))
{
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(palaceAssetRoot),
        RequestPath = "/assets/palace-scenes"
    });
}
if (Directory.Exists(companionAssetRoot))
{
    app.UseStaticFiles(new StaticFileOptions
    {
        FileProvider = new PhysicalFileProvider(companionAssetRoot),
        RequestPath = "/assets/companions"
    });
}
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(fileRoot),
    RequestPath = fileStorage.PublicBasePath
});

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

if (adminBootstrapOptions.Enabled ||
    adminBootstrapOptions.SeedGamificationMockData ||
    adminBootstrapOptions.SeedStarterContent)
{
    using var scope = app.Services.CreateScope();
    var bootstrapper = scope.ServiceProvider.GetRequiredService<AdminBootstrapper>();
    await bootstrapper.SeedAsync();
}

app.Run();
