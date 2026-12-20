using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.Json;
using Microsoft.IdentityModel.Tokens;

namespace MemoPal.Infrastructure.Billing;

internal static class AppleSignedData
{
    public static JsonElement Read(JsonElement response, string field, string rootPath)
    {
        var parts = response.GetProperty(field).GetString()!.Split('.');
        if (parts.Length != 3) throw new CryptographicException();
        using var header = JsonDocument.Parse(Base64UrlEncoder.DecodeBytes(parts[0]));
        var certs = header.RootElement.GetProperty("x5c");
        if (header.RootElement.GetProperty("alg").GetString() != "ES256" || certs.GetArrayLength() != 3)
            throw new CryptographicException();
        using var leaf = X509CertificateLoader.LoadCertificate(certs[0].GetBytesFromBase64());
        using var intermediate = X509CertificateLoader.LoadCertificate(certs[1].GetBytesFromBase64());
        using var root = X509CertificateLoader.LoadCertificateFromFile(rootPath);
        using var chain = new X509Chain();
        chain.ChainPolicy.TrustMode = X509ChainTrustMode.CustomRootTrust;
        chain.ChainPolicy.CustomTrustStore.Add(root);
        chain.ChainPolicy.ExtraStore.Add(intermediate);
        chain.ChainPolicy.DisableCertificateDownloads = true;
        chain.ChainPolicy.RevocationFlag = X509RevocationFlag.ExcludeRoot;
        if (leaf.Extensions["1.2.840.113635.100.6.11.1"] == null ||
            intermediate.Extensions["1.2.840.113635.100.6.2.1"] == null || !chain.Build(leaf) ||
            chain.ChainElements.Count != 3 || !chain.ChainElements[1].Certificate.Equals(intermediate))
            throw new CryptographicException();
        using var key = leaf.GetECDsaPublicKey();
        if (key == null || key.KeySize != 256 || !key.VerifyData(Encoding.ASCII.GetBytes(parts[0] + "." + parts[1]),
                Base64UrlEncoder.DecodeBytes(parts[2]), HashAlgorithmName.SHA256))
            throw new CryptographicException();
        using var payload = JsonDocument.Parse(Base64UrlEncoder.DecodeBytes(parts[1]));
        return payload.RootElement.Clone();
    }
}
