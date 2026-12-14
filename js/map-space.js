const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (from, to, amount) => from + (to - from) * amount;
const TAU = Math.PI * 2;
const fieldDepth = { math: -.18, physics: .23, cs: .14, program: -.12 };
const unitGlobes = new WeakMap();

function seed(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 2147483648 - 1;
}

export function buildTopicDepths(topics, edges) {
  const index = new Map(topics.map((topic, position) => [topic, position]));
  const anchors = topics.map(topic => clamp(
    .51 * seed(topic.parent?.id ?? topic.id) + .59 * seed(topic.id) + (fieldDepth[topic.d] ?? 0), -1, 1));
  const links = edges.map(({ source, topic, evidence }) => [
    index.get(source), index.get(topic), 1 + Math.min(3, evidence.length) * .32,
  ]);
  const weights = new Float64Array(topics.length);
  for (const [a, b, weight] of links) {
    weights[a] += weight;
    weights[b] += weight;
  }

  // Nearby subjects influence longitude while still leaving room for depth.
  const sums = new Float64Array(topics.length);
  let heights = anchors;
  for (let pass = 0; pass < 5; pass++) {
    sums.fill(0);
    for (const [a, b, weight] of links) {
      sums[a] += heights[b] * weight;
      sums[b] += heights[a] * weight;
    }
    heights = anchors.map((anchor, i) => weights[i] ? mix(anchor, sums[i] / weights[i], .24) : anchor);
  }
  return new Map(topics.map((topic, i) => [topic, heights[i]]));
}

function unitGlobe(seeds, depths) {
  const ordered = [...seeds].sort((a, b) => a.y - b.y || a.x - b.x);
  const minX = Math.min(...ordered.map(point => point.x));
  const maxX = Math.max(...ordered.map(point => point.x));
  const centerX = (minX + maxX) / 2;
  const extentX = Math.max(1, (maxX - minX) / 2);
  const count = ordered.length;
  const bandSize = Math.max(1, Math.ceil(Math.sqrt(count) * 1.65));
  const points = new Map();
  for (let start = 0; start < count; start += bandSize) {
    // Equal-area latitude bands keep the sphere filled at its poles as well as its equator.
    const band = ordered.slice(start, start + bandSize).map(({ n, x }, offset) => ({
      node: n,
      y: ((start + offset + .5) / count) * 2 - 1,
      longitude: Math.atan2(depths.get(n) ?? 0, (x - centerX) / extentX),
    })).sort((a, b) => a.longitude - b.longitude);
    const offset = .21 * Math.sin(start / bandSize * 2.399963);
    for (const [index, { node, y }] of band.entries()) {
      const angle = ((index + .5) / band.length) * TAU - Math.PI + offset + .043 * seed(node.id + ":angle");
      const fraction = (seed(node.id + ":radius") + 1) / 2;
      const radius = seed(node.id + ":surface") > .38 ? .949 + .051 * fraction : .94 * Math.cbrt(.022 + .978 * fraction);
      const horizontal = Math.sqrt(1 - y * y) * radius;
      points.set(node, { x: horizontal * Math.cos(angle), y: y * radius, depth: horizontal * Math.sin(angle) });
    }
  }
  return points;
}

export function makeMapVolume(layout, depths) {
  let unit = unitGlobes.get(layout.spaceSeeds);
  if (!unit) {
    unit = unitGlobe(layout.spaceSeeds, depths);
    unitGlobes.set(layout.spaceSeeds, unit);
  }
  const [left, top, right, bottom] = layout.bounds;
  const radius = Math.max(27, Math.min(right - left, bottom - top) * .492);
  const centerX = (left + right) / 2, centerY = (top + bottom) / 2;
  const points = new Map();
  for (const [topic, point] of unit) {
    points.set(topic, { x: centerX + point.x * radius, y: centerY + point.y * radius, depth: point.depth * radius });
  }
  return { points, centerX, centerY, radius, focal: radius * 3.72 };
}

function unit(vector) {
  const length = Math.hypot(...vector);
  return vector.map(value => value / length);
}

function axisAngle(x, y, z, angle) {
  const radius = Math.sin(angle / 2);
  return [x * radius, y * radius, z * radius, Math.cos(angle / 2)];
}

function compose([a, b, c, d], [x, y, z, w]) {
  return unit([d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x,
    d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z]);
}

const flat = { rotation: [0, 0, 0, 1], spread: 0 };
const overview = { rotation: compose(axisAngle(1, 0, 0, -.16), axisAngle(0, 1, 0, -.28)), spread: 1 };

function slerp(from, to, amount) {
  let dot = from.reduce((sum, value, index) => sum + value * to[index], 0);
  const target = dot < 0 ? to.map(value => -value) : to;
  dot = Math.abs(dot);
  if (dot > .9995) return unit(from.map((value, i) => mix(value, target[i], amount)));
  const angle = Math.acos(clamp(dot, -1, 1));
  const length = Math.sin(angle);
  const first = Math.sin((1 - amount) * angle) / length;
  const last = Math.sin(amount * angle) / length;
  return from.map((value, i) => first * value + last * target[i]);
}

