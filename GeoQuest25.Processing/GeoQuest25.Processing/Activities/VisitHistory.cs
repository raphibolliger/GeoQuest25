namespace GeoQuest25.Processing.Activities
{
    public sealed record AreaVisits(ActivityRoute FirstTour, DateOnly LastVisit, IReadOnlyDictionary<Sport, int> ActivitiesBySport);

    public sealed class VisitHistory
    {
        private readonly Dictionary<ActivityRoute, Crossing[]> _firstVisits = new(ReferenceEqualityComparer.Instance);
        private readonly Dictionary<int, AreaVisits> _visitsByArea;

        public VisitHistory(Municipality[] municipalities, ActivityRoute[] routes)
        {
            var indexByName = municipalities.Select((municipality, index) => (municipality.Name, index)).ToDictionary(entry => entry.Name, entry => entry.index);
            var firstTours = new Dictionary<int, ActivityRoute>();

            foreach (var route in routes)
            {
                var firstVisits = route.Crossings.SelectMany(WithSharedTerritories).Where(crossing => firstTours.TryAdd(crossing.Area, route)).ToArray();
                if (firstVisits.Length > 0)
                    _firstVisits.Add(route, firstVisits);
            }

            var routesByArea = routes
                .SelectMany(route => route.Crossings.Select(crossing => (crossing.Area, Route: route)))
                .ToLookup(entry => entry.Area, entry => entry.Route);
            _visitsByArea = firstTours.ToDictionary(
                entry => entry.Key,
                entry => new AreaVisits(
                    entry.Value,
                    routesByArea[entry.Key].Select(route => route.Date).DefaultIfEmpty(entry.Value.Date).Max(),
                    CountBySport(routesByArea[entry.Key])));

            return;

            IEnumerable<Crossing> WithSharedTerritories(Crossing crossing) =>
                SharedTerritories.TerritoriesOf(municipalities[crossing.Area].Name)
                    .Select(territory => crossing with { Area = indexByName[territory] })
                    .Prepend(crossing);
        }

        public Crossing[] FirstVisitsOn(ActivityRoute route) => _firstVisits.GetValueOrDefault(route, []);

        public AreaVisits? VisitsOf(int area) => _visitsByArea.GetValueOrDefault(area);

        public static IReadOnlyDictionary<Sport, int> CountBySport(IEnumerable<ActivityRoute> routes) =>
            routes.CountBy(route => route.Sport).OrderByDescending(entry => entry.Value).ToDictionary(entry => entry.Key, entry => entry.Value);
    }
}
