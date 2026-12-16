import { limit, lineInk, mix, TAU } from "./welcome-chalk.js";

export const orbitWidth = 540;
export const orbitHeight = 324;
export const orbitCenter = [orbitWidth / 2, 157];
const tracks = [
  { color: "math", radius: 194, inclination: .87, heading: -.44, start: .05, speed: .154, phase: .09 },
  { color: "physics", radius: 176, inclination: 1.16, heading: .66, start: .14, speed: -.126, phase: .47 },
  { color: "cs", radius: 158, inclination: .58, heading: -1.09, start: .19, speed: .177, phase: .29 },
  { color: "program", radius: 199, inclination: -.90, heading: .38, start: .24, speed: .112, phase: .81 },
].map(track => {
  const at = orbitalPath(track);
  const samples = count => Array.from({ length: count + 1 }, (_, index) => at(track.phase + index / count));
  return { ...track, at, compactPoints: samples(36), fullPoints: samples(60) };
});
const bubbles = [
  { offset: 0, radius: 7.3, opacity: .98 },
  { offset: .037, radius: 3.9, opacity: .64 },
  { offset: .086, radius: 2.5, opacity: .52 },
];
const vertices = [[19.4, 3.3], [33.8, 11.6], [33.8, 28.4], [19.4, 36.7], [5, 28.4], [5, 11.6]];
const rim = [[28, 31.75], ...vertices.slice(3), ...vertices.slice(0, 2), [33.8, 26.2]];
const ring = [[19.4, 10.9], [27.3, 15.4], [27.3, 24.6], [19.4, 29.1], [11.5, 24.6], [11.5, 15.4], [19.4, 10.9]];
const tail = [[21.4, 21.35], [34.75, 34.7]];
const introMotes = Array.from({ length: 32 }, (_, index) => {
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  const latitude = 1 - 2 * (index + .5) / 32;
  return { angle, latitude, spread: Math.sqrt(1 - latitude ** 2), track: tracks[index % tracks.length] };
});

function ease(value) {
  const t = limit(value);
  return t * t * (3 - 2 * t);
}

function projector(yaw, pitch, roll) {
  const yawX = Math.cos(yaw), yawZ = Math.sin(yaw);
  const pitchY = Math.cos(pitch), pitchZ = Math.sin(pitch);
  const rollX = Math.cos(roll), rollY = Math.sin(roll);

  return (x, y, z, compress = 1) => {
    const across = x * yawX + z * yawZ;
    const depth = z * yawX - x * yawZ;
    const vertical = y * pitchY - depth * pitchZ;
    const distance = y * pitchZ + depth * pitchY;
    const scale = 1 / (1 - distance / 720);
    return [
      orbitCenter[0] + (across * rollX - vertical * rollY) * scale,
      orbitCenter[1] + (vertical * rollX + across * rollY) * scale * compress,
      distance,
      scale,
    ];
  };
}

function orbitalPath(track) {
  const span = Math.cos(track.inclination), depth = Math.sin(track.inclination);
  const xAxis = Math.cos(track.heading), yAxis = Math.sin(track.heading);
  return fraction => {
    const angle = TAU * fraction;
    const x = track.radius * Math.cos(angle), y = track.radius * Math.sin(angle);
    return [x * xAxis - y * span * yAxis, x * yAxis + y * span * xAxis, y * depth, .72];
  };
}

function orbitCamera(time, pointer) {
  return projector(.18 + time * .28 + pointer.x * .4, .23 + Math.sin(time * .76) * .21 + pointer.y * .28, -.09);
}

function orbitBubbles(track, path, phase, time) {
  return bubbles.map(({ offset, radius, opacity }, index) => ({
    position: path(phase - Math.sign(track.speed) * offset),
    radius: radius * (1 + .095 * Math.sin(time * 2.1 + index + track.phase * TAU)),
    opacity,
  }));
}

export function sampleWelcomeBubbles(time, pointer) {
  const camera = orbitCamera(time, pointer);
  return tracks.map(track => orbitBubbles(track, fraction => camera(...track.at(fraction)), track.phase + time * track.speed, time));
}

