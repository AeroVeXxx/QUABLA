import { disciplines } from "./data.js";
import { all, inLevel } from "./graph-layout.js";
import { translateText } from "./interface-language.js";
import { pendulumDuration, pendulumTrace, timeSample } from "./lab-models.js";
import { topicEdges } from "./topic-network.js";
import { chalkPoint, chalkRing, curve, ellipse, label, limit, lineInk, stroke, TAU, writeChalk } from "./welcome-chalk.js";
import { paintWelcomeInstrument } from "./welcome-instrument.js";
import { orbitHeight as artHeight, orbitWidth as artWidth, paintWelcomeOrbits } from "./welcome-orbits.js";

export const welcomeTopics = [
  { id: "phase-space", label: "Фазовий простір" },
  { id: "nonlinear-pendulum", label: "Нелінійний маятник" },
  { id: "verlet", label: "Інтегратор Верле" },
];

const topics = inLevel(2);
export const welcomeDisciplineCounts = Object.fromEntries(disciplines.map(({ id }) =>
  [id, topics.filter(topic => topic.d === id).length]));
const fieldColors = ["math", "physics", "cs", "program"];
const cross = (x, y, width, height) => [[[x - width, y], [x + width, y]], [[x, y - height], [x, y + height]]];
const circled = (x, y, radius, start, color, options) =>
  stroke(curve(ellipse(x, y, radius), 20), start, start + .15, color, options);

function opening() {
  return {
    strokes: cross(270, 157, 208, 138).map(line => stroke(line, .02, .28, "ink", { alpha: .24, width: .8, dash: true })),
    labels: [],
    drawWhileWriting: true,
    animate(context, palette, state) {
      const opacity = 1 - limit((state.build - .08) / .65);
      paintWelcomeOrbits(context, palette, { ...state, progress: state.orbitProgress, opacity });
      paintWelcomeInstrument(context, palette, state);
    },
  };
}

function disciplinesOnBoard() {
  const rose = fraction => {
    const angle = fraction * TAU;
    const radius = 52 * Math.cos(3 * angle);
    return [137 + radius * Math.cos(angle), 84 + radius * Math.sin(angle)];
  };
  const wave = fraction => [310 + 188 * fraction, 87 - 31 * Math.sin(TAU * 1.6 * fraction)];
  const graph = [[56, 270], [101, 207], [156, 223], [206, 198], [214, 268]];
  const bits = [[307, 266], [333, 266], [333, 218], [370, 218], [370, 266], [402, 266],
    [402, 218], [474, 218], [474, 266], [500, 266]];
  const strokes = [
    stroke([[270, 14], [270, 310]], .01, .25, "ink", { alpha: .20, width: .75, dash: true }),
    stroke([[39, 163], [501, 163]], .06, .40, "ink", { alpha: .24, width: .8, dash: true }),
    ...cross(137, 84, 67, 65).map(line => stroke(line, .11, .42, "math", { alpha: .25, width: .85 })),
    stroke(curve(rose, 86), .20, .73, "math", { width: 1.9 }),
    stroke([[300, 87], [510, 87]], .19, .62, "physics", { alpha: .42, width: .8 }),
    stroke([[310, 39], [310, 132]], .19, .45, "physics", { alpha: .38, width: .8 }),
    stroke(curve(wave, 72), .23, .78, "physics", { width: 2.1 }),
    stroke(bits, .44, .93, "program", { width: 2.2 }),
  ];
  for (const [index, [a, b]] of [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4]].entries()) {
    strokes.push(stroke([graph[a], graph[b]], .36 + index * .035, .66 + index * .035, "cs", { alpha: .63 }));
  }
  for (const [index, [x, y]] of graph.entries()) strokes.push(circled(x, y, 5, .61 + index * .032, "cs", { width: 1.8 }));
  return {
    strokes,
    labels: [
      label("r = cos 3φ", 137, 139, .68, { color: "math", math: true }),
      label("x", 506, 101, .71, { color: "physics", math: true }),
      label("ψ", 297, 44, .71, { color: "physics", math: true }),
      label("1", 294, 220, .78, { color: "program", math: true }),
      label("0", 294, 267, .78, { color: "program", math: true }),
    ],
    animate(context, palette, { time, visibility, field }) {
      const markers = [
        rose((time * .14) % 1),
        wave(.5 + .5 * Math.sin(time * 1.21)),
        graph[Math.floor(time * .83) % graph.length],
        [307 + 193 * ((time * .23) % 1), 243],
      ];
      markers.forEach(([x, y], index) => {
        const selected = field === fieldColors[index];
        const alpha = visibility * (selected || !field ? .91 : .29);
        chalkPoint(context, x, y, selected ? 4.4 : 2.7, palette[fieldColors[index]], alpha);
        if (selected) chalkRing(context, x, y, 10.5 + 2 * Math.sin(time * 4), palette[field], alpha * .66);
      });
    },
  };
}

