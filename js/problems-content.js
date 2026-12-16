import { math } from "./ui.js";

const formula = String.raw`(?<!\\)(?:\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([^\n]+?\\\)|\$(?!\$)(?:\\.|[^$\n\\])+\$)`;
const figureName = String.raw`(?:рис\.|рисун(?:ок|ка|ку|ке|ки)|малюн(?:ок|ка)|fig(?:ure)?\.?|figura\.?|obr\.?|obráz(?:ek|ku)|rys\.?|rysun(?:ek|ku)|abb\.?|bild|[图圖図])`;
const digits = String.raw`[0-9０-９]+`;
const figureNumber = String.raw`${digits}(?:[.\-–]${digits})*(?:[\-–][\p{L}]+\s*${digits})?(?:\s*\([a-z]\)|[a-z])?`;
const figure = String.raw`(?:\[[^\]\n]*${figureName}\s*${figureNumber}[^\]\n]*\]|(?<![\p{L}\p{N}])${figureName}\s*${figureNumber}|[图圖図]\s*${figureNumber})`;
const genericFigure = String.raw`(?<![\p{L}\p{N}])${figureName}(?![\p{L}\p{N}])(?!\s*[0-9０-９])`;
const numberInFigure = new RegExp(String.raw`${figureName}\s*(${figureNumber})`, "iu");
const token = new RegExp(`(${formula})|(${figure})|(${genericFigure})|(\\*\\*[^*\\n]+\\*\\*)`, "giu");
const latexAliases = { hdots: "\\ldots", mbox: "\\text" };

export function renderProblemText(element, value, figureLink) {
  const doc = element.ownerDocument;
  const fragment = doc.createDocumentFragment();
  let last = 0;
  for (const match of value.matchAll(token)) {
    fragment.append(value.slice(last, match.index).replaceAll("\\$", "$"));
    if (match[1]) {
      const raw = match[1];
      const block = raw.startsWith("$$") || raw.startsWith("\\[");
      const offset = raw.startsWith("\\") || block ? 2 : 1;
      const formulaElement = doc.createElement(block ? "div" : "span");
      let tex = raw.slice(offset, -offset).trim().replace(/\\(hdots|mbox)\b/g, (_, command) => latexAliases[command]);
      if (block) tex = tex.replace(/\\eqno\s*\\square\s*$/u, "\\tag*{\\square}");
      formulaElement.dataset.tex = tex;
      if (block) formulaElement.classList.add("display-math");
      formulaElement.textContent = raw;
      fragment.append(formulaElement);
    } else if (match[2]) {
      const number = numberInFigure.exec(match[2])?.[1];
      const reference = match[2].startsWith("[") ? undefined : match[2];
      fragment.append(figureLink?.(number?.normalize("NFKC").toLowerCase().replace(/\s+/g, ""), reference) ?? reference ?? "");
    } else if (match[3]) {
      fragment.append(figureLink?.("generic", match[3]) ?? match[3]);
    } else {
      const bold = doc.createElement("strong");
      bold.textContent = match[4].slice(2, -2);
      fragment.append(bold);
    }
    last = match.index + match[0].length;
  }
  fragment.append(value.slice(last).replaceAll("\\$", "$"));
  element.replaceChildren(fragment);
  math(element, true);
}

const localeAliases = {
  английский: "en", китайский: "zh", русский: "ru", испанский: "es", español: "es",
  эстонский: "et", монгольский: "mn", немецкий: "de", english: "en", chinese: "zh",
  russian: "ru", arabic: "ar", macedonian: "mk", vietnamese: "vi", afrikaans: "af",
  português: "pt", "chinese (traditional)": "zh-Hant",
};
const languageName = new Map();
const translators = new Map();

export function originalLanguages(value) {
  return value.split(/[;,]\s*/).map(piece => {
    const language = piece.trim().toLowerCase();
    return localeAliases[language] ?? (/^[a-z]{2}$/.test(language) ? language : "");
  }).filter(Boolean);
}

export function languageLabel(language, locale) {
  if (!languageName.has(locale)) languageName.set(locale, new Intl.DisplayNames([locale], { type: "language" }));
  return languageName.get(locale).of(language);
}

function translatorCode(language) {
  return language === "zh-Hans" ? "zh" : language;
}

function inferLanguage(text) {
  const prose = text.replace(new RegExp(formula + "|" + figure, "giu"), " ").slice(0, 4500);
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(prose)) return "ja";
  if (/\p{Script=Han}/u.test(prose)) return "zh";
  if (/\p{Script=Cyrillic}/u.test(prose)) {
    if (/[іїєґ]/iu.test(prose)) return "uk";
    if (/[әіңғүұқөһ]/iu.test(prose)) return "";
    return "ru";
  }
  if (/\b(the|from|with|find|show|given|that)\b/iu.test(prose)) return "en";
  if (/\b(una|para|del|determinar|encuentra)\b/iu.test(prose)) return "es";
  return "";
}

function chunks(text, size = 1200) {
  if (text.length <= size) return [text];
  const result = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + size);
    if (end < text.length) {
      const window = text.slice(start, end);
      const cut = Math.max(window.lastIndexOf("\n"), window.lastIndexOf(" "), window.lastIndexOf("。"));
      if (cut > size / 2) end = start + cut + 1;
      if (/[\uD800-\uDBFF]/.test(text[end - 1])) end--;
    }
    result.push(text.slice(start, end));
    start = end;
  }
  return result;
}

export async function translateProblem(text, source, target) {
  const api = globalThis.Translator;
  source ||= inferLanguage(text);
  if (!api || !source) throw new Error("Translator unavailable");
  const sourceLanguage = translatorCode(source);
  const targetLanguage = translatorCode(target);
  if (sourceLanguage === targetLanguage) return text;
  const key = sourceLanguage + "/" + targetLanguage;
  let translator = translators.get(key);
  if (!translator) {
    // Invoked directly during the click so browsers can authorize a language-pack download.
    translator = api.create({ sourceLanguage, targetLanguage });
    translators.set(key, translator);
    translator.catch(() => translators.delete(key));
  }
  const engine = await translator;
  const protectedParts = [];
  const masked = text.replace(new RegExp(formula + "|" + figure, "giu"), part => {
    return "\u27e6" + (protectedParts.push(part) - 1) + "\u27e7";
  });
  const translated = [];
  for (const chunk of chunks(masked)) {
    translated.push(await engine.translate(chunk));
  }
  const result = translated.join("\n").replace(/⟦\s*(\d+)\s*⟧/g, (marker, number) => protectedParts[number] ?? marker);
  if (protectedParts.some(part => !result.includes(part))) {
    // Translate the prose between the preserved mathematical expressions when markers are changed.
    const parts = text.split(new RegExp(`(${formula}|${figure})`, "giu"));
    for (let i = 0; i < parts.length; i += 2) {
      if (!parts[i].trim()) continue;
      const prose = [];
      for (const chunk of chunks(parts[i])) prose.push(await engine.translate(chunk));
      parts[i] = parts[i].replace(/\S[\s\S]*\S|\S/, () => prose.join("\n").trim());
    }
    return parts.join("");
  }
  return result;
}

export function translationLinks(text, locale) {
  return chunks(text, 600).map(part => {
    const url = new URL("https://translate.google.com/");
    url.search = new URLSearchParams({
      sl: "auto", tl: locale === "zh-Hans" ? "zh-CN" : locale, text: part, op: "translate",
    });
    return url.href;
  });
}
