using MemoPal.Application.Common.Exceptions;

namespace MemoPal.Application.Features.Education.Authoring;

internal static class WordImage
{
    private const string Folder = "/content/course-cover/";
    private const string Prefix = "media:word-image-";

    public static string? ToReference(string? path)
    {
        if (CourseCover.Normalize(path) is not { } image) return null;
        if (!image.StartsWith(Folder, StringComparison.Ordinal))
            throw new ValidationAppException("Choose an uploaded word image.");
        return Prefix + image[Folder.Length..].Replace('.', '-');
    }

    public static string? FromReference(string? reference)
    {
        if (reference?.StartsWith(Prefix, StringComparison.Ordinal) != true) return null;
        var path = Folder + reference[Prefix.Length..].Replace('-', '.');
        try { return CourseCover.Normalize(path); }
        catch (ValidationAppException) { return null; }
    }
}
