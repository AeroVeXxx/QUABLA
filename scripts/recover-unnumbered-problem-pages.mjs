/** Add original PDF page previews where a statement mentions a figure without numbering it. */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFiumLibrary } from "@hyzyla/pdfium";
import sharp from "sharp";
import { problemBank, root } from "./lib/files.mjs";

const report = JSON.parse(await readFile(join(root, "outputs/olympiad-bank/missing-figures-after.json"), "utf8"));
const grouped = new Map();
for (const entry of report.unnumbered) {
  if (entry.kind !== "archive" || !/\.pdf(?:#|$)/iu.test(entry.source)) continue;
  const url = entry.source.split("#")[0];
  if (!grouped.has(url)) grouped.set(url, []);
  grouped.get(url).push(entry);
}
const output = join(problemBank, "figure-unnumbered.json");
const manifest = JSON.parse(await readFile(output, "utf8").catch(() => "{}"));
const imageDir = join(problemBank, "images/recovered");
await mkdir(imageDir, { recursive: true });
const library = await PDFiumLibrary.init();
const failures = [];
let linked = 0;
let rendered = 0;
const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function overlap(text, excerpt) {
  const sample = new Set(normalize(excerpt.slice(0, 450)).split(/\s+/).filter(word => word.length > 4));
  const page = normalize(text);
  let common = 0;
  for (const word of sample) if (page.includes(word)) common++;
  return common / Math.max(1, sample.size);
}
try {
  for (const [url, entries] of grouped) {
    let document;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
      if (!response.ok) throw new Error(`PDF ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > 30_000_000) throw new Error("PDF over 30 MB");
      document = await library.loadDocument(buffer);
      const texts = [];
      for (let index = 0; index < Math.min(25, document.getPageCount()); index++) {
        const page = document.getPage(index);
        try { texts.push(page.getText()); } catch { texts.push(""); }
        page.close();
      }
      const cached = new Map();
      for (const entry of entries) {
        if ((manifest[entry.id] ?? []).some(image => image[0] === "generic")) continue;
        const anchor = /(?:^|[&#])page=(\d+)/iu.exec(entry.source)?.[1];
        const baseline = anchor ? Math.max(0, Math.min(texts.length - 1, Number(anchor) - 1)) : 0;
        const indexes = anchor
          ? [baseline, baseline + 1, baseline - 1].filter(index => index >= 0 && index < texts.length)
          : texts.map((_, index) => index);
        const scores = indexes.map(index => overlap(texts[index], entry.excerpt) - Math.abs(index - baseline) * 0.015);
        const choice = indexes[scores.indexOf(Math.max(...scores))];
        if (scores.length === 0 || scores[scores.indexOf(Math.max(...scores))] < 0.10) {
          failures.push({ id: entry.id, source: entry.source, reason: "No matching page text" });
          continue;
        }
        if (!cached.has(choice)) {
          const filename = createHash("sha256").update(`${url}#page=${choice + 1}`).digest("hex").slice(0, 24) + ".webp";
          const page = document.getPage(choice);
          try {
            const image = await page.render({ scale: 1.8,
              render: ({ data, width, height }) => sharp(data, { raw: { width, height, channels: 4 } })
                .webp({ quality: 76, effort: 3 }).toBuffer() });
            await writeFile(join(imageDir, filename), Buffer.from(image.data));
            rendered++;
          } finally { page.close(); }
          cached.set(choice, `recovered/${filename}`);
        }
        manifest[entry.id] ??= [];
        manifest[entry.id].push(["generic", cached.get(choice), 0, "page"]);
        linked++;
      }
      if (grouped.size > 10 && linked % 25 < entries.length) console.log(`Restored ${linked} unnumbered PDF references`);
    } catch (error) {
      failures.push({ url, reason: String(error.message ?? error) });
    } finally { document?.destroy(); }
  }
} finally {
  library.destroy();
  await writeFile(output, JSON.stringify(manifest));
  await writeFile(join(root, "outputs/olympiad-bank/figure-unnumbered-log.json"), JSON.stringify({ linked, rendered, failures }, null, 2));
}
console.log(JSON.stringify({ linked, rendered, failures: failures.length }, null, 2));
