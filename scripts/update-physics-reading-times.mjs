import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import existingTimes from "../content/reading-times.js";
import { estimateReadingTime } from "../js/article-content.js";

// The browser fetches article JSON. Node needs the same path when auditing content.
const networkFetch = globalThis.fetch;
globalThis.fetch = async url => {
  if (url.protocol !== "file:") return networkFetch(url);
  const json = JSON.parse(await readFile(fileURLToPath(url), "utf8"));
  return { ok: true, json: async () => json };
};

const { articles, loadArticle } = await import("../js/data.js");
const times = { ...existingTimes };
for (const article of articles) {
  if (article.discipline !== "physics") continue;
  times[article.id] = estimateReadingTime(await loadArticle(article.id));
}
await writeFile(new URL("../content/reading-times.js", import.meta.url),
  `export default ${JSON.stringify(times)};\n`);

const physics = articles.filter(article => article.discipline === "physics");
const long = physics.filter(article => times[article.id] >= 14);
console.log(`${long.length}/${physics.length} physics articles contain at least 14 minutes of reading.`);
