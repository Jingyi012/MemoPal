using MemoPal.Domain.Education;
using MediatR;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Common;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MemoPal.Application.Features.Education.Authoring;

public record ContentSeries(string Title, string Subject, int Start, int ExistingLessons,
    int ExistingCards, CourseWorkbook[] Books);
public record ContentPackage(ContentSeries[] Courses, Dictionary<string, byte[]> Pictures, bool ConfirmPublicPractice);
public record ContentReport(string CourseId, int Units, int Lessons, int Cards, int VerifiedPictures, int AddedUnits);
public record ManageContent(string Owner, bool Admin, string Operation, ContentPackage Package)
    : IRequest<ContentReport[]>;

public interface IContentAssets
{
    Task LockAsync(CancellationToken ct);
    Task EnsureAsync(Dictionary<string, byte[]> pictures, bool verify, CancellationToken ct);
}

public sealed class ManageContentHandler(IAppDbContext db, IWorkbookQueue queue, IWorkbookPictures pictures,
    IContentAssets assets) : IRequestHandler<ManageContent, ContentReport[]>
{
    public async Task<ContentReport[]> Handle(ManageContent cmd, CancellationToken ct)
    {
        if (!queue.Enabled || !cmd.Admin || !await db.Users.AnyAsync(x => x.Id == cmd.Owner &&
            !x.IsDeleted && x.Role == UserRoles.Admin && x.AccountMode == AccountMode.Standard, ct))
            throw new AppException("UAT administrators only.", 403);
        var package = cmd.Package;
        if (cmd.Operation is not ("preview" or "publish" or "verify") ||
            (cmd.Operation == "publish" && !package.ConfirmPublicPractice) ||
            package.Courses is not { Length: >= 1 and <= 2 } || package.Pictures is null ||
            package.Courses.Any(s => s is null || s.Books is not { Length: >= 1 and <= 12 } ||
                (s.Title, s.Subject, s.Start, s.ExistingLessons, s.ExistingCards) is not
                (("三年级科学", "science", 11, 10, 50) or ("三年级数学", "math", 1, 0, 0))) ||
            package.Courses.Select(s => s.Title).Distinct().Count() != package.Courses.Length)
            throw new ValidationAppException("content.package");
        var keys = new HashSet<string>();
        foreach (var series in package.Courses)
        {
            var titles = new HashSet<string>();
            var pairs = new HashSet<(string, string)>();
            foreach (var (i, book) in series.Books.Index())
            {
                if (book is null || book.LanguageCode != "zh-Hans" || book.SubjectCode != series.Subject ||
                    book.LearningStage != "early-primary") throw new ValidationAppException("content.metadata");
                book.Validate();
                var unit = book.Units[0].UnitTitle;
                if (string.IsNullOrWhiteSpace(unit) || book.Title != $"{series.Title} · {series.Start+i} · {unit}")
                    throw new ValidationAppException("content.order");
                foreach (var (j, lesson) in book.Units.Index())
                {
                    if (lesson.UnitTitle != unit || lesson.ContinueUnit != (j > 0) ||
                        !titles.Add(CourseWorkbook.Canonical(lesson.Title))) throw new ValidationAppException("content.lesson");
                    foreach (var word in lesson.Entries)
                        if (string.IsNullOrWhiteSpace(word.Meaning) || word.PictureKey is null ||
                            !word.PictureKey.StartsWith(series.Subject == "math" ? "mp-math3-" : "mp-sci3a-", StringComparison.Ordinal) ||
                            !keys.Add(word.PictureKey) ||
                            !pairs.Add((CourseWorkbook.Canonical(word.Text), CourseWorkbook.Canonical(word.Meaning))))
                            throw new ValidationAppException("content.card");
                }
            }
        }
        if (!keys.SetEquals(package.Pictures.Keys)) throw new ValidationAppException("content.pictures");
        return await db.CreateExecutionStrategy().ExecuteAsync(async token =>
        {
            await using var tx = await db.BeginTransactionIfSupportedAsync(token) ??
                throw new InvalidOperationException("Content requires a transaction.");
            try
            {
                await assets.LockAsync(token);
                await assets.EnsureAsync(package.Pictures, cmd.Operation == "verify", token);
                var results = new List<ContentReport>();
                foreach (var series in package.Courses.OrderBy(s => s.Title, StringComparer.Ordinal))
                    results.Add(await Apply(cmd, series, token));
                if (cmd.Operation == "publish") await tx.CommitAsync(token);
                return results.ToArray();
            }
            finally { db.ClearTracking(); }
        }, ct);
    }

    private async Task<ContentReport> Apply(ManageContent cmd, ContentSeries s, CancellationToken ct)
    {
        var verify = cmd.Operation == "verify";
        var candidates = await db.EducationCourses.Where(c => !c.IsDeleted &&
            (c.IsPublic || c.UserId == cmd.Owner || c.UserId == AuthoringValidation.SystemOwnerId)).ToListAsync(ct);
        var matches = candidates.Where(c => CourseWorkbook.Canonical(c.Title) == s.Title).ToArray();
        EducationCourse course;
        if (matches.Length == 0 && s.Start == 1 && !verify)
        {
            course = new EducationCourse { Title = s.Title, UserId = cmd.Owner, SubjectCode = s.Subject,
                LanguageCode = "zh-Hans", LearningStage = "early-primary" };
            course.ConfirmNotConfidentialExamContent(cmd.Owner, DateTime.UtcNow);
            course.SetPublic(true, DateTime.UtcNow);
            db.EducationCourses.Add(course);
            await db.SaveChangesAsync(ct);
        }
        else
        {
            if (matches.Length != 1 || !matches[0].IsPublic || matches[0].IsModerationHidden ||
                matches[0].SubjectCode != s.Subject || matches[0].LanguageCode != "zh-Hans")
                throw new ConflictAppException("content.destination");
            course = matches[0];
        }
        var end = s.Start + s.Books.Length - 1;
        var count = await db.EducationCourseUnits.CountAsync(u => u.CourseId == course.Id && !u.IsDeleted, ct);
        if (count < s.Start - 1 || count > end || (verify && count != end))
            throw new ConflictAppException("content.sequence");
        var links = new Dictionary<string, string>();
        var saved = new Dictionary<string, string?>();
        foreach (var (i, book) in s.Books.Index())
        {
            var target = new WorkbookDestination(s.Title, s.Start+i, book.Units[0].UnitTitle!);
            var result = await WorkbookAppend.Apply(db, cmd.Owner, book with { DestinationId = course.Id },
                target, links, saved, ct);
            if (verify && !result.AlreadyExists) throw new ConflictAppException("content.missing");
        }
        await pictures.AssignAsync(links, ct);
        foreach (var pair in links) saved.Add(pair.Key, pair.Value);
        await pictures.VerifyAsync(saved, ct);
        var lessons = await db.EducationObjectives.CountAsync(o => !o.IsDeleted && o.CourseId == course.Id, ct);
        var cards = await db.EducationObjectiveStudyItems.CountAsync(x => !x.IsDeleted && x.Objective != null &&
            x.Objective.CourseId == course.Id && !x.Objective.IsDeleted && x.Status == EducationStudyItemStatus.Published, ct);
        if (lessons != s.ExistingLessons + s.Books.Sum(b => b.Units.Count) || cards != s.ExistingCards + saved.Count ||
            await db.EducationAssessments.CountAsync(a => !a.IsDeleted && a.CourseId == course.Id && a.IsPublicPractice, ct) < lessons)
            throw new ConflictAppException("content.totals");
        return new(course.Id, end, lessons, cards, saved.Count, end-count);
    }
}
