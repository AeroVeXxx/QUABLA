import { opensWithWelcome } from "./welcome-visit.js";

const opening = {
  uk: "Відкриваємо QUABLA…",
  en: "Opening QUABLA…",
  ru: "Открываем QUABLA…",
  "zh-Hans": "正在打开 QUABLA…",
  ja: "QUABLA を開いています…",
  es: "Abriendo QUABLA…",
};
const status = document.querySelector(".initial p");
const entrance = document.querySelector(".app-entrance");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

function removeSplash() {
  if (!entrance?.isConnected) return;
  entrance.remove();
  document.dispatchEvent(new Event("quabla:entrance-end"));
}

function afterPaint() {
  return new Promise(resolve => {
    // Background tabs can suspend requestAnimationFrame during startup.
    const limit = setTimeout(resolve, 85);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      clearTimeout(limit);
      resolve();
    }));
  });
}

function startEntrance(expectBoard) {
  if (document.hidden || reduced.matches) {
    removeSplash();
    return;
  }
  entrance.hidden = false;
  const limit = setTimeout(removeSplash, 1600);
  void import("./app-entrance.js").then(({ playEntrance }) => {
    clearTimeout(limit);
    if (entrance.isConnected) playEntrance(entrance, reduced, { expectBoard });
  }).catch(error => {
    clearTimeout(limit);
    removeSplash();
    console.error(error);
  });
}

async function showWelcome() {
  const [{ renderWelcome }, { setInterfaceLanguage }] = await Promise.all([
    import("./site-intro.js"), import("./interface-language.js"),
  ]);
  if (!opensWithWelcome()) return;
  setInterfaceLanguage(document.documentElement.lang);
  const main = document.querySelector("#main");
  main.dataset.route = "welcome";
  return renderWelcome(main, { preview: true });
}

function loadMath() {
  return new Promise(resolve => {
    const script = document.createElement("script");
    script.src = new URL("../vendor/katex/katex.min.js", import.meta.url);
    script.onload = script.onerror = resolve;
    document.head.append(script);
  });
}

async function start() {
  if (location.protocol === "file:") {
    status.textContent = "Serve QUABLA over HTTP. See README.md for instructions.";
    removeSplash();
    return;
  }
  status.textContent = opening[document.documentElement.lang] ?? opening.en;
  const expectBoard = opensWithWelcome();
  const wasAnimated = !entrance.hidden;
  // The board has its own lightweight preview. Keep the catalogue out of
  // its transition, but let direct visits prepare their route under the splash.
  const waitForBoard = expectBoard && wasAnimated
    ? new Promise(resolve => document.addEventListener("quabla:entrance-end", resolve, { once: true }))
    : null;
  startEntrance(expectBoard);
  const preview = expectBoard ? showWelcome().catch(error => console.error(error)) : undefined;
  if (waitForBoard) await waitForBoard;
  if (wasAnimated) await afterPaint();
  const [{ startApp }, disposePreview] = await Promise.all([
    import("./app.js"), preview, loadMath(),
  ]);
  startApp(disposePreview);
  document.dispatchEvent(new Event("quabla:app-ready"));
  void import("./choice-menus.js").catch(error => console.error(error));
}

void start().catch(error => {
  removeSplash();
  console.error(error);
});
