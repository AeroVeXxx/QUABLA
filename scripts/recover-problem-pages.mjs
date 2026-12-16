/** Recover viewable original PDF pages for missing, numbered statement figures. */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { PDFiumLibrary } from "@hyzyla/pdfium";
import sharp from "sharp";
import { problemBank, root } from "./lib/files.mjs";

const { values } = parseArgs({ options: {
  limit: { type: "string" }, output: { type: "string" }, refresh: { type: "boolean" }, source: { type: "string" },
} });
const audit = JSON.parse(await readFile(join(root, "outputs/olympiad-bank/missing-figures-audit.json"), "utf8"));
const destination = resolve(values.output ?? join(problemBank, "images/recovered"));
const manifestPath = join(problemBank, "figure-repairs.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8").catch(() => "{}"));
const groups = new Map();
for (const entry of audit.missing) {
  if (entry.kind !== "archive" || !/\.pdf(?:#|$)/iu.test(entry.source)) continue;
  const url = entry.source.split("#")[0];
  if (!groups.has(url)) groups.set(url, []);
  groups.get(url).push(entry);
}
const cap = values.limit ? Number(values.limit) : groups.size;
if (!Number.isSafeInteger(cap) || cap < 1) throw new Error("--limit must be a positive integer");
await mkdir(destination, { recursive: true });
const library = await PDFiumLibrary.init();
const outcomes = { documents: 0, entries: 0, images: 0, bytes: 0, errors: [] };
const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const words = value => new Set(normalize(value).split(/\s+/).filter(word => word.length > 3));
function scorePage(pageText, entry, number, baseline, index) {
  const text = normalize(pageText);
  const sample = words(entry.excerpt.slice(0, 360));
  let overlap = 0;
  for (const word of sample) if (text.includes(word)) overlap++;
  const name = /(?:fig(?:ure)?|figura|рис(?:унок)?|obr(?:azek)?|rys(?:unek)?|abb|bild)\s*\.?\s*/iu;
  const reference = new RegExp(name.source + number + "(?!\\d)", "iu");
  const caption = pageText.split(/\r?\n/).some(line => line.length < 100 &&
    new RegExp("^\\s*" + name.source, "iu").test(line) && reference.test(line));
  return overlap / Math.max(sample.size, 1) * 10 + Number(reference.test(pageText)) * 2
    + Number(caption) * 14
    - Math.abs(index - baseline) * 1.5;
}
async function readPdf(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { "User-Agent": "QUABLA illustration audit/1.0" } });
    if (response.ok && /pdf|octet-stream/iu.test(response.headers.get("content-type") ?? "")) {
      const size = Number(response.headers.get("content-length") ?? 0);
      if (size > 30_000_000) throw new Error(`PDF is too large (${size} bytes)`);
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length <= 30_000_000 && bytes.subarray(0, 4).toString() === "%PDF") return bytes;
    }
    if (attempt) throw new Error(`Original PDF unavailable: ${response.status}`);
  }
}
function choosePage(document, entry, number) {
  const anchor = /(?:^|[&#])page=(\d+)/iu.exec(entry.source)?.[1];
  const baseline = anchor ? Math.max(0, Math.min(document.getPageCount() - 1, Number(anchor) - 1)) : 0;
  const range = anchor
    ? Array.from({ length: Math.min(document.getPageCount(), baseline + 3) - Math.max(0, baseline - 1) },
      (_, offset) => Math.max(0, baseline - 1) + offset)
    : Array.from({ length: Math.min(18, document.getPageCount()) }, (_, index) => index);
  let best = baseline;
  let bestScore = -Infinity;
  for (const index of range) {
    const page = document.getPage(index);
    const score = scorePage(page.getText(), entry, number, baseline, index);
    page.close();
    if (score > bestScore) { bestScore = score; best = index; }
  }
  return best;
}

let processed = 0;
try {
  for (const [url, entries] of groups) {
    if (values.source && !url.includes(values.source)) continue;
    if (processed++ >= cap) break;
    const pending = entries.filter(entry => entry.missing.some(number =>
      values.refresh || !(manifest[entry.id] ?? []).some(image => image[0] === number)));
    if (!pending.length) continue;
    let document;
    try {
      document = await library.loadDocument(await readPdf(url));
      const rendered = new Map();
      for (const entry of pending) {
        for (const number of entry.missing) {
          if (!values.refresh && (manifest[entry.id] ?? []).some(image => image[0] === number)) continue;
          const pageIndex = choosePage(document, entry, number);
          if (!rendered.has(pageIndex)) {
            const key = createHash("sha256").update(url + "#page=" + (pageIndex + 1)).digest("hex").slice(0, 24);
            const filename = key + ".webp";
            const path = join(destination, filename);
            let bytes = await readFile(path).catch(() => null);
            if (!bytes) {
              const page = document.getPage(pageIndex);
              try {
                const image = await page.render({ scale: 2,
                  render: ({ data, width, height }) => sharp(data, { raw: { width, height, channels: 4 } })
                    .webp({ quality: 80, effort: 3 }).toBuffer() });
                bytes = Buffer.from(image.data);
                await writeFile(path, bytes);
                outcomes.images++;
                outcomes.bytes += bytes.length;
              } finally { page.close(); }
            }
            rendered.set(pageIndex, `recovered/${filename}`);
          }
          manifest[entry.id] ??= [];
          if (values.refresh) manifest[entry.id] = manifest[entry.id].filter(image => image[0] !== number);
          manifest[entry.id].push([number, rendered.get(pageIndex), 0, "page"]);
          outcomes.entries++;
        }
      }
      outcomes.documents++;
      if (outcomes.documents % 10 === 0) {
        await writeFile(manifestPath, JSON.stringify(manifest));
        console.log(`Recovered ${outcomes.documents} PDFs, ${outcomes.entries} figure links, ${Math.round(outcomes.bytes / 1e6)} MB`);
      }
    } catch (error) {
      outcomes.errors.push({ url, error: String(error.message ?? error) });
      console.warn(`Skip ${url}: ${error.message ?? error}`);
    } finally { document?.destroy(); }
  }
} finally {
  library.destroy();
  await writeFile(manifestPath, JSON.stringify(manifest));
  await writeFile(join(root, "outputs/olympiad-bank/figure-recovery-log.json"), JSON.stringify(outcomes, null, 2));
}
console.log(JSON.stringify({ ...outcomes, errors: outcomes.errors.length }, null, 2));
