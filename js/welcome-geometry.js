import { chalkPoint, curve, limit, lineInk, mix } from "./welcome-chalk.js";
import { orbitCenter, orbitHeight, paintWelcomeBubble, paintWelcomeOrbits, sampleWelcomeBubbles } from "./welcome-orbits.js";

const [centerX, centerY] = orbitCenter;
const phi = (1 + Math.sqrt(5)) / 2;
const orbitHold = .55;
const assemblyDuration = 2.25;
const rotationDuration = 3.2;
const releaseDuration = 2.55;
const assembledAt = orbitHold + assemblyDuration;
const releaseAt = assembledAt + rotationDuration;
const cycleDuration = releaseAt + releaseDuration;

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

function distancesFrom(mesh, contact) {
  const neighbors = mesh.vertices.map(() => []);
  for (const [a, b] of mesh.edges) {
    neighbors[a].push(b);
    neighbors[b].push(a);
  }
  const distances = neighbors.map(() => Infinity);
  distances[contact] = 0;
  const queue = [contact];
  for (const corner of queue) {
    for (const neighbor of neighbors[corner]) {
      if (distances[neighbor] !== Infinity) continue;
      distances[neighbor] = distances[corner] + 1;
      queue.push(neighbor);
    }
  }
  return distances;
}

const figures = [
  { mesh: icosahedron, color: "math", center: [-131, -68, 11], size: 62, tilt: [.56, -.28, -.20], delay: 0, spin: .31, contact: 1 },
  { mesh: octahedron, color: "physics", center: [130, -65, -13], size: 66, tilt: [-.51, .41, .21], delay: .09, spin: -.28, contact: 3 },
  { mesh: cube, color: "cs", center: [-115, 76, -11], size: 65, tilt: [.62, -.38, -.23], delay: .15, spin: .25, contact: 5 },
  { mesh: prism, color: "program", center: [119, 79, 14], size: 62, tilt: [-.51, .34, .49], delay: .22, spin: -.23, contact: 0 },
].map(figure => {
  const distances = distancesFrom(figure.mesh, figure.contact);
  return { ...figure, distances, farthest: Math.max(...distances) };
});
const crossLinks = [[0, 1, -30], [0, 2, 24], [1, 3, -25]];
const lights = new Map();

function smooth(value) {
  const amount = limit(value);
  return amount * amount * (3 - 2 * amount);
}

function pulse(age, duration) {
  const amount = age / duration;
  return amount > 0 && amount < 1 ? Math.sin(amount * Math.PI) ** 2 : 0;
}

function cycleAt(time, motion, pulseAge) {
  if (!motion) return { assembly: 1, release: 0, wave: Infinity, manualWave: Infinity, inward: false };
  const position = time % cycleDuration;
  const assembly = limit((position - orbitHold) / assemblyDuration);
  const release = limit((position - releaseAt) / releaseDuration);
  const inward = release > 0;
  // Leave the projection clock running when the choreography wraps around.
  const wave = position - (inward ? releaseAt : assembledAt - .12);
  return { assembly, release, wave, manualWave: pulseAge, inward };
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

function bubbleFlight(from, to, turn) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const span = Math.hypot(dx, dy) || 1;
  return amount => {
    const arc = Math.sin(Math.PI * amount) * turn;
    const glide = amount + Math.sin(2 * Math.PI * amount) * .052 * Math.sin(Math.PI * amount);
    const y = from[1] + dy * glide;
    const lift = dx / span * arc;
    const clearance = lift < 0 ? y - 9 : orbitHeight - y - 9;
    const boundedLift = lift ? lift * smooth(clearance / (1.6 * Math.abs(lift))) : 0;
    return [from[0] + dx * glide - dy / span * arc, y + boundedLift,
      mix(from[2], to[2], amount), mix(from[3], to[3], amount)];
  };
}

