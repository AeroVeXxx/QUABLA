import { limit, lineInk, mix, TAU } from "./welcome-chalk.js";

export const orbitWidth = 540;
export const orbitHeight = 324;
export const orbitCenter = [orbitWidth / 2, 157];
const tracks = [
  { color: "math", radius: 194, inclination: .87, heading: -.44, start: .05, speed: .154, phase: .09 },
  { color: "physics", radius: 176, inclination: 1.16, heading: .66, start: .14, speed: -.126, phase: .47 },
  { color: "cs", radius: 158, inclination: .58, heading: -1.09, start: .19, speed: .177, phase: .29 },
  { color: "program", radius: 199, inclination: -.90, heading: .38, start: .24, speed: .112, phase: .81 },
];
const bubbles = [
  { offset: 0, radius: 7.3, opacity: .98 },
  { offset: .037, radius: 3.9, opacity: .64 },
  { offset: .086, radius: 2.5, opacity: .52 },
];
const vertices = [[19.4, 3.3], [33.8, 11.6], [33.8, 28.4], [19.4, 36.7], [5, 28.4], [5, 11.6]];
const rim = [[28, 31.75], ...vertices.slice(3), ...vertices.slice(0, 2), [33.8, 26.2]];
const ring = [[19.4, 10.9], [27.3, 15.4], [27.3, 24.6], [19.4, 29.1], [11.5, 24.6], [11.5, 15.4], [19.4, 10.9]];
const tail = [[21.4, 21.35], [34.75, 34.7]];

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

function orbitalPath(track, project) {
  const span = Math.cos(track.inclination), depth = Math.sin(track.inclination);
  const xAxis = Math.cos(track.heading), yAxis = Math.sin(track.heading);
  return fraction => {
    const angle = TAU * fraction;
    const x = track.radius * Math.cos(angle), y = track.radius * Math.sin(angle);
    return project(x * xAxis - y * span * yAxis, x * yAxis + y * span * xAxis, y * depth, .72);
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
  return tracks.map(track => orbitBubbles(track, orbitalPath(track, camera), track.phase + time * track.speed, time));
}

function paintTrack(context, orbit, front, palette, opacity, boost) {
  if (!orbit.points.length) return;
  const { color, points, wake, particles, visibility } = orbit;
  context.save();
  context.beginPath();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = palette[color];
  let connected = false;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const near = a[2] + b[2] >= 0;
    if (near === front) {
      if (!connected) context.moveTo(a[0], a[1]);
      context.lineTo(b[0], b[1]);
    }
    connected = near === front;
  }
  context.lineWidth = front ? 3.9 : 2.8;
  context.globalAlpha = opacity * (front ? .14 : .075);
  context.stroke();
  context.lineWidth = front ? 1.65 : 1.05;
  context.globalAlpha = opacity * (front ? .77 : .34);
  context.stroke();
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
  time, progress, pointer = { x: 0, y: 0 }, compact, opacity = 1, bubbleOpacity = opacity, crestScale = 1, boost = 0,
}) {
  if (!progress) return;
  const camera = opacity || bubbleOpacity ? orbitCamera(time, pointer) : null;
  const orbits = !opacity && !bubbleOpacity ? [] : tracks.map(track => {
    const path = orbitalPath(track, camera);
    const write = limit((progress - track.start) / .59);
    const size = Math.max(2, Math.ceil(write * (compact ? 36 : 60)));
    const phase = track.phase + time * track.speed;
    return {
      color: track.color,
      points: write && opacity ? Array.from({ length: size + 1 }, (_, index) => path(track.phase + index * write / size)) : [],
      particles: orbitBubbles(track, path, phase, time),
      wake: opacity ? Array.from({ length: 7 }, (_, index) => path(phase - (6 - index) * track.speed * .07)) : [],
      visibility: limit((progress - .52) / .38),
    };
  });
  for (const orbit of orbits) paintTrack(context, orbit, false, palette, opacity, boost);
  if (bubbleOpacity) paintBubbles(context, orbits, false, palette, bubbleOpacity);
  paintCrest(context, palette, time, pointer, progress, crestScale);
  for (const orbit of orbits) paintTrack(context, orbit, true, palette, opacity, boost);
  if (bubbleOpacity) paintBubbles(context, orbits, true, palette, bubbleOpacity);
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

  function resize(width, height) {
    compact = width < 440;
    const density = Math.min(window.devicePixelRatio || 1, compact ? 1.35 : 1.8);
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    const scale = Math.min(canvas.width / orbitWidth, canvas.height / orbitHeight);
    context.setTransform(scale, 0, 0, scale, (canvas.width - orbitWidth * scale) / 2, (canvas.height - orbitHeight * scale) / 2);
  }
  resize(canvas.clientWidth, canvas.clientHeight);

  function paint(elapsed) {
    context.clearRect(0, 0, orbitWidth, orbitHeight);
    const drawing = limit(elapsed / 430);
    const time = elapsed / 1000 + .46 * (1 - Math.exp(-elapsed / 310));
    paintWelcomeOrbits(context, palette, {
      time,
      progress: .43 + .57 * drawing * (2 - drawing),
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
    const finish = orbitBounds(target);
    if (!from.width || !finish.width) return null;
    resize(finish.width, finish.height);
    canvas.className = "app-entrance-flight";
    canvas.style.width = finish.width + "px";
    canvas.style.height = finish.height + "px";
    document.body.append(canvas);

    return progress => {
      const to = orbitBounds(target);
      const t = progress * progress * (3 - 2 * progress);
      const arch = Math.min(22, Math.abs(from.x - to.x) * .09) * 4 * t * (1 - t);
      const x = mix(from.x, to.x, t), y = mix(from.y, to.y, t) - arch;
      const scale = mix(from.width, to.width, t) / finish.width;
      canvas.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    };
  }

  return { paint, glideTo };
}
