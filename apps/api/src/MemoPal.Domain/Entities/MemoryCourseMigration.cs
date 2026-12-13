using MemoPal.Domain.Common;

namespace MemoPal.Domain.Entities;

/// <summary>Preserves the source memory and its item identities when a learner imports it into a course.</summary>
public sealed class MemoryCourseMigration : UserOwnedEntity
{
    public string MemorySetId { get; set; } = string.Empty;
    public string CourseId { get; set; } = string.Empty;
    public string ObjectiveId { get; set; } = string.Empty;
    public string? AssessmentId { get; set; }
    public string MappingKind { get; set; } = "imported";
    public ICollection<MemoryCourseItemLink> Items { get; set; } = new List<MemoryCourseItemLink>();
}

/// <summary>Connects a course word to the original memory item and its review schedule.</summary>
public sealed class MemoryCourseItemLink : AuditableBaseEntity
{
    public string MigrationId { get; set; } = string.Empty;
    public string StudyItemId { get; set; } = string.Empty;
    public string MemoryItemId { get; set; } = string.Empty;
}
