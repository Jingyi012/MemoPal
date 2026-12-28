namespace MemoPal.Api.Controllers;

internal static class SchoolPictures
{
    internal static readonly WordPicturesController.Picture[] All =
    [
        Load("pencil", "铅笔"),
        Load("eraser", "橡皮擦"),
        Load("ruler", "尺子"),
        Load("notebook", "笔记本"),
        Load("crayon", "蜡笔"),
        Load("glue", "胶水"),
        Load("scissors", "剪刀"),
        Load("brush", "画笔"),
        Load("bottle", "水瓶"),
        Load("lunchbox", "午餐盒"),
    ];

    private static WordPicturesController.Picture Load(string key, string translation)
    {
        static string Read(string file) => Convert.ToBase64String(File.ReadAllBytes(
            Path.Combine(AppContext.BaseDirectory, "Assets", "School", file)));

        return new(key, [key, translation], "School Bag", "MemoPal · AI illustration",
            Read($"{key}.webp"), Read($"{key}-thumb.webp"));
    }
}
