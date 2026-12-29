namespace MemoPal.Application.Common.Interfaces;

public sealed record WebOffer(string Sku, string Title, string Currency, long Amount, int Credits, string? Interval, string? TitleZh);
public sealed record WebShopStatus(bool Configured, bool LiveMode, string? ShopUrl, WebOffer[] Offers);
public sealed record WebCatalog(WebOffer[] Offers, bool Manage, bool Premium, bool PaymentFailed = false,
    bool Disputed = false, bool CheckoutEnabled = false, bool LiveMode = false, string AndroidProvider = "googlePlay");
public sealed record WebCheckout(string? Url, string? OrderId, string Status);

public interface IWebBilling
{
    Task<WebShopStatus> ShopStatusAsync(CancellationToken ct);
    Task<WebCatalog> CatalogAsync(string userId, CancellationToken ct);
    Task<WebCheckout> StartAsync(string userId, string sku, CancellationToken ct, bool android = false);
    Task<WebCheckout> CheckAsync(string userId, string orderId, CancellationToken ct);
    Task<WebCheckout> PortalAsync(string userId, CancellationToken ct);
    Task NotifyAsync(string body, string signature, CancellationToken ct);
}
