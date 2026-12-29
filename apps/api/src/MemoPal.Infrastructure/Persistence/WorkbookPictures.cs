using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Features.Education.Authoring;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Infrastructure.Persistence;

// Uses the API's bundled school artwork and the same scoped connection as the course transaction.
public sealed class WorkbookPictures(AppDbContext db, IReadOnlySet<string> bundledKeys) : IWorkbookPictures
{
    public async Task<string[]> MissingAsync(string[] keys, CancellationToken ct)
    {
        if (keys.Length == 0) return [];
        var known = await db.Database.SqlQuery<string>(
            $"SELECT code AS \"Value\" FROM word_picture WHERE code = ANY({keys})").ToListAsync(ct);
        return keys.Except(known).Except(bundledKeys).Where(key => key != "-").ToArray();
    }

    public async Task VerifyAsync(IReadOnlyDictionary<string, string?> expected, CancellationToken ct)
    {
        if (expected.Count == 0) return;
        var items = expected.Keys.ToArray();
        var codes = items.Select(item => expected[item]).ToArray();
        var conflicts = await db.Database.SqlQuery<bool>($"""
            SELECT EXISTS (
                SELECT 1 FROM unnest({items}::text[], {codes}::text[]) AS incoming(item, code)
                LEFT JOIN word_picture_link saved ON saved.item = incoming.item
                WHERE saved.code IS DISTINCT FROM incoming.code
            ) AS "Value"
            """).SingleAsync(ct);
        if (conflicts) throw new ConflictAppException("workbook.conflict");
    }

    public async Task AssignAsync(IReadOnlyDictionary<string, string> links, CancellationToken ct)
    {
        if (links.Count == 0) return;
        if ((await MissingAsync(links.Values.Distinct().ToArray(), ct)).Length != 0)
            throw new ValidationAppException("workbook.picture");

        var items = links.Keys.ToArray();
        var codes = items.Select(item => links[item]).ToArray();
        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO word_picture_link(item, code)
            SELECT * FROM unnest({items}::text[], {codes}::text[])
            ON CONFLICT(item) DO NOTHING
            """, ct);
        if (changed != items.Length) throw new ConflictAppException("workbook.conflict");
    }
}
