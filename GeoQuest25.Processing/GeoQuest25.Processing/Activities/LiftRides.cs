using NetTopologySuite.Geometries;

namespace GeoQuest25.Processing.Activities
{
    public static class LiftRides
    {
        private const double MinimumClimbMeters = 30;

        public static bool[] FindClimbingSteps(Point[] points)
        {
            var climbingSteps = new bool[points.Length];
            var turningPoints = FindTurningPoints(points);

            foreach (var (start, end) in turningPoints.Zip(turningPoints.Skip(1)))
                if (points[end].Z > points[start].Z)
                    Array.Fill(climbingSteps, true, start + 1, end - start);

            return climbingSteps;
        }

        private static List<int> FindTurningPoints(Point[] points)
        {
            var turningPoints = new List<int> { 0 };
            var lowest = 0;
            var highest = 0;
            bool? climbing = null;

            for (var i = 1; i < points.Length; i++)
            {
                if (points[i].Z > points[highest].Z) highest = i;
                if (points[i].Z < points[lowest].Z) lowest = i;

                if (climbing != true && points[i].Z - points[lowest].Z > MinimumClimbMeters)
                {
                    turningPoints.Add(lowest);
                    climbing = true;
                    highest = i;
                }
                else if (climbing != false && points[highest].Z - points[i].Z > MinimumClimbMeters)
                {
                    turningPoints.Add(highest);
                    climbing = false;
                    lowest = i;
                }
            }

            turningPoints.Add(climbing == true ? highest : lowest);
            return turningPoints;
        }
    }
}
