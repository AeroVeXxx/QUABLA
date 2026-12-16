/** Preserve suffixes such as Fig. 2.1 and Fig. 3a when the base figure is known. */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { readShard } from "./lib/problem-bank.mjs";
import { problemBank, root } from "./lib/files.mjs";

const report = JSON.parse(await readFile(join(root, "outputs/olympiad-bank/missing-figures-after.json"), "utf8"));
const catalog = JSON.parse(await readFile(join(problemBank, "catalog.json"), "utf8"));
const positions = new Map(catalog.rows.map((row, index) => [row[0], index]));
const known = {};
for (const file of ["figure-html.json", "figure-fykos.json", "figure-repairs.json", "figure-aliases.json"]) {
  const entries = JSON.parse(await readFile(join(problemBank, file), "utf8").catch(() => "{}"));
  for (const [id, images] of Object.entries(entries)) known[id] = [...(known[id] ?? []), ...images];
}
const links = {};
let count = 0;
for (const entry of report.missing) {
  if (entry.kind !== "archive") continue;
  const position = positions.get(entry.id);
  if (position === undefined) continue;
  const data = (await readShard(problemBank, Math.floor(position / catalog.size)))[entry.id];
  const pictures = [...(data.figures ?? []), ...(known[entry.id] ?? [])].filter(image => !image[2]);
  for (const reference of entry.missing) {
    if (/^\d+$/u.test(reference)) continue;
    const base = /^\d+/u.exec(reference)?.[0];
    if (!base) continue;
    const candidates = [...new Set(pictures.filter(image => String(image[0]) === base).map(image => image[1]))];
    if (candidates.length !== 1) continue;
    links[entry.id] ??= [];
    links[entry.id].push([reference, candidates[0], 0, "alias"]);
    count++;
  }
}
await writeFile(join(problemBank, "figure-compound.json"), JSON.stringify(links));
console.log(`Linked ${count} compound figure labels to their original image.`);
