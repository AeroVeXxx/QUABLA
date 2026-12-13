import { chalkPoint, curve, limit, lineInk, mix } from "./welcome-chalk.js";
import { orbitCenter, paintWelcomeBubble, paintWelcomeOrbits, sampleWelcomeBubbles } from "./welcome-orbits.js";

const [centerX, centerY] = orbitCenter;
const phi = (1 + Math.sqrt(5)) / 2;

function solid(vertices, faces) {
  const radius = Math.max(...vertices.map(vertex => Math.hypot(...vertex)));
  const edges = new Map();
  for (const face of faces) {
    for (let i = 0; i < face.length; i++) {
      const first = face[i], last = face[(i + 1) % face.length];
      const key = first < last ? `${first}:${last}` : `${last}:${first}`;
      edges.set(key, [first, last]);
    }
  }
  return { vertices: vertices.map(vertex => vertex.map(value => value / radius)), faces, edges: [...edges.values()] };
}

const icosahedron = solid([
  [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0], [0, -1, phi], [0, 1, phi],
  [0, -1, -phi], [0, 1, -phi], [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
], [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
  [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
  [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]);
const octahedron = solid([
  [0, -1.18, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1.18, 0],
], [
  [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 1, 4],
]);
const cube = solid([
  [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
], [
  [0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5],
]);
const prism = solid([
  [-1, .58, -.64], [1, .58, -.64], [0, -1.02, -.64], [-1, .58, .64], [1, .58, .64], [0, -1.02, .64],
], [
  [0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0],
]);

const figures = [
  { mesh: icosahedron, color: "math", center: [-131, -68, 11], size: 62, tilt: [.56, -.28, -.20], delay: 0, spin: .31, contact: 1 },
  { mesh: octahedron, color: "physics", center: [130, -65, -13], size: 66, tilt: [-.51, .41, .21], delay: .09, spin: -.28, contact: 3 },
  { mesh: cube, color: "cs", center: [-115, 76, -11], size: 65, tilt: [.62, -.38, -.23], delay: .15, spin: .25, contact: 5 },
  { mesh: prism, color: "program", center: [119, 79, 14], size: 62, tilt: [-.51, .34, .49], delay: .22, spin: -.23, contact: 0 },
];
const crossLinks = [[0, 1, -30], [0, 2, 24], [1, 3, -25]];

function smooth(value) {
  const amount = limit(value);
  return amount * amount * (3 - 2 * amount);
}

function rotation(yaw, pitch, roll) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw);
  const sp = Math.sin(pitch), cp = Math.cos(pitch);
  const sr = Math.sin(roll), cr = Math.cos(roll);
  return ([x, y, z]) => {
    const across = x * cy + z * sy;
    const depth = z * cy - x * sy;
    const vertical = y * cp - depth * sp;
    return [across * cr - vertical * sr, vertical * cr + across * sr, depth * cp + y * sp];
  };
}

function view(time, pointer, compact) {
  const rotate = rotation(
    .09 * Math.sin(time * .48) + pointer.x * .24,
    -.075 + .045 * Math.sin(time * .61) + pointer.y * .19,
    -.045 + .045 * Math.sin(time * .45),
  );
  const zoom = compact ? 1.1 : 1.07;
  return point => {
    const [x, y, z] = rotate(point);
    const scale = zoom / (1 - z / 700);
    return [centerX + x * scale, centerY + y * scale, z, scale];
  };
}

function moveBubble(point, index, phase, source, handoff) {
  const start = source[index % source.length];
  const original = index < source.length;
  const release = original ? .09 : .15 + (index % 4) * .031;
  const travel = smooth((phase - release) / (.63 + (index % 3) * .036));
  const bend = Math.sin(travel * Math.PI);
  const position = point.map((coordinate, axis) => mix(start.position[axis], coordinate, travel));
  position[0] += 15 * Math.sin(index * 2.24) * bend;
  position[1] += (13 + 22 * Math.cos(index * 2.11)) * bend;
  const opacity = original ? handoff : smooth((phase - release) / .26);
  const sourceOpacity = start.opacity * mix(.56, 1, limit((start.position[2] + 145) / 290));
  const radius = start.radius * start.position[3] * (original ? 1 : .67);
  return { position, opacity: mix(sourceOpacity, .94, travel) * opacity, radius, travel };
}

function pose(figure, index, project, time, build, source, handoff) {
  const { center, tilt, spin, size, delay } = figure;
  const phase = limit((build - delay) / (1 - delay));
  const at = [center[0] + 3 * Math.cos(time * .58 + index), center[1] + 4.8 * Math.sin(time * .84 + index * 1.6), center[2]];
  const centerPoint = project(at);
  const rotate = rotation(tilt[0] + time * spin, tilt[1] + .18 * Math.sin(time * .64 + index), tilt[2] + .12 * Math.sin(time * .79 + index));
  const points = figure.mesh.vertices.map((vertex, corner) => {
    const point = project(rotate(vertex).map((coordinate, axis) => at[axis] + coordinate * size));
    if (phase === 1) return { position: point, opacity: .94, radius: 2.8, travel: 1 };
    return moveBubble(point, corner, phase, source, handoff);
  });
  return { ...figure, points, centerPoint, phase };
}

function paintLight(context, [x, y], radius, tint, opacity) {
  if (opacity < .01) return;
  const light = context.createRadialGradient(x, y, 0, x, y, radius);
  light.addColorStop(0, tint);
  light.addColorStop(.45, tint + "48");
  light.addColorStop(1, tint + "00");
  context.globalAlpha = opacity;
  context.fillStyle = light;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function pathBetween(from, to, bend) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  return (amount) => {
    const sideways = Math.sin(Math.PI * amount) * bend;
    return [from[0] + dx * amount - dy / length * sideways, from[1] + dy * amount + dx / length * sideways];
  };
}

function paintPaths(context, bodies, palette, age, compact) {
  const steps = compact ? 12 : 22;
  for (const [from, to, bend] of crossLinks) {
    const a = bodies[from], b = bodies[to];
    const emerge = smooth((Math.min(a.phase, b.phase) - .70) / .29);
    if (!emerge) continue;
    const path = pathBetween(a.points[a.contact].position, b.points[b.contact].position, bend);
    lineInk(context, curve(t => path(t * emerge), steps), palette[a.color], .84, .34 * emerge, [2.6, 3.8]);
  }

  for (const [index, body] of bodies.entries()) {
    const emerge = smooth((body.phase - .56) / .38);
    if (!emerge) continue;
    const anchor = body.points[body.contact].position;
    const direction = Math.atan2(anchor[1] - centerY, anchor[0] - centerX);
    const root = [centerX + 32 * Math.cos(direction), centerY + 32 * Math.sin(direction)];
    const path = pathBetween(root, anchor, index % 2 ? -19 : 19);
    const tint = palette[body.color];
    lineInk(context, curve(t => path(t * emerge), steps), tint, 1.05, .57 * emerge);
    const sweep = (age - .10 * index) / .89;
    if (sweep < 0 || sweep > emerge) continue;
    const trailing = Math.max(0, sweep - .26);
    const light = smooth(sweep / .13) * (1 - .28 * smooth((sweep - .72) / .28));
    const streak = curve(t => path(mix(trailing, sweep, t)), compact ? 4 : 8);
    lineInk(context, streak, tint, 4.8, .24 * light);
    lineInk(context, streak, palette.ink, 1.55, .83 * light);
    const [x, y] = path(sweep);
    chalkPoint(context, x, y, 2.7, tint, light);
  }
}

function paintFacets(context, body, tint, active) {
  const alpha = smooth((body.phase - .69) / .31);
  if (!alpha) return;
  const faces = body.mesh.faces.map(face => {
    const points = face.map(index => body.points[index].position);
    const depth = points.reduce((sum, point) => sum + point[2], 0) / points.length;
    return { points, depth };
  }).sort((a, b) => a.depth - b.depth);
  context.fillStyle = tint;
  for (const { points, depth } of faces) {
    const [a, b, c] = points;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (area <= 0) continue;
    context.globalAlpha = alpha * (.08 + .13 * limit((depth - body.centerPoint[2] + 18) / 75) + active * .13);
    context.beginPath();
    context.moveTo(a[0], a[1]);
    for (let i = 1; i < points.length; i++) context.lineTo(points[i][0], points[i][1]);
    context.closePath();
    context.fill();
  }
}

function paintFigure(context, body, palette, age, index) {
  const phase = body.phase;
  const tint = palette[body.color];
  const hit = age - index * .10 - .81;
  const active = hit >= 0 && hit < .71 ? Math.sin(Math.PI * hit / .71) : 0;
  paintFacets(context, body, tint, active);

  for (const [i, [a, b]] of body.mesh.edges.entries()) {
    const trace = smooth((phase - .46 - (i % 6) * .023) / .39);
    if (!trace) continue;
    const from = body.points[a].position, to = body.points[b].position;
    const edgeDepth = (from[2] + to[2]) * .5 - body.centerPoint[2];
    const near = limit((edgeDepth + body.size * .7) / body.size * .75);
    const end = [mix(from[0], to[0], trace), mix(from[1], to[1], trace)];
    const glow = active ? active * (.4 + .6 * Math.sin(hit * 5 + i * .37) ** 2) : 0;
    lineInk(context, [from, end], tint, .85 + near * .82 + .44 * glow, trace * (.28 + .56 * near + .13 * glow));
    if (glow > .3) lineInk(context, [from, end], palette.ink, .65, trace * glow * .63);
  }

  const points = [...body.points].sort((a, b) => a.position[2] - b.position[2]);
  for (const { position, opacity, radius, travel } of points) {
    const near = limit((position[2] - body.centerPoint[2] + body.size) / (body.size * 2));
    const size = mix(radius, (1.8 + near * 1.35 + active * 1.5) * position[3], travel);
    paintWelcomeBubble(context, position, size, tint, palette.ink, opacity * mix(1, .56 + near * .44, travel), smooth((travel - .53) / .47));
  }
}

export function paintWelcomeGeometry(context, palette, state) {
  const { build, time, pointer, motion, compact, pulseAge, orbitProgress } = state;
  const handoff = smooth(build / .105);
  if (build > 0) {
    const project = view(time, pointer, compact);
    const seeds = build < 1 ? sampleWelcomeBubbles(time, pointer) : [];
    const age = motion ? (pulseAge < 2.5 ? pulseAge : time % 5.6) : Infinity;
    const bodies = figures.map((figure, index) => pose(figure, index, project, time, build, seeds[index], handoff));
    context.save();
    paintLight(context, orbitCenter, 74, palette.math, .14 * smooth((build - .28) / .64));
    for (const body of bodies) {
      paintLight(context, body.centerPoint, 76, palette[body.color], .21 * smooth((body.phase - .38) / .62));
    }
    paintPaths(context, bodies, palette, age, compact);
    for (const [index, body] of bodies.entries()) paintFigure(context, body, palette, age, index);
    context.restore();
  }
  paintWelcomeOrbits(context, palette, {
    ...state,
    progress: motion ? orbitProgress : 1,
    opacity: 1 - smooth((build - .08) / .54),
    bubbleOpacity: 1 - handoff,
    crestScale: mix(1, .67, smooth((build - .07) / .67)),
  });
}
