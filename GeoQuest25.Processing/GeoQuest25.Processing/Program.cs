using System.Diagnostics;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using GeoQuest25.Processing;
using GeoQuest25.Processing.Video;
using Microsoft.Extensions.Configuration;
using NetTopologySuite.Features;
using NetTopologySuite.Geometries;
using NetTopologySuite.Geometries.Prepared;
using NetTopologySuite.Index.Strtree;
using NetTopologySuite.IO;

// locally the dropbox credentials come from user secrets (dotnet user-secrets set "Dropbox:AppKey" "..."),
// in the GitHub Action they come from environment variables (Dropbox__AppKey etc.)
var configuration = new ConfigurationBuilder()
    .AddUserSecrets(Assembly.GetExecutingAssembly(), optional: true)
    .AddEnvironmentVariables()
    .Build();

string RequiredConfig(string key) =>
    configuration[key] ?? throw new ApplicationException(
        $"Missing configuration value \"{key}\". Set it locally via `dotnet user-secrets set \"{key}\" \"...\"` or as environment variable `{key.Replace(":", "__")}`.");

// the dropbox folders are synced to disk on the dev machine — use them directly there;
// only the CI runner (no synced folder) downloads via the dropbox api, so the
// credentials are only required when a download actually happens
const string localDropboxRoot = "/Users/raphi/Library/CloudStorage/Dropbox-YARXGmbH/Raphael Bolliger";
DropboxDownloader? dropboxDownloader = null;

async Task<GpxFolder> ResolveGpxFolderAsync(string dropboxPath)
{
    var localPath = Path.Combine(localDropboxRoot, dropboxPath.TrimStart('/'));
    if (Directory.Exists(localPath))
    {
        Console.WriteLine($"Using locally synced dropbox folder \"{localPath}\"");
        return new GpxFolder(localPath, IsTemporary: false);
    }

    dropboxDownloader ??= new DropboxDownloader(
        RequiredConfig("Dropbox:AppKey"),
        RequiredConfig("Dropbox:AppSecret"),
        RequiredConfig("Dropbox:RefreshToken"));
    return new GpxFolder(await dropboxDownloader.DownloadFolderAsync(dropboxPath, ".gpx"), IsTemporary: true);
}

// locate the repo layout early: the frontend path is needed for the generated assets at the
// end, its parent (the repo root) anchors the checked-in shape file
var frontendPaht = SearchFrontendPath();
if (frontendPaht is null)
    throw new ApplicationException("Frontend assets path is null. Updating geojson files not possible.");
var repositoryRoot = Directory.GetParent(frontendPaht)!.FullName;

var stopwatch = Stopwatch.StartNew();
var shapeFileReader = new ShapeFileReader();

// read shape file and extract all swiss municipalities
var shapeFilePath = Path.Combine(repositoryRoot, "GeoQuest25.Processing/shapefiles/swissBOUNDARIES3D_1_5_TLM_HOHEITSGEBIET.shp");
var municipalities = shapeFileReader.ReadShapeFile(shapeFilePath);
Console.WriteLine($"Number of municipalities: {municipalities.Length} ({stopwatch.Elapsed.TotalSeconds:F1}s)");

// read done activities gpx files, sorted oldest first so the first match per municipality is the earliest visit
var doneActivitiesFolder = await ResolveGpxFolderAsync("/Apps/HealthFitExporter");
var doneActivitiesFilePaths = GpxFilesReader.GetGpxFilePaths(doneActivitiesFolder.Path);
var doneGpxFiles = GpxFilesReader.ReadRecordedActivities(doneActivitiesFilePaths).OrderBy(f => f.Date).ToArray();
if (doneActivitiesFolder.IsTemporary)
    Directory.Delete(doneActivitiesFolder.Path, true);
Console.WriteLine($"Number of gpx files from already done activities: {doneGpxFiles.Length}, skipped without coordinates: {doneActivitiesFilePaths.Length - doneGpxFiles.Length} ({stopwatch.Elapsed.TotalSeconds:F1}s)");

if (args is ["video-data"])
{
    var videoDataPath = Path.Combine(repositoryRoot, "GeoQuest25.Video/public/journey.json");
    VideoDataExporter.Export(municipalities, doneGpxFiles, videoDataPath);
    Console.WriteLine($"Video data written to {videoDataPath} ({stopwatch.Elapsed.TotalSeconds:F1}s)");
    return;
}

// read planned activities gpx files
var plannedActivitiesFolder = await ResolveGpxFolderAsync("/01 Privat/10 Projekte/06_GeoQuest/03 GpxTours");
var plannedActivitiesFilePaths = GpxFilesReader.GetGpxFilePaths(plannedActivitiesFolder.Path);
var plannedGpxFiles = GpxFilesReader.ReadGpxFiles(plannedActivitiesFilePaths);
if (plannedActivitiesFolder.IsTemporary)
    Directory.Delete(plannedActivitiesFolder.Path, true);
dropboxDownloader?.Dispose();
Console.WriteLine($"Number of gpx files from planned activities: {plannedGpxFiles.Length} ({stopwatch.Elapsed.TotalSeconds:F1}s)");

