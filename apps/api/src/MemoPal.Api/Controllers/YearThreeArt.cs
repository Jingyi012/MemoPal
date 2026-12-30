using System.IO.Compression;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MemoPal.Domain.Education;
using MemoPal.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using static MemoPal.Api.Controllers.WordPicturesController;

namespace MemoPal.Api.Controllers;

// Read-only UAT overlay. Explicit assignments (including opt-outs) take precedence.
public static class YearThreeArt
{
    private sealed record Asset(byte[] Bytes, string Version, Picture Metadata);
    private static readonly Dictionary<string, Asset> Art = new();
    private static readonly Dictionary<string, string> Map = new();
    private static readonly string[] Courses = ["English Year 3", "Bahasa Melayu Tahun 3", "三年级华文"];

    static YearThreeArt()
    {
        var source = typeof(YearThreeArt).Assembly;
        foreach (var name in source.GetManifestResourceNames().Where(n => n.StartsWith("Year3.", StringComparison.Ordinal)))
        {
            using var zip = new ZipArchive(source.GetManifestResourceStream(name)!);
            foreach (var entry in zip.Entries)
            {
                using var file = entry.Open();
                if (entry.Name == "map.json")
                {
                    foreach (var pair in JsonSerializer.Deserialize<Dictionary<string, string>>(file)!)
                        Map.Add(pair.Key, pair.Value);
                    continue;
                }
                using var memory = new MemoryStream();
                file.CopyTo(memory);
                var data = memory.ToArray();
                var key = Path.GetFileNameWithoutExtension(entry.Name);
                Art.Add(key, new(data, Convert.ToHexString(SHA256.HashData(data)),
                    new Picture(key, [key], "Year 3", "MemoPal", Convert.ToBase64String(data), "")));
            }
        }
    }

    public static string? Version(Picture p) => Art.TryGetValue(p.Key, out var a) && ReferenceEquals(a.Metadata, p) ? a.Version : null;

    public static bool TryRead(string key, string version, out byte[] bytes)
    {
        bytes = [];
        if (!Art.TryGetValue(key, out var asset) || version != asset.Version) return false;
        bytes = asset.Bytes;
        return true;
    }

    public static async Task AppendAsync(AppDbContext db, Dictionary<string, Picture> pictures,
        List<Assignment> links, CancellationToken ct)
    {
        var assigned = links.Select(l => l.ItemId).ToHashSet();
        var items = await (from c in db.EducationCourses.AsNoTracking()
                           join o in db.EducationObjectives on c.Id equals o.CourseId
                           join i in db.EducationObjectiveStudyItems on o.Id equals i.ObjectiveId
                           where Courses.Contains(c.Title) && c.IsPublic && !c.IsDeleted && !c.IsModerationHidden
                             && c.PubliclyPublishedAt != null && !o.IsDeleted && !i.IsDeleted
                             && i.Status == EducationStudyItemStatus.Published && (i.MediaRef == null || i.MediaRef == "")
                           select new { c.Title, Lesson = o.Title, i.Id, i.Primary, i.Secondary }).ToListAsync(ct);
        var existing = pictures.Keys.ToHashSet();
        foreach (var item in items)
        {
            if (assigned.Contains(item.Id)) continue;
            var identity = string.Join("\n", item.Title.Trim(), item.Lesson.Trim(), item.Primary.Trim(), item.Secondary?.Trim());
            var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(identity)));
            if (!Map.TryGetValue(hash, out var key) || existing.Contains(key) || !Art.TryGetValue(key, out var asset)) continue;
            if (!pictures.ContainsKey(key))
                pictures.Add(key, asset.Metadata);
            links.Add(new(item.Id, key));
        }
    }
}
