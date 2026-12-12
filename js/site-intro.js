import { byId, disciplines } from "./data.js";
import { footer } from "./home.js";
import { getInterfaceLanguage } from "./interface-language.js";
import { labLink } from "./lab-links.js";
import { loadOpenProblemCatalog } from "./open-problem-catalog.js";
import { articleLink, equation, escape, icon } from "./ui.js";
import { createWelcomeScene, flyIntoMap, welcomeDisciplineCounts, welcomeTopics } from "./welcome-scene.js";

const mapLink = () => `<a class="welcome-primary" href="#/map">Відкрити карту${icon("arrow")}</a>`;
const collectionLink = "#/problems?collection=open";
const downArrow = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14m-5-5 5 5 5-5"/></svg>';
const limit = value => Math.max(0, Math.min(1, value));
const numberSlot = name => `<span data-welcome-number="${name}" data-original-language>—</span>`;
const pendulumEquation = String.raw`\frac{\mathrm{d}^{2}\theta}{\mathrm{d}t^{2}}+\frac{g}{\ell}\sin\theta=0`;

function welcomeMarkup() {
  const key = disciplines.map(({ id, title }) =>
    `<li style="--subject:var(--${id})"><i aria-hidden="true"></i><span>${escape(title)}</span></li>`).join("");
  const subjects = disciplines.map(({ id, title }, index) =>
    `<li><a style="--subject:var(--${id})" data-welcome-field="${index}" href="#/discipline/${id}"><i aria-hidden="true"></i><span>${escape(title)}</span><b>${numberSlot(id)}</b>${icon("arrow")}</a></li>`).join("");
  const topics = welcomeTopics.map(({ id, label }) =>
    `<li><a style="--subject:var(--${byId[id].discipline})" href="${articleLink(id)}"><i aria-hidden="true"></i><span>${escape(label)}</span>${icon("arrow")}</a></li>`).join("");

  return `<div class="welcome">
    <div class="welcome-story">
      <div class="welcome-copy">
        <section class="welcome-step welcome-hero" aria-labelledby="welcome-title">
          <div class="welcome-step-inner">
            <h1 id="welcome-title"><span><span>Ідеї</span></span> <span><span>пов’язані.</span></span></h1>
            <p>Математика, фізика, інформатика й програмування на одній карті.</p>
            <div class="welcome-actions">
              ${mapLink()}
              <button class="welcome-next" type="button" aria-controls="welcome-disciplines">${downArrow}<span>Побачити зв’язки</span></button>
            </div>
            <dl class="welcome-metrics" aria-label="QUABLA у цифрах">
              <div><dt>Теми на карті</dt><dd>${numberSlot("topics")}</dd></div>
              <div><dt>Дисципліни</dt><dd>${numberSlot("disciplines")}</dd></div>
              <div><dt>Задачі у відкритій добірці</dt><dd>${numberSlot("problems")}</dd></div>
            </dl>
          </div>
        </section>
        <section class="welcome-step" id="welcome-disciplines" aria-labelledby="welcome-disciplines-title">
          <div class="welcome-step-inner">
            <h2 id="welcome-disciplines-title" tabindex="-1">Чотири дисципліни.</h2>
            <p>Теми за дисциплінами</p>
            <ul class="welcome-topics welcome-subjects">${subjects}</ul>
          </div>
        </section>
        <section class="welcome-step" id="welcome-pendulum" aria-labelledby="welcome-pendulum-title">
          <div class="welcome-step-inner">
            <h2 id="welcome-pendulum-title">Рух стає моделлю.</h2>
            <p>Кут і кутова швидкість описують стан маятника. Рівняння передбачає його рух, а числовий метод відтворює цей рух у браузері.</p>
            <figure class="welcome-formula">
              <figcaption>Маятник без тертя</figcaption>
              ${equation(pendulumEquation, true)}
              <dl class="welcome-symbols">
                <div><dt>${equation("\\theta")}</dt><dd>Кут від вертикалі</dd></div>
                <div><dt>${equation("\\omega=\\dot{\\theta}")}</dt><dd>Кутова швидкість</dd></div>
                <div><dt>${equation("\\ell")}</dt><dd>Довжина маятника</dd></div>
                <div><dt>${equation("g")}</dt><dd>Прискорення вільного падіння</dd></div>
              </dl>
            </figure>
            <div class="welcome-actions"><a class="welcome-primary" href="${labLink("pendulum")}">Дослідити маятник${icon("arrow")}</a></div>
          </div>
        </section>
        <section class="welcome-step" aria-labelledby="welcome-map-title">
          <div class="welcome-step-inner">
            <h2 id="welcome-map-title">Одна тема веде до іншої.</h2>
            <p>Кожна точка на схемі відповідає темі з карти. Виділений маршрут поєднує фазовий простір, маятник та інтегратор Верле.</p>
            <ul class="welcome-topics">${topics}</ul>
            <div class="welcome-actions">${mapLink()}</div>
          </div>
        </section>
        <section class="welcome-step welcome-final" aria-labelledby="welcome-problems-title">
          <div class="welcome-step-inner">
            <h2 id="welcome-problems-title">Від теорії до задач.</h2>
            <p>Обирайте олімпіадні задачі за темою, роком і складністю. У картках є джерела, умови й доступні розв’язки.</p>
            <ul class="welcome-topics welcome-subjects">
              <li><a style="--subject:var(--math)" href="${collectionLink}&amp;subject=mathematics"><i aria-hidden="true"></i><span>Математика</span><b>${numberSlot("mathProblems")}</b>${icon("arrow")}</a></li>
              <li><a style="--subject:var(--physics)" href="${collectionLink}&amp;subject=physics"><i aria-hidden="true"></i><span>Фізика</span><b>${numberSlot("physicsProblems")}</b>${icon("arrow")}</a></li>
            </ul>
            <div class="welcome-actions"><a class="welcome-primary" href="${collectionLink}">Відкрити задачі${icon("arrow")}</a></div>
          </div>
        </section>
      </div>
      <figure class="welcome-visual">
        <div class="welcome-plate" aria-hidden="true">
          <canvas class="welcome-canvas"></canvas>
          <svg class="welcome-mark" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <g class="welcome-mark-frame">
              <use class="welcome-mark-faces" href="assets/branding/mark.svg#quabla-faces"/>
              <use class="welcome-mark-outline" href="assets/branding/mark.svg#quabla-outline"/>
              <use class="welcome-mark-folds" href="assets/branding/mark.svg#quabla-folds"/>
            </g>
            <g class="welcome-mark-letter">
              <use class="welcome-mark-outline" href="assets/branding/mark.svg#quabla-q-ring"/>
              <use class="welcome-mark-outline" href="assets/branding/mark.svg#quabla-q-tail"/>
            </g>
          </svg>
          <canvas class="welcome-canvas welcome-front"></canvas>
        </div>
        <figcaption class="welcome-caption">
          <ul>${key}</ul>
          <button class="welcome-play" type="button" aria-label="Автоматичний рух" aria-pressed="true" title="Автоматичний рух">${icon("pause")}</button>
        </figcaption>
      </figure>
    </div>
    <div class="welcome-footer">${footer()}</div>
  </div>`;
}

