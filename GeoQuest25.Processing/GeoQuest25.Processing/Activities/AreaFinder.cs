using NetTopologySuite.Geometries;
using NetTopologySuite.Geometries.Prepared;
using NetTopologySuite.Index.Strtree;

namespace GeoQuest25.Processing.Activities
{
    public sealed class AreaFinder
    {
        private readonly STRtree<Area> _areas = new();

        public AreaFinder(Municipality[] municipalities)
        {
            for (var i = 0; i < municipalities.Length; i++)
            {
                var geometry = municipalities[i].Feature.Geometry;
                var preparedGeometry = PreparedGeometryFactory.Prepare(geometry);
                preparedGeometry.Contains(geometry.Factory.CreatePoint(geometry.Coordinate));
                _areas.Insert(geometry.EnvelopeInternal, new Area(i, geometry.EnvelopeInternal, preparedGeometry));
            }

            _areas.Build();
        }

        public Area[] FindCandidatesWithEnclavesFirst(Point[] points)
        {
            var envelope = new Envelope();
            foreach (var point in points)
                envelope.ExpandToInclude(point.Coordinate);

            return _areas.Query(envelope).OrderBy(area => area.Geometry.Geometry.Area).ToArray();
        }

        public IEnumerable<int> FindAreas(Point[] points)
        {
            var candidates = FindCandidatesWithEnclavesFirst(points);
            return points
                .Select(point => Array.Find(candidates, candidate => candidate.Contains(point)))
                .OfType<Area>()
                .Select(area => area.Index)
                .Distinct();
        }

        public sealed record Area(int Index, Envelope Envelope, IPreparedGeometry Geometry)
        {
            public bool Contains(Point point) => Envelope.Contains(point.Coordinate) && Geometry.Contains(point);
        }
    }
}
