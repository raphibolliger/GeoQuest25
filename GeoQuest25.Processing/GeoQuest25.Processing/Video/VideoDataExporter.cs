using System.Text.Json;
using System.Text.Json.Serialization;
using GeoQuest25.Processing.Activities;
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

        public static void Export(Municipality[] municipalities, ActivityRoute[] routes, VisitHistory history, string outputFilePath)
        {
            if (routes.FirstOrDefault(route => route.Sport == Sport.Other) is { } unknown)
                throw new ApplicationException($"The activity of {unknown.Start} has an unknown sport. Add it to {nameof(Sports)} and to the video.");

            var journey = new
            {
                Areas = municipalities.Select(municipality => DescribeArea(municipality, AreaToleranceMeters)),
                Activities = routes.Select(route => DescribeActivity(route, history.FirstVisitsOn(route))),
            };

            Write(journey, outputFilePath);
        }

        internal static void Write(object journey, string outputFilePath)
        {
            Directory.CreateDirectory(Path.GetDirectoryName(outputFilePath)!);
            using var file = File.Create(outputFilePath);
            JsonSerializer.Serialize(file, journey, JsonOptions);
        }

        internal static object DescribeArea(Municipality municipality, double toleranceMeters) => new
        {
            municipality.Name,
            municipality.Country,
            municipality.Canton,
            municipality.IsMunicipality,
            Rings = RingsOf(municipality.SwissGeometry)
                .Select(ring => FlattenPositions(Simplify(ring.Coordinates, toleranceMeters)))
                .Where(ring => ring.Length >= 6),
        };

        private static object DescribeActivity(ActivityRoute route, Crossing[] newVisits)
        {
            var toleranceMeters = newVisits.Length > 0 ? TourToleranceMeters : OtherRouteToleranceMeters;
            return new
            {
                route.Date,
                route.Sport,
                Meters = Math.Round(route.Meters),
                ClimbMeters = Math.Round(route.ClimbMeters),
                MovingSeconds = Math.Round(route.MovingSeconds),
                Lines = DescribeLines(route, toleranceMeters),
                Visits = newVisits.Select(visit => new { visit.Area, Meters = Math.Round(visit.Meters) }),
            };
        }

        internal static IEnumerable<int[]> DescribeLines(ActivityRoute route, double toleranceMeters) =>
            route.Lines.Select(line => FlattenPositionsWithMeters(Simplify(line, toleranceMeters)));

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
