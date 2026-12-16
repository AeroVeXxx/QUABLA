import { orbitHeight, orbitWidth } from "./welcome-orbits.js";

const flightDuration = 540;
const coverDuration = 325;
const revealDuration = 390;
const flightEase = "cubic-bezier(.35,.05,.38,1)";
const mark = "assets/branding/mark.svg";

const sky = `<div class="welcome-launch-veil"></div>
  <div class="welcome-launch-flight">
    <svg class="welcome-launch-orbits" viewBox="0 0 540 324" fill="none">
      <g class="welcome-launch-math" transform="rotate(-24 270 162)"><ellipse cx="270" cy="162" rx="188" ry="47"/><circle cx="420" cy="134" r="4"/></g>
      <g class="welcome-launch-physics" transform="rotate(28 270 162)"><ellipse cx="270" cy="162" rx="176" ry="58"/><circle cx="122" cy="131" r="4"/></g>
      <g class="welcome-launch-cs" transform="rotate(-57 270 162)"><ellipse cx="270" cy="162" rx="146" ry="39"/><circle cx="365" cy="192" r="3.2"/></g>
      <g class="welcome-launch-program" transform="rotate(5 270 162)"><ellipse cx="270" cy="162" rx="196" ry="75"/><circle cx="288" cy="237" r="3.6"/></g>
    </svg>
    <svg class="welcome-launch-emblem" viewBox="0 0 40 40">
      <use href="${mark}#quabla-frame"/>
      <use href="${mark}#quabla-letter"/>
    </svg>
  </div>`;

export function launchWelcomeMap(main, stage, canvas, hash, reduced) {
  if (stage.hasAttribute("data-launching")) return true;
  if (!Element.prototype.animate || location.hash === hash) return false;
  const bounds = canvas.getBoundingClientRect();
  const width = Math.min(bounds.width, bounds.height * orbitWidth / orbitHeight);
  if (!width) return false;

  const startHash = location.hash;
  const layer = document.createElement("div");
  layer.className = "welcome-launch";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = sky;
  const flight = layer.querySelector(".welcome-launch-flight");
  const x = bounds.left + bounds.width / 2 - window.innerWidth / 2;
  const y = bounds.top + bounds.height / 2 - window.innerHeight / 2;
  flight.style.width = `${width}px`;
  stage.setAttribute("data-launching", "");
  document.body.append(layer);

  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const finishBy = setTimeout(cleanup, 6000);
  let navigationTimer;
  let navigating = false;
  let revealing = false;
  const route = new MutationObserver(revealMap);
  route.observe(main, { attributes: true, attributeFilter: ["data-route"] });

  function cleanup() {
    clearTimeout(navigationTimer);
    clearTimeout(finishBy);
    route.disconnect();
    listeners.abort();
    layer.remove();
    stage.removeAttribute("data-launching");
  }

  function navigate() {
    if (navigating || location.hash !== startHash) return;
    navigating = true;
    location.hash = hash;
  }

  function revealMap() {
    if (revealing || !navigating || main.dataset.route !== "map") return;
    revealing = true;
    layer.style.pointerEvents = "none";
    const reveal = layer.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: revealDuration, easing: "ease-in-out", fill: "forwards",
    });
    void reveal.finished.then(cleanup, cleanup);
  }

  function skip() {
    navigate();
    cleanup();
  }

  window.addEventListener("hashchange", () => { if (location.hash !== hash) cleanup(); }, options);
  window.addEventListener("pagehide", cleanup, options);
  document.addEventListener("visibilitychange", () => { if (document.hidden) skip(); }, options);
  reduced.addEventListener("change", () => { if (reduced.matches) skip(); }, options);

  const zoom = Math.max(6.5, Math.hypot(innerWidth, innerHeight) / width * 2);
  flight.animate([
    { transform: `translate3d(${x}px, ${y}px, 0) scale(1)` },
    { transform: `translate3d(${x * .81}px, ${y * .81}px, 0) rotate(-2deg) scale(1.14)`, offset: .28 },
    { transform: `translate3d(0, 0, 0) rotate(8deg) scale(${zoom})` },
  ], { duration: flightDuration, easing: flightEase, fill: "forwards" });
  layer.querySelector(".welcome-launch-veil").animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: coverDuration, easing: "cubic-bezier(.58,.04,.33,1)", fill: "forwards",
  });
  navigationTimer = setTimeout(navigate, coverDuration + 15);
  return true;
}