// prepare the municipality geometries: a prepared geometry answers point-in-polygon
// queries via an internal index instead of rebuilding the topology graph per call
var entries = new MunicipalityEntry[municipalities.Length];
Parallel.For(0, municipalities.Length, i =>
{
    var geometry = municipalities[i].Feature.Geometry;
    var prepared = PreparedGeometryFactory.Prepare(geometry);
    // the point-in-area index inside the prepared geometry is built lazily on first
    // use; trigger it here while the instance is still confined to a single thread
    prepared.Contains(geometry.Factory.CreatePoint(geometry.Coordinate));
    entries[i] = new MunicipalityEntry(municipalities[i], geometry.EnvelopeInternal, prepared);
});

// spatial index so each gpx point only gets tested against the few municipalities
// whose bounding box contains it, instead of every municipality against every point
var municipalityIndex = new STRtree<MunicipalityEntry>();
foreach (var entry in entries)
    municipalityIndex.Insert(entry.Envelope, entry);
municipalityIndex.Build();
Console.WriteLine($"Spatial index built ({stopwatch.Elapsed.TotalSeconds:F1}s)");

// done activities: files are sorted by date, so a municipality that already has a
// FirstVisit can be skipped for all later files; the spatial index is queried once
// per file (with the whole track's envelope), per point only cheap envelope checks
// against the remaining candidates are needed
foreach (var gpxFile in doneGpxFiles)
{
    var candidates = UnvisitedCandidates(municipalityIndex, gpxFile);
    if (candidates.Length == 0) continue;

    Parallel.ForEach(gpxFile.Points, point =>
    {
        foreach (var candidate in candidates)
        {
            if (candidate.Municipality.FirstVisit is not null) continue;
            if (!candidate.Envelope.Contains(point.Coordinate)) continue;
            if (!candidate.Prepared.Contains(point)) continue;
            lock (candidate)
            {
                candidate.Municipality.FirstVisit ??= gpxFile.Date;
            }
        }
    });
}

// planned activities: only municipalities that are still todo are of interest
foreach (var gpxFile in plannedGpxFiles)
{
    var candidates = UnvisitedCandidates(municipalityIndex, gpxFile);

    Parallel.ForEach(gpxFile.Points, point =>
    {
        foreach (var candidate in candidates)
        {
            if (candidate.Municipality.IsPlanned) continue;
            if (!candidate.Envelope.Contains(point.Coordinate)) continue;
            if (candidate.Prepared.Contains(point))
                candidate.Municipality.IsPlanned = true;
        }
    });
}

Console.WriteLine($"Matching done ({stopwatch.Elapsed.TotalSeconds:F1}s)");

var visited = new List<Municipality>();
var todo = new List<Municipality>();
foreach (var municipality in municipalities)
{
    if (municipality.FirstVisit is not null)
        visited.Add(municipality);
    else
        todo.Add(municipality);

    var icon = municipality.FirstVisit is not null ? "✅" : "❌";
    var output = $"{icon}  {municipality.Name}";
    if (municipality.IsPlanned) output += " -> 🗓️";
    Console.WriteLine(output);
}

// SPECIAL CASE: there are two areas (tracked as municipalities) which are not realy municipalities, this areas are owned by two municipalities if one of
// them is visited, the area is considered as visited too
foreach (var (territory, owners) in SharedTerritories.Owners)
{
    if (!visited.Any(m => owners.Contains(m.Name))) continue;

    var sharedTerritory = municipalities.Single(m => m.Name == territory);
    if (todo.Remove(sharedTerritory))
        visited.Add(sharedTerritory);
}

// delete old generated assets; they are not checked in, so after a fresh checkout (CI) the folder is empty
var assetsPath = Path.Combine(frontendPaht, "src/assets");
foreach (var geojsonAssetFile in Directory.GetFiles(assetsPath, "*.geojson"))
    File.Delete(geojsonAssetFile);
foreach (var pmtilesAssetFile in Directory.GetFiles(assetsPath, "*.pmtiles"))
    File.Delete(pmtilesAssetFile);
foreach (var dispatchTokenFile in Directory.GetFiles(assetsPath, "dispatch-*.json"))
    File.Delete(dispatchTokenFile);

var newVisitedFileName = $"visited-{Guid.NewGuid()}.geojson";
var newVisitedFileBytes = await GenerateGeoJson(visited.ToArray(), $"{assetsPath}/{newVisitedFileName}");

var newTodoFileName = $"todo-{Guid.NewGuid()}.geojson";
var newTodoFileBytes = await GenerateGeoJson(todo.ToArray(), $"{assetsPath}/{newTodoFileName}");

// the planned routes as plain geojson: only a handful, and not sensitive (they are not
// places the author actually goes), so unlike the tracks they are not secret-gated
var newPlannedRoutesFileName = $"planned-{Guid.NewGuid()}.geojson";
TrackExporter.ExportGeoJson(plannedGpxFiles, Path.Combine(assetsPath, newPlannedRoutesFileName));
Console.WriteLine($"GeoJSON wurde nach {Path.Combine(assetsPath, newPlannedRoutesFileName)} geschrieben.");

