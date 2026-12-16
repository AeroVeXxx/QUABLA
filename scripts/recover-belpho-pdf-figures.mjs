/** Recover figures present in BelPhO's original problem PDF but absent from its HTML. */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFiumLibrary } from "@hyzyla/pdfium";
import sharp from "sharp";
import { problemBank, root } from "./lib/files.mjs";

const audit = JSON.parse(await readFile(join(root, "outputs/olympiad-bank/missing-figures-after.json"), "utf8"));
const entries = audit.missing.filter(entry => entry.kind === "archive" && entry.host === "belpho.org");
const output = join(problemBank, "figure-belpho-pdf.json");
const manifest = JSON.parse(await readFile(output, "utf8").catch(() => "{}"));
const imageDir = join(problemBank, "images/recovered");
await mkdir(imageDir, { recursive: true });
const library = await PDFiumLibrary.init();
let linked = 0;
const unavailable = [];
try {
  for (const entry of entries) {
    const url = new URL("problem.pdf", entry.source).href;
    let document;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error(`PDF ${response.status}`);
      document = await library.loadDocument(Buffer.from(await response.arrayBuffer()));
      const pages = [];
      for (let index = 0; index < document.getPageCount(); index++) {
        const page = document.getPage(index);
        pages.push(page.getText());
        page.close();
      }
      for (const number of entry.missing) {
        const caption = new RegExp(`(?:^|\\n)\\s*(?:Рис(?:\\.|унок)?|Fig(?:ure)?\\.?)\\s*${number}\\s*(?:[.:\\-]|\\r?\\n|$)`, "iu");
        const index = pages.findIndex(text => caption.test(text));
        if (index < 0) { unavailable.push({ id: entry.id, number, reason: "Figure absent in problem.pdf" }); continue; }
        const filename = createHash("sha256").update(`${url}#page=${index + 1}`).digest("hex").slice(0, 24) + ".webp";
        const page = document.getPage(index);
        try {
          const image = await page.render({ scale: 2,
            render: ({ data, width, height }) => sharp(data, { raw: { width, height, channels: 4 } })
              .webp({ quality: 80, effort: 3 }).toBuffer() });
          await writeFile(join(imageDir, filename), Buffer.from(image.data));
        } finally { page.close(); }
        manifest[entry.id] ??= [];
        manifest[entry.id].push([number, `recovered/${filename}`, 0, "page"]);
        linked++;
      }
    } catch (error) {
      unavailable.push({ id: entry.id, reason: String(error.message ?? error) });
    } finally { document?.destroy(); }
  }
} finally {
  library.destroy();
  await writeFile(output, JSON.stringify(manifest));
  await writeFile(join(root, "outputs/olympiad-bank/figure-belpho-pdf-log.json"), JSON.stringify({ linked, unavailable }, null, 2));
}
console.log(JSON.stringify({ problems: entries.length, linked, unavailable: unavailable.length }, null, 2));
