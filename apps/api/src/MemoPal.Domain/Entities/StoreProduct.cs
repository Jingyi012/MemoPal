using MemoPal.Domain.Common;

namespace MemoPal.Domain.Entities;

// Historical SKUs remain redeemable even when hidden from the sales catalog.
public sealed class StoreProduct : AuditableBaseEntity
{
    public string Sku { get; set; } = string.Empty;
    public int? Credits { get; set; } // null denotes a recurring plan
}
