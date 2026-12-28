using NetTopologySuite.Geometries;

namespace GeoQuest25.Processing.Activities
{
    public sealed record Crossing(int Area, double Meters);

    public sealed record ActivityRoute
    {
        private const double MinimumMovingMetersPerSecond = 0.3;
        private const double MaximumRecordingGapSeconds = 60;

        public required DateTime Start { get; init; }
        public required Sport Sport { get; init; }
        public required double Meters { get; init; }
        public required double ClimbMeters { get; init; }
        public required double MovingSeconds { get; init; }
        public required CoordinateM[][] Lines { get; init; }
        public required Crossing[] Crossings { get; init; }

        public DateOnly Date => DateOnly.FromDateTime(Start);

        public static ActivityRoute[] BuildAll(GpxFile[] activities, AreaFinder areaFinder) =>
            activities
                .AsParallel()
                .Select(activity => Build(activity, areaFinder))
                .ToArray()
                .OrderBy(route => route.Start)
                .ToArray();

        private static ActivityRoute Build(GpxFile activity, AreaFinder areaFinder)
        {
            var points = activity.Points;
            var sport = Sports.Of(activity);
            var liftSteps = sport.UsesLifts() ? LiftRides.FindClimbingSteps(points) : new bool[points.Length];

            double meters = 0, movingSeconds = 0;
            var climb = new ClimbCounter(points[0].Z);
            var lines = new List<List<CoordinateM>> { new() };
            var crossings = new Dictionary<int, Crossing>();
            var candidates = areaFinder.FindCandidatesWithEnclavesFirst(points);

            for (var i = 0; i < points.Length; i++)
            {
                var stepMeters = i == 0 ? 0 : TrackGaps.DistanceInMeters(points[i - 1].Coordinate, points[i].Coordinate);
                if (stepMeters > TrackGaps.MaxPointGapMeters || liftSteps[i])
                {
                    lines.Add([]);
                    climb.Restart(points[i].Z);
                }
                else
                {
                    meters += stepMeters;
                    if (i > 0 && IsMoving(stepMeters, points[i].M - points[i - 1].M))
                        movingSeconds += points[i].M - points[i - 1].M;
                    climb.Add(points[i].Z);
                }

                if (!SwissGrid.Covers(points[i].Coordinate))
                {
                    lines.Add([]);
                    continue;
                }

                var position = SwissGrid.FromWgs84(points[i].Coordinate);
                lines[^1].Add(new CoordinateM(position.X, position.Y, meters));
                if (Array.Find(candidates, candidate => candidate.Contains(points[i])) is { } area)
                    crossings.TryAdd(area.Index, new Crossing(area.Index, meters));
            }

            return new ActivityRoute
            {
                Start = activity.Start,
                Sport = sport,
                Meters = meters,
                ClimbMeters = climb.Meters,
                MovingSeconds = movingSeconds,
                Lines = lines.Where(line => line.Count >= 2).Select(line => line.ToArray()).ToArray(),
                Crossings = crossings.Values.OrderBy(crossing => crossing.Meters).ToArray(),
            };
        }

        private static bool IsMoving(double meters, double seconds) =>
            seconds > 0 && seconds < MaximumRecordingGapSeconds && meters / seconds > MinimumMovingMetersPerSecond;
    }
}