export function renderWelcome(main) {
  main.innerHTML = welcomeMarkup();
  const story = main.querySelector(".welcome-story");
  const visual = story.querySelector(".welcome-visual");
  const plate = visual.querySelector(".welcome-plate");
  const mark = plate.querySelector(".welcome-mark");
  const play = visual.querySelector(".welcome-play");
  const steps = [...story.querySelectorAll(".welcome-step")];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const scene = createWelcomeScene(plate.querySelector("canvas"), plate.querySelector(".welcome-front"));
  const started = performance.now();
  const pointer = { x: 0, y: 0 };
  const totals = Object.fromEntries(disciplines.map(({ id }, index) => [id, welcomeDisciplineCounts[index]]));
  totals.topics = welcomeDisciplineCounts.reduce((sum, count) => sum + count, 0);
  totals.disciplines = disciplines.length;
  let geometry, needsLayout = true, frame = 0, last = started;
  let position, x = 0, y = 0, time = 0;
  let visible = true, playing = true, selected = -1;

  function updateNumbers() {
    const number = new Intl.NumberFormat(getInterfaceLanguage());
    for (const element of story.querySelectorAll("[data-welcome-number]")) {
      const value = totals[element.dataset.welcomeNumber];
      if (value !== undefined) element.textContent = number.format(value);
    }
  }

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function layout() {
    const bounds = story.getBoundingClientRect();
    geometry = {
      top: window.scrollY + bounds.top,
      pin: parseFloat(getComputedStyle(visual).top) || 0,
      stops: steps.map(step => step.getBoundingClientRect().top - bounds.top),
    };
    const box = plate.getBoundingClientRect();
    scene?.resize(box.width, box.height);
    needsLayout = false;
  }

  function scrollPosition() {
    const { top, pin, stops } = geometry;
    const offset = window.scrollY + pin - top;
    const next = stops.findIndex(stop => stop > offset);
    if (next < 0) return stops.length - 1;
    if (next === 0) return 0;
    return next - 1 + limit((offset - stops[next - 1]) / (stops[next] - stops[next - 1]));
  }

  function paint(now) {
    frame = 0;
    if (needsLayout) layout();
    const target = scrollPosition();
    const reduced = motion.matches;
    const elapsed = now - started;
    const step = Math.max(0, Math.min(48, now - last));
    const easing = 1 - Math.exp(-Math.max(16, step) / 82);
    last = now;
    if (!reduced && playing) time += step / 1000;
    const distance = target - (position ?? target);
    if (reduced) position = Math.round(target);
    else if (position === undefined || Math.abs(distance) < .002) position = target;
    else position += distance * easing;
    x += (pointer.x - x) * easing;
    y += (pointer.y - y) * easing;

    const opening = reduced ? 1 : 1 - (1 - limit(elapsed / 1400)) ** 2.6;
    const emblem = 1 - limit((position - .17) / .71);
    mark.style.opacity = scene ? String(emblem ** 1.55) : "1";
    mark.style.transform = scene && !reduced ? `rotateY(${x * 14 + position * 33}deg) rotateX(${-y * 12}deg) scale(${.79 + .21 * emblem})` : "";
    plate.style.setProperty("--welcome-light-x", `${x * 27}px`);
    plate.style.setProperty("--welcome-light-y", `${y * 23}px`);
    visual.style.setProperty("--welcome-scroll", position / (steps.length - 1));
    scene?.paint({ position, opening, time, x, y, selected });

    if (!reduced && scene && (playing || elapsed < 1400 || Math.abs(distance) >= .002 ||
        Math.abs(pointer.x - x) + Math.abs(pointer.y - y) > .002)) schedule();
  }

  function refit() {
    needsLayout = true;
    schedule();
  }

  function refreshColors() {
    scene?.readStyle();
    schedule();
  }

  const sizes = new ResizeObserver(refit);
  for (const section of [plate, ...steps]) sizes.observe(section);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refit();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  view.observe(visual);
  const theme = new MutationObserver(refreshColors);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("interfacechange", () => { updateNumbers(); refreshColors(); }, options);
  document.fonts?.addEventListener("loadingdone", refreshColors, options);
  window.addEventListener("scroll", schedule, { ...options, passive: true });
  motion.addEventListener("change", () => {
    pointer.x = pointer.y = x = y = time = 0;
    position = undefined;
    schedule();
  }, options);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    } else refit();
  }, options);

  plate.addEventListener("pointermove", event => {
    if (event.pointerType === "touch" || motion.matches) return;
    pointer.x = 2 * event.offsetX / Math.max(1, plate.clientWidth) - 1;
    pointer.y = 2 * event.offsetY / Math.max(1, plate.clientHeight) - 1;
    schedule();
  }, { ...options, passive: true });
  plate.addEventListener("pointerleave", () => { pointer.x = pointer.y = 0; schedule(); }, options);
  for (const link of story.querySelectorAll("[data-welcome-field]")) {
    const highlight = () => { selected = Number(link.dataset.welcomeField); schedule(); };
    const reset = () => { selected = -1; schedule(); };
    link.addEventListener("pointerenter", highlight, options);
    link.addEventListener("focus", highlight, options);
    link.addEventListener("pointerleave", reset, options);
    link.addEventListener("blur", reset, options);
  }
  story.querySelector(".welcome-next").addEventListener("click", () => {
    if (needsLayout) layout();
    steps[1].querySelector("h2").focus({ preventScroll: true });
    const top = window.scrollY + steps[1].getBoundingClientRect().top - geometry.pin;
    window.scrollTo({ top, behavior: motion.matches ? "instant" : "smooth" });
  }, options);
  play.hidden = !scene;
  play.addEventListener("click", () => {
    playing = !playing;
    play.setAttribute("aria-pressed", String(playing));
    play.innerHTML = icon(playing ? "pause" : "play");
    schedule();
  }, options);

  updateNumbers();
  refreshColors();
  void loadOpenProblemCatalog().then(catalog => {
    if (listeners.signal.aborted || catalog?.version !== 1 || !Array.isArray(catalog.rows)) return;
    const summary = { mathematics: 0, physics: 0 };
    for (const row of catalog.rows) if (Object.hasOwn(summary, row[14])) summary[row[14]]++;
    totals.problems = catalog.rows.length;
    totals.mathProblems = summary.mathematics;
    totals.physicsProblems = summary.physics;
    updateNumbers();
    scene?.setArchive(summary);
    schedule();
  }).catch(() => { /* The introduction remains usable without an available archive. */ });

  return next => {
    if (next?.name === "map" && !next.params.size && scene && !motion.matches && !document.hidden) {
      const { left, top, bottom } = plate.getBoundingClientRect();
      if (top < innerHeight && bottom > 0 && scene.points().length) {
        const coordinates = scene.points().map(point => ({ ...point, x: point.x + left, y: point.y + top }));
        const style = getComputedStyle(story);
        const colors = new Map(disciplines.map(({ id }) => [id, style.getPropertyValue(`--${id}`).trim()]));
        flyIntoMap(coordinates, colors);
      }
    }
    listeners.abort();
    sizes.disconnect();
    view.disconnect();
    theme.disconnect();
    cancelAnimationFrame(frame);
  };
}
