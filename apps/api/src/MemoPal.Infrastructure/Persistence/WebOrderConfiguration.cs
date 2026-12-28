using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace MemoPal.Infrastructure.Persistence;

internal sealed class WebOrderConfiguration : IEntityTypeConfiguration<WebOrder>
{
    public void Configure(EntityTypeBuilder<WebOrder> builder)
    {
        builder.HasIndex(x => x.UserId);
        builder.HasIndex(x => x.CustomerId);
        builder.HasIndex(x => x.SessionId).IsUnique();
        builder.HasIndex(x => x.SubscriptionId).IsUnique();
        builder.HasIndex(x => x.PaymentId).IsUnique();
    }
}
