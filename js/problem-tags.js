import { problemLocales } from "./problems-language.js";

const labelsByLocale = new Map();

export function loadProblemTags(locale) {
  const language = problemLocales.includes(locale) ? locale : "en";
  if (!labelsByLocale.has(language)) {
    const file = new URL(`../content/locales/${language}/problem-tags.json`, import.meta.url);
    const request = fetch(file).then(response => {
      if (!response.ok) throw new Error(`Problem tags: ${response.status} (${language})`);
      return response.json();
    }).then(labels => new Map(Object.entries(labels))).catch(error => {
      labelsByLocale.delete(language);
      console.warn(error);
      return new Map();
    });
    labelsByLocale.set(language, request);
  }
  return labelsByLocale.get(language);
}
