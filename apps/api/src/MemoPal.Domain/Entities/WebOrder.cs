using MemoPal.Domain.Common;

namespace MemoPal.Domain.Entities;

public sealed class WebOrder : AuditableBaseEntity
{
    public required string UserId { get; set; }
    public required string CustomerId { get; set; }
    public required string Sku { get; set; }
    public required string Title { get; set; }
    public required string Currency { get; set; }
    public long Amount { get; set; }
    public int Credits { get; set; }
    public string? Interval { get; set; }
    public string? SessionId { get; set; }
    public string? SubscriptionId { get; set; }
    public string? PaymentId { get; set; }
    public string Status { get; set; } = "open";
}
