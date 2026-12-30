using System.Security.Cryptography;
using MemoPal.Api.Controllers;
using MemoPal.Domain.Education;
using MemoPal.Domain.Entities;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using static MemoPal.Api.Controllers.WordPicturesController;

namespace MemoPal.IntegrationTests;

public sealed class YearThreeArtTests
{
    [Fact]
    public async Task Race_picture_resolves_by_id_without_changing_progress_or_overriding_an_opt_out()
    {
        await using var db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString()).Options);
        var course = new EducationCourse { Id = "eng", Title = "English Year 3", UserId = "author" };
        course.SetPublic(true, DateTime.UtcNow);
        db.EducationCourses.Add(course);
        db.EducationObjectives.Add(new EducationObjective { Id = "lesson", CourseId = course.Id,
            Title = "102-104 · The race and final review" });
        foreach (var id in new[] { "visible", "hidden", "draft", "alternate" })
            db.EducationObjectiveStudyItems.Add(new EducationObjectiveStudyItem
            {
                Id = id, StableKey = id, ObjectiveId = "lesson", Primary = "race", ContentVersion = 7,
                Secondary = id == "alternate" ? "different sense" : "赛跑 / perlumbaan",
                Status = id == "draft" ? EducationStudyItemStatus.Draft : EducationStudyItemStatus.Published
            });
        await db.SaveChangesAsync();
        db.ChangeTracker.Clear();
        List<Assignment> links = [new("hidden", "-")];
        Dictionary<string, Picture> pictures = new();
        await YearThreeArt.AppendAsync(db, pictures, links, default);
        Assert.Empty(db.ChangeTracker.Entries());
        var picture = Assert.Single(pictures.Values);
        Assert.Equal(2, links.Count);
        Assert.Contains(new Assignment("visible", picture.Key), links);
        Assert.Contains(new Assignment("hidden", "-"), links);
        var data = Convert.FromBase64String(picture.Full);
        Assert.True(YearThreeArt.TryRead(picture.Key, Convert.ToHexString(SHA256.HashData(data)), out var bytes));
        Assert.Equal(data, bytes);
        Assert.False(YearThreeArt.TryRead(picture.Key, "old", out _));
        Assert.All(await db.EducationObjectiveStudyItems.ToListAsync(), i => Assert.Equal(7, i.ContentVersion));
    }
}
