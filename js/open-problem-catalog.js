export const openProblemDirectory = new URL("../content/problem-open/", import.meta.url);

let openCatalog;

export function loadOpenProblemCatalog() {
  return openCatalog ??= fetch(new URL("catalog.json", openProblemDirectory)).then(response => {
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Problem archive: ${response.status} (catalog.json)`);
    return response.json();
  }).catch(error => {
    openCatalog = undefined;
    throw error;
  });
}

export async function loadFullProblemSummary() {
  const file = new URL("../content/problem-bank/summary.json", import.meta.url);
  const response = await fetch(file);
  if (!response.ok) return null;
  const value = await response.json();
  return value?.version === 1 && [value.openCount, value.mathematics, value.physics].every(n => Number.isSafeInteger(n) && n >= 0)
    ? value : null;
}
