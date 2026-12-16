import { disciplines } from "./disciplines.js";
import { footer } from "./site-footer.js";
import { getInterfaceLanguage } from "./interface-language.js";
import { labLink } from "./lab-links.js";
import { loadFullProblemSummary, loadOpenProblemCatalog } from "./open-problem-catalog.js";
import { articleLink, equation, escape, icon } from "./ui.js";
import { orbitHeight, orbitWidth } from "./welcome-orbits.js";
import { createWelcomeScene, welcomeTopics } from "./welcome-scene.js";
import { launchWelcomeMap } from "./welcome-launch.js";

const collection = "#/problems";
const pendulumEquation = String.raw`\frac{\mathrm{d}^{2}\theta}{\mathrm{d}t^{2}}+\frac{g}{\ell}\sin\theta=0`;
const chapters = [
  ["welcome-opening", "Вступ", "home"],
  ["welcome-disciplines", "Галузі", "tree"],
  ["welcome-pendulum", "Маятник", "pendulum"],
  ["welcome-connections", "Карта", "map"],
  ["welcome-archive", "Задачі", "problems"],
];
const lastChapter = chapters.length - 1;
const chapterDuration = 1100;
const eraseShare = .44;
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

function numberSlot(name) {
  return '<span data-welcome-number="' + name + '" data-original-language>—</span>';
}

