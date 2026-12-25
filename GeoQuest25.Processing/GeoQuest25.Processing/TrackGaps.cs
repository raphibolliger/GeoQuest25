using NetTopologySuite.Geometries;

namespace GeoQuest25.Processing
{
    public static class TrackGaps
    {
        // only split on very large gaps: those come from pausing the recording and resuming
        // far away — e.g. a train ride between two stations — which would otherwise draw a
        // straight line across the countryside. the threshold is deliberately high so that
        // ordinary gps drop-outs (short tunnels, lost signal) keep their connecting line.
        public const double MaxPointGapMeters = 5_000;

        public static Point[] RemoveIsolatedPoints(Point[] points)
        {
            if (points.Length < 2) return points;

            return points.Where((_, i) => IsConnected(points, i - 1) || IsConnected(points, i)).ToArray();
        }

        private static bool IsConnected(Point[] points, int i) =>
            i >= 0 && i + 1 < points.Length && DistanceInMeters(points[i].Coordinate, points[i + 1].Coordinate) <= MaxPointGapMeters;

        public static double DistanceInMeters(Coordinate a, Coordinate b)
        {
            const double earthRadiusMeters = 6_371_000;
            const double degreesToRadians = Math.PI / 180;

            var latitudeA = a.Y * degreesToRadians;
            var latitudeB = b.Y * degreesToRadians;
            var deltaLatitude = (b.Y - a.Y) * degreesToRadians;
            var deltaLongitude = (b.X - a.X) * degreesToRadians;

            var haversine = Math.Sin(deltaLatitude / 2) * Math.Sin(deltaLatitude / 2)
                            + Math.Cos(latitudeA) * Math.Cos(latitudeB) * Math.Sin(deltaLongitude / 2) * Math.Sin(deltaLongitude / 2);
            return 2 * earthRadiusMeters * Math.Asin(Math.Sqrt(haversine));
        }
    }
}
