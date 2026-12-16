/** Recover IPhO diagrams from the year-by-year original English paper collection. */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFiumLibrary } from "@hyzyla/pdfium";
import sharp from "sharp";
import { problemBank, root } from "./lib/files.mjs";

const report = JSON.parse(await readFile(join(root, "outputs/olympiad-bank/missing-figures-after.json"), "utf8"));
const catalog = JSON.parse(await readFile(join(problemBank, "catalog.json"), "utf8"));
const positions = new Map(catalog.rows.map((row, index) => [row[0], index]));
const groups = new Map();
for (const entry of report.missing) {
  if (entry.kind !== "archive" || entry.host !== "ipho-unofficial.org") continue;
  const year = catalog.rows[positions.get(entry.id)]?.[6];
  if (!year) continue;
  if (!groups.has(year)) groups.set(year, []);
  groups.get(year).push(entry);
}
const directory = join(problemBank, "images/recovered");
const output = join(problemBank, "figure-ipho.json");
const manifest = JSON.parse(await readFile(output, "utf8").catch(() => "{}"));
await mkdir(directory, { recursive: true });
const library = await PDFiumLibrary.init();
const failures = [];
let linked = 0;
let rendered = 0;
const normalized = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const keywords = value => new Set(normalized(value.slice(0, 500)).split(/\s+/).filter(word => word.length > 4));
function overlap(text, words) {
  let score = 0;
  for (const word of words) if (text.includes(word)) score++;
  return score / Math.max(1, words.size);
}
function caption(text, number) {
  const pattern = new RegExp(`(?:fig(?:ure)?|рис(?:унок)?|obr)\\s*\\.?\\s*${number}(?!\\d)`, "iu");
  return text.split(/\r?\n/).some(line => line.length < 130 &&
    /^\s*(?:fig(?:ure)?|рис(?:унок)?|obr)\b/iu.test(line) && pattern.test(line));
}
try {
  for (const [year, entries] of groups) {
    const url = `https://eulersolve.org/ipho/pdf/IPhO-${year}-en.pdf`;
    let paper;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw new Error(`PDF ${response.status}`);
      paper = await library.loadDocument(Buffer.from(await response.arrayBuffer()));
      const pages = [];
      for (let index = 0; index < paper.getPageCount(); index++) {
        const page = paper.getPage(index);
        pages.push(page.getText());
        page.close();
      }
      const images = new Map();
      for (const entry of entries) {
        const words = keywords(entry.excerpt);
        const scores = pages.map(text => overlap(normalized(text), words));
        const best = scores.indexOf(Math.max(...scores));
        if (scores[best] < 0.13) throw new Error(`No matching text for ${entry.id} (${scores[best].toFixed(2)})`);
        for (const number of entry.missing) {
          if ((manifest[entry.id] ?? []).some(image => String(image[0]) === String(number))) continue;
          const near = Array.from({ length: Math.min(pages.length, best + 3) - Math.max(0, best - 1) },
            (_, offset) => Math.max(0, best - 1) + offset);
          const captionPage = near.find(index => caption(pages[index], number));
          const pageIndex = captionPage ?? best;
          if (!images.has(pageIndex)) {
            const filename = createHash("sha256").update(`${url}#page=${pageIndex + 1}`).digest("hex").slice(0, 24) + ".webp";
            const path = join(directory, filename);
            const page = paper.getPage(pageIndex);
            try {
              const image = await page.render({ scale: 2,
                render: ({ data, width, height }) => sharp(data, { raw: { width, height, channels: 4 } })
                  .webp({ quality: 80, effort: 3 }).toBuffer() });
              await writeFile(path, Buffer.from(image.data));
              rendered++;
            } finally { page.close(); }
            images.set(pageIndex, `recovered/${filename}`);
          }
          manifest[entry.id] ??= [];
          manifest[entry.id].push([number, images.get(pageIndex), 0, "page"]);
          linked++;
        }
      }
      console.log(`${year}: ${entries.length} problems`);
    } catch (error) {
      failures.push({ year, error: String(error.message ?? error) });
      console.warn(`${year}: ${error.message ?? error}`);
    } finally { paper?.destroy(); }
  }
} finally {
  library.destroy();
  await writeFile(output, JSON.stringify(manifest));
  await writeFile(join(root, "outputs/olympiad-bank/figure-ipho-log.json"), JSON.stringify({ linked, rendered, failures }, null, 2));
}
console.log(JSON.stringify({ linked, rendered, failures: failures.length }, null, 2));
