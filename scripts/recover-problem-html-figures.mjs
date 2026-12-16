/** Copy numbered diagrams from the original BelPhO problem pages. */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import sharp from "sharp";
import { problemBank, root } from "./lib/files.mjs";

const audit = JSON.parse(await readFile(join(root, "outputs/olympiad-bank/missing-figures-audit.json"), "utf8"));
const targets = audit.missing.filter(entry => entry.kind === "archive" && entry.host === "belpho.org");
const output = join(problemBank, "figure-html.json");
const manifest = JSON.parse(await readFile(output, "utf8").catch(() => "{}"));
const images = join(problemBank, "images/recovered");
await mkdir(images, { recursive: true });
let recovered = 0;
const unavailable = [];
for (const entry of targets) {
  try {
    const response = await fetch(entry.source, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTML ${response.status}`);
    const html = await response.text();
    const figures = new Map();
    for (const match of html.matchAll(/<figure\b[^>]*\bid=["']fig-(\d+)["'][^>]*>[\s\S]*?<\/figure>/giu)) {
      const href = /<a\b[^>]*\bhref=["']([^"']+)["']/iu.exec(match[0])?.[1]
        ?? /<img\b[^>]*\bsrc=["']([^"']+)["']/iu.exec(match[0])?.[1];
      if (href) figures.set(Number(match[1]), new URL(href, entry.source).href);
    }
    for (const number of entry.missing) {
      if ((manifest[entry.id] ?? []).some(image => image[0] === number)) continue;
      const url = figures.get(number);
      if (!url) { unavailable.push({ id: entry.id, number, reason: "No figure in the original HTML", source: entry.source }); continue; }
      const imageResponse = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!imageResponse.ok) throw new Error(`Image ${imageResponse.status}: ${url}`);
      const bytes = Buffer.from(await imageResponse.arrayBuffer());
      if (bytes.length > 8_000_000) throw new Error(`Oversize image: ${url}`);
      const inputExtension = extname(new URL(url).pathname).toLowerCase();
      const extension = [".png", ".jpg", ".jpeg", ".webp"].includes(inputExtension) ? inputExtension : ".png";
      const result = inputExtension === ".svg" ? await sharp(bytes, { density: 180 }).png().toBuffer() : bytes;
      const filename = createHash("sha256").update(result).digest("hex").slice(0, 24) + extension;
      await writeFile(join(images, filename), result);
      manifest[entry.id] ??= [];
      manifest[entry.id].push([number, `recovered/${filename}`, 0, "original"]);
      recovered++;
    }
  } catch (error) {
    unavailable.push({ id: entry.id, reason: String(error.message ?? error), source: entry.source });
  }
}
for (const [id, grade] of [["1a0c77bce01452b184", "9"], ["c891ee2f071bc12d9a", "10"], ["57f98536ba913faa51", "11"]]) {
  for (const number of [2, 3]) {
    if ((manifest[id] ?? []).some(image => image[0] === number)) continue;
    const bytes = await readFile(join(root, `assets/problems/belpho-2026/${grade}-1-${number}.png`));
    const filename = createHash("sha256").update(bytes).digest("hex").slice(0, 24) + ".png";
    await writeFile(join(images, filename), bytes);
    manifest[id] ??= [];
    manifest[id].push([number, `recovered/${filename}`, 0, "original"]);
    recovered++;
  }
}
await writeFile(output, JSON.stringify(manifest));
await writeFile(join(root, "outputs/olympiad-bank/figure-html-log.json"), JSON.stringify({ recovered, unavailable }, null, 2));
console.log(JSON.stringify({ problems: targets.length, recovered, unavailable: unavailable.length }, null, 2));
