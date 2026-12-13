using MemoPal.Api.Security;
using MediatR;
using MemoPal.Application.Features.PracticeAttempts.Commands;
using MemoPal.Application.Features.PracticeAttempts.DTOs;
using MemoPal.Application.Features.PracticeAttempts.Queries;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace MemoPal.Api.Controllers;

[Authorize]
[Route("v1/practice-attempts")]
public sealed class PracticeAttemptsController : ApiControllerBase
{
    public PracticeAttemptsController(ISender sender) : base(sender)
    {
    }

    [HttpPost("batch")]
    [RestrictedLearner(RestrictedLearnerAccess.Conditional)]
    public async Task<IActionResult> CreateBatch(
        [FromBody] PracticeAttemptBatchRequest request,
        CancellationToken cancellationToken)
    {
        var result = await Sender.Send(
            new CreatePracticeAttemptBatchCommand(GetUserIdOrThrow(), request),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("stats")]
    [RestrictedLearner(RestrictedLearnerAccess.Conditional)]
    public async Task<IActionResult> GetStats(CancellationToken cancellationToken)
    {
        var result = await Sender.Send(
            new GetPracticeStatsQuery(GetUserIdOrThrow()),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("activity")]
    [RestrictedLearner(RestrictedLearnerAccess.Conditional)]
    public async Task<IActionResult> GetActivity([FromQuery] DateTimeOffset from, [FromQuery] DateTimeOffset until,
        [FromQuery] bool includeLessons, CancellationToken ct) =>
        Ok(await Sender.Send(new GetPracticeActivityQuery(GetUserIdOrThrow(), from, until, includeLessons), ct));

    [HttpGet("memory-set/{memorySetId}")]
    [RestrictedLearner(RestrictedLearnerAccess.Conditional)]
    public async Task<IActionResult> GetHistory(
        string memorySetId,
        CancellationToken cancellationToken)
    {
        var result = await Sender.Send(
            new GetPracticeAttemptHistoryQuery(GetUserIdOrThrow(), memorySetId),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("/v1/reviews/due")]
    [RestrictedLearner(RestrictedLearnerAccess.Conditional)]
    public async Task<IActionResult> GetDue(CancellationToken cancellationToken)
    {
        var result = await Sender.Send(
            new GetDueMemoryReviewsQuery(GetUserIdOrThrow()),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("/v1/reviews/memory-set/{memorySetId}/progress")]
    [RestrictedLearner(RestrictedLearnerAccess.Conditional)]
    public async Task<IActionResult> GetProgress(string memorySetId, CancellationToken cancellationToken)
    {
        var result = await Sender.Send(
            new GetMemoryReviewProgressQuery(GetUserIdOrThrow(), memorySetId), cancellationToken);
        return Ok(result);
    }

    [HttpGet("/v1/reviews/upcoming")]
    [RestrictedLearner(RestrictedLearnerAccess.Conditional)]
    public async Task<IActionResult> GetUpcoming(
        [FromQuery] int days = 30,
        CancellationToken cancellationToken = default)
    {
        var result = await Sender.Send(
            new GetUpcomingMemoryReviewsQuery(GetUserIdOrThrow(), days),
            cancellationToken);
        return Ok(result);
    }
}
