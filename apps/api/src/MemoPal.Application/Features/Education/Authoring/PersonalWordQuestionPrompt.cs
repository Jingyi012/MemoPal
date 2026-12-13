namespace MemoPal.Application.Features.Education.Authoring;

public static class PersonalWordQuestionPrompt
{
    public static string AssessmentId(string courseId, string objectiveId) => "word-" +
        Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes($"{courseId}:{objectiveId}")))[..56].ToLowerInvariant();

    public static string Create(string? language, string word, string? meaning)
    {
        var zh = (language ?? "").StartsWith("zh", StringComparison.Ordinal);
        var clue = meaning?.Trim();
        if (string.IsNullOrEmpty(clue) || clue.Contains(word, StringComparison.OrdinalIgnoreCase))
            return zh ? "听录音并写出词语。" : "Listen and write the word.";
        return zh ? $"根据提示写词语：{clue}" : $"Write the word for this clue: {clue}";
    }
}