function trackPaths(track, camera, write, compact) {
  if (!write) return null;
  const samples = compact ? track.compactPoints : track.fullPoints;
  const end = write * (samples.length - 1);
  const whole = Math.floor(end);
  const back = new Path2D();
  const front = new Path2D();
  let previous = camera(...samples[0]);
  let previousPath = null;
  for (let index = 1; index <= Math.ceil(end); index++) {
    const point = index <= whole ? samples[index] : track.at(track.phase + write);
    const projected = camera(...point);
    const path = previous[2] + projected[2] >= 0 ? front : back;
    if (path !== previousPath) path.moveTo(previous[0], previous[1]);
    path.lineTo(projected[0], projected[1]);
    previous = projected;
    previousPath = path;
  }
  return { front, back };
}

function paintTrack(context, orbit, front, palette, opacity, boost) {
  if (!orbit.paths) return;
  const { color, paths, wake, particles, visibility } = orbit;
  const path = front ? paths.front : paths.back;
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = palette[color];
  context.lineWidth = front ? 3.9 : 2.8;
  context.globalAlpha = opacity * (front ? .14 : .075);
  context.stroke(path);
  context.lineWidth = front ? 1.65 : 1.05;
  context.globalAlpha = opacity * (front ? .77 : .34);
  context.stroke(path);
  context.restore();

  if (!visibility) return;
  if ((particles[0].position[2] >= 0) === front) {
    const scale = particles[0].position[3];
    lineInk(context, wake, palette[color], (2.25 + 1.5 * boost) * scale, opacity * visibility * (front ? .52 : .20));
    if (boost > .02) lineInk(context, wake, palette.ink, 1.18 * scale, opacity * visibility * boost * (front ? .85 : .36));
  }
}

function paintBubbles(context, orbits, front, palette, layerOpacity) {
  const visible = orbits.flatMap(({ color, particles, visibility }) => particles
    .filter(({ position }) => visibility && (position[2] >= 0) === front)
    .map(particle => ({ ...particle, color, visibility })));
  visible.sort((a, b) => a.position[2] - b.position[2]);

  for (const { position: [x, y, depth, scale], color, radius, opacity, visibility } of visible) {
    const r = radius * scale;
    const alpha = opacity * layerOpacity * visibility * mix(.56, 1, limit((depth + 145) / 290));
    paintWelcomeBubble(context, [x, y], r, palette[color], palette.ink, alpha);
  }
}

export function paintWelcomeBubble(context, [x, y], radius, color, ink, opacity, solid = 0, gloss = 1) {
  if (opacity <= .01) return;
  context.save();
  context.fillStyle = context.strokeStyle = color;
  context.globalAlpha = opacity * mix(.105, .25, solid);
  context.beginPath();
  context.arc(x, y, radius + mix(1.7, 3.2, solid), 0, TAU);
  context.fill();

  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.globalAlpha = opacity * mix(.22, .94, solid);
  context.fill();
  if (solid < .99) {
    context.globalAlpha = opacity * .88 * (1 - solid);
    context.lineWidth = Math.max(.8, radius * .18);
    context.stroke();
  }

  if (gloss > .02) {
    context.beginPath();
    context.arc(x - .07 * radius, y - .07 * radius, .68 * radius, Math.PI * 1.06, Math.PI * 1.54);
    context.strokeStyle = ink;
    context.globalAlpha = opacity * .90 * gloss;
    context.lineWidth = Math.max(.7, radius * .16);
    context.lineCap = "round";
    context.stroke();
  }
  context.restore();
}

function revealPolyline(points, progress) {
  if (!progress) return [];
  if (progress === 1) return points;
  const end = progress * (points.length - 1);
  const step = Math.floor(end);
  const [x, y] = points[step], [nextX, nextY] = points[step + 1];
  return [...points.slice(0, step + 1), [mix(x, nextX, end - step), mix(y, nextY, end - step)]];
}

