using System.Text.Json;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Infrastructure.Persistence;

public sealed record PictureSummary(string Key, string[] Names, string Category, string Credit, string Version);
public sealed record PictureAssignment(string ItemId, string Key);

public sealed class WordPictureCatalog(AppDbContext db)
{
    public async Task<Dictionary<string, PictureSummary>> ListAsync(IEnumerable<PictureSummary> builtIn, CancellationToken ct)
    {
        var result = builtIn.ToDictionary(p => p.Key);
        // Only load metadata. The actual WebP bytes are requested individually by version.
        var entries = await db.Database.SqlQueryRaw<string>("SELECT metadata::text FROM word_picture").ToListAsync(ct);
        foreach (var entry in entries)
        {
            var picture = JsonSerializer.Deserialize<PictureSummary>(entry)!;
            result[picture.Key] = picture;
        }
        return result;
    }

    public Task<List<PictureAssignment>> LinksAsync(CancellationToken ct) =>
        db.Database.SqlQueryRaw<PictureAssignment>("SELECT item AS \"ItemId\", code AS \"Key\" FROM word_picture_link").ToListAsync(ct);
}