function pendulumOnBoard() {
  const length = 1.08, gravity = 9.81, amplitude = 56;
  const { nonlinear, periods } = pendulumTrace({ length, angle: amplitude, gravity, damping: 0 });
  const dt = pendulumDuration / (nonlinear.length - 1);
  const peakSpeed = Math.sqrt(2 * gravity / length * (1 - Math.cos(amplitude * Math.PI / 180)));
  const pivot = [119, 64], restLength = 143, chart = [383, 158], radius = [102, 80];
  const period = periods.large;
  const stateAt = fraction => {
    const t = fraction * period;
    const angle = timeSample(nonlinear, t / pendulumDuration);
    const before = timeSample(nonlinear, (t - dt) / pendulumDuration);
    const after = timeSample(nonlinear, (t + dt) / pendulumDuration);
    const omega = fraction <= 0 || fraction >= 1 ? 0 : (after - before) * Math.PI / 180 / (2 * dt);
    return { angle, omega };
  };
  const phasePoint = ({ angle, omega }) => [chart[0] + radius[0] * angle / amplitude, chart[1] - radius[1] * omega / peakSpeed];
  const point = angle => [
    pivot[0] + restLength * Math.sin(angle * Math.PI / 180),
    pivot[1] + restLength * Math.cos(angle * Math.PI / 180),
  ];
  const arc = fraction => point(amplitude * (2 * fraction - 1));
  const strokes = [
    stroke([[60, 63], [177, 63]], .06, .28, "ink", { alpha: .86, width: 2.1 }),
    stroke([[119, 63], [119, 224]], .19, .53, "ink", { alpha: .36, width: .89, dash: true }),
    stroke(curve(arc), .26, .68, "physics", { alpha: .61, dash: true }),
    ...cross(chart[0], chart[1], 132, 113).map(line => stroke(line, .21, .53, "ink", { alpha: .48, width: 1.02 })),
    stroke([[510, 153], [515, 158], [510, 163]], .47, .61, "ink", { alpha: .52, width: 1.02 }),
    stroke([[379, 51], [383, 45], [387, 51]], .47, .61, "ink", { alpha: .52, width: 1.02 }),
    stroke(curve(fraction => phasePoint(stateAt(fraction)), 90), .34, .91, "physics", { width: 2.1 }),
  ];
  for (let x = 63; x < 173; x += 14) {
    strokes.push(stroke([[x, 62], [x + 9, 53]], .12, .29, "ink", { alpha: .36, width: .82 }));
  }
  return {
    strokes,
    labels: [
      label("θ", 519, 174, .64, { math: true }),
      label("ω", 398, 50, .64, { math: true }),
    ],
    animate(context, palette, { time, visibility }) {
      const state = stateAt((time / period) % 1);
      const bob = point(state.angle);
      const phase = phasePoint(state);
      lineInk(context, [pivot, bob], palette.ink, 1.9, visibility);
      chalkPoint(context, ...pivot, 3.5, palette.math, visibility);
      chalkPoint(context, ...bob, 10, palette.math, visibility);
      chalkRing(context, ...bob, 12.1, palette.math, visibility * .67);
      lineInk(context, [[phase[0], chart[1]], phase, [chart[0], phase[1]]], palette.physics, .85, visibility * .45, [3, 4]);
      chalkPoint(context, ...phase, 4, palette.math, visibility);
    },
  };
}

