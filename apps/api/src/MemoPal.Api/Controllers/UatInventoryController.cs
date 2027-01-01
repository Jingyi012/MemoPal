using MemoPal.Api.Security;
using MemoPal.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Cryptography;
using System.Text;

namespace MemoPal.Api.Controllers;

[ApiController, Route("v1/uat/content/inventory")]
public sealed class UatInventoryController(IWebHostEnvironment env, AppDbContext db) : ControllerBase
{
    [RestrictedLearner(RestrictedLearnerAccess.Deny)]
    [HttpGet, Microsoft.AspNetCore.Authorization.AllowAnonymous]
    public async Task<IActionResult> Read(CancellationToken ct)
    {
        const string key = "/data/protection/.uat-inventory";
        if (!env.IsEnvironment("UAT") || !System.IO.File.Exists(key)) return NotFound();
        Response.Headers.CacheControl = "no-store";
        var token = Request.Headers["X-UAT-Inventory"].ToString();
        var expected = (await System.IO.File.ReadAllTextAsync(key, ct)).Trim();
        if (token.Length != 64 || !CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(token),
            Encoding.ASCII.GetBytes(expected))) return Unauthorized();
        var rows = await db.Database.SqlQueryRaw<InventoryRow>("""
        SELECT c."Title",count(distinct u."Id")::int AS "Units",count(distinct o."Id")::int AS "Lessons",
        count(distinct i."Id")::int AS "Cards",count(distinct w.code)::int AS "Pictures",
        count(distinct (i."Primary",i."Secondary"))::int AS "DistinctCards",
        (select count(*)::int from "EducationAssessments" a where a."CourseId"=c."Id" and not a."IsDeleted" and a."IsPublicPractice") AS "Practice"
        FROM "EducationCourses" c JOIN "EducationCourseUnits" u ON u."CourseId"=c."Id" AND NOT u."IsDeleted"
        JOIN "EducationObjectives" o ON o."UnitId"=u."Id" AND NOT o."IsDeleted"
        JOIN "EducationObjectiveStudyItems" i ON i."ObjectiveId"=o."Id" AND NOT i."IsDeleted" AND i."Status"='Published'
        LEFT JOIN word_picture_link l ON l.item=i."Id" LEFT JOIN word_picture w ON w.code=l.code
        WHERE c."Title" IN ('三年级科学','三年级数学') AND c."IsPublic" AND NOT c."IsDeleted" AND NOT c."IsModerationHidden"
        GROUP BY c."Id",c."Title" ORDER BY c."Title"
        """).ToListAsync(ct);
        return Ok(rows);
    }
    public record InventoryRow(string Title, int Units, int Lessons, int Cards, int Pictures, int DistinctCards, int Practice);
}
