namespace MemoPal.Application.Common.Interfaces;

public sealed record ExternalAuthUserInfo(
    string ProviderUserId,
    string? Email,
    string? DisplayName,
    string? AvatarUrl
)
{
    public bool GoogleOwnsEmail { get; init; }
}

public interface IGoogleTokenValidator
{
    Task<ExternalAuthUserInfo> ValidateIdTokenAsync(string idToken, CancellationToken cancellationToken = default);
}

public interface IFacebookTokenValidator
{
    Task<ExternalAuthUserInfo> ValidateAccessTokenAsync(string accessToken, CancellationToken cancellationToken = default);
}
