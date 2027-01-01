using MediatR;
using MemoPal.Api.Security;
using MemoPal.Application.Features.Education.Authoring;
using MemoPal.Domain.Common;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MemoPal.Api.Controllers;

[Authorize(Roles = UserRoles.Admin)]
[Route("v1/uat/content")]
public sealed class UatContentController(ISender sender, IWebHostEnvironment environment) : ApiControllerBase(sender)
{
    [HttpPost("{operation}")]
    [RestrictedLearner(RestrictedLearnerAccess.Deny)]
    [RequestSizeLimit(10_000_000)]
    public async Task<IActionResult> Manage(string operation, [FromBody] ContentPackage package, CancellationToken ct)
    {
        if (!environment.IsEnvironment("UAT")) return NotFound();
        return Ok(await Sender.Send(new ManageContent(GetUserIdOrThrow(), IsAdmin(), operation, package), ct));
    }
}