export function spaceBasis({ rotation: [x, y, z, w] }) {
  const xx = x * x, yy = y * y, zz = z * z;
  const xy = x * y, xz = x * z, yz = y * z;
  const wx = w * x, wy = w * y, wz = w * z;
  return (a, b, c) => [
    (1 - 2 * (yy + zz)) * a + 2 * (xy - wz) * b + 2 * (xz + wy) * c,
    2 * (xy + wz) * a + (1 - 2 * (xx + zz)) * b + 2 * (yz - wx) * c,
    2 * (xz - wy) * a + 2 * (yz + wx) * b + (1 - 2 * (xx + yy)) * c,
  ];
}

const lens = spread => 1 - .038 * spread;

export function globeOnScreen(volume, camera, pose, width, height) {
  const x = width / 2 + (volume.centerX - camera.x) * camera.z;
  const y = height / 2 + (volume.centerY - camera.y) * camera.z;
  const silhouette = volume.radius / Math.sqrt(1 - (volume.radius / volume.focal) ** 2);
  return { x, y, radius: silhouette * lens(pose.spread) * camera.z };
}

export function projectMapSpace(volume, camera, pose, width, height) {
  const rotate = spaceBasis(pose);
  const centre = globeOnScreen(volume, camera, pose, width, height);
  const amount = pose.spread;
  const opticalScale = lens(amount);
  return (x, y, topic) => {
    const target = volume.points.get(topic);
    const [across, down, toward] = rotate(
      mix(x, target?.x ?? x, amount) - volume.centerX,
      mix(y, target?.y ?? y, amount) - volume.centerY,
      (target?.depth ?? 0) * amount,
    );
    const perspective = 1 / (1 - clamp(toward / volume.focal, -.48, .38));
    return [centre.x + across * perspective * opticalScale * camera.z,
      centre.y + down * perspective * opticalScale * camera.z,
      perspective, clamp(toward / volume.radius, -1, 1)];
  };
}

function onTrackball(point, centre, radius) {
  const x = (point.x - centre.x) / radius, y = (point.y - centre.y) / radius;
  const squared = x * x + y * y;
  const depth = squared <= .5 ? Math.sqrt(1 - squared) : .5 / Math.sqrt(squared);
  return unit([x, y, depth]);
}

function trackballRotation(from, to, centre, radius) {
  const [a, b, c] = onTrackball(from, centre, radius);
  const [x, y, z] = onTrackball(to, centre, radius);
  const dot = a * x + b * y + c * z;
  if (dot < -.9999) return unit(Math.abs(a) < .8 ? [0, c, -b, 0] : [-c, 0, a, 0]);
  return unit([b * z - c * y, c * x - a * z, a * y - b * x, 1 + dot]);
}

function ease(amount) {
  const t = clamp(amount, 0, 1);
  return t * t * (3 - 2 * t);
}

export function createMapSpace(enabled = false) {
  let pose = enabled ? overview : flat;
  let bearing = overview;
  let transition;

  function advance(now, reduced = false) {
    if (!transition) return false;
    const { from, to, start, duration } = transition;
    const progress = reduced ? 1 : clamp((now - start) / duration, 0, 1);
    if (progress === 1) {
      pose = to;
      transition = null;
      return false;
    }
    const opening = to.spread > from.spread;
    const closing = to.spread < from.spread;
    const turn = ease(opening ? (progress - .12) / .88 : closing ? progress / .86 : progress);
    const lift = ease(opening ? progress / .89 : closing ? (progress - .09) / .91 : progress);
    pose = { rotation: slerp(from.rotation, to.rotation, turn), spread: mix(from.spread, to.spread, lift) };
    return true;
  }

  function move(to, now, duration, reduced) {
    advance(now, reduced);
    if (reduced || !duration) {
      pose = to;
      transition = null;
      return;
    }
    transition = { from: pose, to, start: now, duration };
  }

  function applyRotation(delta, now, duration, reduced) {
    if (!enabled) return;
    advance(now, reduced);
    bearing = { rotation: compose(delta, bearing.rotation), spread: 1 };
    if (!duration && transition && pose.spread < 1) {
      const turn = frame => ({ ...frame, rotation: compose(delta, frame.rotation) });
      transition.from = turn(transition.from);
      transition.to = turn(transition.to);
      pose = turn(pose);
      return;
    }
    move(bearing, now, duration, reduced);
  }

  return {
    get enabled() { return enabled; },
    get pose() { return pose; },
    get overview() { return overview; },
    advance,
    setMode(next, now, reduced) {
      if (next === enabled) return;
      enabled = next;
      move(enabled ? bearing : flat, now, 660, reduced);
    },
    orbit(from, to, centre, radius, now, reduced, duration = 0) {
      applyRotation(trackballRotation(from, to, centre, radius), now, duration, reduced);
    },
    rotate(dx, dy, now, reduced, duration = 0) {
      const turn = compose(axisAngle(1, 0, 0, -dy * .006), axisAngle(0, 1, 0, dx * .006));
      applyRotation(turn, now, duration, reduced);
    },
    freeze(now) {
      if (!enabled || pose.spread < .995 || !transition) return;
      advance(now);
      bearing = { rotation: pose.rotation, spread: 1 };
      transition = null;
    },
    align(now, reduced) {
      bearing = overview;
      move(bearing, now, 420, reduced);
    },
  };
}
