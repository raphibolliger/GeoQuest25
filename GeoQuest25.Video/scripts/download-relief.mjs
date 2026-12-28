import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const reliefPath = join(import.meta.dirname, "../public/relief.jpg");
const request = new URL("https://wms.geo.admin.ch/");
request.search = new URLSearchParams({
  SERVICE: "WMS",
  VERSION: "1.3.0",
  REQUEST: "GetMap",
  LAYERS: "ch.swisstopo.swissalti3d-reliefschattierung",
  STYLES: "",
  CRS: "EPSG:2056",
  BBOX: "2410000,1065000,2842000,1308000",
  WIDTH: "7680",
  HEIGHT: "4320",
  FORMAT: "image/jpeg",
}).toString();

const response = await fetch(request);
if (response.headers.get("content-type") !== "image/jpeg") {
  throw new Error(`swisstopo returned no relief: ${await response.text()}`);
}
await mkdir(dirname(reliefPath), { recursive: true });
await writeFile(reliefPath, Buffer.from(await response.arrayBuffer()));
console.log(`Relief saved to ${reliefPath}`);
