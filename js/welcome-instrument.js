import { limit, mix, TAU } from "./welcome-chalk.js";
import { orbitWidth } from "./welcome-orbits.js";

const centerX = orbitWidth / 2;
const centerY = 157;
const rings = [
  { x: -108, radius: 57, width: 19, color: "math", speed: .31 },
  { x: -39, radius: 70, width: 15, color: "physics", speed: -.39 },
  { x: 34, radius: 66, width: 18, color: "cs", speed: .34 },
  { x: 105, radius: 54, width: 18, color: "program", speed: -.27 },
];
const crestFrame = [[28, 31.75], [19.4, 36.7], [5, 28.4], [5, 11.6], [19.4, 3.3], [33.8, 11.6], [33.8, 26.2]];
const crestLetter = [[19.4, 10.9], [27.3, 15.4], [27.3, 24.6], [19.4, 29.1], [11.5, 24.6], [11.5, 15.4], [19.4, 10.9]];
const crestTail = [[21.4, 21.35], [34.75, 34.7]];
const cubeVertices = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
const cubeEdges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
const tetraVertices = [[0, -1.35, 0], [1, .8, -.65], [-1, .8, -.65], [0, .8, 1.18]];
const tetraEdges = [[0, 1], [0, 2], [0, 3], [1, 2], [2, 3], [3, 1]];
const links = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5], [4, 6]];
const ease = value => {
  const t = limit(value);
  return t * t * (3 - 2 * t);
};
const polar = (x, radius, angle) => [x, radius * Math.cos(angle), radius * Math.sin(angle)];

function makeCamera(time, pointer, magnification) {
  const yaw = .59 + .10 * Math.sin(time * .48) + .21 * pointer.x;
  const pitch = -.055 + .08 * Math.sin(time * .55) + .14 * pointer.y;
  const roll = -.42 + .03 * Math.cos(time * .78) + .04 * pointer.x;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const cr = Math.cos(roll), sr = Math.sin(roll);
  return (x, y, z) => {
    const across = x * cy + z * sy;
    const depth = z * cy - x * sy;
    const rise = y * cp - depth * sp;
    const distance = y * sp + depth * cp;
    const scale = magnification * 790 / (790 - distance);
    return [centerX + (across * cr - rise * sr) * scale, centerY + (rise * cr + across * sr) * scale, distance, scale];
  };
}

function makeRing(ring, segments) {
  const w = ring.width / 2, r = ring.radius;
  const profile = [
    [-w, r - 10, "front"], [-w, r - 1, "bevel"], [-w + 4, r + 3, "bright"],
    [-w + 6, r + 3, "band"], [w - 4, r + 3, "bevel"], [w, r, "back"],
    [w, r - 10, "interior"],
  ];
  const vertices = profile.flatMap(([x, radius]) => Array.from({ length: segments }, (_, index) => polar(x, radius, index * TAU / segments)));
  const faces = [];
  for (let step = 0; step < profile.length; step++) {
    const next = (step + 1) % profile.length;
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      faces.push({
        points: [step * segments + i, step * segments + j, next * segments + j, next * segments + i],
        angle: (i + .5) * TAU / segments,
        surface: profile[step][2],
        tooth: step === 3 && i % 4 === 0,
      });
    }
  }
  return { ...ring, vertices, faces };
}

const models = { regular: rings.map(ring => makeRing(ring, 24)), compact: rings.map(ring => makeRing(ring, 16)) };
const materialCache = new WeakMap();
const glowCache = new WeakMap();
const metal = {
  front: [88, 115, 151], bevel: [128, 161, 203], bright: [171, 198, 232],
  band: [57, 76, 105], back: [73, 95, 127], interior: [28, 45, 71],
};

function materials(palette) {
  if (!materialCache.has(palette)) {
    const finishes = {};
    for (const { color } of rings) {
      const tint = palette[color].match(/[\da-f]{2}/gi)?.map(hex => parseInt(hex, 16));
      const rgb = tint?.length === 3 ? tint : metal.bright;
      const bases = { ...metal, signal: metal.bevel.map((channel, index) => mix(channel, rgb[index], .61)) };
      finishes[color] = Object.fromEntries(Object.entries(bases).map(([surface, base]) => [surface,
        Array.from({ length: 12 }, (_, shade) => "rgb(" + base.map(channel => Math.round(channel * (.60 + shade * .052))).join(",") + ")"),
      ]));
    }
    materialCache.set(palette, finishes);
  }
  return materialCache.get(palette);
}

