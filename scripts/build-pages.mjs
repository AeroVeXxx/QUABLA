/** Assemble and verify the GitHub Pages site with the published problem archive. */
import { cp, readdir, stat } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import { assertOutside, buildDirectory, readJson, root, runCli, writeJson } from "./lib/files.mjs";
import { combinedSummary, loadCatalog, readShard } from "./lib/problem-bank.mjs";
import { extractProblemArchive, siteLimit } from "./lib/problem-archive.mjs";

async function copySite(stage) {
  for (const file of ["index.html", "google562257c8fdf64900.html"]) {
    await cp(join(root, file), join(stage, file));
  }
  for (const folder of ["assets", "content", "css", "js", "vendor"]) {
    const directory = join(root, folder);
    await cp(directory, join(stage, folder), {
      recursive: true,
      filter(source) {
        if (folder !== "content") return true;
        const [name] = relative(directory, source).split(sep);
        return name !== "problem-bank" && !/^\.(?:problem-bank-|quabla-build-)|\.quabla\.lock$/.test(name);
      },
    });
  }
}

async function measure(directory) {
  let bytes = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    bytes += entry.isDirectory() ? await measure(path) : (await stat(path)).size;
  }
  return bytes;
}

async function verifyBank(content, files) {
  const bank = join(content, "problem-bank");
  const [catalog, openCatalog] = await Promise.all([loadCatalog(bank), loadCatalog(join(content, "problem-open"))]);
  const { rows, size } = catalog;
  const ids = new Set(rows.map(row => row[0]));
  const summary = combinedSummary(rows, openCatalog.rows);
  if (!summary.physics || !summary.mathematics) throw new Error("The full archive must include physics and mathematics.");

  const figures = new Set();
  for (let start = 0; start < rows.length; start += size) {
    const shard = start / size;
    const [statements, solutions] = await Promise.all([readShard(bank, shard), readShard(bank, shard, "s")]);
    for (const row of rows.slice(start, start + size)) {
      const id = row[0];
      const flags = row[11];
      if (!Object.hasOwn(statements, id) || ((flags & (2 | 16)) && !Object.hasOwn(solutions, id))) {
        throw new Error(`Missing statement or solution record for ${id}`);
      }
    }
    for (const records of [statements, solutions]) {
      for (const record of Object.values(records)) {
        for (const key of ["figures", "sharedPages"]) {
          for (const figure of record[key] ?? []) figures.add("images/" + figure[1]);
        }
      }
    }
  }
  if (files.has("original-pages.json")) {
    for (const pages of Object.values(await readJson(join(bank, "original-pages.json")))) {
      for (const page of pages) figures.add(page[1]);
    }
  }
  for (const manifest of ["figure-html.json", "figure-fykos.json", "figure-ipho.json", "figure-belpho-pdf.json", "figure-repairs.json", "figure-aliases.json", "figure-compound.json", "figure-unnumbered.json"]) {
    if (!files.has(manifest)) continue;
    for (const [id, entries] of Object.entries(await readJson(join(bank, manifest)))) {
      if (!ids.has(id) || !Array.isArray(entries)) throw new Error(`Invalid repair record: ${manifest} ${id}`);
      for (const image of entries) {
        if (!Array.isArray(image) || !(Number.isSafeInteger(image[0]) && image[0] >= 1
          || typeof image[0] === "string" && /^[\p{L}\p{N}][\p{L}\p{N}().-]*$/u.test(image[0]))
          || typeof image[1] !== "string" || !/^(?:recovered\/|[0-9a-f]{2}\/)[a-z0-9.-]+\.(?:png|jpe?g|webp)$/i.test(image[1])) {
          throw new Error(`Invalid repair image: ${manifest} ${id}`);
        }
        figures.add("images/" + image[1]);
      }
    }
  }
  for (const figure of figures) {
    if (!files.has(figure)) throw new Error(`Missing problem illustration: ${figure}`);
  }
  await writeJson(join(bank, "summary.json"), summary);
  return { problems: summary.physics + summary.mathematics, figures: figures.size };
}

await runCli(async () => {
  const usage = "Usage: npm run build:pages -- <quabla-problem-bank.tar.gz> <new-output-directory>";
  const { values, positionals } = parseArgs({ options: { help: { type: "boolean", short: "h" } }, allowPositionals: true });
  if (values.help) return console.log(usage);
  if (positionals.length !== 2) throw new Error(usage);
  const [archive, output] = positionals.map(path => resolve(path));
  assertOutside(output, archive);
  for (const source of ["assets", "content", "css", "js", "vendor"]) assertOutside(join(root, source), output);
  const { problems, figures, finalBytes } = await buildDirectory(output, async stage => {
    await copySite(stage);
    const siteBytes = await measure(stage);
    const content = join(stage, "content");
    const { bytes, files } = await extractProblemArchive(archive, content, siteLimit - siteBytes);
    const summary = join(content, "problem-bank", "summary.json");
    const oldSummaryBytes = files.has("summary.json") ? (await stat(summary)).size : 0;
    const verified = await verifyBank(content, files);
    const finalBytes = siteBytes + bytes - oldSummaryBytes + (await stat(summary)).size;
    if (finalBytes > siteLimit) throw new Error(`Site is ${finalBytes} bytes and exceeds GitHub Pages' 1 GB limit.`);
    return { ...verified, finalBytes };
  });
  console.log(`Built ${problems.toLocaleString("en")} problems, ${figures.toLocaleString("en")} archive images and ${finalBytes.toLocaleString("en")} site bytes.`);
});