function topicNetwork() {
  const start = [[108, 107], [267, 182], [433, 104]];
  const anchors = welcomeTopics.map(({ id }, index) => {
    const topic = all.get(id).parent;
    return { topic, point: start[index], id, color: topic.d };
  });
  const reserved = new Set(anchors.map(({ topic }) => topic));
  const strokes = [];
  const paths = [];
  for (const [branch, anchor] of anchors.entries()) {
    const connected = [];
    for (const edge of topicEdges) {
      const neighbor = edge.source === anchor.topic ? edge.topic : edge.topic === anchor.topic ? edge.source : null;
      if (!neighbor || reserved.has(neighbor)) continue;
      reserved.add(neighbor);
      connected.push(neighbor);
      if (connected.length >= 12) break;
    }
    for (const [index, neighbor] of connected.entries()) {
      const angle = index * Math.PI * (3 - Math.sqrt(5)) + branch * 1.23;
      const distance = 37 + (index % 6) * 9.2;
      const x = Math.max(21, Math.min(517, anchor.point[0] + Math.cos(angle) * distance));
      const y = anchor.point[1] + Math.sin(angle) * distance * .86;
      const time = .08 + (branch * .045) + (index % 4) * .065;
      strokes.push(stroke([anchor.point, [x, y]], time, time + .25, neighbor.d, { alpha: .29, width: .86 }));
      strokes.push(circled(x, y, 2.2, time + .17, neighbor.d, { alpha: .75, width: 1.22 }));
    }

    if (branch < anchors.length - 1) {
      const end = anchors[branch + 1].point;
      const link = progress => [
        anchor.point[0] + (end[0] - anchor.point[0]) * progress,
        anchor.point[1] + (end[1] - anchor.point[1]) * progress + (branch ? 1 : -1) * 31 * Math.sin(progress * Math.PI),
      ];
      paths.push(link);
      strokes.push(stroke(curve(link, 40), .31 + branch * .19, .67 + branch * .22, anchor.color, { width: 2.3 }));
    }
    strokes.push(circled(...anchor.point, 7.2, .57 + branch * .1, anchor.color, { width: 2.4 }));
  }
  return {
    strokes,
    labels: anchors.map(({ point, color }, index) =>
      label(translateText(welcomeTopics[index].label), point[0], point[1] + 27, .67 + index * .095, { color, size: 16, width: 155 })),
    animate(context, palette, { time, topic, visibility }) {
      const emphasis = anchors.find(anchor => anchor.id === topic);
      paths.forEach((path, index) => {
        const progress = (time * .34 + index * .43) % 1;
        const alpha = !emphasis || emphasis === anchors[index] || emphasis === anchors[index + 1] ? 1 : .26;
        chalkPoint(context, ...path(progress), 3.1, palette[anchors[index].color], visibility * alpha);
      });
      if (emphasis) chalkRing(context, ...emphasis.point, 13 + Math.sin(time * 3.5) * 1.4, palette[emphasis.color], visibility * .76);
    },
  };
}

function problemSheets() {
  const first = [[62, 43], [198, 43], [233, 77], [233, 266], [62, 266], [62, 43]];
  const second = [[293, 43], [431, 43], [466, 77], [466, 266], [293, 266], [293, 43]];
  return {
    strokes: [
      stroke(first, .06, .52, "math", { alpha: .77, width: 1.68 }),
      stroke(second, .16, .62, "physics", { alpha: .77, width: 1.68 }),
      stroke([[198, 43], [198, 77], [233, 77]], .32, .60, "math", { alpha: .71 }),
      stroke([[431, 43], [431, 77], [466, 77]], .42, .70, "physics", { alpha: .71 }),
      stroke([[80, 73], [151, 73]], .30, .59, "math", { alpha: .62, width: 1.33 }),
      stroke([[312, 73], [382, 73]], .42, .69, "physics", { alpha: .62, width: 1.33 }),
      stroke([[85, 177], [151, 99], [213, 177], [85, 177]], .31, .77, "math", { width: 1.85 }),
      stroke([[151, 99], [151, 177]], .58, .83, "ink", { alpha: .72, width: .96, dash: true }),
      stroke([[151, 166], [162, 166], [162, 177]], .63, .85, "math", { alpha: .66, width: .94 }),
      stroke([[321, 152], [443, 152]], .45, .76, "physics", { width: 1.9 }),
      stroke([[328, 152], [317, 172], [339, 172], [328, 152]], .59, .86, "physics", { width: 1.5 }),
      stroke([[435, 152], [424, 172], [446, 172], [435, 152]], .63, .88, "physics", { width: 1.5 }),
      stroke([[382, 102], [382, 145], [376, 137], [382, 145], [388, 137]], .55, .84, "program", { width: 1.83 }),
      stroke([[84, 204], [206, 204]], .67, .89, "ink", { width: .95, alpha: .31 }),
      stroke([[311, 204], [444, 204]], .68, .90, "ink", { width: .95, alpha: .31 }),
      stroke([[178, 234], [188, 243], [207, 223]], .79, 1.00, "math", { width: 2.3 }),
      stroke([[415, 234], [425, 243], [444, 223]], .82, 1.00, "physics", { width: 2.3 }),
    ],
    labels: [
      label("h", 140, 144, .68, { math: true, size: 16 }),
      label("F", 394, 114, .68, { math: true, size: 19, color: "program" }),
    ],
  };
}