function glowSprites(palette) {
  if (!glowCache.has(palette)) {
    const glows = new Map();
    if (typeof document !== "undefined") {
      for (const { color } of rings) {
        const tint = palette[color];
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = 48;
        const context = sprite.getContext("2d");
        if (!context) continue;
        const gradient = context.createRadialGradient(24, 24, 1, 24, 24, 24);
        gradient.addColorStop(0, tint);
        gradient.addColorStop(.22, tint + "7a");
        gradient.addColorStop(.53, tint + "33");
        gradient.addColorStop(1, tint + "00");
        context.fillStyle = gradient;
        context.fillRect(0, 0, 48, 48);
        glows.set(tint, sprite);
      }
    }
    glowCache.set(palette, glows);
  }
  return glowCache.get(palette);
}

function visibleFace(points) {
  const [a, b, c] = points;
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > .10;
}

function addFace(queue, points, fill, outline, opacity, twoSided = false) {
  if (!twoSided && !visibleFace(points)) return;
  const depth = points.reduce((sum, point) => sum + point[2], 0) / points.length;
  queue.push({ depth, points, fill, outline, opacity, closed: true });
}

function addLine(queue, points, outline, opacity, weight = .8) {
  const depth = points.reduce((sum, point) => sum + point[2], 0) / points.length;
  queue.push({ depth, points, outline, opacity, weight });
}

function addRings(queue, project, palette, time, build, alpha, compact) {
  const group = compact ? models.compact : models.regular;
  const colors = materials(palette);
  for (const [index, ring] of group.entries()) {
    const join = ease((build - index * .08) / .68);
    const spin = time * ring.speed + index * .43 + (1 - join) * (index % 2 ? -.96 : 1.1);
    const sin = Math.sin(spin), cos = Math.cos(spin);
    const x = ring.x * (1.42 - .35 * join);
    const radius = .71 + .41 * join;
    const points = ring.vertices.map(([along, y, z]) => project(x + along, (y * cos - z * sin) * radius, (y * sin + z * cos) * radius));
    for (const face of ring.faces) {
      const shade = Math.round(5.5 + 5.4 * Math.cos(face.angle + spin + 1.8));
      const surface = face.tooth ? "signal" : face.surface;
      addFace(queue, face.points.map(i => points[i]), colors[ring.color][surface][shade], "#172539", alpha);
    }
    const marks = compact ? 14 : 28;
    for (let i = 0; i < marks; i++) {
      const angle = i * TAU / marks + spin;
      const longer = i % (compact ? 4 : 7) === 0;
      const tick = [ring.radius - 2, ring.radius - (longer ? 8 : 5)].map(r => project(...polar(x - ring.width / 2 - .45, radius * r, angle)));
      addLine(queue, tick, longer ? palette[ring.color] : "#9db1cf", alpha * (longer ? .88 : .47), longer ? 1.25 : .58);
    }
    const scan = spin * 1.7 - index * 1.41;
    for (let segment = 0; segment < 6; segment++) {
      const points = [scan + segment * .11, scan + (segment + 1) * .11]
        .map(angle => project(...polar(x - ring.width / 2 - .8, (ring.radius - 9.2) * radius, angle)));
      addLine(queue, points, palette[ring.color], alpha * (.45 + .09 * segment), 1.48);
    }
  }
}

function addHousing(queue, project, palette, build, alpha, compact) {
  const stations = [-112, -44, 34, 112];
  const components = compact ? 5 : 8;
  const radius = x => 82 - .00115 * x * x + (1 - build) * 9;
  for (let section = 0; section < stations.length - 1; section++) {
    const from = stations[section] + 10, to = stations[section + 1] - 7;
    for (let strip = 0; strip < components; strip++) {
      const start = 2.29 + strip * 1.35 / components;
      const end = 2.29 + (strip + 1) * 1.35 / components;
      const roundAt = (x, angle, lip = 0) => project(...polar(x, radius(x) + lip, angle));
      const points = [roundAt(from, start), roundAt(from, end), roundAt(to, end), roundAt(to, start)];
      const highlight = Math.round(20 * Math.sin((strip + .4) * Math.PI / components));
      addFace(queue, points, `rgb(${56 + highlight}, ${77 + highlight}, ${105 + highlight})`, "#21314b", alpha, true);
      if (strip === 0 || strip === components - 1) {
        const angle = strip === 0 ? start : end;
        addLine(queue, [roundAt(from + 2, angle, 1), roundAt(to - 2, angle, 1)], palette.math, alpha * .59, 1.08);
      }
    }
    for (let mark = 0; mark < 5; mark++) {
      const x = from + 7 + mark * 3.1;
      const strokes = [2.53, 2.69].map(angle => project(...polar(x, radius(x) + .45, angle)));
      addLine(queue, strokes, "#b1c9e7", alpha * (mark === 0 ? .71 : .39), .7);
    }
  }
}

