using System.Security.Cryptography;
using System.Text;
using MemoPal.Application.Common.Exceptions;

namespace MemoPal.Application.Common;

internal static class ClientCreateIdentity
{
    public static string? Resolve(string userId, string? key)
    {
        if (key is null) return null;
        if (string.IsNullOrWhiteSpace(key) || key.Length > 160)
            throw new ValidationAppException("ClientCreateId must be between 1 and 160 characters.");
        var hash = SHA256.HashData(Encoding.UTF8.GetBytes($"{userId.Length}:{userId}{key}"));
        return new Guid(hash.AsSpan(0, 16)).ToString("D");
    }
}
