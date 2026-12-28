namespace GeoQuest25.Processing
{
    public static class SharedTerritories
    {
        public static readonly IReadOnlyDictionary<string, string[]> Owners = new Dictionary<string, string[]>
        {
            ["Comunanza Cadenazzo/Monteceneri"] = ["Cadenazzo", "Monteceneri"],
            ["Comunanza Capriasca/Lugano"] = ["Capriasca", "Lugano"],
        };

        public static IEnumerable<string> TerritoriesOf(string municipalityName) =>
            Owners.Where(entry => entry.Value.Contains(municipalityName)).Select(entry => entry.Key);
    }
}
