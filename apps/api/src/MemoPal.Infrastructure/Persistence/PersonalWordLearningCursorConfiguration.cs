using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MemoPal.Infrastructure.Persistence;

public sealed class PersonalWordLearningCursorConfiguration : IEntityTypeConfiguration<PersonalWordLearningCursor>
{
    public void Configure(EntityTypeBuilder<PersonalWordLearningCursor> b)
    {
        b.HasKey(x => x.Id);
        b.Property(x => x.UserId).HasMaxLength(64).IsRequired();
        b.Property(x => x.CourseId).HasMaxLength(64).IsRequired();
        b.Property(x => x.ObjectiveId).HasMaxLength(64).IsRequired();
        b.Property(x => x.ContentRevision).HasMaxLength(64).IsRequired();
        b.Property(x => x.Version).IsConcurrencyToken();
        b.HasIndex(x => new { x.UserId, x.CourseId }).IsUnique().HasFilter("\"IsDeleted\" = FALSE");
        b.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<EducationCourse>().WithMany().HasForeignKey(x => x.CourseId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<EducationObjective>().WithMany().HasForeignKey(x => x.ObjectiveId).OnDelete(DeleteBehavior.Restrict);
    }
}