function moveBubble(point, index, assembly, release, source, handoff, compact) {
  const start = source[index % source.length];
  const original = index < source.length;
  const lift = original ? .065 : .12 + (index % 4) * .037;
  const arrival = smooth((assembly - lift) / (.66 + (index % 3) * .041));
  const departure = smooth((release - .18 - (index % 4) * .035) / .48);
  const travel = arrival * (1 - departure);
  const bend = 22 + 17 * Math.sin(index * 2.37);
  const path = bubbleFlight(start.position, point, release ? -bend * 1.32 : bend);
  const position = path(travel);
  const opacity = original ? handoff : smooth((assembly - lift) / .27) * (1 - smooth((departure - .32) / .62));
  const sourceOpacity = start.opacity * mix(.56, 1, limit((start.position[2] + 145) / 290));
  const radius = start.radius * start.position[3] * (original ? 1 : .67);
  const hasTrail = index < (compact ? 1 : 2) && travel > .08 && travel < .92;
  const tail = hasTrail ? path(limit(travel + (release ? .14 : -.14))) : null;
  return { position, opacity: mix(sourceOpacity, .94, travel) * opacity, radius, travel, tail };
}

function pose(figure, index, project, time, cycle, source, handoff, compact) {
  const { center, tilt, spin, size, delay } = figure;
  const assembly = limit((cycle.assembly - delay) / (1 - delay));
  const stagger = (figures.length - 1 - index) * .046;
  const release = limit((cycle.release - stagger) / (1 - stagger));
  const at = [center[0] + 3 * Math.cos(time * .58 + index), center[1] + 4.8 * Math.sin(time * .84 + index * 1.6), center[2]];
  const centerPoint = project(at);
  const twist = Math.sin(release * Math.PI) ** 2;
  const rotate = rotation(tilt[0] + time * spin + Math.sign(spin) * .34 * twist,
    tilt[1] + .18 * Math.sin(time * .64 + index), tilt[2] + .12 * Math.sin(time * .79 + index) + .15 * twist);
  const points = figure.mesh.vertices.map((vertex, corner) => {
    const point = project(rotate(vertex).map((coordinate, axis) => at[axis] + coordinate * size));
    if (assembly === 1 && release === 0) return { position: point, opacity: .94, radius: 2.8, travel: 1, tail: null };
    return moveBubble(point, corner, assembly, release, source, handoff, compact);
  });
  const connections = smooth((assembly - .52) / .44) * (1 - smooth((release - .10) / .48));
  return { ...figure, points, centerPoint, assembly, release, connections };
}

function paintLight(context, [x, y], radius, tint, opacity) {
  if (opacity < .01) return;
  let texture = lights.get(tint);
  if (!texture) {
    texture = document.createElement("canvas");
    texture.width = texture.height = 72;
    const brush = texture.getContext("2d");
    if (!brush) return;
    const light = brush.createRadialGradient(36, 36, 0, 36, 36, 36);
    light.addColorStop(0, tint);
    light.addColorStop(.36, tint + "64");
    light.addColorStop(.71, tint + "18");
    light.addColorStop(1, tint + "00");
    brush.fillStyle = light;
    brush.fillRect(0, 0, 72, 72);
    lights.set(tint, texture);
  }
  context.globalAlpha = opacity;
  context.drawImage(texture, x - radius, y - radius, radius * 2, radius * 2);
}

function pathBetween(from, to, bend) {
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const length = Math.hypot(dx, dy) || 1;
  return (amount) => {
    const sideways = Math.sin(Math.PI * amount) * bend;
    return [from[0] + dx * amount - dy / length * sideways, from[1] + dy * amount + dx / length * sideways];
  };
}

function paintPulseOnPath(context, path, length, tint, ink, age, inward, compact) {
  const sweep = age / .87;
  if (sweep <= 0 || sweep >= 1) return;
  const trailing = Math.max(0, sweep - .24);
  const light = smooth(sweep / .16) * (1 - smooth((sweep - .76) / .24)) * length;
  const pointAt = amount => path((inward ? 1 - amount : amount) * length);
  const streak = curve(t => pointAt(mix(trailing, sweep, t)), compact ? 4 : 8);
  if (!compact) lineInk(context, streak, tint, 4.8, .24 * light);
  lineInk(context, streak, ink, 1.55, .83 * light);
  const [x, y] = pointAt(sweep);
  chalkPoint(context, x, y, 2.7, tint, light);
}