function boardLink(href, label, start = false) {
  return '<a class="welcome-primary" href="' + href + '"' + (start ? ' data-welcome-start' : '') + '>' + label + icon("arrow") + '</a>';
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
  const topics = welcomeTopics.map(({ id, label, discipline }, index) =>
    '<li data-chalk style="--chalk-delay:' + (.39 + index * .08) + '"><a data-field="' + discipline +
    '" data-board-topic="' + id + '" href="' + articleLink(id) + '"><i aria-hidden="true"></i><span>' +
    escape(label) + '</span>' + icon("arrow") + '</a></li>').join("");
  const chapterButtons = chapters.map(([id, label], index) =>
    '<li><button type="button" data-chapter="' + index + '" aria-controls="' + id + '"' +
    (index === 0 ? ' aria-current="step"' : '') + '>' + label + '</button></li>').join("");
  const chapterOptions = chapters.map(([, label, glyph], index) =>
    `<option value="${index}" data-choice-icon="${glyph}">${label}</option>`).join("");

  const opening = pane(0,
    '<h1 id="welcome-opening-title"><span data-chalk style="--chalk-delay:.04">Ідеї</span> ' +
    '<span data-chalk style="--chalk-delay:.2">пов’язані.</span></h1>' +
    '<p class="welcome-lead" data-chalk style="--chalk-delay:.31">Математика, фізика, інформатика й програмування на одній карті.</p>' +
    '<div class="welcome-actions" data-chalk style="--chalk-delay:.45">' + boardLink("#/map", "Відкрити карту", true) + '</div>' +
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

  return '<div class="welcome"><div class="welcome-stage" data-chapter="0">' +
      '<div class="welcome-frame"><div class="welcome-surface"><div class="welcome-inscription">' +
        '<div class="welcome-notes">' + opening + fields + model + connections + archive + '</div>' +
        '<div class="welcome-drawing"><div class="welcome-art" aria-hidden="true">' +
          '<canvas class="welcome-ink"></canvas><canvas class="welcome-canvas"></canvas></div>' +
          '<div class="welcome-sheet-formulas" style="--board-art-width:' + orbitWidth + 'px;--board-art-height:' + orbitHeight + 'px">' +
            '<span class="welcome-sheet-area" data-chalk style="--chalk-delay:.68">' + equation(String.raw`S=\dfrac{bh}{2}`) + '</span>' +
            '<span class="welcome-sheet-balance" data-chalk style="--chalk-delay:.72">' + equation(String.raw`\sum_i\tau_i=0`) + '</span>' +
          '</div></div>' +
      '</div><div class="welcome-eraser" aria-hidden="true"></div>' +
      '<button class="welcome-play" type="button" aria-label="Автоматичний рух" aria-pressed="true" title="Автоматичний рух">' +
        icon("pause") + '</button></div>' +
      '<div class="welcome-tray" aria-hidden="true"><i></i><i></i></div></div>' +
      '<div class="welcome-toolbar"><button class="welcome-prev" type="button" aria-label="Попередній розділ" title="Попередній розділ" disabled>' +
          icon("arrow") + '<span aria-hidden="true">Назад</span></button>' +
        '<nav class="welcome-chapters" aria-label="Розділи презентації"><ol>' +
        chapterButtons + '</ol></nav><label class="welcome-chapter-picker">' +
          '<select aria-label="Розділи презентації">' + chapterOptions + '</select></label>' +
        '<button class="welcome-next" type="button" aria-label="Далі" title="Далі">' +
          '<span aria-hidden="true">Далі</span>' + icon("arrow") + '</button></div>' +
    '</div><div class="welcome-footer">' + footer() + '</div></div>';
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

export function renderWelcome(main, { preview = false } = {}) {
  main.innerHTML = welcomeMarkup();
  const stage = main.querySelector(".welcome-stage");
  const surface = stage.querySelector(".welcome-surface");
  const drawing = stage.querySelector(".welcome-drawing");
  const canvas = drawing.querySelector(".welcome-canvas");
  const backing = drawing.querySelector(".welcome-ink");
  const panes = chapters.map(([id]) => stage.querySelector("#" + id));
  const buttons = Array.from(stage.querySelectorAll("[data-chapter]"));
  const chapterPicker = stage.querySelector(".welcome-chapter-picker select");
  const previousPage = stage.querySelector(".welcome-prev");
  const nextPage = stage.querySelector(".welcome-next");
  const play = stage.querySelector(".welcome-play");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = matchMedia("(pointer: coarse)");
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const scene = createWelcomeScene(canvas, backing, surface);
  canvas.toggleAttribute("data-receive-orbits", Boolean(scene));
  const numberSlots = stage.querySelectorAll("[data-welcome-number]");
  const totals = { disciplines: disciplines.length };

  let waitingForEntrance = Boolean(document.querySelector(".app-entrance:not([hidden])"));
  let openingAt = waitingForEntrance ? -Infinity : undefined;
  let chapter = 0;
  let lastPaint, pageTurn, networkLoading;
  let time = 0;
  let geometryTime = 0;
  let pulseAt = -Infinity;
  let frame = 0;
  let needsLayout = true;
  let compact = false;
  let playing = true;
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

  async function updateTopicCounts() {
    const { areas } = await import("./data.js");
    if (controller.signal.aborted) return;
    for (const { id } of disciplines) totals[id] = 0;
    for (const area of areas) totals[area.discipline] += area.topicGroups.length;
    totals.topics = disciplines.reduce((sum, { id }) => sum + totals[id], 0);
    updateNumbers();
  }

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }

  function refit() {
    needsLayout = true;
    schedule();
  }

  function layout() {
    const box = canvas.getBoundingClientRect();
    compact = touch.matches || box.width < 440;
    drawing.style.setProperty("--board-art-scale", Math.min(box.width / orbitWidth, box.height / orbitHeight));
    scene?.resize(box.width, box.height, compact);
    needsLayout = false;
  }

  function showChapter(next) {
    if (next === chapter) return;
    const returnFocus = next === 0 && document.activeElement === previousPage;
    if (panes[chapter].contains(document.activeElement)) {
      (chapterPicker.getClientRects().length ? chapterPicker : buttons[next]).focus({ preventScroll: true });
    }
    panes[chapter].removeAttribute("data-active");
    panes[chapter].setAttribute("aria-hidden", "true");
    panes[chapter].inert = true;
    buttons[chapter].removeAttribute("aria-current");
    chapter = next;
    time = 0;
    geometryTime = 0;
    pulseAt = -Infinity;
    receivedOrbits = false;
    hovered = focused = undefined;
    panes[chapter].inert = false;
    panes[chapter].removeAttribute("aria-hidden");
    panes[chapter].setAttribute("data-active", "");
    buttons[chapter].setAttribute("aria-current", "step");
    stage.dataset.chapter = String(chapter);
    chapterPicker.value = String(chapter);
    previousPage.disabled = chapter === 0;
    const atEnd = chapter === lastChapter;
    if (nextPage.hasAttribute("data-back-to-start") !== atEnd) {
      const label = atEnd ? "На початок" : "Далі";
      nextPage.toggleAttribute("data-back-to-start", atEnd);
      nextPage.setAttribute("aria-label", label);
      nextPage.title = label;
      nextPage.querySelector("span").textContent = label;
    }
    if (returnFocus) nextPage.focus({ preventScroll: true });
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
    if (!waitingForEntrance) openingAt ??= now;
    const opening = reduced.matches ? 1 : smooth((now - (openingAt ?? now)) / 1180);
    const paintedChapter = chapter;
    let write = chapter === 0 ? opening : 1;
    let erase = 0;
    let indicator = chapter / lastChapter;
    if (pageTurn) {
      const fraction = reduced.matches ? 1 : clamp((now - pageTurn.started) / chapterDuration);
      indicator = (pageTurn.from + (pageTurn.index - pageTurn.from) * smooth(fraction)) / lastChapter;
      if (fraction < eraseShare) {
        write = pageTurn.ink;
        erase = smooth(fraction / eraseShare);
      } else {
        pageTurn.writing = true;
        showChapter(pageTurn.index);
        write = smooth((fraction - eraseShare) / (1 - eraseShare));
      }
      if (fraction === 1) pageTurn = undefined;
    }
    const modelVisible = write >= .51 || (chapter === 0 && receivedOrbits);
    if (paintedChapter === chapter && !reduced.matches && playing && !waitingForEntrance && modelVisible) {
      time += delta / 1000;
      if (chapter === 0 && !orbitsInTransit && (receivedOrbits || write >= .92)) geometryTime += delta / 1000;
    }

    const erasing = erase > 0;
    const writing = write < 1;
    if (lastErase !== erase) {
      stage.toggleAttribute("data-erasing", erasing);
      if (erasing) positionEraser(stage, erase);
      lastErase = erase;
    }
    if (lastInk !== write) {
      stage.toggleAttribute("data-writing", writing);
      if (writing) stage.style.setProperty("--chalk-write", write.toFixed(4));
      lastInk = write;
    }
    if (lastProgress !== indicator) {
      stage.style.setProperty("--board-progress", indicator.toFixed(4));
      lastProgress = indicator;
    }
    const pointEasing = 1 - Math.exp(-delta / 190);
    const respondingToPointer = !reduced.matches && chapter === 0 && playing && !waitingForEntrance && !orbitsInTransit;
    if (playing || reduced.matches || chapter !== 0) {
      for (const axis of ["x", "y"]) {
        const goal = respondingToPointer ? aim[axis] : 0;
        const difference = goal - pointer[axis];
        pointer[axis] = Math.abs(difference) < .003 ? goal : pointer[axis] + difference * pointEasing;
      }
    }
    const link = hovered ?? focused;
    if (scene && !waitingForEntrance) scene.paint({
      chapter,
      progress: write,
      orbitProgress: orbitsInTransit ? 0 : receivedOrbits ? 1 : write,
      geometryTime,
      pulseAge: time - pulseAt,
      time,
      pointer,
      motion: !reduced.matches,
      field: link?.dataset.boardField,
      topic: link?.dataset.boardTopic,
    });

    const drawingOpening = !waitingForEntrance && chapter === 0 && opening < 1;
    const movingDrawing = scene && !waitingForEntrance && !orbitsInTransit && playing && modelVisible && chapter < lastChapter;
    if (pageTurn || (!reduced.matches && (drawingOpening || movingDrawing))) schedule();
  }

  function goToChapter(next) {
    if (next === (pageTurn?.index ?? chapter)) return;
    if (next === 3 && scene && !networkLoading) {
      networkLoading = Promise.all([import("./graph-layout.js"), import("./topic-network.js")])
        .then(([layout, model]) => {
          if (controller.signal.aborted) return;
          scene.setNetwork({ nodes: layout.all, edges: model.topicEdges });
          if (chapter === 3) schedule();
        }).catch(() => { networkLoading = undefined; });
    }
    chapterPicker.value = String(next);
    openingAt = -Infinity;
    if (pageTurn && !pageTurn.writing) {
      pageTurn.index = next;
    } else {
      pageTurn = { index: next, from: chapter, started: performance.now(), ink: Math.max(0, lastInk), writing: false };
    }
    schedule();
  }

  const sizes = new ResizeObserver(refit);
  sizes.observe(canvas);
  window.addEventListener("resize", refit, { ...options, passive: true });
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
    const start = event.target.closest("[data-welcome-start]");
    if (start && !event.defaultPrevented && event.button === 0 &&
        !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
        !reduced.matches && !document.hidden) {
      if (launchWelcomeMap(main, stage, canvas, start.hash, reduced)) event.preventDefault();
      return;
    }
    const button = event.target.closest("button");
    if (button?.dataset.chapter !== undefined) goToChapter(Number(button.dataset.chapter));
  }, options);
  chapterPicker.addEventListener("change", () => goToChapter(Number(chapterPicker.value)), options);
  previousPage.addEventListener("click", () => {
    const current = pageTurn?.index ?? chapter;
    if (current > 0) goToChapter(current - 1);
  }, options);
  nextPage.addEventListener("click", () => {
    const current = pageTurn?.index ?? chapter;
    goToChapter(current === lastChapter ? 0 : current + 1);
  }, options);

  surface.addEventListener("pointermove", event => {
    if (chapter || event.pointerType === "touch" || reduced.matches || !playing) return;
    const bounds = surface.getBoundingClientRect();
    aim.x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
    aim.y = (event.clientY - bounds.top) / bounds.height * 2 - 1;
  }, { ...options, passive: true });
  surface.addEventListener("pointerleave", () => { aim.x = aim.y = 0; }, options);
  surface.addEventListener("pointerdown", event => {
    if (chapter !== 0 || waitingForEntrance || orbitsInTransit || !playing || reduced.matches || event.button !== 0) return;
    const bounds = canvas.getBoundingClientRect();
    if (event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom) {
      pulseAt = time;
      schedule();
    }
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
    lastPaint = undefined;
    play.setAttribute("aria-pressed", String(playing));
    play.innerHTML = icon(playing ? "pause" : "play");
    schedule();
  }, options);

  updateNumbers();
  syncMotion();
  const showTopicCounts = () => { void updateTopicCounts().catch(console.error); };
  if (preview) document.addEventListener("quabla:app-ready", showTopicCounts, { ...options, once: true });
  else showTopicCounts();
  void (async () => {
    const full = await loadFullProblemSummary().catch(() => null);
    const catalog = full ? null : await loadOpenProblemCatalog().catch(() => null);
    if (controller.signal.aborted) return;
    const rows = catalog?.version === 1 && Array.isArray(catalog.rows) ? catalog.rows : [];
    if (full) {
      totals.mathProblems = full.mathematics;
      totals.physicsProblems = full.physics;
      stage.querySelector("[data-welcome-problem-label]").textContent = "Задачі в усьому архіві";
    } else if (rows.length) {
      totals.mathProblems = rows.filter(row => row[14] === "mathematics").length;
      totals.physicsProblems = rows.filter(row => row[14] === "physics").length;
    } else return;
    totals.problems = totals.mathProblems + totals.physicsProblems;
    updateNumbers();
  })();

  return () => {
    controller.abort();
    sizes.disconnect();
    cancelAnimationFrame(frame);
    scene?.dispose();
  };
}
