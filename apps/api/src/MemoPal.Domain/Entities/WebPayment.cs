using MemoPal.Domain.Common;

namespace MemoPal.Domain.Entities;

// Id is the same provider-scoped payment reference used by the wallet.
public sealed class WebPayment : AuditableBaseEntity
{
    public required string OrderId { get; set; }
    public required string UserId { get; set; }
    public string? SubscriptionReference { get; set; }
    public DateTime? PeriodStart { get; set; }
    public DateTime? PeriodEnd { get; set; }
    public required string Status { get; set; }
    public DateTime VerifiedAt { get; set; }
}
