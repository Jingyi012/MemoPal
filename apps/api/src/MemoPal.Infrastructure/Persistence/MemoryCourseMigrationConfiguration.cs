using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MemoPal.Infrastructure.Persistence;

public sealed class MemoryCourseMigrationConfiguration : IEntityTypeConfiguration<MemoryCourseMigration>
{
    public void Configure(EntityTypeBuilder<MemoryCourseMigration> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.UserId).HasMaxLength(64).IsRequired();
        b.Property(x => x.MemorySetId).HasMaxLength(64).IsRequired();
        b.Property(x => x.CourseId).HasMaxLength(64).IsRequired();
        b.Property(x => x.ObjectiveId).HasMaxLength(64).IsRequired();
        b.Property(x => x.AssessmentId).HasMaxLength(64);
        b.Property(x => x.MappingKind).HasMaxLength(16).HasDefaultValue("imported").IsRequired();
        b.HasIndex(x => new { x.UserId, x.MemorySetId }).IsUnique().HasFilter("\"IsDeleted\" = FALSE");
        b.HasIndex(x => new { x.CourseId, x.ObjectiveId }).HasFilter("\"IsDeleted\" = FALSE");
        b.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<MemorySet>().WithMany().HasForeignKey(x => x.MemorySetId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<EducationCourse>().WithMany().HasForeignKey(x => x.CourseId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<EducationObjective>().WithMany().HasForeignKey(x => x.ObjectiveId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<EducationAssessment>().WithMany().HasForeignKey(x => x.AssessmentId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class MemoryCourseItemLinkConfiguration : IEntityTypeConfiguration<MemoryCourseItemLink>
{
    public void Configure(EntityTypeBuilder<MemoryCourseItemLink> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.MigrationId).HasMaxLength(64).IsRequired();
        b.Property(x => x.StudyItemId).HasMaxLength(64).IsRequired();
        b.Property(x => x.MemoryItemId).HasMaxLength(64).IsRequired();
        b.HasIndex(x => new { x.MigrationId, x.StudyItemId }).IsUnique().HasFilter("\"IsDeleted\" = FALSE");
        b.HasIndex(x => new { x.MigrationId, x.MemoryItemId }).IsUnique().HasFilter("\"IsDeleted\" = FALSE");
        b.HasOne<MemoryCourseMigration>().WithMany(x => x.Items).HasForeignKey(x => x.MigrationId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<EducationObjectiveStudyItem>().WithMany().HasForeignKey(x => x.StudyItemId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<MemoryItem>().WithMany().HasForeignKey(x => x.MemoryItemId).OnDelete(DeleteBehavior.Restrict);
    }
}
