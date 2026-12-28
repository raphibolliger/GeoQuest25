using GeoQuest25.Processing.Activities;

namespace GeoQuest25.Processing.Video
{
    public static class LongVideoDataExporter
    {
        private const double ToleranceMeters = 8;

        public static void Export(Municipality[] municipalities, ActivityRoute[] routes, VisitHistory history, string outputFilePath) =>
            VideoDataExporter.Write(new
            {
                Areas = municipalities.Select(municipality => VideoDataExporter.DescribeArea(municipality, ToleranceMeters)),
                Tours = routes.Where(route => history.FirstVisitsOn(route).Length > 0).Select(route => DescribeTour(route, history.FirstVisitsOn(route))),
            }, outputFilePath);

        private static object DescribeTour(ActivityRoute route, Crossing[] newVisits)
        {
            var newAreas = newVisits.Select(visit => visit.Area).ToHashSet();
            return new
            {
                route.Date,
                route.Sport,
                Meters = Math.Round(route.Meters),
                Lines = VideoDataExporter.DescribeLines(route, ToleranceMeters),
                Visits = route.Crossings
                    .Where(crossing => !newAreas.Contains(crossing.Area))
                    .Concat(newVisits)
                    .OrderBy(visit => visit.Meters)
                    .Select(visit => new { visit.Area, Meters = Math.Round(visit.Meters), IsNew = newAreas.Contains(visit.Area) }),
            };
        }
    }
}
