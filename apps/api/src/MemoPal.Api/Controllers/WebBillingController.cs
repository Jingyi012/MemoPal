using MediatR;
using MemoPal.Api.Security;
using MemoPal.Application.Features.Subscriptions.Commands;
using MemoPal.Application.Features.Subscriptions.Queries;
using MemoPal.Domain.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MemoPal.Api.Controllers;

[Authorize, Route("billing/web")]
public sealed class WebBillingController(ISender sender) : ApiControllerBase(sender)
{
    public sealed record CheckoutInput(string Sku, bool Android = false);

    [HttpGet, RestrictedLearner(RestrictedLearnerAccess.Deny)]
    public async Task<IActionResult> Catalog(CancellationToken ct) =>
        Ok(await Sender.Send(new WebCatalogQuery(GetUserIdOrThrow()), ct));

    [HttpPost("checkout"), RestrictedLearner(RestrictedLearnerAccess.Deny)]
    public async Task<IActionResult> Start(CheckoutInput request, CancellationToken ct) =>
        Ok(await Sender.Send(new StartCheckout(GetUserIdOrThrow(), request.Sku, request.Android), ct));

    [HttpPost("orders/{id}/check"), RestrictedLearner(RestrictedLearnerAccess.Deny)]
    public async Task<IActionResult> Check(string id, CancellationToken ct) =>
        Ok(await Sender.Send(new CheckCheckout(GetUserIdOrThrow(), id), ct));

    [HttpPost("portal"), RestrictedLearner(RestrictedLearnerAccess.Deny)]
    public async Task<IActionResult> Manage(CancellationToken ct) =>
        Ok(await Sender.Send(new ManageCheckout(GetUserIdOrThrow()), ct));

    [AllowAnonymous, HttpPost("webhook"), RequestSizeLimit(524288), RestrictedLearner(RestrictedLearnerAccess.Deny)]
    public async Task<IActionResult> Notify(CancellationToken ct)
    {
        using var reader = new StreamReader(Request.Body);
        var body = await reader.ReadToEndAsync(ct);
        return Ok(await Sender.Send(new StripeNotification(body, Request.Headers["Stripe-Signature"].ToString()), ct));
    }
}
