using System.Security.Cryptography;
using System.Text;
using System.Text.Json;

namespace GeoQuest25.Processing;

internal static class DispatchTokenExporter
{
    private const string FileNamePurpose = "dispatch";
    private const int KeyDerivationIterations = 600_000;
    private const int KeyBytes = 32;
    private const int SaltBytes = 16;

    public static string ExportEncrypted(string token, string routesSecret, string outputDirectory)
    {
        var salt = RandomNumberGenerator.GetBytes(SaltBytes);
        var iv = RandomNumberGenerator.GetBytes(AesGcm.NonceByteSizes.MaxSize);
        var key = Rfc2898DeriveBytes.Pbkdf2(routesSecret, salt, KeyDerivationIterations, HashAlgorithmName.SHA256, KeyBytes);

        var plaintext = Encoding.UTF8.GetBytes(token);
        var ciphertext = new byte[plaintext.Length];
        var tag = new byte[AesGcm.TagByteSizes.MaxSize];
        using (var aes = new AesGcm(key, tag.Length))
            aes.Encrypt(iv, plaintext, ciphertext, tag);

        var encryptedToken = new
        {
            iterations = KeyDerivationIterations,
            salt = Convert.ToBase64String(salt),
            iv = Convert.ToBase64String(iv),
            ciphertext = Convert.ToBase64String([.. ciphertext, .. tag])
        };
        var outputPath = Path.Combine(outputDirectory, $"dispatch-{FileNameHashFor(routesSecret)}.json");
        File.WriteAllText(outputPath, JsonSerializer.Serialize(encryptedToken));
        return outputPath;
    }

    public static string FileNameHashFor(string routesSecret)
    {
        var hmac = HMACSHA256.HashData(Encoding.UTF8.GetBytes(routesSecret), Encoding.UTF8.GetBytes(FileNamePurpose));
        return Convert.ToHexString(hmac).ToLowerInvariant();
    }
}
