using MediatR;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Api.Extensions;

internal static class MemoryCourseBackfill
{
    // Run explicitly once per database. Each source commits independently and is safe to retry.
    public static async Task RunAsync(IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<IAppDbContext>();
        var sources = await db.MemorySets.AsNoTracking().Where(memory => !memory.IsDeleted &&
            !db.MemoryCourseMigrations.Any(link => !link.IsDeleted && link.MemorySetId == memory.Id))
            .OrderBy(memory => memory.Id).Select(memory => new { memory.UserId, memory.Id }).ToArrayAsync();
        var pending = 0;
        foreach (var source in sources)
        {
            await using var itemScope = services.CreateAsyncScope();
            var sender = itemScope.ServiceProvider.GetRequiredService<ISender>();
            try
            {
                await sender.Send(new ImportMemoryCourseCommand(source.UserId, source.Id, null, DeferLanguageSelection: true));
            }
            catch (ValidationAppException)
            {
                // Incomplete originals remain accessible through the existing repair flow.
                pending++;
            }
        }
        Console.WriteLine($"Memory course backfill: {sources.Length - pending} linked, {pending} require content repair.");
        if (pending > 0) Environment.ExitCode = 2;
    }
}