function paintCrest(context, palette, time, pointer, progress, scale) {
  if (progress <= .20) return;
  const project = projector(
    .39 + .39 * Math.sin(time * .65) + pointer.x * .47,
    .14 + .22 * Math.sin(time * .58) + pointer.y * .33,
    -.05 + .095 * Math.sin(time * .41) + pointer.x * .06,
  );
  const face = (points, depth) => points.map(([x, y]) => project((x - 19.4) * 3.6 * scale, (y - 20) * 3.6 * scale, depth * scale));
  const front = face(vertices, 16), back = face(vertices, -14);
  const volume = limit((progress - .20) / .22);
  context.save();
  context.fillStyle = palette.math;
  for (let i = 0; i < vertices.length; i++) {
    const next = (i + 1) % vertices.length;
    const side = [back[i], back[next], front[next], front[i]];
    const visibility = limit((front[i][2] + front[next][2]) / 135 + .3);
    context.globalAlpha = volume * (.04 + visibility * .10);
    context.beginPath();
    context.moveTo(side[0][0], side[0][1]);
    for (const [x, y] of side.slice(1)) context.lineTo(x, y);
    context.closePath();
    context.fill();
    lineInk(context, [back[i], front[i]], palette.math, 1.18, volume * (.25 + visibility * .42));
  }
  context.restore();
  lineInk(context, [...back, back[0]], palette.math, 1.16, volume * .48, [2.4, 2.1]);
  lineInk(context, revealPolyline(face(rim, 16), volume), palette.math, 2.35, .92);
  lineInk(context, revealPolyline(face(ring, 17), limit((progress - .42) / .36)), palette.ink, 3.75, .98);
  lineInk(context, revealPolyline(face(tail, 17), limit((progress - .76) / .19)), palette.ink, 4.3, .98);
}

export function paintWelcomeOrbits(context, palette, {
  time, progress, pointer = { x: 0, y: 0 }, compact, opacity = 1, bubbleOpacity = opacity, crestScale = 1, boost = 0, opening = 0,
}) {
  if (!progress) return;
  const camera = opacity || bubbleOpacity ? orbitCamera(time, pointer) : null;
  const visibility = limit((progress - .52) / .38);
  const orbits = !camera ? [] : tracks.map(track => {
    const path = fraction => camera(...track.at(fraction));
    const write = limit((progress - track.start) / .59);
    const phase = track.phase + time * track.speed;
    return {
      color: track.color,
      paths: opacity ? trackPaths(track, camera, write, compact) : null,
      particles: visibility ? orbitBubbles(track, path, phase, time) : [],
      wake: opacity && visibility ? Array.from({ length: 7 }, (_, index) => path(phase - (6 - index) * track.speed * .07)) : [],
      visibility,
    };
  });
  for (const orbit of orbits) paintTrack(context, orbit, false, palette, opacity, boost);
  if (bubbleOpacity) paintBubbles(context, orbits, false, palette, bubbleOpacity);
  paintCrest(context, palette, time, pointer, progress, crestScale);
  for (const orbit of orbits) paintTrack(context, orbit, true, palette, opacity, boost);
  if (bubbleOpacity) paintBubbles(context, orbits, true, palette, bubbleOpacity);
  if (opening && camera) paintOrbitHeads(context, palette, camera, progress, opening);
}

function paintOrbitHeads(context, palette, camera, progress, intensity) {
  for (const track of tracks) {
    const write = limit((progress - track.start) / .59);
    if (write <= 0 || write >= 1) continue;
    const angle = track.phase + write;
    const tip = camera(...track.at(angle));
    const wake = Array.from({ length: 5 }, (_, index) => camera(...track.at(angle - Math.min(write, (4 - index) * .012))));
    lineInk(context, wake, palette[track.color], 3.8 * tip[3], intensity * .65);
    paintWelcomeBubble(context, tip, 3.8 * tip[3], palette[track.color], palette.ink, intensity, .66, 0);
  }
}

