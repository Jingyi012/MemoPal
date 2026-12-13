using MemoPal.Domain.Common;

namespace MemoPal.Domain.Entities;

/// <summary>Resume position only; it does not record answers, scores, or completion.</summary>
public sealed class PersonalWordLearningCursor : UserOwnedEntity
{
    public string CourseId { get; set; } = string.Empty;
    public string ObjectiveId { get; set; } = string.Empty;
    public string ContentRevision { get; set; } = string.Empty;
    public int GameVersion { get; set; }
    public int ReadingPosition { get; set; }
    public bool ReadingFinished { get; set; }
    public int? GameStep { get; set; }
    public int Version { get; set; } = 1;
}
