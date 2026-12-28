using System.Text.Json;
using System.Text.Json.Serialization;
using GeoQuest25.Processing.Activities;
using NetTopologySuite.Features;
using NetTopologySuite.IO;

namespace GeoQuest25.Processing
{
    public static class MapDataExporter
    {
        private static readonly JsonSerializerOptions TypeScriptOptions = new(JsonSerializerDefaults.Web)
        {
            WriteIndented = true,
            Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
        };

        public static MunicipalityFiles ExportMunicipalities(Municipality[] municipalities, VisitHistory history, IReadOnlySet<int> plannedAreas, string assetsPath)
        {
            var areas = municipalities.Select((municipality, index) => (Municipality: municipality, Visits: history.VisitsOf(index), IsPlanned: plannedAreas.Contains(index))).ToArray();
            return new MunicipalityFiles(
                WriteGeoJson("visited", areas.Where(area => area.Visits is not null).Select(area => DescribeVisited(area.Municipality, area.Visits!, history)), assetsPath),
                WriteGeoJson("todo", areas.Where(area => area.Visits is null).Select(area => DescribeTodo(area.Municipality, area.IsPlanned)), assetsPath));
        }

        public static object Summarize(Municipality[] municipalities, ActivityRoute[] routes, VisitHistory history)
        {
            var firstVisits = routes.SelectMany(route => history.FirstVisitsOn(route).Select(visit => new { municipalities[visit.Area].Name, route.Date })).ToArray();
            return new
            {
                Areas = municipalities.Length,
                VisitedAreas = firstVisits.Length,
                SwissMunicipalities = municipalities.Count(municipality => municipality is { IsMunicipality: true, Country: "CH" }),
                LiechtensteinMunicipalities = municipalities.Count(municipality => municipality is { IsMunicipality: true, Country: "LI" }),
                Activities = routes.Length,
                Days = routes.Select(route => route.Date).Distinct().Count(),
                Kilometers = Math.Round(routes.Sum(route => Math.Round(route.Meters)) / 1000),
                ClimbMeters = routes.Sum(route => Math.Round(route.ClimbMeters)),
                MovingHours = Math.Round(routes.Sum(route => Math.Round(route.MovingSeconds)) / 3600),
                ActivitiesBySport = VisitHistory.CountBySport(routes),
                FirstVisit = firstVisits[0],
                LatestVisit = firstVisits[^1],
                RecordDay = firstVisits.CountBy(visit => visit.Date).Select(day => new { Date = day.Key, Municipalities = day.Value }).MaxBy(day => day.Municipalities),
                VisitsByYear = Enumerable.Range(firstVisits[0].Date.Year, firstVisits[^1].Date.Year - firstVisits[0].Date.Year + 1)
                    .Select(year => new { Year = year, Municipalities = firstVisits.Count(visit => visit.Date.Year == year) }),
            };
        }

        public static void WriteTypeScript(string outputFilePath, object mapFiles, object statistics) =>
            File.WriteAllText(outputFilePath, $"export const mapFiles = {ToTypeScript(mapFiles)};\n\nexport const statistics = {ToTypeScript(statistics)};\n");

        private static string ToTypeScript(object value) => JsonSerializer.Serialize(value, TypeScriptOptions);

        private static Feature DescribeVisited(Municipality municipality, AreaVisits visits, VisitHistory history)
        {
            var attributes = DescribeArea(municipality);
            attributes.Add("firstVisit", visits.FirstTour.Date);
            attributes.Add("lastVisit", visits.LastVisit);
            attributes.Add("firstTour", new
            {
                sport = NameOf(visits.FirstTour.Sport),
                kilometers = Math.Round(visits.FirstTour.Meters / 1000, 1),
                newMunicipalities = history.FirstVisitsOn(visits.FirstTour).Length,
            });
            attributes.Add("activities", visits.ActivitiesBySport.ToDictionary(entry => NameOf(entry.Key), entry => entry.Value));
            return new Feature(municipality.Feature.Geometry, attributes);
        }

        private static Feature DescribeTodo(Municipality municipality, bool isPlanned)
        {
            var attributes = DescribeArea(municipality);
            if (isPlanned)
                attributes.Add("planned", true);
            return new Feature(municipality.Feature.Geometry, attributes);
        }

        private static AttributesTable DescribeArea(Municipality municipality)
        {
            var attributes = new AttributesTable { { "name", municipality.Name }, { "country", municipality.Country } };
            if (municipality.Canton is { } canton)
                attributes.Add("canton", canton);
            if (!municipality.IsMunicipality)
                attributes.Add("owners", SharedTerritories.OwnersOf(municipality.Name));
            return attributes;
        }

        private static string NameOf(Sport sport) => JsonNamingPolicy.CamelCase.ConvertName(sport.ToString());

        private static GeoJsonFile WriteGeoJson(string kind, IEnumerable<Feature> features, string assetsPath)
        {
            var featureCollection = new FeatureCollection();
            foreach (var feature in features)
                featureCollection.Add(feature);

            var fileName = $"{kind}-{Guid.NewGuid()}.geojson";
            var filePath = Path.Combine(assetsPath, fileName);
            File.WriteAllText(filePath, new GeoJsonWriter().Write(featureCollection));
            Console.WriteLine($"{fileName}: {featureCollection.Count} areas");
            return new GeoJsonFile($"./assets/{fileName}", new FileInfo(filePath).Length);
        }
    }

    public sealed record GeoJsonFile(string Url, long Bytes);

    public sealed record MunicipalityFiles(GeoJsonFile Visited, GeoJsonFile Todo);
}
