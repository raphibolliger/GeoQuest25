using System.Text.Json;
using System.Text.Json.Serialization;
using NetTopologySuite.Geometries;
using NetTopologySuite.Simplify;

namespace GeoQuest25.Processing.Video
{
    public static class VideoDataExporter
    {
        private const double AreaToleranceMeters = 40;
        private const double TourToleranceMeters = 40;
        private const double OtherRouteToleranceMeters = 100;

        private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
        {
            Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
        };

        public static void Export(Municipality[] municipalities, GpxFile[] recordedActivities, string outputFilePath)
        {
            var areaFinder = new AreaFinder(municipalities);
            var routes = recordedActivities
                .AsParallel()
                .Select(activity => ActivityRoute.Build(activity, areaFinder))
                .ToArray()
                .OrderBy(route => route.Start)
                .ToArray();
            var firstVisits = FindFirstVisits(municipalities, routes);

            var journey = new
            {
                Areas = municipalities.Select(DescribeArea),
                Tours = routes.Where(firstVisits.ContainsKey).Select(route => DescribeTour(route, firstVisits[route])),
                OtherRoutes = routes
                    .Where(route => !firstVisits.ContainsKey(route))
                    .SelectMany(route => route.Lines)
                    .Select(line => FlattenPositions(Simplify(line, OtherRouteToleranceMeters))),
                Total = new
                {
                    FirstYear = routes[0].Start.Year,
                    Activities = routes.Length,
                    ActivitiesBySport = routes
                        .CountBy(route => route.Sport)
                        .OrderByDescending(entry => entry.Value)
                        .Select(entry => new { Sport = entry.Key, Activities = entry.Value }),
                    Kilometers = routes.Sum(route => route.RecordedMeters) / 1000,
                },
            };

            Directory.CreateDirectory(Path.GetDirectoryName(outputFilePath)!);
            using var file = File.Create(outputFilePath);
            JsonSerializer.Serialize(file, journey, JsonOptions);
        }

        private static Dictionary<ActivityRoute, Crossing[]> FindFirstVisits(Municipality[] municipalities, ActivityRoute[] routes)
        {
            var indexByName = municipalities.Select((municipality, index) => (municipality.Name, index)).ToDictionary(entry => entry.Name, entry => entry.index);
            var visitedAreas = new HashSet<int>();
            var firstVisits = new Dictionary<ActivityRoute, Crossing[]>(ReferenceEqualityComparer.Instance);

            foreach (var route in routes)
            {
                var newVisits = route.Crossings.SelectMany(WithSharedTerritories).Where(crossing => visitedAreas.Add(crossing.Area)).ToArray();
                if (newVisits.Length > 0)
                    firstVisits.Add(route, newVisits);
            }

            if (visitedAreas.Count < municipalities.Length)
                Console.WriteLine($"Not visited yet: {string.Join(", ", municipalities.Where((_, index) => !visitedAreas.Contains(index)).Select(m => m.Name))}");

            return firstVisits;

            IEnumerable<Crossing> WithSharedTerritories(Crossing crossing) =>
                SharedTerritories.TerritoriesOf(municipalities[crossing.Area].Name)
                    .Select(territory => crossing with { Area = indexByName[territory] })
                    .Prepend(crossing);
        }

        private static object DescribeArea(Municipality municipality)
        {
            var attributes = municipality.Feature.Attributes;
            return new
            {
                municipality.Name,
                Country = attributes["ICC"].ToString(),
                Canton = int.TryParse(attributes["KANTONSNUM"]?.ToString(), out var canton) ? canton : (int?)null,
                IsMunicipality = attributes["OBJEKTART"].ToString() == "Gemeindegebiet",
                Rings = RingsOf(municipality.SwissGeometry)
                    .Select(ring => FlattenPositions(Simplify(ring.Coordinates, AreaToleranceMeters)))
                    .Where(ring => ring.Length >= 6),
            };
        }

        private static object DescribeTour(ActivityRoute route, Crossing[] newVisits) => new
        {
            Date = DateOnly.FromDateTime(route.Start),
            route.Sport,
            Meters = Math.Round(route.Meters),
            ClimbMeters = Math.Round(route.ClimbMeters),
            MovingSeconds = Math.Round(route.MovingSeconds),
            Lines = route.Lines.Select(line => FlattenPositionsWithMeters(Simplify(line, TourToleranceMeters))),
            Visits = newVisits.Select(visit => new { visit.Area, Meters = Math.Round(visit.Meters) }),
        };

        private static IEnumerable<LineString> RingsOf(Geometry geometry) =>
            Enumerable.Range(0, geometry.NumGeometries)
                .Select(index => (Polygon)geometry.GetGeometryN(index))
                .SelectMany(polygon => polygon.InteriorRings.Prepend(polygon.ExteriorRing));

        private static Coordinate[] Simplify(Coordinate[] line, double toleranceMeters) =>
            DouglasPeuckerLineSimplifier.Simplify(line, toleranceMeters);

        private static int[] FlattenPositions(Coordinate[] line) =>
            line.SelectMany(position => new[] { Round(position.X), Round(position.Y) }).ToArray();

        private static int[] FlattenPositionsWithMeters(Coordinate[] line) =>
            line.SelectMany(position => new[] { Round(position.X), Round(position.Y), Round(position.M) }).ToArray();

        private static int Round(double value) => (int)Math.Round(value);
    }
}
