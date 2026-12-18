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
const lights = new Map();

// A soft point light is shared by the flying tips, the facets and the satellites.
function illuminate(context, [x, y], color, radius, brightness) {
  if (brightness < .01) return;
  if (!lights.has(color)) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 128;
    const ctx = tile.getContext("2d");
    const light = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, color);
    light.addColorStop(.16, color + "88");
    light.addColorStop(.48, color + "28");
    light.addColorStop(1, color + "00");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 128, 128);
    lights.set(color, tile);
  }
  context.save();
  context.globalCompositeOperation = "lighter";
  context.globalAlpha = brightness;
  context.drawImage(lights.get(color), x - radius, y - radius, radius * 2, radius * 2);
  context.restore();
}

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

function orbitCamera(time, pointer, opening = 0) {
  return projector(
    mix(.18 + time * .28 + pointer.x * .4, -.81 + time * .49, opening),
    mix(.23 + Math.sin(time * .76) * .21 + pointer.y * .28, .17 * Math.cos(time * 2.3), opening),
    mix(-.09, .16 * Math.sin(time * 2.1), opening),
  );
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

function facet(context, points, color, alpha) {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.closePath();
  context.fillStyle = color;
  context.globalAlpha = alpha;
  context.fill();
}

function paintCrystal(context, project, scale, time, progress, opening) {
  const faces = [];
  const toScreen = (x, y, z) => project(x * scale, y * scale, z * scale);
  for (let i = 0; i < 6; i++) {
    const loose = 1 - ease((progress - .18 - i * .035) / .41);
    const angle = (i - 1) * TAU / 6 - loose * .83;
    const offset = 73 * loose;
    const depth = 16 + loose * (i % 2 ? 50 : -68);
    const corner = (side, radius, height) => {
      const a = angle + side * Math.PI / 6;
      return toScreen(offset * Math.cos(angle) + radius * Math.cos(a),
        offset * Math.sin(angle) + radius * Math.sin(a), depth + height);
    };
    const outer = [corner(-1, 60, 0), corner(1, 60, 0)];
    const inner = [corner(-1, 39, -6), corner(1, 39, -6)];
    const cut = corner(0, 45, 6);
    faces.push({ outer, inner, cut, angle, loose });
  }
  faces.sort((a, b) => a.cut[2] - b.cut[2]);
  context.save();
  const alpha = opening * ease((progress - .19) / .23);
  if (progress > .63) {
    const center = vertices.map(([x, y]) => toScreen((x - 19.4) * 2.4, (y - 20) * 2.4, 8));
    facet(context, center, "#0a2047", .94 * alpha * ease((progress - .63) / .14));
  }
  for (const { outer: [a, b], inner: [c, d], cut, angle, loose } of faces) {
    const light = .5 + .5 * Math.cos(angle + time * 2.8);
    const opacity = alpha * (1 - loose * .47);
    facet(context, [a, b, cut], "#92d3ff", opacity * (.32 + .56 * light));
    facet(context, [a, cut, c], "#386edc", opacity * .85);
    facet(context, [b, d, cut], "#65beff", opacity * (.19 + .5 * light));
    facet(context, [c, cut, d], "#1c509c", opacity * .74);
    lineInk(context, [a, b, d, c, a], "#c1ebff", 1.05, opacity * .76);
    lineInk(context, [a, cut, d], "#c1ebff", .7, opacity * .59);
    illuminate(context, a, "#4d9fff", 32, opacity * light * .55);
  }
  context.restore();
}

function paintCrest(context, palette, time, pointer, progress, scale, opening) {
  if (progress <= .20) return;
  const project = projector(
    mix(.39 + .39 * Math.sin(time * .65) + pointer.x * .47, -.95 + .65 * time, opening),
    mix(.14 + .22 * Math.sin(time * .58) + pointer.y * .33, .34 * Math.cos(time * 1.4), opening),
    mix(-.05 + .095 * Math.sin(time * .41) + pointer.x * .06, -.26 * (1 - progress), opening),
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
  if (opening) paintCrystal(context, project, scale, time, progress, opening);
  lineInk(context, revealPolyline(face(rim, 16), volume), palette.math, 2.35, .92);
  lineInk(context, revealPolyline(face(ring, 17), limit((progress - .42) / .36)), palette.ink, 3.75 + 3 * opening, .98);
  lineInk(context, revealPolyline(face(tail, 17), limit((progress - .76) / .19)), palette.ink, 4.3 + 3 * opening, .98);
}

export function paintWelcomeOrbits(context, palette, {
  time, progress, pointer = { x: 0, y: 0 }, compact, opacity = 1, bubbleOpacity = opacity, crestScale = 1, boost = 0, opening = 0,
  departing = false,
}) {
  if (!progress) return;
  const camera = opacity || bubbleOpacity ? orbitCamera(time, pointer, opening) : null;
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
  paintCrest(context, palette, time, pointer, progress, crestScale, opening);
  for (const orbit of orbits) paintTrack(context, orbit, true, palette, opacity, boost);
  if (bubbleOpacity) paintBubbles(context, orbits, true, palette, bubbleOpacity);
  if (opening && camera && !departing) paintOrbitHeads(context, palette, camera, progress, opening, time);
}

function paintOrbitHeads(context, palette, camera, progress, intensity, time) {
  for (const track of tracks) {
    const write = limit((progress - track.start) / .59);
    if (write <= 0) continue;
    const color = palette[track.color];
    const drawing = write < 1;
    const angle = track.phase + (drawing ? write : time * track.speed);
    const brightness = intensity * (drawing ? Math.min(1, (1 - write) * 7) : ease((progress - .72) / .19));
    const direction = drawing ? 1 : Math.sign(track.speed);
    const length = Math.min(write, drawing ? .12 : .17);
    const wake = Array.from({ length: 15 }, (_, i) => camera(...track.at(angle - direction * length * (1 - i / 14))));
    const tip = wake.at(-1);
    const strength = brightness * (tip[2] > 0 ? 1 : .67);
    lineInk(context, wake, color, 6 * tip[3], strength * .13);
    lineInk(context, wake.slice(4), color, 2.2 * tip[3], strength * .65);
    lineInk(context, wake.slice(10), palette.ink, 1.18 * tip[3], strength);
    illuminate(context, tip, color, 29 * tip[3], strength * .84);
    paintWelcomeBubble(context, tip, (drawing ? 3.5 : 4.7) * tip[3], palette.ink, palette.ink, strength, 1, 0);
  }
}

function paintAssembly(context, palette, elapsed, compact) {
  if (elapsed > 1280) return;
  const flash = Math.exp(-(((elapsed - 470) / 165) ** 2));
  const alpha = 1 - ease((elapsed - 900) / 380);
  illuminate(context, orbitCenter, "#4a9aff", 152, alpha * (.35 + .59 * flash));
  const count = compact ? 44 : 96;
  const project = projector(-.51 + elapsed * .0012, .16, -.14);
  context.save();
  for (let i = 0; i < count; i++) {
    // Stagger the collapse and rebound, keeping the same particles through both.
    const t = elapsed - (i % 13) * 13;
    const collapse = ease(t / 460);
    const scatter = ease((t - 430) / 645);
    const radius = 244 - 199 * collapse + (83 + 67 * (i % 5) / 4) * scatter;
    const angle = i * 2.39996 + collapse * 1.34 + .6 * scatter;
    const y = (i + .5) * 2 / count - 1;
    const span = Math.sqrt(1 - y * y);
    const point = project(radius * span * Math.cos(angle), radius * y, radius * span * Math.sin(angle), .66);
    const strength = alpha * limit((point[2] + 211) / 289) * (.41 + .56 * (i % 3) / 2);
    const color = palette[tracks[i % tracks.length].color];
    if (i % 6 === 0) illuminate(context, point, color, 13, strength * .57);
    context.globalAlpha = strength;
    context.fillStyle = color;
    context.beginPath();
    context.arc(point[0], point[1], (i % 6 === 0 ? 2 : 1.05) * point[3], 0, TAU);
    context.fill();
  }
  context.restore();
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
    const budget = compact ? 290_000 : 700_000;
    const density = Math.min(window.devicePixelRatio || 1, 1.8, Math.sqrt(budget / (width * height)));
    canvas.width = Math.max(1, Math.round(width * density));
    canvas.height = Math.max(1, Math.round(height * density));
    const scale = Math.min(canvas.width / orbitWidth, canvas.height / orbitHeight);
    const x = (canvas.width - orbitWidth * scale) / 2;
    const y = (canvas.height - orbitHeight * scale) / 2;
    context.setTransform(scale, 0, 0, scale, x, y);
    clearBox = [-x / scale, -y / scale, canvas.width / scale, canvas.height / scale];
  }
  resize(canvas.clientWidth, canvas.clientHeight);

  const orbitTime = elapsed => elapsed / 1000 + .53 * (1 - Math.exp(-elapsed / 320));

  function paint(elapsed, handoff = 0, departing = false) {
    context.clearRect(...clearBox);
    const drawing = ease(elapsed / 660);
    const time = orbitTime(elapsed);
    const opening = 1 - ease(handoff);
    paintAssembly(context, palette, elapsed, compact);
    paintWelcomeOrbits(context, palette, {
      time,
      progress: .26 + .74 * drawing,
      opening,
      crestScale: 1 + opening * (.17 - .32 * (1 - drawing)),
      boost: .9 * opening,
      compact,
      bubbleOpacity: departing ? 0 : 1,
      departing,
    });
    if (!painted) {
      canvas.setAttribute("data-ready", "");
      painted = true;
    }
    return time;
  }

  function departure(elapsed) {
    const bounds = orbitBounds(canvas);
    const scale = bounds.width / orbitWidth;
    const time = orbitTime(elapsed);
    const camera = orbitCamera(time, { x: 0, y: 0 }, 1);
    return tracks.map(track => {
      const path = fraction => camera(...track.at(fraction));
      const phase = track.phase + time * track.speed;
      return {
        discipline: track.color,
        ink: palette[track.color],
        bubbles: orbitBubbles(track, path, phase, time).map(({ position: [x, y, , depthScale], radius, opacity }, index) => {
          const offset = phase - Math.sign(track.speed) * bubbles[index].offset;
          const [nextX, nextY] = path(offset + Math.sign(track.speed) * .018);
          return {
            x: bounds.x + x * scale, y: bounds.y + y * scale,
            dx: (nextX - x) * scale, dy: (nextY - y) * scale,
            radius: radius * scale * depthScale,
            opacity,
          };
        }),
      };
    });
  }

  function glideTo(target, duration) {
    const from = orbitBounds(canvas);
    const destination = orbitBounds(target);
    if (!from.width || !destination.width) return null;
    resize(destination.width, destination.height);
    canvas.className = "app-entrance-flight";
    canvas.style.width = destination.width + "px";
    canvas.style.height = destination.height + "px";
    const arcHeight = Math.min(22, Math.abs(from.x - destination.x) * .09);
    // The compositor can keep the arc moving while the board is being laid out.
    const keyframes = Array.from({ length: 25 }, (_, index) => {
      const progress = index / 24;
      const t = progress * progress * (3 - 2 * progress);
      const arch = arcHeight * 4 * t * (1 - t);
      const x = mix(from.x, destination.x, t), y = mix(from.y, destination.y, t) - arch;
      const scale = mix(from.width, destination.width, t) / destination.width;
      return { transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` };
    });
    document.body.append(canvas);
    return canvas.animate(keyframes, { duration, fill: "both" });
  }

  return { paint, glideTo, departure, get compact() { return compact; } };
}
