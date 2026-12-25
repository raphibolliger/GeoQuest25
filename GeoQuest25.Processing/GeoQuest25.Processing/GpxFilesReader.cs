using System.Globalization;
using System.Xml;
using NetTopologySuite.Geometries;

namespace GeoQuest25.Processing
{
    public abstract class GpxFilesReader
    {
        private static readonly GeometryFactory GeometryFactory = new();

        public static string[] GetGpxFilePaths(string gpxFolderPath) => Directory.GetFiles(gpxFolderPath, "*.gpx");

        public static GpxFile[] ReadRecordedActivities(string[] gpxFilePaths) =>
            ReadGpxFiles(gpxFilePaths)
                .Select(gpxFile => gpxFile with { Points = TrackGaps.RemoveIsolatedPoints(gpxFile.Points) })
                .Where(gpxFile => gpxFile.Points.Length > 0)
                .ToArray();

        public static GpxFile[] ReadGpxFiles(string[] gpxFilePaths)
        {
            var gpxFiles = new GpxFile[gpxFilePaths.Length];
            Parallel.For(0, gpxFilePaths.Length, i =>
            {
                gpxFiles[i] = ReadGpxFile(gpxFilePaths[i]);
            });
            return gpxFiles;
        }

        private static GpxFile ReadGpxFile(string gpxFilePath)
        {
            var settings = new XmlReaderSettings { IgnoreWhitespace = true, IgnoreComments = true };
            using var reader = XmlReader.Create(gpxFilePath, settings);

            DateOnly? date = null;
            var firstTrkptSeen = false;
            var points = new List<Point>();

            while (reader.Read())
            {
                if (reader.NodeType != XmlNodeType.Element) continue;

                if (reader.LocalName == "trkpt")
                {
                    firstTrkptSeen = true;
                    if (reader.GetAttribute("lat") is { } lat && reader.GetAttribute("lon") is { } lon)
                        points.Add(GeometryFactory.CreatePoint(new Coordinate(ParseDegrees(lon), ParseDegrees(lat))));
                }
                else if (date is null && firstTrkptSeen && reader.LocalName == "time")
                {
                    // the <time> of the first trkpt determines the activity date
                    date = DateOnly.FromDateTime(DateTime.Parse(reader.ReadElementContentAsString()));
                }
            }

            return new GpxFile
            {
                Date = date ?? DateOnly.FromDateTime(DateTime.MaxValue),
                Points = points.ToArray()
            };
        }

        private static double ParseDegrees(string degrees) => double.Parse(degrees, CultureInfo.InvariantCulture);
    }

    public record GpxFile
    {
        public required DateOnly Date { get; init; }
        public required Point[] Points { get; init; }
    }
}
