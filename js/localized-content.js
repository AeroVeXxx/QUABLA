const packs = new Map();
const pending = new Map();
const supplements = {
  catalog: ["topics", "topic-briefs", "advanced-math", "advanced-physics", "full-topic-metadata"],
  math: ["full-topics-math"],
  physics: ["full-topics-physics", "physics-longform"],
};

async function readPack(locale, name, optional = false) {
  const url = new URL(`../content/locales/${encodeURIComponent(locale)}/${name}.json`, import.meta.url);
  const response = await fetch(url);
  if (optional && response.status === 404) return {};
  if (!response.ok) throw new Error("Не вдалося завантажити переклад");
  return response.json();
}

function loadPack(locale, name) {
  const key = `${locale}/${name}`;
  if (packs.has(key)) return Promise.resolve();
  if (!pending.has(key)) {
    const base = readPack(locale, name);
    const extras = supplements[name] ?? [];
    const complete = extras.length
      ? Promise.all([base, ...extras.map(supplement => readPack(locale, supplement, true))])
        .then(([pack, ...extras]) => Object.assign(pack, ...extras))
      : base;
    const request = complete
      .then(pack => packs.set(key, pack))
      .finally(() => pending.delete(key));
    pending.set(key, request);
  }
  return pending.get(key);
}

export function loadContentLocale(locale, names = ["catalog"]) {
  return locale === "uk" ? Promise.resolve() : Promise.all(names.map(name => loadPack(locale, name)));
}

export function contentTranslation(text, locale, name) {
  const pack = packs.get(`${locale}/${name}`);
  return pack && Object.hasOwn(pack, text) ? pack[text] : undefined;
}
