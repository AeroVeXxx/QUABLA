import { byId, disciplines } from "./data.js";
import { footer } from "./home.js";
import { getInterfaceLanguage } from "./interface-language.js";
import { labLink } from "./lab-links.js";
import { loadFullProblemSummary, loadOpenProblemCatalog } from "./open-problem-catalog.js";
import { articleLink, equation, escape, icon } from "./ui.js";
import { createWelcomeScene, welcomeDisciplineCounts, welcomeTopics } from "./welcome-scene.js";

const collection = "#/problems";
const downArrow = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14m-5-5 5 5 5-5"/></svg>';
const pendulumEquation = String.raw`\frac{\mathrm{d}^{2}\theta}{\mathrm{d}t^{2}}+\frac{g}{\ell}\sin\theta=0`;
const chapters = [
  ["welcome-opening", "Вступ"],
  ["welcome-disciplines", "Галузі"],
  ["welcome-pendulum", "Маятник"],
  ["welcome-connections", "Карта"],
  ["welcome-archive", "Задачі"],
];
const lastChapter = chapters.length - 1;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

function numberSlot(name) {
  return '<span data-welcome-number="' + name + '" data-original-language>—</span>';
}

function boardLink(href, label) {
  return '<a class="welcome-primary" href="' + href + '">' + label + icon("arrow") + '</a>';
}

function pane(index, text) {
  const id = chapters[index][0];
  return '<section class="welcome-pane" id="' + id + '" aria-labelledby="' + id + '-title"' +
    (index === 0 ? ' data-active' : ' inert aria-hidden="true"') + '>' + text + '</section>';
}

