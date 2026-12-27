namespace GeoQuest25.Processing;

internal static class WorkflowLog
{
    private static readonly bool RunsInGitHubActions = Environment.GetEnvironmentVariable("GITHUB_ACTIONS") == "true";

    public static void Mask(string value)
    {
        if (RunsInGitHubActions)
            Console.WriteLine($"::add-mask::{value}");
    }
}
