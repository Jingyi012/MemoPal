using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.Subscriptions.Commands;

public sealed record StartCheckout(string UserId, string Sku, bool Android = false) : IRequest<ApiResponse<WebCheckout>>;
public sealed record CheckCheckout(string UserId, string OrderId) : IRequest<ApiResponse<WebCheckout>>;
public sealed record ManageCheckout(string UserId) : IRequest<ApiResponse<WebCheckout>>;
public sealed record StripeNotification(string Body, string Signature) : IRequest<ApiResponse<bool>>;

public sealed class WebCheckoutHandler(IWebBilling billing) :
    IRequestHandler<StartCheckout, ApiResponse<WebCheckout>>,
    IRequestHandler<CheckCheckout, ApiResponse<WebCheckout>>,
    IRequestHandler<ManageCheckout, ApiResponse<WebCheckout>>,
    IRequestHandler<StripeNotification, ApiResponse<bool>>
{
    public async Task<ApiResponse<WebCheckout>> Handle(StartCheckout command, CancellationToken ct) =>
        ApiResponse<WebCheckout>.Ok(await billing.StartAsync(command.UserId, command.Sku, ct, command.Android));

    public async Task<ApiResponse<WebCheckout>> Handle(CheckCheckout command, CancellationToken ct) =>
        ApiResponse<WebCheckout>.Ok(await billing.CheckAsync(command.UserId, command.OrderId, ct));

    public async Task<ApiResponse<WebCheckout>> Handle(ManageCheckout command, CancellationToken ct) =>
        ApiResponse<WebCheckout>.Ok(await billing.PortalAsync(command.UserId, ct));

    public async Task<ApiResponse<bool>> Handle(StripeNotification command, CancellationToken ct)
    {
        await billing.NotifyAsync(command.Body, command.Signature, ct);
        return ApiResponse<bool>.Ok(true);
    }
}