function paintPaths(context, bodies, palette, cycle, compact) {
  const steps = compact ? 9 : 22;
  for (const [from, to, bend] of crossLinks) {
    const a = bodies[from], b = bodies[to];
    const emerge = Math.min(a.connections, b.connections) ** 2;
    if (!emerge) continue;
    const path = pathBetween(a.points[a.contact].position, b.points[b.contact].position, bend);
    lineInk(context, curve(t => path(t * emerge), steps), palette[a.color], .84, .34 * emerge, [2.6, 3.8]);
  }

  for (const [index, body] of bodies.entries()) {
    const emerge = body.connections;
    if (!emerge) continue;
    const anchor = body.points[body.contact].position;
    const direction = Math.atan2(anchor[1] - centerY, anchor[0] - centerX);
    const contact = mix(46, 32, emerge);
    const root = [centerX + contact * Math.cos(direction), centerY + contact * Math.sin(direction)];
    const path = pathBetween(root, anchor, index % 2 ? -19 : 19);
    const tint = palette[body.color];
    lineInk(context, curve(t => path(t * emerge), steps), tint, 1.05, .57 * emerge);
    const returnDelay = cycle.inward ? .15 + body.farthest * .084 : 0;
    paintPulseOnPath(context, path, emerge, tint, palette.ink, cycle.wave - .10 * index - returnDelay, cycle.inward, compact);
    paintPulseOnPath(context, path, emerge, tint, palette.ink, cycle.manualWave - .10 * index, false, compact);
  }
}

function paintFacets(context, body, tint, energy, time) {
  const alpha = smooth((body.assembly - .66) / .34);
  if (!alpha || body.release >= .51) return;
  const faces = body.mesh.faces.map((face, index) => {
    const points = face.map(index => body.points[index].position);
    const depth = points.reduce((sum, point) => sum + point[2], 0) / points.length;
    const light = face.reduce((sum, index) => sum + energy[index], 0) / face.length;
    const fold = smooth((body.release - (index % 5) * .032) / .38);
    return { points, depth, light, fold };
  }).sort((a, b) => a.depth - b.depth);
  const pass = body.centerPoint[0] + body.size * Math.sin(time * .9 + body.center[0] * .02);
  context.fillStyle = tint;
  for (const { points, depth, light, fold } of faces) {
    if (fold === 1) continue;
    const [a, b, c] = points;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (area <= 0) continue;
    const x = points.reduce((sum, point) => sum + point[0], 0) / points.length;
    const y = points.reduce((sum, point) => sum + point[1], 0) / points.length;
    const sheen = smooth(1 - Math.abs(x - pass) / (body.size * .83));
    const near = limit((depth - body.centerPoint[2] + 18) / 75);
    const foldAmount = .31 * fold;
    context.globalAlpha = alpha * (1 - fold) * (.057 + .12 * near + .10 * sheen + .25 * light);
    context.beginPath();
    context.moveTo(mix(a[0], x, foldAmount), mix(a[1], y, foldAmount));
    for (let i = 1; i < points.length; i++) {
      context.lineTo(mix(points[i][0], x, foldAmount), mix(points[i][1], y, foldAmount));
    }
    context.closePath();
    context.fill();
  }
}

