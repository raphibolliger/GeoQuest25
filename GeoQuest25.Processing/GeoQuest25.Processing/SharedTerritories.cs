namespace GeoQuest25.Processing
{
    public static class SharedTerritories
    {
        private static readonly IReadOnlyDictionary<string, string[]> Owners = new Dictionary<string, string[]>
        {
            ["Comunanza Cadenazzo/Monteceneri"] = ["Cadenazzo", "Monteceneri"],
            ["Comunanza Capriasca/Lugano"] = ["Capriasca", "Lugano"],
        };

        public static string[] OwnersOf(string territory) => Owners.GetValueOrDefault(territory, []);

        public static IEnumerable<string> TerritoriesOf(string municipalityName) =>
            Owners.Where(entry => entry.Value.Contains(municipalityName)).Select(entry => entry.Key);
    }
}
