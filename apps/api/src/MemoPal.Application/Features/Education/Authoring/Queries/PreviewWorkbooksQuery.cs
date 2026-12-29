using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Exceptions;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.Education.Authoring;

public sealed record WorkbookTarget(string CourseId, string Title, int Number);
public sealed record WorkbookPreview(WorkbookTarget?[] Targets, string[] MissingPictures);
public sealed record PreviewWorkbooksQuery(string UserId, WorkbookBatch Batch, bool IsAdmin)
    : IRequest<ApiResponse<WorkbookPreview>>;

public sealed class PreviewWorkbooksHandler(IAppDbContext db, IWorkbookPictures pictures)
    : IRequestHandler<PreviewWorkbooksQuery, ApiResponse<WorkbookPreview>>
{
    public async Task<ApiResponse<WorkbookPreview>> Handle(PreviewWorkbooksQuery query, CancellationToken ct)
    {
        if (!query.IsAdmin) throw new AppException("Administrator access required.", 403);
        var destinations = query.Batch.Validate();
        var targets = new WorkbookTarget?[destinations.Length];
        for (var i = 0; i < destinations.Length; i++)
        {
            if (destinations[i] is not { } target) continue;
            var course = await WorkbookAppend.ResolveCourse(db, query.UserId, query.Batch.Books[i], target, ct);
            targets[i] = new(course.Id, course.Title, target.Number);
        }
        var keys = query.Batch.Books.SelectMany(b => b.Units).SelectMany(l => l.Entries)
            .Select(w => w.PictureKey).OfType<string>().Where(key => key.Length > 0).Distinct().ToArray();
        return ApiResponse<WorkbookPreview>.Ok(new(targets, await pictures.MissingAsync(keys, ct)));
    }
}
