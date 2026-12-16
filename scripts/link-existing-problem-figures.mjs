/** Match original figure labels to the sequential images already in PhysElite and MathNet. */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadCatalog, readShard } from "./lib/problem-bank.mjs";
import { problemBank } from "./lib/files.mjs";

const reference = /(?<![\p{L}\p{N}])(?:рис(?:\.|унок)?|fig(?:ure)?\.?|figura\.?|[图圖図])\s*([0-9０-９]+(?:[.\-–][0-9０-９]+)*(?:[\-–][\p{L}]+\s*[0-9０-９]+)?(?:\s*\([a-z]\)|[a-z])?)/giu;
const normalize = value => value.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
const catalog = await loadCatalog(problemBank);
const manifest = {};
let linked = 0;
let problems = 0;
for (let start = 0; start < catalog.rows.length; start += catalog.size) {
  const records = await readShard(problemBank, start / catalog.size);
  for (const row of catalog.rows.slice(start, start + catalog.size)) {
    const record = records[row[0]];
    if (!/^(?:https:\/\/huggingface\.co\/datasets\/physelite\/PhysElite\/|https:\/\/mathnet\.mit\.edu\/)/iu.test(record?.source ?? "")) continue;
    const pictures = (record.figures ?? []).filter(image => !image[2]);
    if (!pictures.length || (record.sharedPages ?? []).length) continue;
    const prose = (record.text ?? "").replace(/\[[^\]\n]*?(?:рисун(?:ок|ки)|figure)[^\]\n]*?\]/giu, "");
    const ids = [...new Set([...prose.matchAll(reference)].map(match => normalize(match[1])))];
    if (!ids.length || !(pictures.length === 1 || pictures.length === ids.length)) continue;
    const aliases = [];
    for (let index = 0; index < ids.length; index++) {
      const id = ids[index];
      const picture = pictures[pictures.length === 1 ? 0 : index];
      if (String(picture[0]) === id) continue;
      aliases.push([id, picture[1], 0, "alias"]);
      linked++;
    }
    if (aliases.length) { manifest[row[0]] = aliases; problems++; }
  }
}
await writeFile(join(problemBank, "figure-aliases.json"), JSON.stringify(manifest));
console.log(JSON.stringify({ problems, linked }, null, 2));