function paintAssembly(context, palette, elapsed, compact) {
  if (elapsed >= 1000) return;
  const arrive = ease((elapsed - 80) / 590);
  const alpha = ease(elapsed / 165) * (1 - ease((elapsed - 475) / 525));
  const project = projector(-.7 + 1.05 * arrive, .51 - .32 * arrive, -.17 + .15 * arrive);
  const radius = mix(242, 74, arrive);
  const count = compact ? 16 : introMotes.length;
  for (let index = 0; index < count; index++) {
    const { angle, latitude, spread, track } = introMotes[index];
    const radiusAt = radius * (index % 3 === 0 ? .84 : 1);
    const turn = angle + elapsed * (.00038 + (index % 3) * .00016);
    const x = radiusAt * spread * Math.cos(turn), z = radiusAt * spread * Math.sin(turn);
    const y = radiusAt * latitude;
    const point = project(x, y, z, .85);
    const light = alpha * (.31 + .58 * limit((point[2] + 80) / 170));
    const color = palette[track.color];
    const trail = 1.03 + (1 - arrive) * .16;
    lineInk(context, [project(x * trail, y * trail, z * trail, .85), point], color, 1, light * .52);
    paintWelcomeBubble(context, point, (index % 4 ? 1.65 : 2.9) * point[3], color, palette.ink, light, .8, 0);
  }
}

function orbitBounds(element) {
  const box = element.getBoundingClientRect();
  const scale = Math.min(box.width / orbitWidth, box.height / orbitHeight);
  const width = orbitWidth * scale, height = orbitHeight * scale;
  return { x: box.left + (box.width - width) / 2, y: box.top + (box.height - height) / 2, width, height };
}

export function createEntranceOrbits(canvas) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const style = getComputedStyle(canvas);
  const palette = Object.fromEntries(tracks.map(({ color }) => [color, style.getPropertyValue("--board-" + color).trim()]));
  palette.ink = style.getPropertyValue("--board-chalk").trim();
  let painted = false;
  let compact;
  let clearBox;

  function resize(width, height) {
    compact = width < 440 || matchMedia("(pointer: coarse)").matches;
    const budget = compact ? 160_000 : 460_000;
    const density = Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.5, Math.sqrt(budget / (width * height)));
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    const scale = Math.min(canvas.width / orbitWidth, canvas.height / orbitHeight);
    const x = (canvas.width - orbitWidth * scale) / 2;
    const y = (canvas.height - orbitHeight * scale) / 2;
    context.setTransform(scale, 0, 0, scale, x, y);
    clearBox = [-x / scale, -y / scale, canvas.width / scale, canvas.height / scale];
  }
  resize(canvas.clientWidth, canvas.clientHeight);

  function paint(elapsed) {
    context.clearRect(...clearBox);
    const drawing = ease(elapsed / 690);
    const time = elapsed / 1000 + .62 * (1 - Math.exp(-elapsed / 350));
    paintAssembly(context, palette, elapsed, compact);
    paintWelcomeOrbits(context, palette, {
      time,
      progress: .18 + .82 * drawing,
      opening: 1 - ease((elapsed - 580) / 340),
      crestScale: mix(.87, 1, drawing),
      boost: .64 * (1 - ease((elapsed - 620) / 520)),
      compact,
    });
    if (!painted) {
      canvas.setAttribute("data-ready", "");
      painted = true;
    }
    return time;
  }

  function glideTo(target) {
    const from = orbitBounds(canvas);
    const destination = orbitBounds(target);
    if (!from.width || !destination.width) return null;
    resize(destination.width, destination.height);
    canvas.className = "app-entrance-flight";
    canvas.style.width = destination.width + "px";
    canvas.style.height = destination.height + "px";
    const arcHeight = Math.min(22, Math.abs(from.x - destination.x) * .09);
    const move = progress => {
      const t = progress * progress * (3 - 2 * progress);
      const arch = arcHeight * 4 * t * (1 - t);
      const x = mix(from.x, destination.x, t), y = mix(from.y, destination.y, t) - arch;
      const scale = mix(from.width, destination.width, t) / destination.width;
      canvas.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    };
    move(0);
    document.body.append(canvas);
    return move;
  }

  return { paint, glideTo, get compact() { return compact; } };
}
