using System.Globalization;
using System.Xml;
using NetTopologySuite.Geometries;

namespace GeoQuest25.Processing
{
    public abstract class GpxFilesReader
    {
        private static readonly GeometryFactory GeometryFactory = new();
        private static readonly TimeZoneInfo SwissTimeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Zurich");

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

            string? type = null;
            var points = new List<Point>();
            CoordinateZM? coordinate = null;
            DateTime? start = null;
            var insideTrack = false;

            while (reader.Read())
            {
                if (reader.NodeType != XmlNodeType.Element) continue;

                switch (reader.LocalName)
                {
                    case "type":
                        type = ReadText(reader);
                        break;
                    case "trkpt":
                        insideTrack = true;
                        coordinate = ReadCoordinate(reader);
                        if (coordinate is not null)
                            points.Add(GeometryFactory.CreatePoint(coordinate));
                        break;
                    case "ele" when coordinate is not null:
                        coordinate.Z = ParseNumber(ReadText(reader));
                        break;
                    case "time" when insideTrack:
                        var time = DateTimeOffset.Parse(ReadText(reader), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal);
                        start ??= TimeZoneInfo.ConvertTime(time, SwissTimeZone).DateTime;
                        if (coordinate is not null)
                            coordinate.M = (time - DateTimeOffset.UnixEpoch).TotalSeconds;
                        break;
                }
            }

            return new GpxFile
            {
                Name = Path.GetFileNameWithoutExtension(gpxFilePath),
                Type = type ?? "",
                Start = start ?? DateTime.MaxValue,
                Points = points.ToArray()
            };
        }

        private static CoordinateZM? ReadCoordinate(XmlReader reader) =>
            reader.GetAttribute("lat") is { } lat && reader.GetAttribute("lon") is { } lon
                ? new CoordinateZM(ParseNumber(lon), ParseNumber(lat), double.NaN, double.NaN)
                : null;

        private static string ReadText(XmlReader reader)
        {
            reader.Read();
            return reader.Value;
        }

        private static double ParseNumber(string number) => double.Parse(number, CultureInfo.InvariantCulture);
    }

    public record GpxFile
    {
        public required string Name { get; init; }
        public required string Type { get; init; }
        public required DateTime Start { get; init; }
        public DateOnly Date => DateOnly.FromDateTime(Start);
        public required Point[] Points { get; init; }
    }
}
