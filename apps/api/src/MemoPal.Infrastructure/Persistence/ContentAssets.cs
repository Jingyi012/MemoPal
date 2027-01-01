using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Features.Education.Authoring;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Infrastructure.Persistence;

public sealed class ContentAssets(AppDbContext db) : IContentAssets
{
    public async Task LockAsync(CancellationToken ct)
    {
        if (db.Database.CurrentTransaction is null) throw new InvalidOperationException();
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(619034471)", ct);
    }

    private static string Digest(byte[] data) => Convert.ToHexString(SHA256.HashData(data));

    public async Task EnsureAsync(Dictionary<string, byte[]> pictures, bool verify, CancellationToken ct)
    {
        var stored = new Dictionary<string, string>();
        var hashes = new HashSet<string>();
        foreach (var json in await db.Database.SqlQueryRaw<string>("SELECT payload FROM word_picture").ToListAsync(ct))
        {
            using var doc = JsonDocument.Parse(json);
            var item = doc.RootElement;
            var key = item.GetProperty("Key").GetString()!;
            var hash = Digest(item.GetProperty("Full").GetBytesFromBase64());
            stored.Add(key, hash);
            hashes.Add(hash);
        }
        foreach (var (key, data) in pictures)
        {
            if (!Regex.IsMatch(key, @"\Amp-(math3|sci3a)-[0-9]{3}\z") ||
                data is not { Length: > 20 and <= 75000 } || !data.AsSpan(0,4).SequenceEqual("RIFF"u8) ||
                !data.AsSpan(8,4).SequenceEqual("WEBP"u8)) throw new ValidationAppException("content.image");
            var hash = Digest(data);
            if (stored.TryGetValue(key, out var existing))
            {
                if (existing != hash) throw new ConflictAppException("content.imageChanged");
                continue;
            }
            if (verify || !hashes.Add(hash)) throw new ConflictAppException("content.imageMissingOrDuplicate");
            var json = JsonSerializer.Serialize(new { Key = key, Names = new[] { key },
                Category = key.StartsWith("mp-math3-", StringComparison.Ordinal) ? "Mathematics Year 3" : "Science Year 3",
                Credit = "MemoPal AI illustration", Full = data, Thumb = data });
            var inserted = await db.Database.ExecuteSqlInterpolatedAsync(
                $"INSERT INTO word_picture(code,payload) VALUES ({key},{json}) ON CONFLICT DO NOTHING", ct);
            if (inserted != 1) throw new ConflictAppException("content.imageConflict");
        }
    }
}
