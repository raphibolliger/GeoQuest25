namespace GeoQuest25.Processing.Video
{
    public enum Sport
    {
        Cycling,
        Walking,
        Running,
        Hiking,
        Snowboarding,
        Skiing,
        CrossCountrySkiing,
        Swimming,
        Rowing,
    }

    public static class Sports
    {
        private static readonly Dictionary<string, Sport> SportsByGpxType = new()
        {
            ["cycling"] = Sport.Cycling,
            ["walking"] = Sport.Walking,
            ["running"] = Sport.Running,
            ["hiking"] = Sport.Hiking,
            ["resort_skiing_snowboarding"] = Sport.Skiing,
            ["backcountry_skiing_snowboarding"] = Sport.CrossCountrySkiing,
            ["open_water_swimming"] = Sport.Swimming,
        };

        private static readonly (string NamePart, Sport Sport)[] SportsWithoutGpxType =
        [
            ("Snowboard", Sport.Snowboarding),
            ("Rowing", Sport.Rowing),
            ("Rudern", Sport.Rowing),
        ];

        public static Sport Of(GpxFile activity)
        {
            if (SportsByGpxType.TryGetValue(activity.Type, out var sport)) return sport;

            foreach (var (namePart, sportByName) in SportsWithoutGpxType)
                if (activity.Name.Contains(namePart)) return sportByName;

            throw new ApplicationException($"Unknown sport \"{activity.Type}\" in activity \"{activity.Name}\".");
        }

        public static bool UsesLifts(this Sport sport) => sport is Sport.Snowboarding or Sport.Skiing;
    }
}
