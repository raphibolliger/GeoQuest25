using System.Diagnostics;
using System.Reflection;
using System.Text;
using GeoQuest25.Processing;
using GeoQuest25.Processing.Activities;
using GeoQuest25.Processing.Video;
using Microsoft.Extensions.Configuration;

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

// read done activities gpx files
var doneActivitiesFolder = await ResolveGpxFolderAsync("/Apps/HealthFitExporter");
var doneActivitiesFilePaths = GpxFilesReader.GetGpxFilePaths(doneActivitiesFolder.Path);
var doneGpxFiles = GpxFilesReader.ReadRecordedActivities(doneActivitiesFilePaths);
if (doneActivitiesFolder.IsTemporary)
    Directory.Delete(doneActivitiesFolder.Path, true);
Console.WriteLine($"Number of gpx files from already done activities: {doneGpxFiles.Length}, skipped without coordinates: {doneActivitiesFilePaths.Length - doneGpxFiles.Length} ({stopwatch.Elapsed.TotalSeconds:F1}s)");

var areaFinder = new AreaFinder(municipalities);
var routes = ActivityRoute.BuildAll(doneGpxFiles, areaFinder);
var history = new VisitHistory(municipalities, routes);
Console.WriteLine($"Matching done ({stopwatch.Elapsed.TotalSeconds:F1}s)");

if (args is ["long-video-data"])
{
    var longVideoDataPath = Path.Combine(repositoryRoot, "GeoQuest25.Video/public/long-journey.json");
    LongVideoDataExporter.Export(municipalities, routes, history, longVideoDataPath);
    Console.WriteLine($"Data of the long video written to {longVideoDataPath} ({stopwatch.Elapsed.TotalSeconds:F1}s)");
    return;
}

if (args is ["video-data"])
{
    var videoDataPath = Path.Combine(repositoryRoot, "GeoQuest25.Video/public/journey.json");
    VideoDataExporter.Export(municipalities, routes, history, videoDataPath);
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

var plannedMunicipalityNames = plannedGpxFiles.SelectMany(plannedGpxFile => areaFinder.FindAreas(plannedGpxFile.Points)).Distinct().Select(area => municipalities[area].Name);

// delete old generated assets; they are not checked in, so after a fresh checkout (CI) the folder is empty
var assetsPath = Path.Combine(frontendPaht, "src/assets");
foreach (var geojsonAssetFile in Directory.GetFiles(assetsPath, "*.geojson"))
    File.Delete(geojsonAssetFile);
foreach (var pmtilesAssetFile in Directory.GetFiles(assetsPath, "*.pmtiles"))
    File.Delete(pmtilesAssetFile);
foreach (var dispatchTokenFile in Directory.GetFiles(assetsPath, "dispatch-*.json"))
    File.Delete(dispatchTokenFile);

var municipalityFiles = MapDataExporter.ExportMunicipalities(municipalities, history, assetsPath);

// the planned routes as plain geojson and all done-activity tracks as vector tiles (pmtiles).
// both filenames end with the sha256 hash of the routes secret: the frontend only knows the
// "planned-<guid>" and "tracks-<guid>" prefixes and appends the hash it derives from the
// ?routes=<secret> query param — without the secret the file urls cannot be constructed
var routesSecret = RequiredConfig("Gpx:RoutesSecret");
var routesSecretHash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes(routesSecret))).ToLowerInvariant();
WorkflowLog.Mask(routesSecretHash);
WorkflowLog.Mask(DispatchTokenExporter.FileNameHashFor(routesSecret));
var plannedRoutesFilePrefix = $"planned-{Guid.NewGuid()}";
TrackExporter.ExportPlannedRoutes(plannedGpxFiles, plannedMunicipalityNames, Path.Combine(assetsPath, $"{plannedRoutesFilePrefix}-{routesSecretHash}.geojson"));
Console.WriteLine($"Planned routes written. ({stopwatch.Elapsed.TotalSeconds:F1}s)");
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

// for the routes only the guid prefixes are written, the frontend appends the secret hash itself
MapDataExporter.WriteTypeScript(
    Path.Combine(frontendPaht, "src/app/map-data.ts"),
    new { municipalityFiles.Visited, municipalityFiles.Todo, PlannedRoutesFilePrefix = plannedRoutesFilePrefix, TracksFilePrefix = newTracksFilePrefix },
    MapDataExporter.Summarize(municipalities, routes, history));

Console.WriteLine($"Finished ({stopwatch.Elapsed.TotalSeconds:F1}s)");

return;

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

// a gpx source folder: either the locally synced dropbox folder (kept) or a
// temp directory downloaded via the dropbox api (deleted after reading)
internal sealed record GpxFolder(string Path, bool IsTemporary);
