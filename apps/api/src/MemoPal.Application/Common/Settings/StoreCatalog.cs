using MemoPal.Application.Common.Interfaces;
using MemoPal.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;

namespace MemoPal.Application.Common.Settings;

public sealed record StoreCheckoutProduct(string Sku, int? Credits, long PriceMyrSen, string? Interval, string Title, string? TitleZh, int SortOrder);

public static class StoreCatalog
{
    private static IEnumerable<StoreProduct> Read(string key, string? json, bool activeOnly = false)
    {
        if (string.IsNullOrWhiteSpace(json)) yield break;
        using var doc = JsonDocument.Parse(json);
        var plans = key == SystemSettingKeys.PremiumSubscription;
        if (!doc.RootElement.TryGetProperty(plans ? "plans" : "purchasePacks", out var items)) yield break;
        foreach (var item in items.EnumerateArray())
        {
            if (activeOnly && (!item.TryGetProperty("isActive", out var active) || !active.GetBoolean())) continue;
            var sku = item.GetProperty("key").GetString()!;
            yield return new StoreProduct { Sku = sku, Credits = plans ? null : item.GetProperty("credits").GetInt32() };
        }
    }

    public static async Task<Dictionary<string, int?>> LoadAsync(IAppDbContext db, CancellationToken ct, bool activeOnly = false)
    {
        var products = activeOnly ? new Dictionary<string, int?>() :
            await db.StoreProducts.AsNoTracking().ToDictionaryAsync(p => p.Sku, p => p.Credits, ct);
        var settings = await db.SystemSettings.AsNoTracking()
            .Where(x => !x.IsDeleted && (x.Key == AiSettings.Credits || x.Key == SystemSettingKeys.PremiumSubscription))
            .Select(x => new { x.Key, x.Value }).ToListAsync(ct);
        foreach (var setting in settings)
            foreach (var product in Read(setting.Key, setting.Value, activeOnly))
                products.TryAdd(product.Sku, product.Credits);
        return products;
    }

    public static async Task<IReadOnlyList<StoreCheckoutProduct>> LoadWebOffersAsync(IAppDbContext db, CancellationToken ct)
    {
        var settings = await db.SystemSettings.AsNoTracking()
            .Where(x => !x.IsDeleted && (x.Key == AiSettings.Credits || x.Key == SystemSettingKeys.PremiumSubscription))
            .Select(x => new { x.Key, x.Value }).ToListAsync(ct);
        var offers = new List<StoreCheckoutProduct>();
        foreach (var setting in settings)
        {
            if (string.IsNullOrWhiteSpace(setting.Value)) continue;
            using var doc = JsonDocument.Parse(setting.Value);
            var isPlan = setting.Key == SystemSettingKeys.PremiumSubscription;
            var enabled = isPlan
                ? doc.RootElement.TryGetProperty("subscribeButton", out var button) &&
                    button.ValueKind == JsonValueKind.Object && button.TryGetProperty("enabled", out var checkout) &&
                    checkout.ValueKind == JsonValueKind.True
                : doc.RootElement.TryGetProperty("purchasesEnabled", out var purchases) && purchases.ValueKind == JsonValueKind.True;
            if (!enabled || !doc.RootElement.TryGetProperty(isPlan ? "plans" : "purchasePacks", out var items) ||
                items.ValueKind != JsonValueKind.Array) continue;

            foreach (var item in items.EnumerateArray())
            {
                if (!item.TryGetProperty("isActive", out var active) || active.ValueKind != JsonValueKind.True ||
                    !item.TryGetProperty("webCheckoutPriceMyrSen", out var price) ||
                    price.ValueKind != JsonValueKind.Number || !price.TryGetInt64(out var amount) || amount is < 200 or > 99999999 ||
                    !item.TryGetProperty("key", out var key) || string.IsNullOrWhiteSpace(key.GetString())) continue;
                int? credits = null;
                if (!isPlan && (!item.TryGetProperty("credits", out var creditCount) || !creditCount.TryGetInt32(out var count) || count < 1))
                    continue;
                else if (!isPlan) credits = item.GetProperty("credits").GetInt32();
                var interval = isPlan ? PremiumOffers.WebInterval(item) : null;
                if (isPlan && interval == null) continue;
                var field = isPlan ? "name" : "label";
                string? Text(string name) => item.TryGetProperty(name, out var value) && value.ValueKind == JsonValueKind.String
                    ? value.GetString()?.Trim() : null;
                var title = Text(field);
                var order = item.TryGetProperty("sortOrder", out var rank) && rank.ValueKind == JsonValueKind.Number
                    && rank.TryGetInt32(out var index) ? index : int.MaxValue;
                offers.Add(new(key.GetString()!, credits, amount, interval,
                    string.IsNullOrEmpty(title) ? key.GetString()! : title, Text(field + "Zh"), order));
            }
        }
        return offers;
    }

    public static async Task<WebCheckoutSettings> CheckoutSettingsAsync(IAppDbContext db, CancellationToken ct)
    {
        var value = await db.SystemSettings.AsNoTracking()
            .Where(x => !x.IsDeleted && x.Key == SystemSettingKeys.WebCheckout)
            .Select(x => x.Value).SingleOrDefaultAsync(ct);
        return WebCheckoutSettings.FromJson(value);
    }

    public static async Task<bool> RememberAsync(IAppDbContext db, string key, string? previous, string next, CancellationToken ct)
    {
        var known = await LoadAsync(db, ct);
        var archived = await db.StoreProducts.Select(x => x.Sku).ToListAsync(ct);
        var seen = archived.ToHashSet(StringComparer.Ordinal);
        var additions = new List<StoreProduct>();
        foreach (var product in Read(key, previous).Concat(Read(key, next)))
        {
            if (known.TryGetValue(product.Sku, out var amount) && amount != product.Credits) return false;
            known[product.Sku] = product.Credits;
            if (seen.Add(product.Sku)) additions.Add(product);
        }
        db.StoreProducts.AddRange(additions);
        return true;
    }
}
