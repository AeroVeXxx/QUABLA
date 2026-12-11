const packs = new Map();
const pending = new Map();

async function readPack(locale, name) {
  const url = new URL(`../content/locales/${encodeURIComponent(locale)}/${name}.json`, import.meta.url);
  const response = await fetch(url);
  if (name === "topics" && response.status === 404) return {};
  if (!response.ok) throw new Error("Не вдалося завантажити переклад");
  return response.json();
}

function loadPack(locale, name) {
  const key = `${locale}/${name}`;
  if (packs.has(key)) return Promise.resolve();
  if (!pending.has(key)) {
    const base = readPack(locale, name);
    const complete = name === "catalog"
      ? Promise.all([base, readPack(locale, "topics")]).then(([pack, extra]) => Object.assign(pack, extra))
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
