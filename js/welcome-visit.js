const key = "quabla.welcome.v1";
const stores = ["localStorage", "sessionStorage"];

export function hasSeenWelcome() {
  for (const storage of stores) {
    try {
      if (window[storage].getItem(key) === "1") return true;
    } catch { /* Try the other store. */ }
  }
  return false;
}

export function rememberWelcome() {
  for (const storage of stores) {
    try {
      window[storage].setItem(key, "1");
      return;
    } catch { /* Try the other store. */ }
  }
}

export function opensWithWelcome() {
  const route = location.hash.replace(/^#\/?/, "").replace(/\/$/, "");
  return /^welcome(?:\/)?(?:\?|$)/.test(route) || (!route && !hasSeenWelcome());
}