// all done-activity tracks as vector tiles (pmtiles), rendered as lines by the frontend.
// the filename ends with the sha256 hash of the routes secret: the frontend only knows the
// "tracks-<guid>" prefix and appends the hash it derives from the ?routes=<secret> query
// param — without the secret the file url cannot be constructed
var routesSecret = RequiredConfig("Gpx:RoutesSecret");
var routesSecretHash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes(routesSecret))).ToLowerInvariant();
WorkflowLog.Mask(routesSecretHash);
WorkflowLog.Mask(DispatchTokenExporter.FileNameHashFor(routesSecret));
var newTracksFilePrefix = $"tracks-{Guid.NewGuid()}";
var newTracksFileName = $"{newTracksFilePrefix}-{routesSecretHash}.pmtiles";
TrackExporter.ExportPmTiles(doneGpxFiles, Path.Combine(assetsPath, newTracksFileName));
Console.WriteLine($"PMTiles written. ({stopwatch.Elapsed.TotalSeconds:F1}s)");

var dispatchToken = configuration["GitHub:DispatchToken"]?.Trim();
if (string.IsNullOrEmpty(dispatchToken))
{
    Console.WriteLine("No GitHub:DispatchToken configured, the app cannot start the workflow.");
}
else
{
    DispatchTokenExporter.ExportEncrypted(dispatchToken, routesSecret, assetsPath);
    Console.WriteLine("Encrypted dispatch token written.");
}

// replace asset references in app.component.ts, whatever guid they currently point to;
// for the tracks only the guid prefix is written, the frontend appends the secret hash itself
var appComponentPath = Path.Combine(frontendPaht, "src/app/app.component.ts");

var appComponentContent = await File.ReadAllTextAsync(appComponentPath);
var newAppComponentContent = Regex.Replace(appComponentContent, @"visited-[0-9a-fA-F\-]+\.geojson', \d+", $"{newVisitedFileName}', {newVisitedFileBytes}");
newAppComponentContent = Regex.Replace(newAppComponentContent, @"todo-[0-9a-fA-F\-]+\.geojson', \d+", $"{newTodoFileName}', {newTodoFileBytes}");
newAppComponentContent = Regex.Replace(newAppComponentContent, @"planned-[0-9a-fA-F\-]+\.geojson", newPlannedRoutesFileName);
newAppComponentContent = Regex.Replace(newAppComponentContent, @"tracks-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}", newTracksFilePrefix);

await File.WriteAllTextAsync(appComponentPath, newAppComponentContent);

Console.WriteLine($"Finished ({stopwatch.Elapsed.TotalSeconds:F1}s)");

return;

// the municipalities whose bounding box intersects the track's bounding box and
// which have not been visited yet — the only ones worth testing per point
static MunicipalityEntry[] UnvisitedCandidates(STRtree<MunicipalityEntry> index, GpxFile gpxFile)
{
    var trackEnvelope = new Envelope();
    foreach (var point in gpxFile.Points)
        trackEnvelope.ExpandToInclude(point.Coordinate);

    return index.Query(trackEnvelope).Where(c => c.Municipality.FirstVisit is null).ToArray();
}

static async Task<long> GenerateGeoJson(Municipality[] municipalities, string outputPath)
{
    // FeatureCollection für GeoJSON erstellen
    var featureCollection = new FeatureCollection();
    foreach (var gemeinde in municipalities)
    {
        var feature = new Feature
        {
            Geometry = gemeinde.Feature.Geometry,
            Attributes = new AttributesTable()
        };
        feature.Attributes.Add("name", gemeinde.Name);
        if (gemeinde.FirstVisit is not null)
            feature.Attributes.Add("firstVisit", gemeinde.FirstVisit);
        if (gemeinde.IsPlanned)
            feature.Attributes.Add("planned", true);
        featureCollection.Add(feature);
    }

    // GeoJSON serialisieren
    var geoJsonWriter = new GeoJsonWriter();
    var geoJsonString = geoJsonWriter.Write(featureCollection);

    // In Datei schreiben
    await File.WriteAllTextAsync(outputPath, geoJsonString);
    Console.WriteLine($"GeoJSON wurde nach {outputPath} geschrieben.");
    return new FileInfo(outputPath).Length;
}

string? SearchFrontendPath()
{
    var currentDirectory = Directory.GetCurrentDirectory();
    while (currentDirectory is not null)
    {
        var direcotryInfo = new DirectoryInfo(currentDirectory);
        var directories = direcotryInfo.GetDirectories();
        if (directories.Any(d => d.Name == "GeoQuest25.Frontend"))
        {
            var path = Path.Combine(currentDirectory, "GeoQuest25.Frontend");
            return Directory.Exists(path) ? path : null;
        }

        currentDirectory = Directory.GetParent(currentDirectory)?.FullName;
    }
    return currentDirectory;
}

internal sealed record MunicipalityEntry(Municipality Municipality, Envelope Envelope, IPreparedGeometry Prepared);

// a gpx source folder: either the locally synced dropbox folder (kept) or a
// temp directory downloaded via the dropbox api (deleted after reading)
internal sealed record GpxFolder(string Path, bool IsTemporary);
