using MemoPal.Api.Security;
using MediatR;
using MemoPal.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace MemoPal.Api.Controllers;

// Independent of study revisions, attempts and sync cursors. Only approved public artwork belongs here.
[Route("v1/word-pictures")]
[Authorize]
public sealed class WordPicturesController(ISender sender, AppDbContext db, IWebHostEnvironment environment) : ApiControllerBase(sender)
{
    public record Picture(string Key, string[] Names, string Category, string Credit, string Full, string Thumb);
    public record Assignment(string ItemId, string Key);
    private static readonly Picture[] School = SchoolPictures.All;
    private async Task<Dictionary<string, Picture>> Library(CancellationToken ct)
    {
        var result = School.ToDictionary(x => x.Key);
        foreach (var json in await db.Database.SqlQueryRaw<string>("SELECT payload FROM word_picture").ToListAsync(ct))
        {
            var p = JsonSerializer.Deserialize<Picture>(json)!;
            result[p.Key] = p;
        }
        return result;
    }

    [HttpGet, AllowAnonymous]
    [RestrictedLearner(RestrictedLearnerAccess.Allow)]
    public async Task<IActionResult> Index(CancellationToken ct)
    {
        var pictures = await Library(ct);
        var links = await db.Database.SqlQueryRaw<Assignment>("SELECT item AS \"ItemId\", code AS \"Key\" FROM word_picture_link").ToListAsync(ct);
        if (environment.IsEnvironment("UAT"))
            await YearThreeArt.AppendAsync(db, pictures, links, ct);
        return Ok(new { pictures = pictures.Values.Select(x => new {
            x.Key, x.Names, x.Category, x.Credit, version = (environment.IsEnvironment("UAT") ? YearThreeArt.Version(x) : null) ?? Digest(x.Full)
        }), links });
    }

    private static string Digest(string data) => Convert.ToHexString(SHA256.HashData(Convert.FromBase64String(data)));
    [HttpGet("{key}/{version}/{size}"), AllowAnonymous]
    [RestrictedLearner(RestrictedLearnerAccess.Allow)]
    public async Task<IActionResult> Read(string key, string version, string size, CancellationToken ct)
    {
        if (size is not ("thumb" or "full")) return NotFound();
        if (environment.IsEnvironment("UAT") && YearThreeArt.TryRead(key, version, out var bytes))
        {
            Response.Headers.CacheControl = "public,max-age=31536000,immutable";
            return File(bytes, "image/webp");
        }
        var json = await db.Database.SqlQuery<string>($"SELECT payload AS \"Value\" FROM word_picture WHERE code = {key}").FirstOrDefaultAsync(ct);
        var p = json == null ? School.FirstOrDefault(x => x.Key == key) : JsonSerializer.Deserialize<Picture>(json);
        if (p == null || version != Digest(p.Full)) return NotFound();
        Response.Headers.CacheControl = "public,max-age=31536000,immutable";
        return File(Convert.FromBase64String(size == "thumb" ? p.Thumb : p.Full), "image/webp");
    }

    private static bool Valid(string data, int max)
    {
        if (string.IsNullOrEmpty(data) || data.Length > max) return false;
        try {
            var bytes = Convert.FromBase64String(data);
            return bytes.Length > 20 && bytes.AsSpan(0,4).SequenceEqual("RIFF"u8)
                && bytes.AsSpan(8,4).SequenceEqual("WEBP"u8);
        } catch (FormatException) { return false; }
    }

    [HttpPut]
    [RestrictedLearner(RestrictedLearnerAccess.Deny)]
    public async Task<IActionResult> Save(Picture picture, [FromQuery] bool replace, CancellationToken ct)
    {
        if (!IsAdmin()) return Forbid();
        if (!Regex.IsMatch(picture.Key, @"^[a-z0-9_-]{1,80}$") || picture.Names.Length is 0 or > 40
            || picture.Names.Any(x => string.IsNullOrWhiteSpace(x) || x.Length > 120)
            || string.IsNullOrWhiteSpace(picture.Credit) || picture.Credit.Length > 250 || picture.Category.Length > 100
            || !Valid(picture.Full, 650000) || !Valid(picture.Thumb, 100000)) return BadRequest();
        var library = await Library(ct);
        var digest = Digest(picture.Full);
        var same = library.Values.FirstOrDefault(x => Digest(x.Full) == digest);
        if (same != null && !replace) return Ok(new { same.Key });
        if (!replace && library.ContainsKey(picture.Key)) return Conflict();
        var data = JsonSerializer.Serialize(picture);
        var changed = await db.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO word_picture(code,payload) VALUES ({picture.Key},{data})
            ON CONFLICT(code) DO UPDATE SET payload=excluded.payload WHERE {replace}
            """, ct);
        if (changed == 0) return Conflict();
        return Ok(new { picture.Key });
    }

    [HttpPut("links")]
    [RestrictedLearner(RestrictedLearnerAccess.Deny)]
    public async Task<IActionResult> Link(Assignment link, CancellationToken ct)
    {
        if (!IsAdmin()) return Forbid();
        if (!await db.EducationObjectiveStudyItems.AnyAsync(x => x.Id == link.ItemId, ct)) return NotFound();
        var library = await Library(ct);
        if (link.Key == "") await db.Database.ExecuteSqlInterpolatedAsync($"DELETE FROM word_picture_link WHERE item={link.ItemId}", ct);
        else {
            if (link.Key != "-" && !library.ContainsKey(link.Key)) return BadRequest();
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO word_picture_link(item,code) VALUES ({link.ItemId},{link.Key})
                ON CONFLICT(item) DO UPDATE SET code=excluded.code
                """, ct);
        }
        return Ok(link);
    }
}
