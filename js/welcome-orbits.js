import { chalkPoint, limit, lineInk, mix, TAU } from "./welcome-chalk.js";

const center = [270, 157];
const tracks = [
  { color: "math", radius: 194, inclination: .87, heading: -.44, start: .05, speed: .154, phase: .09 },
  { color: "physics", radius: 176, inclination: 1.16, heading: .66, start: .14, speed: -.126, phase: .47 },
  { color: "program", radius: 199, inclination: -.90, heading: .38, start: .22, speed: .112, phase: .81 },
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
      center[0] + (across * rollX - vertical * rollY) * scale,
      center[1] + (vertical * rollX + across * rollY) * scale * compress,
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

function paintTrack(context, orbit, front, palette) {
  if (!orbit.points.length) return;
  const { color, points, planet, wake, visibility } = orbit;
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
  context.globalAlpha = front ? .14 : .075;
  context.stroke();
  context.lineWidth = front ? 1.65 : 1.05;
  context.globalAlpha = front ? .77 : .34;
  context.stroke();
  context.restore();

  if (!visibility || (planet[2] >= 0) !== front) return;
  lineInk(context, wake, palette[color], (front ? 2.8 : 1.6) * planet[3], visibility * (front ? .7 : .28));
  chalkPoint(context, planet[0], planet[1], (front ? 3.4 : 2.4) * planet[3], palette[color], visibility * (front ? 1 : .71));
}

function revealPolyline(points, progress) {
  if (!progress) return [];
  if (progress === 1) return points;
  const end = progress * (points.length - 1);
  const step = Math.floor(end);
  const [x, y] = points[step], [nextX, nextY] = points[step + 1];
  return [...points.slice(0, step + 1), [mix(x, nextX, end - step), mix(y, nextY, end - step)]];
}

function paintCrest(context, palette, time, pointer, progress) {
  if (progress <= .20) return;
  const project = projector(
    .39 + .39 * Math.sin(time * .65) + pointer.x * .47,
    .14 + .22 * Math.sin(time * .58) + pointer.y * .33,
    -.05 + .095 * Math.sin(time * .41) + pointer.x * .06,
  );
  const face = (points, depth) => points.map(([x, y]) => project((x - 19.4) * 3.6, (y - 20) * 3.6, depth));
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

export function paintWelcomeOrbits(context, palette, { time, progress, pointer, compact }) {
  const camera = projector(.18 + time * .28 + pointer.x * .4, .23 + Math.sin(time * .76) * .21 + pointer.y * .28, -.09);
  const orbits = tracks.map(track => {
    const path = orbitalPath(track, camera);
    const write = limit((progress - track.start) / .59);
    const size = Math.max(2, Math.ceil(write * (compact ? 42 : 60)));
    const phase = track.phase + time * track.speed;
    return {
      color: track.color,
      points: write ? Array.from({ length: size + 1 }, (_, index) => path(track.phase + index * write / size)) : [],
      planet: path(phase),
      wake: Array.from({ length: 7 }, (_, index) => path(phase - (6 - index) * track.speed * .07)),
      visibility: limit((progress - .67) / .29),
    };
  });
  for (const orbit of orbits) paintTrack(context, orbit, false, palette);
  paintCrest(context, palette, time, pointer, progress);
  for (const orbit of orbits) paintTrack(context, orbit, true, palette);
}
