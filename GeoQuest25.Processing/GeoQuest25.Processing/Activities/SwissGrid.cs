using NetTopologySuite.Geometries;

namespace GeoQuest25.Processing.Activities
{
    public static class SwissGrid
    {
        private static readonly Envelope SwitzerlandAndSurroundings = new(5, 11.5, 45, 48.5);

        public static bool Covers(Coordinate wgs84) => SwitzerlandAndSurroundings.Contains(wgs84);

        public static Coordinate FromWgs84(Coordinate wgs84)
        {
            var longitude = (wgs84.X * 3600 - 26_782.5) / 10_000;
            var latitude = (wgs84.Y * 3600 - 169_028.66) / 10_000;

            var east = 2_600_072.37
                       + 211_455.93 * longitude
                       - 10_938.51 * longitude * latitude
                       - 0.36 * longitude * latitude * latitude
                       - 44.54 * longitude * longitude * longitude;
            var north = 1_200_147.07
                        + 308_807.95 * latitude
                        + 3_745.25 * longitude * longitude
                        + 76.63 * latitude * latitude
                        - 194.56 * longitude * longitude * latitude
                        + 119.79 * latitude * latitude * latitude;

            return new Coordinate(east, north);
        }
    }
}
