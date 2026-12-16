import { sampleUniverse } from "./map-universe.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mix = (from, to, amount) => from + (to - from) * amount;

export function makeMapVolume(layout, universe, compact = false) {
  const [left, top, right, bottom] = layout.bounds;
  const radius = Math.max(27, Math.min((right - left) * .59, (bottom - top) * (compact ? .59 : .71)));
  return {
    universe,
    centerX: (left + right) / 2,
    centerY: (top + bottom) / 2,
    scaleX: radius * (compact ? 1.04 : 1.54),
    scaleY: radius * (compact ? 1.15 : .94),
    radius,
    focal: radius * 3.65,
    points: new Float32Array(universe.bodies.length * 3),
    seconds: NaN,
  };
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
  const a0 = 1 - 2 * (yy + zz), a1 = 2 * (xy - wz), a2 = 2 * (xz + wy);
  const b0 = 2 * (xy + wz), b1 = 1 - 2 * (xx + zz), b2 = 2 * (yz - wx);
  const c0 = 2 * (xz - wy), c1 = 2 * (yz + wx), c2 = 1 - 2 * (xx + yy);
  return (a, b, c, out = []) => {
    out[0] = a0 * a + a1 * b + a2 * c;
    out[1] = b0 * a + b1 * b + b2 * c;
    out[2] = c0 * a + c1 * b + c2 * c;
    return out;
  };
}

const lens = spread => 1 - .038 * spread;

export function spaceFrameOnScreen(volume, camera, pose, width, height) {
  const x = width / 2 + (volume.centerX - camera.x) * camera.z;
  const y = height / 2 + (volume.centerY - camera.y) * camera.z;
  const scale = lens(pose.spread) * camera.z;
  return { x, y, radius: volume.radius * scale, halfWidth: volume.scaleX * 1.07 * scale, halfHeight: volume.scaleY * .84 * scale };
}

export function projectMapSpace(volume, camera, pose, width, height, seconds = 0) {
  if (volume.seconds !== seconds) {
    sampleUniverse(volume.universe, volume.points, seconds);
    volume.seconds = seconds;
  }
  const rotate = spaceBasis(pose);
  const centre = spaceFrameOnScreen(volume, camera, pose, width, height);
  const amount = pose.spread;
  const scale = lens(amount) * camera.z;
  const { points, scaleX, scaleY, radius, focal } = volume;
  function project(a, b, depth, out) {
    const rotated = rotate(a, b, depth, out);
    const perspective = 1 / (1 - clamp(rotated[2] / focal, -.5, .5));
    rotated[3] = clamp(rotated[2] / radius, -1, 1);
    rotated[0] = centre.x + rotated[0] * scale * perspective;
    rotated[1] = centre.y + rotated[1] * scale * perspective;
    rotated[2] = perspective;
    return rotated;
  }
  return (x, y, topic, out = [], body = volume.universe.byTopic.get(topic)) => {
    const offset = body.index * 3;
    return project(
      mix(x - volume.centerX, points[offset] * scaleX, amount),
      mix(y - volume.centerY, points[offset + 1] * scaleY, amount),
      points[offset + 2] * radius * amount,
      out,
    );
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
