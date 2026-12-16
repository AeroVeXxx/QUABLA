/** Recover embedded diagrams from FYKOS problem cards when the source still has them. */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { problemBank, root } from "./lib/files.mjs";

const audit = JSON.parse(await readFile(join(root, "outputs/olympiad-bank/missing-figures-audit.json"), "utf8"));
const targets = audit.missing.filter(entry => entry.kind === "archive" && entry.host === "fykos.org");
const destination = join(problemBank, "images/recovered");
const output = join(problemBank, "figure-fykos.json");
const manifest = JSON.parse(await readFile(output, "utf8").catch(() => "{}"));
const pages = new Map();
await mkdir(destination, { recursive: true });
let linked = 0;
const unavailable = [];
for (const entry of targets) {
  try {
    if (!pages.has(entry.source)) {
      const response = await fetch(entry.source, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`HTML ${response.status}`);
      pages.set(entry.source, await response.text());
    }
    const html = pages.get(entry.source);
    const phrase = entry.excerpt.replace(/\s+/g, " ").slice(0, 25);
    let start = html.indexOf(phrase);
    if (start < 0) start = html.toLowerCase().indexOf(entry.title.replace(/\s+\d+ points?/iu, "").trim().toLowerCase());
    if (start < 0) throw new Error("Problem card not identified");
    const next = html.indexOf('class="card-header problem-header', start + 1);
    const card = html.slice(start, next < 0 ? start + 500000 : next);
    const sources = [...card.matchAll(/<figure\b[\s\S]*?<\/figure>/giu)]
      .map(match => /<img\b[^>]*\bsrc=["']([^"']+)["']/iu.exec(match[0])?.[1]).filter(Boolean);
    if (sources.length !== 1) throw new Error(`Source card has ${sources.length} diagrams`);
    const source = sources[0];
    let bytes;
    if (source.startsWith("data:image/svg+xml;base64,")) {
      bytes = await sharp(Buffer.from(source.slice(26), "base64"), { density: 180 }).png().toBuffer();
    } else if (source.startsWith("data:image/png;base64,")) {
      bytes = Buffer.from(source.slice(22), "base64");
    } else if (source.startsWith("http") || source.startsWith("/")) {
      const response = await fetch(new URL(source, entry.source), { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`Image ${response.status}`);
      bytes = await sharp(Buffer.from(await response.arrayBuffer())).png().toBuffer();
    } else throw new Error("Unknown source image format");
    const filename = createHash("sha256").update(bytes).digest("hex").slice(0, 24) + ".png";
    await writeFile(join(destination, filename), bytes);
    for (const number of entry.missing) {
      manifest[entry.id] ??= [];
      if ((manifest[entry.id] ?? []).some(image => image[0] === number)) continue;
      manifest[entry.id].push([number, `recovered/${filename}`, 0, "original"]);
      linked++;
    }
  } catch (error) {
    unavailable.push({ id: entry.id, reason: String(error.message ?? error), source: entry.source });
  }
}
await writeFile(output, JSON.stringify(manifest));
await writeFile(join(root, "outputs/olympiad-bank/figure-fykos-log.json"), JSON.stringify({ linked, unavailable }, null, 2));
console.log(JSON.stringify({ problems: targets.length, linked, unavailable: unavailable.length }, null, 2));