function paintFigure(context, body, palette, cycle, index, compact, time) {
  const tint = palette[body.color];
  const wave = cycle.wave - index * .10 - (cycle.inward ? .015 : .63);
  const manual = cycle.manualWave - index * .10 - .63;
  const energy = body.distances.map(distance => {
    const step = cycle.inward ? body.farthest - distance : distance;
    return Math.max(pulse(wave - step * .139, .69), pulse(manual - distance * .139, .69));
  });
  paintFacets(context, body, tint, energy, time);

  context.save();
  context.strokeStyle = tint;
  context.lineCap = "round";
  if (compact) context.beginPath();
  for (const [i, [a, b]] of body.mesh.edges.entries()) {
    const trace = smooth((body.assembly - .43 - (i % 6) * .027) / .42);
    const retreat = smooth((body.release - .08 - (i % 7) * .027) / .42);
    const length = trace * (1 - retreat);
    if (length < .008) continue;
    const from = body.points[a].position, to = body.points[b].position;
    const x = mix(from[0], to[0], length), y = mix(from[1], to[1], length);
    if (!compact) context.beginPath();
    context.moveTo(from[0], from[1]);
    context.lineTo(x, y);
    if (compact) continue;

    const depth = (from[2] + to[2]) * .5 - body.centerPoint[2];
    const near = limit((depth + body.size * .7) / (body.size * 1.35));
    const glow = (energy[a] + energy[b]) * .5;
    context.globalAlpha = length * (.29 + .57 * near + .13 * glow);
    context.lineWidth = .85 + .88 * near + .54 * glow;
    context.strokeStyle = tint;
    context.stroke();
    if (glow > .03) {
      context.globalAlpha = length * glow * .71;
      context.lineWidth = .74;
      context.strokeStyle = palette.ink;
      context.stroke();
    }
    const spark = Math.sin(retreat * Math.PI);
    if (i % 4 === 0 && spark > .06) chalkPoint(context, x, y, 1.47 + .42 * glow, tint, .67 * spark);
  }
  if (compact) {
    const lit = Math.max(...energy);
    context.globalAlpha = (.57 + lit * .26) * smooth((body.assembly - .43) / .27) * (1 - smooth(body.release / .68));
    context.lineWidth = 1.27 + .35 * lit;
    context.stroke();
  }
  context.restore();

  const points = body.points.map((point, corner) => ({ ...point, light: energy[corner] }));
  points.sort((a, b) => a.position[2] - b.position[2]);
  for (const { position, opacity, radius, travel, light } of points) {
    const near = limit((position[2] - body.centerPoint[2] + body.size) / (body.size * 2));
    const size = mix(radius, (1.8 + near * 1.35 + light * 1.95) * position[3], travel);
    const gloss = compact ? 1 - smooth((travel - .55) / .45) : 1;
    paintWelcomeBubble(context, position, size, tint, palette.ink, opacity * mix(1, .57 + near * .43, travel), smooth((travel - .52) / .48), gloss);
  }
}

function paintTrails(context, bodies, palette, compact) {
  for (const body of bodies) {
    const tint = palette[body.color];
    for (const { position, tail, travel, opacity } of body.points) {
      if (!tail) continue;
      const strength = opacity * pulse(travel, 1);
      lineInk(context, [tail, position], tint, compact ? 1.32 : 2.28, strength * .59);
      if (!compact) {
        const x = mix(tail[0], position[0], .51), y = mix(tail[1], position[1], .51);
        lineInk(context, [[x, y], position], palette.ink, .72, strength * .48);
      }
    }
  }
}

export function paintWelcomeGeometry(context, palette, state) {
  const { geometryTime, time, pointer, motion, compact, pulseAge, orbitProgress } = state;
  const cycle = cycleAt(geometryTime, motion, pulseAge);
  const { assembly, release } = cycle;
  const handoff = smooth(assembly / .105) * (1 - smooth((release - .83) / .17));
  if (handoff > 0) {
    const project = view(time, pointer, compact);
    const seeds = assembly < 1 || release > 0 ? sampleWelcomeBubbles(time, pointer) : [];
    const bodies = figures.map((figure, index) => pose(figure, index, project, time, cycle, seeds[index], handoff, compact));
    const focus = smooth((assembly - .27) / .65) * (1 - smooth((release - .12) / .62));
    const coreLight = Math.max(pulse(cycle.wave - (cycle.inward ? .91 : 0), .60), pulse(cycle.manualWave, .60));
    context.save();
    paintLight(context, orbitCenter, 76, palette.math, (.13 + .18 * coreLight) * focus);
    for (const [index, body] of bodies.entries()) {
      const automatic = cycle.wave - .10 * index - (cycle.inward ? 0 : .61);
      const light = Math.max(pulse(automatic, .78), pulse(cycle.manualWave - .10 * index - .61, .78));
      paintLight(context, body.centerPoint, 77 + 15 * light, palette[body.color], (.25 + .14 * light) * body.connections);
    }
    paintTrails(context, bodies, palette, compact);
    paintPaths(context, bodies, palette, cycle, compact);
    for (const [index, body] of bodies.entries()) paintFigure(context, body, palette, cycle, index, compact, time);
    context.restore();
  }
  paintWelcomeOrbits(context, palette, {
    ...state,
    progress: motion ? orbitProgress : 1,
    opacity: mix(1 - smooth((assembly - .07) / .55), 1, smooth((release - .43) / .57)),
    bubbleOpacity: 1 - handoff,
    crestScale: mix(1, .67, smooth((assembly - .06) / .68) * (1 - smooth((release - .16) / .79))),
    boost: motion ? pulse(pulseAge, .95) * (1 - handoff) : 0,
  });
}