let boardGrain;
function giveBoardGrain(surface) {
  if (!boardGrain) {
    const tile = document.createElement("canvas");
    tile.width = 192;
    tile.height = 136;
    const context = tile.getContext("2d");
    if (!context) return;
    const texture = context.createImageData(tile.width, tile.height);
    let seed = 1879327;
    for (let i = 0; i < texture.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const value = seed >>> 24;
      texture.data[i] = texture.data[i + 1] = texture.data[i + 2] = value > 132 ? 230 : 16;
      texture.data[i + 3] = (seed >>> 19) & 7;
    }
    context.putImageData(texture, 0, 0);
    boardGrain = "url(" + tile.toDataURL() + ")";
  }
  surface.style.setProperty("--board-grain", boardGrain);
}

export function createWelcomeScene(canvas, surface) {
  const front = canvas.getContext("2d");
  const backing = document.createElement("canvas");
  const back = backing.getContext("2d");
  if (!front || !back) return null;
  giveBoardGrain(surface);
  const style = getComputedStyle(surface);
  const palette = Object.fromEntries(["chalk", ...fieldColors].map(color =>
    [color === "chalk" ? "ink" : color, style.getPropertyValue("--board-" + color).trim()]));
  palette.font = style.fontFamily;
  const builders = [opening, disciplinesOnBoard, pendulumOnBoard, topicNetwork, problemSheets];
  const sheets = new Map();
  let cached = -1;
  let compact = false;

  function resize(width, height, useCompact) {
    const density = Math.min(window.devicePixelRatio || 1, useCompact ? 1.35 : 1.8);
    const wide = Math.max(1, Math.round(width * density));
    const high = Math.max(1, Math.round(height * density));
    if (canvas.width === wide && canvas.height === high && compact === useCompact) return;
    compact = useCompact;
    canvas.width = backing.width = wide;
    canvas.height = backing.height = high;
    cached = -1;
  }

  function fit(context) {
    const ratio = Math.min(canvas.width / artWidth, canvas.height / artHeight);
    context.setTransform(ratio, 0, 0, ratio, (canvas.width - artWidth * ratio) / 2, (canvas.height - artHeight * ratio) / 2);
  }

  function clear(context) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  function paint(state) {
    const { chapter, progress, motion } = state;
    if (!sheets.has(chapter)) sheets.set(chapter, builders[chapter]());
    const sheet = sheets.get(chapter);
    clear(front);
    if (progress === 1) {
      if (cached !== chapter) {
        clear(back);
        fit(back);
        writeChalk(back, sheet, 1, palette, compact);
        cached = chapter;
      }
      front.drawImage(backing, 0, 0);
      fit(front);
    } else {
      fit(front);
      writeChalk(front, sheet, progress, palette, compact, motion);
    }

    const visibility = limit((progress - .76) / .24);
    if (sheet.animate && (visibility || sheet.drawWhileWriting)) sheet.animate(front, palette, { ...state, visibility, compact });
  }

  function refreshLabels() {
    sheets.delete(3);
    cached = -1;
  }

  return {
    resize, paint, refreshLabels,
    dispose() { backing.width = backing.height = 0; },
  };
}
