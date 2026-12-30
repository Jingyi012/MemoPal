using MediatR;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace MemoPal.IntegrationTests;

public sealed class PostgresWorkbookTests
{
    private static CourseWorkbook Book(string title, string picture = "pencil") =>
        new(title, "en", [new("Tools", false, [new("pencil", "铅笔", picture, "pen", "extra", "hint")], "Supplies")],
            "english", "early-primary");

    [DatabaseFact]
    public async Task Batch_rolls_back_late_failure_and_cancel_then_allows_safe_retries()
    {
        var connection = Environment.GetEnvironmentVariable("MEMOPAL_CREDIT_TEST_CONNECTION")!;
        var name = "workbooks_" + Guid.NewGuid().ToString("N");
        await using var admin = new NpgsqlConnection(connection);
        await admin.OpenAsync();
        await using (var create = new NpgsqlCommand($"CREATE DATABASE \"{name}\"", admin))
            await create.ExecuteNonQueryAsync();
        try
        {
            var cs = new NpgsqlConnectionStringBuilder(connection) { Database = name }.ConnectionString;
            await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(cs).Options);
            await db.Database.MigrateAsync();
            db.Users.Add(new User { Id = "owner", Email = "editor@example.test", DisplayName = "Editor", PasswordHash = "test" });
            await db.SaveChangesAsync();
            var services = new ServiceCollection();
            services.AddSingleton<IAppDbContext>(db);
            services.AddSingleton<IWorkbookPictures>(new WorkbookPictures(db, new HashSet<string> { "pencil" }));
            services.AddMediatR(typeof(ImportWorkbooksHandler).Assembly);
            await using var provider = services.BuildServiceProvider();
            var sender = provider.GetRequiredService<ISender>();
            var pictures = new WorkbookPictures(db, new HashSet<string> { "pencil" });
            var handler = new ImportWorkbooksHandler(db, sender, pictures);
            var first = Book("School");
            var draft = new ImportWorkbooksCommand("owner", new([first]), true);
            await Assert.ThrowsAsync<AppException>(() => handler.Handle(draft with { IsAdmin = false }, default));
            await Assert.ThrowsAsync<ValidationAppException>(() => handler.Handle(
                draft with { Batch = new([first, Book("Other", "no-such-picture")]) }, default));
            Assert.False(await db.EducationCourses.AnyAsync(x => x.UserId == "owner"));
            Assert.False(await db.EducationObjectiveStudyItems.AnyAsync(x => x.Hint == "hint"));

            using var cancel = new CancellationTokenSource();
            var interrupted = new ImportWorkbooksHandler(db, sender, new CancelAfterLinks(pictures, cancel));
            await Assert.ThrowsAnyAsync<OperationCanceledException>(() => interrupted.Handle(draft, cancel.Token));
            Assert.False(await db.EducationCourses.AnyAsync(x => x.UserId == "owner"));
            Assert.Empty(await db.Database.SqlQueryRaw<string>("SELECT item FROM word_picture_link").ToListAsync());

            var result = Assert.Single((await handler.Handle(draft, default)).Data!);
            Assert.True(Assert.Single((await handler.Handle(draft, default)).Data!).AlreadyExists);
            var course = await db.EducationCourses.SingleAsync(x => x.Id == result.CourseId);
            Assert.False(course.IsPublic);
            Assert.Equal("Supplies", (await db.EducationCourseUnits.SingleAsync(u => u.CourseId == course.Id)).Title);
            Assert.Equal("early-primary", course.LearningStage);
            var original = await db.EducationObjectives.SingleAsync(x => x.CourseId == course.Id);
            var word = await db.EducationObjectiveStudyItems.SingleAsync(x => x.ObjectiveId == original.Id);
            Assert.Equal("hint", word.Hint);
            course.SetPublic(true, DateTime.UtcNow);
            await db.SaveChangesAsync();

            var next = new CourseWorkbook("School · 2 · Fruit", "en",
                [new("Red", false, [new("apple", PictureKey: "pencil")]), new("Green", true, [new("pear")])]);
            var preview = await new PreviewWorkbooksHandler(db, pictures).Handle(new("owner", new([next]), true), default);
            next = next with { DestinationId = Assert.Single(preview.Data!.Targets)!.CourseId };
            Assert.Equal(course.Id, next.DestinationId);
            var append = draft with { Batch = new([next], true) };
            await Assert.ThrowsAsync<ValidationAppException>(() => handler.Handle(
                draft with { Batch = new([next]) }, default));
            await Assert.ThrowsAsync<ConflictAppException>(() => handler.Handle(
                draft with { Batch = new([next, Book("Missing · 2 · Day")], true) }, default));
            Assert.Single(await db.EducationCourseUnits.Where(x => x.CourseId == course.Id).ToListAsync());
            Assert.False(await db.EducationAssessments.AnyAsync(x => x.CourseId == course.Id && x.IsPublicPractice));

            Assert.False(Assert.Single((await handler.Handle(append, default)).Data!).AlreadyExists);
            Assert.True(Assert.Single((await handler.Handle(append, default)).Data!).AlreadyExists);
            Assert.Equal(2, await db.EducationCourseUnits.CountAsync(x => x.CourseId == course.Id));
            Assert.Equal(2, await db.EducationAssessments.CountAsync(x => x.CourseId == course.Id && x.IsPublicPractice));
            var reordered = await new GetObjectivesQueryHandler(db).Handle(new("owner", course.Id, true), default);
            Assert.Equal(new[] { "Tools", "Red", "Green" }, reordered.Data!.Select(o => o.Title));
            var changed = next with { Units = [new("Red", false, [new("apple")]), next.Units[1]] };
            await Assert.ThrowsAsync<ConflictAppException>(() =>
                handler.Handle(append with { Batch = new([changed], true) }, default));
            var third = new CourseWorkbook("School · 3 · Places", "en",
                [new("Home", false, [new("door")])], DestinationId: course.Id);
            var replay = draft with { Batch = new([next, third], true) };
            await handler.Handle(replay, default);
            Assert.All((await handler.Handle(replay, default)).Data!, item => Assert.True(item.AlreadyExists));
            Assert.Equal(3, await db.EducationCourseUnits.CountAsync(x => x.CourseId == course.Id));
            Assert.True(await db.EducationObjectives.AnyAsync(x => x.Id == original.Id && x.UnitId == original.UnitId));

            var queue = new WorkbookQueue(db, true);
            var jobs = new WorkbookJobs(db, sender, queue);
            var fourth = new CourseWorkbook("School · 4 · Garden", "en",
                [new("Plants", false, [new("leaf")])], DestinationId: course.Id);
            var request = new QueueWorkbooksCommand("owner", new([replay.Batch, new([fourth], true)]), true);
            await Assert.ThrowsAsync<AppException>(() => jobs.Handle(request, default));
            var editor = await db.Users.SingleAsync(x => x.Id == "owner");
            editor.Role = MemoPal.Domain.Common.UserRoles.Admin;
            await db.SaveChangesAsync();
            var disabled = new WorkbookJobs(db, sender, new WorkbookQueue(db, false));
            await Assert.ThrowsAsync<AppException>(() => disabled.Handle(request, default));
            Assert.Equal("queued", (await jobs.Handle(request, default)).Data!.State);
            Assert.Equal("idle", (await queue.Latest("another", default)).State);
            await Assert.ThrowsAsync<ConflictAppException>(() => jobs.Handle(request, default));
            Assert.True(await queue.ProcessOne(jobs, default));
            Assert.Equal(1, (await queue.Latest("owner", default)).Completed);
            Assert.True(await queue.ProcessOne(jobs, default));
            Assert.Equal("done", (await queue.Latest("owner", default)).State);
            Assert.False(await queue.ProcessOne(jobs, default));
            Assert.Equal(4, await db.EducationCourseUnits.CountAsync(x => x.CourseId == course.Id));
            Assert.True(await db.EducationObjectives.AnyAsync(x => x.Id == original.Id && x.UnitId == original.UnitId));
        }
        finally
        {
            await using var drop = new NpgsqlCommand($"DROP DATABASE \"{name}\" WITH (FORCE)", admin);
            await drop.ExecuteNonQueryAsync();
        }
    }

    private sealed class CancelAfterLinks(IWorkbookPictures inner, CancellationTokenSource cancellation) : IWorkbookPictures
    {
        public Task VerifyAsync(IReadOnlyDictionary<string, string?> expected, CancellationToken ct) => inner.VerifyAsync(expected, ct);
        public Task<string[]> MissingAsync(string[] keys, CancellationToken ct) => inner.MissingAsync(keys, ct);

        public async Task AssignAsync(IReadOnlyDictionary<string, string> links, CancellationToken ct)
        {
            await inner.AssignAsync(links, ct);
            cancellation.Cancel();
        }
    }

    private sealed class DatabaseFactAttribute : FactAttribute
    {
        public DatabaseFactAttribute()
        {
            if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("MEMOPAL_CREDIT_TEST_CONNECTION")))
                Skip = "Set MEMOPAL_CREDIT_TEST_CONNECTION to run isolated PostgreSQL tests.";
        }
    }
}
