import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

const source =
  "https://upload.wikimedia.org/wikipedia/commons/1/11/Scott_Buckley_-_Pathfinder.oga";
const expectedSha1 = "8dae60be4f2ced7f156ea9162fbfa8f6455d1915";
const target = new URL("../public/pathfinder.oga", import.meta.url);

const response = await fetch(source);
if (!response.ok) {
  throw new Error(`Wikimedia Commons answered with ${response.status}`);
}
const music = Buffer.from(await response.arrayBuffer());
const sha1 = createHash("sha1").update(music).digest("hex");
if (sha1 !== expectedSha1) {
  throw new Error(`Unexpected file with SHA-1 ${sha1}`);
}

await mkdir(new URL(".", target), { recursive: true });
await writeFile(target, music);
console.log(`Saved ${target.pathname}`);
