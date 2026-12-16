import { readFile, writeFile } from "node:fs/promises";
import longform from "../content/physics/longform.js";

const locales = ["en", "ru", "es", "zh-Hans", "ja"];
const source = [...new Set(Object.values(longform).flatMap(sections => sections.flatMap(section => [
  section.title, ...section.paragraphs, ...(section.solution ?? []),
])))];

function maskMath(text) {
  const formulas = [];
  const masked = text.replace(/\$[^$]+\$/g, formula => {
    const token = `ZXQFORMULA${formulas.length}ZXQ`;
    formulas.push([token, formula]);
    return token;
  });
  return { masked, formulas };
}

async function translate(text, locale) {
  const { masked, formulas } = maskMath(text);
  const url = new URL("https://translate.googleapis.com/translate_a/single");
  url.search = new URLSearchParams({ client: "gtx", sl: "uk", tl: locale === "zh-Hans" ? "zh-CN" : locale, dt: "t", q: masked });
  let response;
  for (let attempt = 0; attempt < 3; attempt++) {
    response = await fetch(url);
    if (response.ok) break;
    await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)));
  }
  if (!response.ok) throw new Error(`Translation failed: ${locale} ${response.status}`);
  let translated = (await response.json())[0].map(segment => segment[0]).join("");
  for (const [token, formula] of formulas) {
    if (!translated.includes(token)) throw new Error(`Formula placeholder changed: ${locale} ${token}`);
    translated = translated.replaceAll(token, formula);
  }
  return translated;
}

for (const locale of locales) {
  const target = new URL(`../content/locales/${locale}/physics-longform.json`, import.meta.url);
  let result = {};
  try { result = JSON.parse(await readFile(target, "utf8")); } catch { /* New locale pack. */ }
  const missing = source.filter(text => !result[text]);
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < missing.length) {
      const text = missing[next++];
      result[text] = await translate(text, locale);
    }
  }));
  await writeFile(target,
    `${JSON.stringify(result, null, 2)}\n`);
  console.log(`${locale}: ${missing.length} new, ${Object.keys(result).length} total`);
}