function addBraces(queue, project, palette, build, alpha) {
  const ends = [-112, -59, -22, 17, 55, 112];
  const radius = x => 81 - .00115 * x * x + (1 - build) * 12;
  for (const angle of [-.83, .98, 3.44]) {
    for (let index = 0; index < ends.length - 1; index++) {
      const x = ends[index] + 2, to = ends[index + 1] - 2;
      const point = (at, edge, lift = 0) => project(...polar(at, radius(at) + lift, angle + edge));
      const corners = [point(x, -.064), point(to, -.064), point(to, .064), point(x, .064)];
      addFace(queue, corners, index % 2 ? "#405876" : "#516a88", "#172536", alpha, true);
      addLine(queue, [point(x + 3, -.06, .6), point(to - 3, -.06, .6)], palette.math, alpha * .46);
      for (const at of [x + 4, to - 4]) {
        const dot = point(at, 0, 1.2);
        queue.push({ depth: dot[2] + .7, point: dot, color: "#9bb3d1", radius: 1.38, opacity: alpha * .64, pin: true });
      }
    }
  }
}

function addCore(queue, project, palette, time, alpha) {
  const pulse = .88 + .12 * Math.sin(time * 2.5);
  const tilt = .16 * Math.sin(time * .92);
  const pin = ([a, b], plane) => {
    const y = (b - 20) * 2.16;
    return project((a - 19.4) * 2.16, y * Math.cos(tilt) - plane * Math.sin(tilt), y * Math.sin(tilt) + plane * Math.cos(tilt));
  };
  const front = crestFrame.map(point => pin(point, 22));
  const back = crestFrame.map(point => pin(point, -15));
  for (let i = 0; i < front.length - 1; i++) {
    addFace(queue, [back[i], back[i + 1], front[i + 1], front[i]], palette.math, null, alpha * .10, true);
    addLine(queue, [back[i], front[i]], palette.physics, alpha * .35, .85);
  }
  addFace(queue, front, "#182c49", null, alpha * .83, true);
  addLine(queue, back, palette.physics, alpha * .54, 1.08);
  addLine(queue, front, palette.math, alpha * pulse, 2.12);
  addLine(queue, crestLetter.map(point => pin(point, 24)), palette.ink, alpha, 3.35);
  addLine(queue, crestTail.map(point => pin(point, 24)), palette.ink, alpha, 3.28);
}

let randomState = 142857;
function random() {
  randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
  return randomState / 4294967296;
}
const sparks = Array.from({ length: 80 }, (_, index) => ({
  start: random(), angle: random() * TAU, spread: .28 + .72 * random(),
  speed: .16 + random() * .095, radius: .66 + random() * 2.3, field: rings[index % 4].color,
}));
const outlet = [[154, -12, 8], [189, -38, 15], [192, 14, -17], [218, -21, 23], [230, 25, 12], [251, -31, -4], [251, 39, -14]];
const outletLayers = [0, 1, 1, 2, 2, 3, 3];

function beamPoint(progress, angle, spread, age) {
  const intake = 1 - ease(progress / .31);
  const exit = ease((progress - .72) / .28);
  const r = (16 + 34 * intake + 44 * exit) * spread;
  const coil = angle + progress * 4.9 + age * .60;
  return [-232 + 490 * progress, Math.cos(coil) * r + exit * 5, Math.sin(coil) * r];
}

