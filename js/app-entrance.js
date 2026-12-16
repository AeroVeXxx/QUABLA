import { createEntranceOrbits } from "./welcome-orbits.js";

const writeDelay = 200;
const writeDuration = 660;
const wipeDelay = 1020;
const wipeDuration = 390;
const endOfWipe = wipeDelay + wipeDuration;
const flightDuration = 420;
const maxWaitForBoard = 245;
const fadeDuration = 165;

export function playEntrance(entrance, reduced, { expectBoard }) {
  const main = document.querySelector("#main");
  const canvas = entrance.querySelector(".app-entrance-orbits");
  const orbits = createEntranceOrbits(canvas);
  const listeners = new AbortController();
  const options = { capture: true, passive: true, signal: listeners.signal };
  let frame = 0;
  let deadline;
  let target;
  let move;
  let departure;
  let fade;
  let lastSample = 0;
  let nextTargetCheck = endOfWipe;
  let phase = 0;
  let finished = false;

  entrance.style.setProperty("--write-delay", writeDelay + "ms");
  entrance.style.setProperty("--write-duration", writeDuration + "ms");
  entrance.style.setProperty("--wipe-delay", wipeDelay + "ms");
  entrance.style.setProperty("--wipe-duration", wipeDuration + "ms");
  entrance.setAttribute("data-playing", "");
  const started = performance.now();
  const maxDuration = endOfWipe + (expectBoard ? maxWaitForBoard + flightDuration : fadeDuration) + 140;

  function finish(landed = false) {
    if (finished) return;
    finished = true;
    clearTimeout(deadline);
    cancelAnimationFrame(frame);
    listeners.abort();
    fade?.cancel();
    canvas.remove();
    entrance.remove();
    const detail = landed && target?.isConnected ? { target, phase, now: performance.now() } : null;
    document.dispatchEvent(new CustomEvent("quabla:entrance-end", { detail }));
  }

  function fadeOut(duration, delay = 0) {
    fade = entrance.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration,
      delay,
      easing: "ease-out",
      fill: "forwards",
    });
    if (!move) void fade.finished.then(() => finish(), () => {});
  }

  function paint(now) {
    const elapsed = now - started;
    if (expectBoard && !fade && elapsed >= nextTargetCheck) {
      // The destination is measured once, before the canvas starts moving.
      const route = main.dataset.route;
      target = route === "welcome" ? main.querySelector('[data-chapter="0"] [data-receive-orbits]') : null;
      move = target && orbits?.glideTo(target);
      if (move) {
        departure = elapsed;
        fadeOut(255);
        document.dispatchEvent(new Event("quabla:entrance-reveal"));
      } else if (elapsed >= endOfWipe + maxWaitForBoard) fadeOut(fadeDuration);
      else nextTargetCheck = elapsed + 40;
    }

    if (orbits && (elapsed - lastSample >= (orbits.compact ? 28 : 12) || !lastSample)) {
      phase = orbits.paint(elapsed);
      lastSample = elapsed;
    }
    if (move) {
      const progress = (elapsed - departure) / flightDuration;
      if (progress >= 1) {
        phase = orbits.paint(elapsed);
        return finish(true);
      }
      move(progress);
    }
    frame = requestAnimationFrame(paint);
  }

  for (const event of ["pointerdown", "keydown", "wheel", "hashchange", "pagehide"]) {
    window.addEventListener(event, () => finish(), options);
  }
  // If the phone rotates mid-flight, let the destination fit its new viewport.
  window.addEventListener("resize", () => { if (move) finish(); }, options);
  document.addEventListener("visibilitychange", () => { if (document.hidden) finish(); }, options);
  reduced.addEventListener("change", () => { if (reduced.matches) finish(); }, options);
  if (document.hidden || reduced.matches) finish();
  else {
    if (!expectBoard) fadeOut(fadeDuration, endOfWipe);
    deadline = setTimeout(finish, maxDuration);
    frame = requestAnimationFrame(paint);
  }
}
