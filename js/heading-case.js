const openingWord = /^([\s\p{Ps}\p{Pi}"'¡¿]*)([\p{Script=Latin}\p{Script=Cyrillic}]\p{M}*)([\p{L}\p{M}]*)/u;
const notation = /^(?:[\p{N}_^]|\.\p{L}|\([^\s)])/u;
const standaloneWords = {
  en: "a",
  es: "aeouy",
  cs: "aikosuvz",
  sk: "aikosuvz",
  pl: "aiouwz",
};

export function capitalizeHeading(text, locale = "en") {
  const start = openingWord.exec(text);
  if (!start) return text;
  const [opening, punctuation, first, rest] = start;
  const following = text.slice(opening.length);
  if (notation.test(following) || /\p{Lu}/u.test(rest)) return text;
  if (!rest && /^[-‐‑–—]/u.test(following)) return text;
  if (!rest && /^[a-z]$/.test(first) &&
      !standaloneWords[locale]?.includes(first)) return text;
  return punctuation + first.toLocaleUpperCase(locale) + rest + following;
}