function welcomeMarkup() {
  const subjects = disciplines.map(({ id, title }, index) =>
    '<li data-chalk style="--chalk-delay:' + (.36 + index * .07) + '"><a data-field="' + id +
    '" data-board-field="' + id + '" href="#/discipline/' + id + '"><i aria-hidden="true"></i><span>' +
    escape(title) + '</span><b>' + numberSlot(id) + '</b>' + icon("arrow") + '</a></li>').join("");
  const topics = welcomeTopics.map(({ id, label }, index) =>
    '<li data-chalk style="--chalk-delay:' + (.39 + index * .08) + '"><a data-field="' + byId[id].discipline +
    '" data-board-topic="' + id + '" href="' + articleLink(id) + '"><i aria-hidden="true"></i><span>' +
    escape(label) + '</span>' + icon("arrow") + '</a></li>').join("");
  const chapterButtons = chapters.map(([id, label], index) =>
    '<li><button type="button" data-chapter="' + index + '" aria-controls="' + id + '"' +
    (index === 0 ? ' aria-current="step"' : '') + '>' + label + '</button></li>').join("");
  const chapterOptions = chapters.map(([, label], index) => '<option value="' + index + '">' + label + '</option>').join("");

  const opening = pane(0,
    '<h1 id="welcome-opening-title"><span data-chalk style="--chalk-delay:.04">Ідеї</span> ' +
    '<span data-chalk style="--chalk-delay:.2">пов’язані.</span></h1>' +
    '<p class="welcome-lead" data-chalk style="--chalk-delay:.31">Математика, фізика, інформатика й програмування на одній карті.</p>' +
    '<div class="welcome-actions" data-chalk style="--chalk-delay:.45">' + boardLink("#/map", "Відкрити карту") + '</div>' +
    '<dl class="welcome-metrics" data-chalk style="--chalk-delay:.55" aria-label="QUABLA у цифрах">' +
      '<div><dt>Теми на карті</dt><dd>' + numberSlot("topics") + '</dd></div>' +
      '<div><dt>Дисципліни</dt><dd>' + numberSlot("disciplines") + '</dd></div>' +
      '<div><dt data-welcome-problem-label>Задачі у відкритій добірці</dt><dd>' + numberSlot("problems") + '</dd></div></dl>');

  const fields = pane(1,
    '<h2 id="welcome-disciplines-title" data-chalk>Чотири дисципліни.</h2>' +
    '<ul class="welcome-topics welcome-subjects">' + subjects + '</ul>');

  const model = pane(2,
    '<h2 id="welcome-pendulum-title" data-chalk>Рух маятника.</h2>' +
    '<p class="welcome-lead" data-chalk style="--chalk-delay:.18">Точка показує кут і кутову швидкість маятника.</p>' +
    '<figure class="welcome-formula" data-chalk style="--chalk-delay:.34">' +
      '<figcaption>Маятник без тертя</figcaption>' + equation(pendulumEquation, true) +
      '<dl class="welcome-symbols">' +
        '<div><dt>' + equation("\\theta") + '</dt><dd>Кут від вертикалі</dd></div>' +
        '<div><dt>' + equation("\\ell") + '</dt><dd>Довжина маятника</dd></div>' +
        '<div><dt>' + equation("g") + '</dt><dd>Прискорення вільного падіння</dd></div>' +
      '</dl></figure>' +
    '<div class="welcome-actions" data-chalk style="--chalk-delay:.55">' + boardLink(labLink("pendulum"), "Дослідити маятник") + '</div>');

  const connections = pane(3,
    '<h2 id="welcome-connections-title" data-chalk>Одна тема веде до іншої.</h2>' +
    '<p class="welcome-lead" data-chalk style="--chalk-delay:.18">Від фазового простору через маятник до числового інтегратора.</p>' +
    '<ul class="welcome-topics">' + topics + '</ul>' +
    '<div class="welcome-actions" data-chalk style="--chalk-delay:.62">' + boardLink("#/map", "Відкрити карту") + '</div>');

  const archive = pane(4,
    '<h2 id="welcome-archive-title" data-chalk>Від теорії до задач.</h2>' +
    '<p class="welcome-lead" data-chalk style="--chalk-delay:.19">Олімпіадні задачі з умовами й розв’язками. Фільтруйте за темою, роком і складністю.</p>' +
    '<ul class="welcome-topics welcome-subjects" data-chalk style="--chalk-delay:.36">' +
      '<li><a data-field="math" href="' + collection + '?subject=mathematics"><i aria-hidden="true"></i>' +
        '<span>Математика</span><b>' + numberSlot("mathProblems") + '</b>' + icon("arrow") + '</a></li>' +
      '<li><a data-field="physics" href="' + collection + '?subject=physics"><i aria-hidden="true"></i>' +
        '<span>Фізика</span><b>' + numberSlot("physicsProblems") + '</b>' + icon("arrow") + '</a></li></ul>' +
    '<div class="welcome-actions" data-chalk style="--chalk-delay:.55">' + boardLink(collection, "Відкрити задачі") + '</div>');

  return '<div class="welcome"><div class="welcome-story">' +
    '<div class="welcome-track" aria-hidden="true"></div><div class="welcome-stage" data-chapter="0">' +
      '<div class="welcome-frame"><div class="welcome-surface"><div class="welcome-inscription">' +
        '<div class="welcome-notes">' + opening + fields + model + connections + archive + '</div>' +
        '<div class="welcome-drawing" aria-hidden="true"><canvas class="welcome-canvas"></canvas></div>' +
      '</div><div class="welcome-eraser" aria-hidden="true"></div>' +
      '<button class="welcome-play" type="button" aria-label="Автоматичний рух" aria-pressed="true" title="Автоматичний рух">' +
        icon("pause") + '</button></div>' +
      '<div class="welcome-tray" aria-hidden="true"><i></i><i></i></div></div>' +
      '<div class="welcome-toolbar"><nav class="welcome-chapters" aria-label="Розділи презентації"><ol>' +
        chapterButtons + '</ol></nav><label class="welcome-chapter-picker">' +
          '<select aria-label="Розділи презентації">' + chapterOptions + '</select>' + icon("chevron") + '</label>' +
        '<button class="welcome-next" type="button" aria-label="Далі" title="Далі">' +
          '<span aria-hidden="true">Далі</span>' + downArrow + '</button></div>' +
    '</div></div><div class="welcome-footer">' + footer() + '</div></div>';
}

