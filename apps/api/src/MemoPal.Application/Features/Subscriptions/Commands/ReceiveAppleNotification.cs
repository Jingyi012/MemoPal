using MediatR;
using MemoPal.Application.Common;
using MemoPal.Application.Common.Interfaces;

namespace MemoPal.Application.Features.Subscriptions.Commands;

public sealed record ReceiveAppleNotification(string SignedPayload) : IRequest<ApiResponse<bool>>;

public sealed class ReceiveAppleNotificationHandler(IAppleNotifications notifications)
    : IRequestHandler<ReceiveAppleNotification, ApiResponse<bool>>
{
    public async Task<ApiResponse<bool>> Handle(ReceiveAppleNotification request, CancellationToken ct)
    {
        await notifications.ReceiveAsync(request.SignedPayload, ct);
        return ApiResponse<bool>.Ok(true);
    }
}
