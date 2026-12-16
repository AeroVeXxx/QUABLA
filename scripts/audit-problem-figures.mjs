/** Find numbered figure references in statements without matching local diagrams. */
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadCatalog, readShard } from "./lib/problem-bank.mjs";
import { openBank, problemBank, root } from "./lib/files.mjs";

const marker = /(?<![\p{L}\p{N}])(?:рис(?:\.|унок|унки|унка|унку|унке|унках|унками)?|фиг(?:\.|ура)?|fig(?:\.|ure)?|figura|figure|abb\.|bild|rys(?:\.|unek)?|obr(?:\.|ázek)?|图|圖|図|図版)\s*[:№#.]?\s*([\d０-９]+(?:[.\-–][\d０-９]+)*(?:[\-–][\p{L}]+\s*[\d０-９]+)?(?:\s*\([a-z]\)|[a-z])?)/giu;
const unused = /(?:без|without|not shown|нет|не показан|отсутствует)\s+(?:на\s+)?(?:рис|fig|figure)/iu;
const named = /(?<![\p{L}\p{N}])(?:рис(?:\.|унок|унки|унка|унку|унке)?|фиг(?:\.|ура)?|fig(?:\.|ure)?|figura|figure|abb\.|bild|rys(?:\.|unek)?|obr(?:\.|ázek)?|图|圖|図)(?![\p{L}])/giu;
const { values } = parseArgs({ options: { output: { type: "string" } } });
const report = { version: 1, checked: 0, numbered: 0, repaired: 0, missing: [], unnumbered: [], counters: {} };
const normalizeId = value => String(value).normalize("NFKC").toLowerCase().replace(/\s+/g, "");
const repairs = {};
for (const file of ["figure-html.json", "figure-fykos.json", "figure-ipho.json", "figure-belpho-pdf.json", "figure-repairs.json", "figure-aliases.json", "figure-compound.json", "figure-unnumbered.json"]) {
  const batch = JSON.parse(await readFile(join(problemBank, file), "utf8").catch(() => "{}"));
  for (const [id, images] of Object.entries(batch)) repairs[id] = [...(repairs[id] ?? []), ...images];
}

for (const [kind, directory] of [["archive", problemBank], ["open", openBank]]) {
  const catalog = await loadCatalog(directory);
  const pages = kind === "archive"
    ? JSON.parse(await readFile(join(directory, "original-pages.json"), "utf8")) : {};
  for (let start = 0; start < catalog.rows.length; start += catalog.size) {
    const shard = await readShard(directory, start / catalog.size);
    for (const row of catalog.rows.slice(start, start + catalog.size)) {
      const id = row[0];
      const record = shard[id] ?? {};
      report.checked++;
      const statement = record.text ?? "";
      if (!statement) continue;
      const references = new Set([...statement.matchAll(marker)].map(match => normalizeId(match[1])));
      const figures = [...(record.figures ?? []), ...(record.sharedPages ?? []), ...(repairs[id] ?? [])];
      report.repaired += (repairs[id] ?? []).length;
      const missing = [...references].filter(number => !figures.some(figure => normalizeId(figure[0]) === number && !figure[2]));
      if (references.size) report.numbered++;
      let host = "";
      try { host = new URL(record.figureSource || record.source || "").hostname; } catch { /* Local PDF */ }
      if (missing.length) {
        const entry = { kind, id, title: row[10], missing, present: figures.map(figure => figure[0]), source: record.source || "", figureSource: record.figureSource || "", host, pageImages: pages[id]?.length ?? 0,
          excerpt: statement.slice(0, 650) };
        report.missing.push(entry);
        report.counters[host || "(no host)"] = (report.counters[host || "(no host)"] ?? 0) + 1;
      } else if (!references.size && named.test(statement) && !figures.length && !unused.test(statement)) {
        report.unnumbered.push({ kind, id, title: row[10], source: record.source || "", host, excerpt: statement.slice(0, 500) });
      }
      named.lastIndex = 0;
    }
  }
}

report.missing.sort((a, b) => a.host.localeCompare(b.host) || a.id.localeCompare(b.id));
report.unnumbered.sort((a, b) => a.host.localeCompare(b.host) || a.id.localeCompare(b.id));
const summary = { checked: report.checked, numbered: report.numbered, missing: report.missing.length,
  repairedLinks: report.repaired,
  missingReferences: report.missing.reduce((sum, entry) => sum + entry.missing.length, 0),
  withPageImages: report.missing.filter(entry => entry.pageImages).length,
  unnumbered: report.unnumbered.length, sources: Object.entries(report.counters).sort((a, b) => b[1] - a[1]).slice(0, 30) };
report.summary = summary;
if (values.output) await writeFile(resolve(values.output), JSON.stringify(report, null, 2));
console.log(JSON.stringify(summary, null, 2));
