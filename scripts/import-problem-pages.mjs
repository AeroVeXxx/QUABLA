/** Render original pages for linked problems from a local PDF collection. */
import { mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { problemBank, readJson, runCli, sha256, statIfPresent, withLock, writeAtomic } from "./lib/files.mjs";
import { pagePng, withPdf, withPdfium } from "./lib/pdf.mjs";
import { loadCatalog, readShard } from "./lib/problem-bank.mjs";

const safeId = /^[a-f0-9]{18}$/;
const pageNumber = /(?:^|&)page=(\d+)(?:&|$)/;

async function sources(bank, { rows, size }) {
  const documents = new Map();
  for (let start = 0; start < rows.length; start += size) {
    const linked = rows.slice(start, start + size).filter(row => !(row[11] & 1) && safeId.test(row[0]));
    if (!linked.length) continue;
    const records = await readShard(bank, start / size);
    for (const [id] of linked) {
      const source = records[id]?.source?.trim();
      const url = source && URL.parse(source);
      if (!url?.hostname || url.protocol !== "https:") continue;
      const [address, fragment = ""] = source.split("#", 2);
      const match = pageNumber.exec(fragment);
      if (!documents.has(address)) documents.set(address, []);
      documents.get(address).push({ id, page: match ? Number(match[1]) : null });
    }
  }
  return documents;
}

function availablePages(count, page) {
  if (page === null && count <= 8) return Array.from({ length: count }, (_, index) => index + 1);
  return page >= 1 && page <= count ? [page] : [];
}

async function indexPages(bank, input) {
  const catalog = await loadCatalog(bank);
  const documents = await sources(bank, catalog);
  const indexPath = join(bank, "original-pages.json");
  const existing = (await statIfPresent(indexPath)) ? await readJson(indexPath) : {};
  const manifest = Object.create(null);
  let indexed = 0;
  let failed = 0;
  await withPdfium(async library => {
    for (const [url, records] of documents) {
      const hash = sha256(url);
      const digest = hash.slice(0, 24);
      const path = join(input, hash + ".pdf");
      // Retain previously indexed previews for the same source when importing a partial collection.
      for (const { id } of records) {
        if (Array.isArray(existing[id]) && existing[id].length
          && existing[id].every(([number, location]) => location === `paper/${digest}/${number}.png`)) {
          manifest[id] = existing[id];
        }
      }
      if (!(await statIfPresent(path))?.isFile()) continue;
      const written = new Set();
      try {
        await withPdf(library, path, async pdf => {
          const count = pdf.getPageCount();
          for (const { id, page } of records) {
            const pages = [];
            for (const number of availablePages(count, page)) {
              const location = `paper/${digest}/${number}.png`;
              if (!written.has(number)) {
                const output = join(bank, "paper", digest, number + ".png");
                if (!(await statIfPresent(output))?.isFile()) {
                  await mkdir(dirname(output), { recursive: true });
                  await writeAtomic(output, await pagePng(pdf, number, 2.15));
                }
                written.add(number);
              }
              pages.push([number, location, 1]);
            }
            if (pages.length) {
              manifest[id] = pages;
              indexed++;
            }
          }
        });
      } catch (error) {
        failed++;
        console.warn(`${url}: ${error.message}`);
      }
    }
  });
  if (!indexed) throw new Error("No matching original pages could be indexed from this PDF collection.");
  await writeAtomic(indexPath, JSON.stringify(manifest));
  console.log(`Original pages indexed for ${indexed.toLocaleString("en")} problems (${Object.keys(manifest).length.toLocaleString("en")} total).`);
  if (failed) console.warn(`${failed} PDF files could not be fully processed.`);
}

await runCli(async () => {
  const usage = "Usage: npm run import:problem-pages -- <pdf-directory> [--bank <directory>]";
  const { values, positionals } = parseArgs({
    options: { help: { type: "boolean", short: "h" }, bank: { type: "string", default: problemBank } },
    allowPositionals: true,
  });
  if (values.help) return console.log(usage);
  if (positionals.length !== 1) throw new Error(usage);
  const input = resolve(positionals[0]);
  const bank = resolve(values.bank);
  if (!(await statIfPresent(input))?.isDirectory()) throw new Error(`PDF collection directory does not exist: ${input}`);
  await withLock(bank, () => indexPages(bank, input));
});