function addFlow(queue, project, palette, time, alpha, compact) {
  for (let i = 0; i < (compact ? 46 : sparks.length); i++) {
    const spark = sparks[i];
    const t = (time * spark.speed + spark.start) % 1;
    const glow = ease(t / .105) * (1 - ease((t - .88) / .12));
    const point = project(...beamPoint(t, spark.angle, spark.spread, time));
    const color = palette[spark.field];
    const lit = .40 + .60 * ease((t - .17) / .31);
    const bubble = i % 6 === 0;
    const radius = spark.radius * (bubble ? 1.63 : 1.18) * mix(.77, 1.25, ease((t - .17) / .56));
    queue.push({ depth: point[2], color, point, radius, opacity: alpha * glow * lit, bubble });
    if (i % 4 === 0 && t > .13) {
      const tail = project(...beamPoint(Math.max(0, t - .016 - spark.spread * .018), spark.angle, spark.spread, time - .11));
      addLine(queue, [tail, point], color, alpha * glow * .51, .74 + spark.radius * .31);
    }
  }
  // A brighter, faster spray starts at the last ring instead of crossing the full chamber.
  for (let index = 0; index < (compact ? 11 : 22); index++) {
    const spark = sparks[79 - index];
    const age = (time * (.64 + spark.speed) + spark.start) % 1;
    const spread = spark.spread * (.7 + age * .51);
    const point = project(...beamPoint(.69 + age * .29, spark.angle, spread, time));
    const opacity = ease(age / .13) * (1 - ease((age - .41) / .59));
    queue.push({ depth: point[2], point, color: palette[spark.field], radius: spark.radius * 1.15, opacity: alpha * opacity });
  }
  for (let index = 0; index < (compact ? 9 : 15); index++) {
    const orbit = sparks[index * 3];
    const age = (time * (orbit.speed * 1.66) + orbit.start) % 1;
    const progress = age * .34;
    const [x, y, z] = beamPoint(progress, orbit.angle, orbit.spread + .17, time);
    const size = 6.6 + 7 * orbit.spread - age * 3.3;
    const a = time * (index % 2 ? 1.24 : -.91) + orbit.angle;
    const cos = Math.cos(a), sin = Math.sin(a);
    const fade = ease(age / .24) * (1 - ease((age - .69) / .31));
    const cube = index % 3 !== 0;
    const points = (cube ? cubeVertices : tetraVertices).map(([u, v, w]) => project(
      x + size * (u * cos - w * sin), y + size * (v * .83 + u * .22), z + size * (u * sin + w * cos),
    ));
    for (const [a, b] of cube ? cubeEdges : tetraEdges) {
      addLine(queue, [points[a], points[b]], palette[orbit.field], alpha * fade * .67, .88);
    }
  }
}

function addConnections(queue, project, palette, time, pulseAge, alpha) {
  const points = outlet.map(([x, y, z], index) => project(x, y + 2.4 * Math.sin(time * 1.6 + index), z));
  const arrival = pulseAge - 1.13;
  for (const [index, [a, b]] of links.entries()) {
    const first = points[a], last = points[b];
    const field = palette[rings[b % rings.length].color];
    const sweep = limit((arrival - outletLayers[a] * .23) / .32);
    const light = Math.sin(sweep * Math.PI);
    const t = light > .01 ? sweep : (time * .47 + index * .21) % 1;
    const point = first.map((coordinate, axis) => mix(coordinate, last[axis], t));
    addLine(queue, [first, last], field, alpha * (.42 + light * .55), .69 + light * .7);
    queue.push({ depth: point[2], point, color: field, radius: 1.45 + light * 1.7, opacity: alpha * Math.sin(t * Math.PI) });
  }
  for (const [index, point] of points.entries()) {
    const light = Math.sin(limit((arrival - outletLayers[index] * .23) / .42) * Math.PI);
    queue.push({ depth: point[2], point, color: palette[rings[index % rings.length].color], radius: 2.35 + light * 2, opacity: alpha * (.78 + light * .22), bubble: true });
  }
}

function addPulse(queue, project, palette, time, age, alpha, compact) {
  if (!(age >= 0 && age < 1.45)) return;
  const t = age / 1.45;
  const opacity = alpha * ease(t / .12) * (1 - ease((t - .76) / .24));
  for (const [index, { color }] of rings.entries()) {
    const angle = index * TAU / 4;
    const steps = compact ? 3 : 6;
    const points = Array.from({ length: steps + 1 }, (_, i) => project(...beamPoint(limit(t - .06 + i * .06 / steps), angle, .85, time)));
    addLine(queue, points, palette[color], opacity * .85, 1.65);
    const point = points.at(-1);
    queue.push({ depth: point[2], point, color: palette[color], radius: 3.65, opacity, bubble: true });
  }
}

function drawPath(context, points, closed = false) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) context.lineTo(points[i][0], points[i][1]);
  if (closed) context.closePath();
}