function boardState(position, opening, reduced) {
  if (reduced) return { chapter: Math.round(position), write: 1, erase: 0 };
  const previous = Math.floor(position);
  const portion = position - previous;
  if (portion < .48 || previous === lastChapter) {
    return {
      chapter: previous,
      write: previous === 0 ? opening : 1,
      erase: clamp((portion - .08) / .4),
    };
  }
  return { chapter: previous + 1, write: smooth((portion - .48) / .51), erase: 0 };
}

function positionEraser(stage, progress) {
  const lift = smooth(progress / .1);
  const upper = smooth((progress - .07) / .39);
  const lower = smooth((progress - .54) / .43);
  const turn = smooth((progress - .44) / .13);
  const rest = smooth((progress - .92) / .08);
  const x = 102 * (upper - lower) - 2 + 6 * (1 - lift + rest);
  const y = 25 + 50 * turn + 67 * (1 - lift) + 17 * rest;
  stage.style.setProperty("--erase-up", upper * 102 + "%");
  stage.style.setProperty("--erase-down", lower * 102 + "%");
  stage.style.setProperty("--eraser-x", clamp(x / 100) * 100 + "%");
  stage.style.setProperty("--eraser-y", y + "%");
  stage.style.setProperty("--eraser-tilt", (-10 * lift + 18 * turn - 9 * rest) + "deg");
  stage.style.setProperty("--eraser-direction", turn > .5 ? "-1" : "1");
  stage.style.setProperty("--eraser-opacity", String(Math.min(1, progress * 14, (1 - progress) * 12)));
}

