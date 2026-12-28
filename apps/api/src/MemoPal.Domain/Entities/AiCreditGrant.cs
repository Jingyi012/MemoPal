using MemoPal.Domain.Common;

namespace MemoPal.Domain.Entities;

public sealed class AiCreditGrant : AuditableBaseEntity
{
    public string UserId { get; set; } = string.Empty;
    public string Reference { get; set; } = string.Empty;
    public string Source { get; set; } = "manual";
    public int Amount { get; set; }
    public int Remaining { get; set; }
    // Cumulative refund target and the portion not yet recovered from this grant.
    public int RefundTarget { get; set; }
    public int RefundOutstanding { get; set; }

    public int RecoverRefund(int target)
    {
        if (target < 0 || target > Amount) throw new ArgumentOutOfRangeException(nameof(target));
        if (target > RefundTarget)
        {
            RefundOutstanding += target - RefundTarget;
            RefundTarget = target;
        }
        var recovered = Math.Min(Remaining, RefundOutstanding);
        Remaining -= recovered;
        RefundOutstanding -= recovered;
        return recovered;
    }
    public string? PendingPlayConsumption { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public string? SubscriptionId { get; set; }
    public DateTime? AwardedForUtc { get; set; }
}
