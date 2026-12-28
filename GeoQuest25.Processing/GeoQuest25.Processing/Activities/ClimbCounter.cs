namespace GeoQuest25.Processing.Activities
{
    public sealed class ClimbCounter(double startElevation)
    {
        private const double MinimumClimbMeters = 5;

        private double _reference = startElevation;

        public double Meters { get; private set; }

        public void Add(double elevation)
        {
            if (elevation - _reference > MinimumClimbMeters)
            {
                Meters += elevation - _reference;
                _reference = elevation;
            }
            else if (elevation < _reference - MinimumClimbMeters || double.IsNaN(_reference))
            {
                _reference = elevation;
            }
        }

        public void Restart(double elevation) => _reference = elevation;
    }
}