function drawParticle(context, item, glows) {
  const [x, y, , scale] = item.point;
  const radius = item.radius * scale;
  context.fillStyle = item.color;
  const glow = glows.get(item.color);
  if (glow && !item.pin) {
    const spread = 3.25 + radius * (item.bubble ? 2.05 : 1.76);
    context.globalAlpha = item.opacity * (item.bubble ? .48 : .59);
    context.drawImage(glow, x - spread, y - spread, spread * 2, spread * 2);
  } else if (!item.pin) {
    context.globalAlpha = item.opacity * .17;
    context.beginPath();
    context.arc(x, y, radius + (item.bubble ? 3.1 : 1.65), 0, TAU);
    context.fill();
  }
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.globalAlpha = item.opacity * (item.bubble ? .23 : 1);
  context.fill();
  if (item.bubble) {
    context.strokeStyle = item.color;
    context.lineWidth = .86;
    context.globalAlpha = item.opacity;
    context.stroke();
    context.beginPath();
    context.arc(x - .13 * radius, y - .12 * radius, .59 * radius, Math.PI * 1.05, Math.PI * 1.55);
    context.strokeStyle = "#f4f9ff";
    context.stroke();
  } else if (item.radius > 2.5 && !item.pin) {
    context.globalAlpha = item.opacity * .83;
    context.fillStyle = "#f2fbff";
    context.beginPath();
    context.arc(x - radius * .17, y - radius * .14, radius * .46, 0, TAU);
    context.fill();
  }
}

function paintQueue(context, queue, glows) {
  queue.sort((a, b) => a.depth - b.depth);
  for (const item of queue) {
    if (item.opacity < .014) continue;
    if (item.point) {
      drawParticle(context, item, glows);
      continue;
    }
    context.globalAlpha = item.opacity;
    drawPath(context, item.points, item.closed);
    if (item.fill) {
      context.fillStyle = item.fill;
      context.fill();
    }
    if (item.outline) {
      context.strokeStyle = item.outline;
      context.lineWidth = item.weight ?? .62;
      context.stroke();
    }
  }
}

function paintOpticalField(context, project, palette, time, alpha) {
  const center = project(2, 0, 0);
  const field = context.createRadialGradient(center[0], center[1], 8, center[0], center[1], 169);
  field.addColorStop(0, "#a4c8ff42");
  field.addColorStop(.52, "#6097e81a");
  field.addColorStop(1, "#4d82cc00");
  context.globalAlpha = alpha * .72;
  context.fillStyle = field;
  context.fillRect(centerX - 190, centerY - 157, 380, 314);

  const exit = project(123, 0, 0);
  const halo = context.createRadialGradient(exit[0], exit[1], 2, exit[0], exit[1], 75);
  halo.addColorStop(0, "#b6f7e16b");
  halo.addColorStop(.45, "#8bdcd52e");
  halo.addColorStop(1, "#81d1e800");
  context.fillStyle = halo;
  context.fillRect(exit[0] - 75, exit[1] - 75, 150, 150);

  for (let index = 0; index < rings.length; index++) {
    const { color } = rings[index];
    const phase = index * TAU / 4 + .18;
    const points = Array.from({ length: 19 }, (_, i) => project(...beamPoint(.52 + .46 * i / 18, phase, .67, time * .37)));
    context.strokeStyle = palette[color];
    context.globalAlpha = alpha * (.27 + .10 * Math.sin(time * 1.6 - phase));
    context.lineWidth = .88;
    drawPath(context, points);
    context.stroke();
  }
}

export function paintWelcomeInstrument(context, palette, { time, pointer, compact, build, pulseAge }) {
  if (build <= 0) return;
  const alpha = ease(build / .66);
  const project = makeCamera(time, pointer, mix(.97, compact ? 1.19 : 1.16, build));
  const waveAge = pulseAge < 2.4 ? pulseAge : (time + .4) % 5.2;
  const queue = [];
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  paintOpticalField(context, project, palette, time, alpha);
  addBraces(queue, project, palette, build, alpha * ease((build - .15) / .66));
  addRings(queue, project, palette, time, build, alpha, compact);
  addHousing(queue, project, palette, build, alpha * ease((build - .28) / .63), compact);
  addCore(queue, project, palette, time, alpha);
  addFlow(queue, project, palette, time, alpha, compact);
  addConnections(queue, project, palette, time, waveAge, alpha * ease((build - .26) / .66));
  addPulse(queue, project, palette, time, waveAge, alpha, compact);
  paintQueue(context, queue, glowSprites(palette));
  context.restore();
}
