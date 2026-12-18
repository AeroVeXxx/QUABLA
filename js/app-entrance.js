import { createEntranceOrbits } from "./welcome-orbits.js";
import { createEntranceField } from "./entrance-field.js";
import { createEntranceScatter } from "./entrance-scatter.js";

const writeDelay = 230;
const writeDuration = 630;
const wipeDelay = 1250;
const wipeDuration = 340;
const endOfWipe = wipeDelay + wipeDuration;
const flightDuration = 480;
const scatterDuration = 760;
const maxWaitForView = 500;
const fadeDuration = 310;

export function playEntrance(entrance, reduced, { expectBoard }) {
  const main = document.querySelector("#main");
  const initialWidth = entrance.clientWidth;
  const canvas = entrance.querySelector(".app-entrance-orbits");
  const orbits = createEntranceOrbits(canvas);
  const field = createEntranceField(entrance.querySelector(".app-entrance-field"), canvas);
  const listeners = new AbortController();
  const options = { capture: true, passive: true, signal: listeners.signal };
  let frame = 0;
  let deadline;
  let target;
  let move;
  let departure;
  let fade;
  let mapReveal;
  let lastSample = -Infinity;
  let nextTargetCheck = endOfWipe;
  let phase = 0;
  let mapView;
  let scatter;
  let finished = false;

  entrance.style.setProperty("--write-delay", writeDelay + "ms");
  entrance.style.setProperty("--write-duration", writeDuration + "ms");
  entrance.style.setProperty("--wipe-delay", wipeDelay + "ms");
  entrance.style.setProperty("--wipe-duration", wipeDuration + "ms");
  entrance.setAttribute("data-playing", "");
  const started = performance.now();
  const maxDuration = endOfWipe + maxWaitForView + (expectBoard ? flightDuration : scatterDuration) + 140;

  function finish(landed = false) {
    if (finished) return;
    finished = true;
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    listeners.abort();
    fade?.cancel();
    move?.cancel();
    mapReveal?.cancel();
    scatter?.canvas.remove();
    canvas.remove();
    entrance.remove();
    const detail = landed && target?.isConnected ? { target, phase, now: performance.now() } : null;
    document.dispatchEvent(new CustomEvent("quabla:entrance-end", { detail }));
  }

  function fadeOut() {
    const frames = scatter ? [{ opacity: 1 }, { opacity: .88, offset: .21 }, { opacity: 0 }]
      : [{ opacity: 1 }, { opacity: 0 }];
    fade = entrance.animate(frames, {
      duration: scatter ? scatterDuration : move ? flightDuration * .8 : fadeDuration,
      easing: "ease-in-out",
      fill: "forwards",
    });
    if (move) {
      document.dispatchEvent(new Event("quabla:entrance-reveal"));
      void move.finished.then(() => finish(true), () => {});
    } else if (scatter) {
      canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 290, fill: "forwards" });
      mapReveal = mapView.canvas.animate(
        [{ opacity: 0 }, { opacity: 0, offset: .33 }, { opacity: 1 }],
        { duration: scatterDuration, easing: "ease-in-out", fill: "forwards" },
      );
      void fade.finished.then(() => finish(), () => {});
    } else {
      canvas.animate([{ transform: "scale(1)" }, { transform: "scale(1.48)" }], {
        duration: fadeDuration, easing: "cubic-bezier(.49,0,.71,.56)", fill: "forwards",
      });
      void fade.finished.then(() => finish(), () => {});
    }
  }

  function paint(now) {
    const elapsed = Math.max(0, now - started);
    if (!fade && elapsed >= nextTargetCheck) {
      // The destination is measured once, before the canvas starts moving.
      const route = main.dataset.route;
      target = expectBoard && route === "welcome" ? main.querySelector('[data-chapter="0"] [data-receive-orbits]') : null;
      move = target && orbits?.glideTo(target, flightDuration);
      if (route === "map" && mapView?.canvas.isConnected && orbits) {
        scatter = createEntranceScatter(orbits.departure(elapsed), mapView, orbits.compact);
        if (scatter) orbits.paint(elapsed, 0, true);
      }
      if (move || scatter || (!expectBoard && route && route !== "map") || elapsed >= endOfWipe + maxWaitForView) {
        departure = elapsed;
        fadeOut();
      } else nextTargetCheck = elapsed + 40;
    }

    const duration = scatter ? scatterDuration : move ? flightDuration : fadeDuration;
    const progress = fade ? Math.min(1, (elapsed - departure) / duration) : 0;
    if (scatter) {
      scatter.paint(progress);
    } else if (elapsed - lastSample >= (orbits?.compact ? 28 : 12) || departure === elapsed) {
      field?.(elapsed, progress);
      if (orbits) phase = orbits.paint(elapsed, move ? progress : 0);
      lastSample = elapsed;
    }
    frame = requestAnimationFrame(paint);
  }

  entrance.addEventListener("quabla:map-entrance", ({ detail }) => { mapView = detail; }, options);
  for (const event of ["pointerdown", "keydown", "wheel", "hashchange", "pagehide"]) {
    window.addEventListener(event, () => finish(), options);
  }
  // Both canvases and the glide path are fitted once per entrance.
  window.addEventListener("resize", () => {
    if (move || scatter || Math.abs(entrance.clientWidth - initialWidth) > 8) finish();
  }, options);
  document.addEventListener("visibilitychange", () => { if (document.hidden) finish(); }, options);
  reduced.addEventListener("change", () => { if (reduced.matches) finish(); }, options);
  if (document.hidden || reduced.matches) finish();
  else {
    deadline = setTimeout(() => finish(Boolean(move)), maxDuration);
    paint(started);
  }
}
