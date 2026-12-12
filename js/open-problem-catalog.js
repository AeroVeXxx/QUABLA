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