export function renderWelcome(main) {
  main.innerHTML = welcomeMarkup();
  const story = main.querySelector(".welcome-story");
  const stage = story.querySelector(".welcome-stage");
  const track = story.querySelector(".welcome-track");
  const surface = stage.querySelector(".welcome-surface");
  const drawing = stage.querySelector(".welcome-drawing");
  const canvas = drawing.querySelector("canvas");
  const panes = chapters.map(([id]) => stage.querySelector("#" + id));
  const buttons = Array.from(stage.querySelectorAll("[data-chapter]"));
  const rail = stage.querySelector(".welcome-chapters");
  const chapterPicker = stage.querySelector(".welcome-chapter-picker select");
  const nextPage = stage.querySelector(".welcome-next");
  const play = stage.querySelector(".welcome-play");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia("(pointer: coarse)");
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const scene = createWelcomeScene(canvas, surface);
  canvas.toggleAttribute("data-receive-orbits", Boolean(scene));
  const numberSlots = stage.querySelectorAll("[data-welcome-number]");
  const totals = Object.fromEntries(disciplines.map(({ id }) => [id, welcomeDisciplineCounts[id]]));
  totals.topics = Object.values(welcomeDisciplineCounts).reduce((sum, count) => sum + count, 0);
  totals.disciplines = disciplines.length;

  let chapter = 0;
  let position, lastPaint, openingAt, scrollToChapter;
  let time = 0;
  let frame = 0;
  let geometry;
  let needsLayout = true;
  let compact = false;
  let visible = true;
  let playing = true;
  let waitingForEntrance = Boolean(document.querySelector(".app-entrance:not([hidden])"));
  let orbitsInTransit = false;
  let receivedOrbits = false;
  let hovered, focused;
  const aim = { x: 0, y: 0 };
  const pointer = { x: 0, y: 0 };
  let lastInk = -1, lastErase = -1, lastProgress = -1;

  function updateNumbers() {
    const formatter = new Intl.NumberFormat(getInterfaceLanguage());
    for (const slot of numberSlots) {
      const total = totals[slot.dataset.welcomeNumber];
      if (total !== undefined) slot.textContent = formatter.format(total);
    }
  }

  function schedule() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function refit() {
    needsLayout = true;
    schedule();
  }

  function layout() {
    const previous = geometry;
    const scroll = window.scrollY;
    story.style.setProperty("--board-stage-height", stage.offsetHeight + "px");
    const top = story.getBoundingClientRect().top + scroll;
    const sticky = parseFloat(getComputedStyle(stage).top) || 0;
    const box = drawing.getBoundingClientRect();
    compact = touch.matches || box.width < 440;
    geometry = { top: top - sticky, travel: Math.max(1, track.getBoundingClientRect().height) };
    if (previous && (Math.abs(previous.travel - geometry.travel) > 1 || Math.abs(previous.top - geometry.top) > 1)) {
      const previousProgress = (scroll - previous.top) / previous.travel;
      if (previousProgress >= -.002 && previousProgress <= 1.002) {
        const target = geometry.top + clamp(previousProgress) * geometry.travel;
        window.scrollTo({ top: target, behavior: "instant" });
      }
      if (scrollToChapter) {
        const from = (scrollToChapter.from - previous.top) / previous.travel;
        scrollToChapter.from = geometry.top + from * geometry.travel;
      }
    }
    scene?.resize(box.width, box.height, compact);
    needsLayout = false;
  }

  function showChapter(next) {
    if (next === chapter) return;
    if (panes[chapter].contains(document.activeElement)) {
      (chapterPicker.getClientRects().length ? chapterPicker : buttons[next]).focus({ preventScroll: true });
    }
    panes[chapter].removeAttribute("data-active");
    panes[chapter].setAttribute("aria-hidden", "true");
    panes[chapter].inert = true;
    buttons[chapter].removeAttribute("aria-current");
    chapter = next;
    time = 0;
    receivedOrbits = false;
    hovered = focused = undefined;
    panes[chapter].inert = false;
    panes[chapter].removeAttribute("aria-hidden");
    panes[chapter].setAttribute("data-active", "");
    buttons[chapter].setAttribute("aria-current", "step");
    stage.dataset.chapter = String(chapter);
    if (!scrollToChapter) chapterPicker.value = String(chapter);
    const atEnd = chapter === lastChapter;
    if (nextPage.hasAttribute("data-back-to-start") !== atEnd) {
      const label = atEnd ? "На початок" : "Далі";
      nextPage.toggleAttribute("data-back-to-start", atEnd);
      nextPage.setAttribute("aria-label", label);
      nextPage.title = label;
      nextPage.querySelector("span").textContent = label;
    }
  }

  function chapterScrollTop(index) {
    return geometry.top + geometry.travel * index / lastChapter;
  }

  function paint(now, landing = false) {
    frame = 0;
    if (!landing && !reduced.matches && compact && !needsLayout && lastPaint !== undefined && now - lastPaint < 28) {
      schedule();
      return;
    }
    if (needsLayout) layout();
    const delta = Math.min(48, now - (lastPaint ?? now));
    lastPaint = now;
    const automatic = Boolean(scrollToChapter);
    if (scrollToChapter) {
      const { index, from, started, duration } = scrollToChapter;
      const fraction = reduced.matches ? 1 : clamp((now - started) / duration);
      const y = from + (chapterScrollTop(index) - from) * smooth(fraction);
      if (Math.abs(window.scrollY - y) >= .6) window.scrollTo({ top: y, behavior: "instant" });
      if (fraction === 1) scrollToChapter = undefined;
    }
    const target = clamp((window.scrollY - geometry.top) / geometry.travel) * lastChapter;
    const easing = 1 - Math.exp(-Math.max(delta, 14) / 77);
    if (automatic || reduced.matches || position === undefined || Math.abs(target - position) < .002) position = target;
    else position += (target - position) * easing;
    if (!waitingForEntrance) openingAt ??= now;
    const opening = reduced.matches ? 1 : smooth((now - (openingAt ?? now)) / 1180);
    const state = boardState(position, opening, reduced.matches);
    const modelVisible = state.write >= .51 || (state.chapter === 0 && receivedOrbits);
    if (state.chapter === chapter && !reduced.matches && playing && !waitingForEntrance && modelVisible) {
      time += delta / 1000;
    }
    showChapter(state.chapter);

    const erasing = state.erase > 0;
    const writing = state.write < 1;
    if (lastErase !== state.erase) {
      stage.toggleAttribute("data-erasing", erasing);
      if (erasing) positionEraser(stage, state.erase);
      lastErase = state.erase;
    }
    if (lastInk !== state.write) {
      stage.toggleAttribute("data-writing", writing);
      if (writing) stage.style.setProperty("--chalk-write", state.write.toFixed(4));
      lastInk = state.write;
    }
    if (lastProgress !== position) {
      stage.style.setProperty("--board-progress", (position / lastChapter).toFixed(4));
      lastProgress = position;
    }
    const pointEasing = 1 - Math.exp(-delta / 190);
    const respondingToPointer = !reduced.matches && chapter === 0 && playing && !waitingForEntrance && !orbitsInTransit;
    for (const axis of ["x", "y"]) {
      const goal = respondingToPointer ? aim[axis] : 0;
      const difference = goal - pointer[axis];
      pointer[axis] = Math.abs(difference) < .003 ? goal : pointer[axis] + difference * pointEasing;
    }
    const link = hovered ?? focused;
    scene?.paint({
      chapter,
      progress: state.write,
      orbitProgress: orbitsInTransit ? 0 : receivedOrbits ? 1 : state.write,
      time,
      pointer,
      motion: !reduced.matches,
      field: link?.dataset.boardField,
      topic: link?.dataset.boardTopic,
    });

    const drawingOpening = !waitingForEntrance && chapter === 0 && opening < 1;
    const scrolling = Math.abs(target - position) > .002;
    const movingDrawing = scene && !waitingForEntrance && playing && modelVisible && chapter < lastChapter;
    if (scrollToChapter || (!reduced.matches && (scrolling || drawingOpening || movingDrawing))) schedule();
  }

  function goToChapter(next, focus = false) {
    if (needsLayout) layout();
    if (focus) buttons[next].focus({ preventScroll: true });
    chapterPicker.value = String(next);
    const from = window.scrollY;
    const distance = Math.abs(chapterScrollTop(next) - from);
    const steps = distance / (geometry.travel / lastChapter);
    if (reduced.matches || distance < 2) {
      scrollToChapter = undefined;
      window.scrollTo({ top: chapterScrollTop(next), behavior: "instant" });
    } else {
      const duration = Math.max(550, Math.min(3500, 1370 * steps ** .82));
      scrollToChapter = { index: next, from, started: performance.now(), duration };
    }
    schedule();
  }

  const sizes = new ResizeObserver(refit);
  sizes.observe(stage);
  sizes.observe(drawing);
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) refit();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastPaint = undefined;
    }
  });
  view.observe(stage);

  window.addEventListener("scroll", schedule, { ...options, passive: true });
  window.addEventListener("resize", refit, { ...options, passive: true });
  const cancelPageScroll = () => {
    if (!scrollToChapter) return;
    scrollToChapter = undefined;
    chapterPicker.value = String(chapter);
  };
  window.addEventListener("wheel", cancelPageScroll, { ...options, passive: true });
  window.addEventListener("touchstart", cancelPageScroll, { ...options, passive: true });
  window.addEventListener("keydown", event => {
    if (!event.defaultPrevented && ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) cancelPageScroll();
  }, options);
  document.addEventListener("quabla:entrance-reveal", () => {
    waitingForEntrance = false;
    orbitsInTransit = true;
    schedule();
  }, { ...options, once: true });
  document.addEventListener("quabla:entrance-end", ({ detail }) => {
    waitingForEntrance = false;
    orbitsInTransit = false;
    if (detail?.target === canvas && chapter === 0) {
      receivedOrbits = true;
      time = detail.phase;
      lastPaint = detail.now;
      cancelAnimationFrame(frame);
      paint(detail.now, true);
    } else schedule();
  }, { ...options, once: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      cancelPageScroll();
      cancelAnimationFrame(frame);
      frame = 0;
      lastPaint = undefined;
    } else refit();
  }, options);
  document.addEventListener("interfacechange", () => {
    updateNumbers();
    scene?.refreshLabels();
    refit();
  }, options);
  document.fonts?.addEventListener("loadingdone", () => {
    scene?.refreshLabels();
    refit();
  }, options);

  const syncMotion = () => {
    play.hidden = !scene || reduced.matches;
    refit();
  };
  reduced.addEventListener("change", syncMotion, options);
  touch.addEventListener("change", refit, options);

  stage.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button?.dataset.chapter !== undefined) goToChapter(Number(button.dataset.chapter));
  }, options);
  chapterPicker.addEventListener("change", () => goToChapter(Number(chapterPicker.value)), options);
  nextPage.addEventListener("click", () => {
    const current = scrollToChapter?.index ?? chapter;
    if (scrollToChapter && current === lastChapter) return;
    goToChapter(current === lastChapter ? 0 : current + 1);
  }, options);

  surface.addEventListener("pointermove", event => {
    if (chapter || event.pointerType === "touch" || reduced.matches || !playing) return;
    const bounds = surface.getBoundingClientRect();
    aim.x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    aim.y = (event.clientY - bounds.top) / bounds.height * 2 - 1;
  }, { ...options, passive: true });
  surface.addEventListener("pointerleave", () => { aim.x = aim.y = 0; }, options);
  rail.addEventListener("keydown", event => {
    const current = Number(event.target.dataset.chapter);
    if (!Number.isInteger(current)) return;
    const move = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: buttons.length - 1 };
    if (!Object.hasOwn(move, event.key)) return;
    event.preventDefault();
    goToChapter(Math.max(0, Math.min(buttons.length - 1, move[event.key])), true);
  }, options);

  for (const link of stage.querySelectorAll("[data-board-field], [data-board-topic]")) {
    link.addEventListener("pointerenter", event => {
      if (event.pointerType !== "touch") { hovered = link; schedule(); }
    }, options);
    link.addEventListener("pointerleave", () => { hovered = undefined; schedule(); }, options);
    link.addEventListener("focus", () => { focused = link; schedule(); }, options);
    link.addEventListener("blur", () => { focused = undefined; schedule(); }, options);
  }
  play.addEventListener("click", () => {
    playing = !playing;
    play.setAttribute("aria-pressed", String(playing));
    play.innerHTML = icon(playing ? "pause" : "play");
    schedule();
  }, options);

  updateNumbers();
  syncMotion();
  void Promise.all([loadOpenProblemCatalog().catch(() => null), loadFullProblemSummary().catch(() => null)]).then(([catalog, full]) => {
    if (controller.signal.aborted) return;
    const rows = catalog?.version === 1 && Array.isArray(catalog.rows) ? catalog.rows : [];
    const hasFull = full && (!catalog || full.openCount === rows.length);
    if (!hasFull && !rows.length) return;
    if (hasFull) {
      totals.mathProblems = full.mathematics;
      totals.physicsProblems = full.physics;
      stage.querySelector("[data-welcome-problem-label]").textContent = "Задачі в усьому архіві";
    } else {
      totals.mathProblems = rows.filter(row => row[14] === "mathematics").length;
      totals.physicsProblems = rows.filter(row => row[14] === "physics").length;
    }
    totals.problems = totals.mathProblems + totals.physicsProblems;
    updateNumbers();
  });

  return () => {
    controller.abort();
    view.disconnect();
    sizes.disconnect();
    cancelAnimationFrame(frame);
    scene?.dispose();
  };
}
