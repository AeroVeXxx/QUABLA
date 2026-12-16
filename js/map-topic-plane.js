import{disciplines as t}from"./data.js";import{inLevel as o}from"./graph-layout.js";import{topicEdges as n}from"./topic-network.js";import{topicInProgress as e}from"./topic-progress.js";import{matchesMapNode as s}from"./map-scope.js";import{trophyPath as c}from"./ui.js";export const mapTopics=o(2);const a=new Map(mapTopics.map(t=>[t,0]));for(const{source:l,topic:h}of n){a.set(l,a.get(l)+1);a.set(h,a.get(h)+1)}const clamp=(t,o,n)=>Math.min(n,Math.max(o,t));const i=[[-84,-46],[64,-78],[-64,70],[80,54]];
import { drawTopicOrb, drawOrbPulse, impactDuration } from "./map-planets.js";
import { nearbyPairs, relaxTopicPlane } from "./map-plane-layout.js";

function layoutInput() {
  const centers = new Map(t.map(({ id }, index) => [id, i[index]]));
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const points = mapTopics.map((node, index) => {
    const angle = index * goldenAngle;
    const radius = 14 * Math.sqrt(index + 1);
    const [ax, ay] = centers.get(node.d);
    return { x: radius * Math.cos(angle), y: radius * Math.sin(angle), ax, ay, dx: 0, dy: 0 };
  });
  const byNode = new Map(mapTopics.map((topic, index) => [topic, index]));
  const edges = n.map(({ source, topic, evidence }) => [
    byNode.get(source), byNode.get(topic),
    (.076 + .011 * Math.min(4, evidence.length)) /
      (Math.sqrt(Math.min(a.get(source), a.get(topic))) * Math.max(a.get(source), a.get(topic)) ** .16),
  ]);
  return { points, edges };
}

let p;
let pendingLayout;

function mapPositions(points) {
  return points.map(({ x, y }, index) => ({ n: mapTopics[index], x, y }));
}

function solveInWorker(input) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./map-layout-worker.js", import.meta.url), { type: "module" });
    const finish = (settle, value) => {
      worker.terminate();
      settle(value);
    };
    worker.onmessage = ({ data }) => {
      if (!(data instanceof Float64Array) || data.length !== 2 * mapTopics.length) {
        finish(reject, new Error("Map layout is incomplete."));
        return;
      }
      finish(resolve, mapTopics.map((n, i) => ({ n, x: data[2 * i], y: data[2 * i + 1] })));
    };
    worker.onerror = event => finish(reject, event.error ?? new Error(event.message));
    worker.onmessageerror = () => finish(reject, new Error("Could not read the map layout."));
    worker.postMessage(input);
  });
}

function solveInSlices({ points, edges }) {
  const iterations = relaxTopicPlane(points, edges);
  return new Promise((resolve, reject) => {
    function advance() {
      try {
        const deadline = performance.now() + 9;
        do {
          const step = iterations.next();
          if (step.done) {
            resolve(mapPositions(step.value));
            return;
          }
        } while (!p && performance.now() < deadline);
        if (p) resolve(p);
        else setTimeout(advance, 0);
      } catch (error) {
        reject(error);
      }
    }
    advance();
  });
}

export function warmTopicPlane() {
  if (p) return Promise.resolve();
  if (pendingLayout) return pendingLayout;
  const input = layoutInput();
  const solving = typeof Worker === "function" ? solveInWorker(input).catch(() => solveInSlices(input)) : solveInSlices(input);
  pendingLayout = solving.then(points => { p ??= points; }).finally(() => { pendingLayout = undefined; });
  return pendingLayout;
}

function calculateTopicPositions() {
  const { points, edges } = layoutInput();
  const iterations = relaxTopicPlane(points, edges);
  let step = iterations.next();
  while (!step.done) step = iterations.next();
  return mapPositions(step.value);
}


export function layoutTopicPlane(width, height, spatialOnly = false) {
  const halfWidth = Math.min(1480, width * .96) / 2;
  const halfHeight = Math.min(830, Math.max(107, height * .94)) / 2;
  if (spatialOnly) {
    const points = new Map(mapTopics.map((n, index) => {
      const angle = index * Math.PI * (3 - Math.sqrt(5));
      const radius = Math.sqrt(index / mapTopics.length);
      return [n, { x: halfWidth * radius * Math.cos(angle), y: halfHeight * radius * Math.sin(angle) }];
    }));
    return { points, gap: Math.sqrt(4 * halfWidth * halfHeight / points.size) * .79,
      bounds: [-halfWidth, -halfHeight, halfWidth, halfHeight], spatialOnly };
  }
  p ??= calculateTopicPositions();
  const xValues = p.map(point => point.x);
  const yValues = p.map(point => point.y);
  const minX = Math.min(...xValues), rangeX = Math.max(...xValues) - minX || 1;
  const minY = Math.min(...yValues), rangeY = Math.max(...yValues) - minY || 1;
  const points = p.map(({ n, x, y }) => ({
    n,
    x: halfWidth * (2 * (x - minX) / rangeX - 1),
    y: halfHeight * (2 * (y - minY) / rangeY - 1),
  }));
  const gap = clamp(Math.sqrt(4 * halfWidth * halfHeight / points.length) * .79, 4, 24);
  for (let pass = 0; pass < 20; pass++) {
    nearbyPairs(points, gap, (first, second, dx, dy, squared) => {
      const distance = Math.sqrt(squared);
      const slip = (gap - distance) / 2;
      const ux = distance ? dx / distance : 1;
      const uy = distance ? dy / distance : 0;
      first.x = clamp(first.x - ux * slip, -halfWidth, halfWidth);
      first.y = clamp(first.y - uy * slip, -halfHeight, halfHeight);
      second.x = clamp(second.x + ux * slip, -halfWidth, halfWidth);
      second.y = clamp(second.y + uy * slip, -halfHeight, halfHeight);
    });
  }
  return {
    points: new Map(points.map(({ n, x, y }) => [n, { x, y }])),
    gap,
    bounds: [-halfWidth, -halfHeight, halfWidth, halfHeight],
    spatialOnly,
  };
}

export function matchesTopic(t,o,n){return s(t,o)&&(!n||e(t))}

const waveDuration = 950;
const originDuration = 605;
const arrivalDuration = 235;

export function createTopicMotion() {
  let lastFrame, entranceStarted, waveStarted, lastFocus, lastActivation, strike;
  let dim = 0;
  let previousVisible, filterMoving = false;
  const opacity = new Map();
  const edges = new Map();
  const centres = new Map();
  const reveals = new Map();
  const signals = new Map();
  const arrivals = new Map();

  return (focus, view, labels, now, reduced, activation) => {
    const { visible, connections, secondary, positions } = view;
    const delta = clamp(now - (lastFrame ?? now), 8, 40);
    const easing = reduced ? 1 : 1 - Math.exp(-delta / 64);
    lastFrame = now;
    entranceStarted ??= now;
    if (reduced || focus) entranceStarted = -Infinity;
    const entrance = entranceStarted === undefined ? 0 : clamp((now - entranceStarted) / 540, 0, 1);

    const activated = activation && activation !== lastActivation && activation.node === focus;
    if (reduced || !focus) waveStarted = undefined;
    else if (focus !== lastFocus || activated) waveStarted = now;
    if (reduced || !view.space || (strike && (!visible.has(strike.node) || now - strike.started >= impactDuration))) strike = undefined;
    if (!reduced && view.space && activated) strike = { node: focus, started: now };
    const impact = strike && { node: strike.node, age: now - strike.started };
    lastFocus = focus;
    lastActivation = activation;
    const age = now - (waveStarted ?? -Infinity);
    const pulse = age < (connections.length ? waveDuration : originDuration) ? { node: focus, age } : null;
    if (!pulse) waveStarted = undefined;
    signals.clear();
    arrivals.clear();
    if (pulse) {
      const origin = positions.get(focus);
      for (const [index, edge] of connections.entries()) {
        const neighbor = edge.source === focus ? edge.topic : edge.source;
        const target = positions.get(neighbor);
        const delay = 64 + Math.min(index, 7) * 25;
        const duration = clamp(270 + Math.hypot(target.cx - origin.cx, target.cy - origin.cy) * .78, 325, 465);
        const travel = (age - delay) / duration;
        const arrival = (age - delay - duration) / arrivalDuration;
        if (!view.space && travel >= 0 && travel < 1) signals.set(edge, travel);
        if (arrival >= 0 && arrival < 1) arrivals.set(neighbor, arrival);
      }
    }
    let running = entrance < 1 || Boolean(pulse || impact);

    function approach(value, target) {
      const next = value + (target - value) * easing;
      if (Math.abs(next - target) < .012) return target;
      running = true;
      return next;
    }

    if (visible !== previousVisible || filterMoving) {
      filterMoving = false;
      for (const node of mapTopics) {
        const target = Number(visible.has(node));
        const value = approach(opacity.get(node) ?? target, target);
        opacity.set(node, value);
        filterMoving ||= value !== target;
      }
      previousVisible = visible;
    }
    dim = approach(dim, Number(Boolean(focus)));
    const edgeTargets = new Map();
    for (const edge of connections) {
      const hasLabel = labels.has(edge.source === focus ? edge.topic : edge.source);
      const strength = secondary.has(edge) ? (hasLabel ? .53 : .27) : (hasLabel ? 1 : .66);
      edgeTargets.set(edge, strength);
      if (!edges.has(edge)) edges.set(edge, 0);
      if (!reveals.has(edge)) reveals.set(edge, { from: focus, start: now, progress: 0 });
    }
    const highlights = new Map();
    for (const [edge, value] of edges) {
      const next = approach(value, edgeTargets.get(edge) ?? 0);
      if (next === 0) {
        edges.delete(edge);
        reveals.delete(edge);
        continue;
      }
      edges.set(edge, next);
      const reveal = reveals.get(edge);
      const progress = reduced ? 1 : clamp((now - reveal.start) / 245, 0, 1);
      reveal.progress = 1 - (1 - progress) ** 2;
      if (progress < 1) running = true;
      for (const node of [edge.source, edge.topic]) {
        highlights.set(node, Math.max(highlights.get(node) ?? 0, next));
      }
    }
    if (focus && !centres.has(focus)) centres.set(focus, 0);
    for (const [node, value] of centres) {
      const next = approach(value, Number(node === focus));
      if (next) centres.set(node, next);
      else centres.delete(node);
    }
    return { dim, opacity, edges, highlights, centres, reveals, arrival: entrance, pulse, impact, signals, arrivals, running };
  };
}

const edgesByTopic = new Map(mapTopics.map(topic => [topic, []]));
for (const edge of n) {
  edgesByTopic.get(edge.source).push(edge);
  edgesByTopic.get(edge.topic).push(edge);
}

function edgeStrength(edge, type) {
  if (type === "cross" && edge.source.d === edge.topic.d) return 0;
  if (!type || type === "all" || type === "cross") return edge.evidence.length;
  return edge.evidence.filter(evidence => evidence.type === type).length;
}

export function createTopicProjection() {
  let filter, focus, geometry, hitList;
  const positions = new Map(mapTopics.map(n => [n, { n }]));
  const scratch = [];

  return ({ screen, width, height, zoom, scope, started, progressVersion, type, over, chosen, expanded, layout, cameraKey,
    space, universe, detail }) => {
    if (!filter || filter.scope !== scope || filter.started !== started || filter.type !== type ||
        started && filter.progressVersion !== progressVersion) {
      const visible = new Set(mapTopics.filter(topic => matchesTopic(topic, scope, started)));
      const disciplines = scope.disciplines.size > 1, sections = scope.sections.size > 1;
      const scopeLinks = disciplines || sections ? n.filter(edge => {
        const { source, topic } = edge;
        return visible.has(source) && visible.has(topic) &&
          (disciplines ? source.d !== topic.d : source.parent !== topic.parent) && edgeStrength(edge, type);
      }) : [];
      filter = { scope, started, progressVersion, type, visible, scopeLinks };
    }

    const limit = space ? (width < 560 ? 3 : 4) : (width < 560 ? 4 : 6);
    if (!focus || focus.filter !== filter || focus.over !== over || focus.expanded !== expanded || focus.limit !== limit ||
        focus.universe !== universe || focus.chosen !== chosen) {
      const ranked = [];
      if (filter.visible.has(over)) {
        const body = universe?.byTopic.get(over);
        for (const edge of edgesByTopic.get(over)) {
          const neighbor = edge.source === over ? edge.topic : edge.source;
          const score = edgeStrength(edge, type);
          if (score && filter.visible.has(neighbor)) {
            const anchor = neighbor === body?.parent?.topic || neighbor === body?.second?.topic;
            ranked.push({ edge, neighbor, score: score + 2 * Number(Boolean(edge.note)) + 4 * Number(anchor),
              cross: neighbor.d !== over.d });
          }
        }
      }
      ranked.sort((first, second) => second.score - first.score || Number(second.cross) - Number(first.cross) ||
        first.neighbor.title.localeCompare(second.neighbor.title, "uk"));
      const shown = expanded ? ranked : ranked.slice(0, limit);
      const connections = shown.map(({ edge }) => edge);
      const foreground = new Set([over, chosen, ...shown.map(({ neighbor }) => neighbor)]);
      focus = { filter, over, chosen, expanded, limit, shown, connections, universe, foreground,
        secondary: new Set(connections.slice(limit)), remaining: Math.max(0, ranked.length - limit) };
    }

    const radius = clamp(Math.min(layout.gap * .21, 4.7) * zoom ** .44, 1.55, 7.35);
    const compact = width <= 760;
    const { visible, scopeLinks } = filter;
    if (!geometry || geometry.layout !== layout || geometry.key !== cameraKey || geometry.width !== width || geometry.height !== height ||
        space && geometry.focus !== focus) {
      const onscreen = [];
      const lift = space > 0 && space < 1 ? (1 - space) * 2.1 : 0;
      const close = compact ? .82 : 1.12;
      const detailLimit = close * detail + lift;
      const sparse = visible.size <= (compact ? 100 : 170);
      const scale = Math.max(.57, detail) ** .50;
      for (const topic of mapTopics) {
        const { x, y } = layout.points.get(topic);
        const body = universe?.byTopic.get(topic);
        const [cx, cy, perspective = 1, depth = 0] = screen(x, y, topic, scratch, body);
        const flatRadius = radius * (.67 + .32 * Math.min(1, Math.sqrt(a.get(topic) / 10)));
        const unit = body?.star ? (compact ? 5.5 : 7.0) : body?.kind === "shared" ? 4.3 : body?.depth > 1 ? 2.15 : 3.0;
        const planetRadius = clamp(unit * scale * perspective * (.92 + .21 * (body?.seed ?? .5)), 1.45, 17);
        const size = flatRadius + (planetRadius - flatRadius) * space;
        const hitRadius = space ? Math.max(size + 2, compact ? 7 : 8) : Math.min(14, 8 + radius);
        const inspect = space ? Math.max(size, (body?.star ? 9.2 : 10.8) * (compact ? 1 : 1.25)) : size;
        const mark = positions.get(topic);
        mark.cx = cx;
        mark.cy = cy;
        mark.x = cx - hitRadius;
        mark.y = cy - hitRadius;
        mark.w = mark.h = 2 * hitRadius;
        mark.r = size;
        mark.inspect = inspect;
        mark.depth = depth;
        mark.body = body;
        mark.detail = !body || body.star || focus.foreground.has(topic) || sparse && visible.has(topic) ? 1
          : clamp((detailLimit - body.reveal + .084) / .25, 0, 1);
        if (mark.detail > 0 && cx >= -hitRadius && cx <= width + hitRadius && cy >= -hitRadius && cy <= height + hitRadius) {
          onscreen.push(mark);
        }
      }
      if (space) {
        const cap = compact ? 245 : 420;
        if (onscreen.length > cap) {
          onscreen.sort((a, b) => Number(focus.foreground.has(b.n)) - Number(focus.foreground.has(a.n)) ||
            Number(visible.has(b.n)) - Number(visible.has(a.n)) || a.body.reveal - b.body.reveal || b.depth - a.depth);
          onscreen.length = cap;
        }
        onscreen.sort((first, second) => first.depth - second.depth);
      }
      geometry = { layout, key: cameraKey, width, height, onscreen, focus };
    }

    const { onscreen } = geometry;
    if (!hitList || hitList.geometry !== geometry || hitList.visible !== visible) {
      hitList = { geometry, visible, hits: onscreen.filter(mark => mark.detail > .38 && visible.has(mark.n)) };
    }

    const { shown, connections, secondary, remaining } = focus;
    const related = shown.map(({ edge, neighbor }) => ({ ...positions.get(neighbor), secondary: secondary.has(edge) }));
    return { positions, onscreen, related, hits: hitList.hits, connections, secondary, remaining, scopeLinks, visible, radius, space, compact,
      showTrophies: scope.olympiads.size > 0 || zoom >= (width < 620 ? 1.75 : 1.28), empty: !visible.size };
  };
}

let trophyShape;

function curvePoint(start, control, end, progress) {
  const rest = 1 - progress;
  return {
    x: rest ** 2 * start.cx + 2 * rest * progress * control.cx + progress ** 2 * end.cx,
    y: rest ** 2 * start.cy + 2 * rest * progress * control.cy + progress ** 2 * end.cy,
  };
}

export function drawTopicPlane(context, { width, height, color, chosen, focus, motion, view, previewed, lift, dark }) {
  const { positions, onscreen, hits, showTrophies, space, compact } = view;
  const liftEnergy = lift ? Math.sin(Math.PI * space) : 0;
  const lightPlane = -1.1 + space * 2.2;

  function circle(x, y, radius) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
  }

  function paintTrophy({ n: node, cx, cy }, radius, opacityScale = 1) {
    if (!node.olympiad || node === previewed) return;
    const size = clamp(radius * 1.95, 9, 12) * opacityScale / 24;
    trophyShape ??= new Path2D(c);
    context.save();
    context.translate(cx + radius + 4.5 - 12 * size, cy - radius - 2 - 12 * size);
    context.scale(size, size);
    context.fillStyle = color.olympiad;
    context.fill(trophyShape, "evenodd");
    context.restore();
  }

  function traceCurve(start, control, end, from, to, first, last) {
    const distance = to - from;
    const cx = first.x + distance * ((1 - from) * (control.cx - start.cx) + from * (end.cx - control.cx));
    const cy = first.y + distance * ((1 - from) * (control.cy - start.cy) + from * (end.cy - control.cy));
    context.beginPath();
    context.moveTo(first.x, first.y);
    context.quadraticCurveTo(cx, cy, last.x, last.y);
  }

  function paintEdge(edge, strength) {
    const { source, topic } = edge;
    const start = positions.get(source), end = positions.get(topic);
    if (Math.max(start.cx, end.cx) < 0 || Math.min(start.cx, end.cx) > width ||
        Math.max(start.cy, end.cy) < 0 || Math.min(start.cy, end.cy) > height) return;
    const shade = 1 - space * (.17 - .15 * Math.max(start.depth, end.depth));
    const alpha = .96 * strength * shade * Math.min(motion.opacity.get(source), motion.opacity.get(topic));
    if (alpha <= .01) return;
    const bend = source.d === topic.d ? .06 : .11;
    const control = {
      cx: (start.cx + end.cx) / 2 + (end.cy - start.cy) * bend,
      cy: (start.cy + end.cy) / 2 + (start.cx - end.cx) * bend,
    };
    const reveal = motion.reveals.get(edge);
    const length = reveal?.progress ?? 1;
    if (length <= 0) return;
    const reverse = reveal?.from === topic;
    const lower = reverse ? 1 - length : 0;
    const upper = reverse ? 1 : length;

    const gradient = context.createLinearGradient(start.cx, start.cy, end.cx, end.cy);
    gradient.addColorStop(0, color[source.d]);
    gradient.addColorStop(1, color[topic.d]);
    context.strokeStyle = gradient;
    context.lineWidth = .9 + .9 * strength;
    context.globalAlpha = alpha;
    traceCurve(start, control, end, lower, upper,
      curvePoint(start, control, end, lower), curvePoint(start, control, end, upper));
    context.stroke();

    const signal = motion.signals.get(edge);
    if (signal === undefined) return;
    const goesToSource = motion.pulse.node === topic;
    const direction = goesToSource ? -1 : 1;
    const head = goesToSource ? 1 - signal : signal;
    if (head < lower || head > upper) return;
    const tail = clamp(head - direction * .30, lower, upper);
    if (Math.abs(head - tail) < .005) return;
    const first = curvePoint(start, control, end, tail);
    const last = curvePoint(start, control, end, head);
    const target = goesToSource ? source : topic;
    const glow = context.createLinearGradient(first.x, first.y, last.x, last.y);
    glow.addColorStop(0, "transparent");
    glow.addColorStop(.64, color[target.d]);
    glow.addColorStop(1, color.signal);
    const energy = Math.min(1, signal * 8) * Math.min(1, strength * 1.45);
    traceCurve(start, control, end, tail, head, first, last);
    context.strokeStyle = glow;
    context.globalAlpha = energy * .26;
    context.lineWidth = 6;
    context.stroke();
    context.globalAlpha = energy;
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = color.signal;
    circle(last.x, last.y, 2.55);
    context.fill();
  }

  function paintWaveAt(mark, radius, opacity) {
    const { n: node, cx, cy } = mark;
    if (motion.impact?.node !== node && motion.pulse?.node === node && motion.pulse.age < originDuration) {
      const time = motion.pulse.age / originDuration;
      context.globalAlpha = opacity * .76 * (1 - time) ** 1.5;
      context.strokeStyle = color[node.d];
      context.lineWidth = 1.35;
      circle(cx, cy, radius + 3 + 22 * (1 - (1 - time) ** 2));
      context.stroke();
    }
    const arrival = motion.arrivals.get(node);
    if (arrival === undefined) return;
    const energy = opacity * (1 - arrival) ** 1.45;
    context.globalAlpha = energy * .65;
    context.strokeStyle = color[node.d];
    context.lineWidth = 1.5;
    circle(cx, cy, radius + 3 + 12 * (1 - (1 - arrival) ** 2));
    context.stroke();
    context.globalAlpha = energy * .86;
    context.fillStyle = color.signal;
    circle(cx, cy, radius + 1.05);
    context.fill();
  }

  function paintMark(mark, selected = false) {
    const { n: node, cx, cy, r: baseRadius, depth } = mark;
    const opacity = motion.opacity.get(node);
    if (!opacity) return;
    const centre = motion.centres.get(node) ?? 0;
    const emphasis = Math.max(centre, motion.highlights.get(node) ?? 0);
    const distance = motion.arrival < 1 ? Math.min(1, Math.hypot((cx - width / 2) / (width / 2), (cy - height / 2) / (height / 2))) : 0;
    const progress = clamp((motion.arrival - distance * .48) / .52, 0, 1);
    const entrance = 1 - (1 - progress) ** 2;
    const sweep = liftEnergy ? liftEnergy * clamp(1 - Math.abs(depth - lightPlane) * 3.4, 0, 1) ** 2 : 0;
    const ordinarySize = baseRadius * (.82 + .18 * opacity + .16 * emphasis) *
      (.52 + .48 * entrance) * (1 + .14 * sweep);
    const inspection = Math.max(centre, selected ? .39 : 0);
    const arrival = motion.arrivals.get(node);
    const shine = arrival === undefined ? 0 : opacity * (1 - arrival) ** 1.45;
    const impact = motion.impact?.node === node ? (1 - motion.impact.age / impactDuration) ** 2 : 0;
    const radius = space ? (ordinarySize + (mark.inspect - ordinarySize) * inspection) * (1 + .18 * shine + .14 * impact)
      : selected ? baseRadius : ordinarySize;
    if (!space && centre > .01 && !selected) {
      context.globalAlpha = .24 * opacity * centre;
      context.strokeStyle = color[node.d];
      context.lineWidth = 1;
      circle(cx, cy, radius + 3 + 3 * centre);
      context.stroke();
    }
    const distanceShade = compact ? .29 - .26 * depth : .72 * (1 - clamp((depth + .82) / 1.52, 0, 1));
    const shade = 1 - space * distanceShade * (1 - .84 * emphasis) * (1 - .82 * sweep);
    const alpha = selected ? 1 : shade * opacity * mark.detail * (.22 + .78 * entrance) *
      (1 - (1 - space) * .07 * (1 - emphasis)) * (1 - (space ? .72 : .62) * motion.dim * (1 - emphasis));
    if (alpha < .012) return;
    const tint = color[node.d];
    if (space) {
      drawOrbPulse(context, cx, cy, radius, tint, Math.max(.15 * inspection, .46 * shine, .62 * impact) * space);
      drawTopicOrb(context, cx, cy, radius, tint, alpha, space, mark.body.star, dark);
    } else {
      context.fillStyle = tint;
      context.globalAlpha = alpha;
      circle(cx, cy, radius);
      context.fill();
    }
    if (selected && !space) {
      context.strokeStyle = tint;
      context.lineWidth = 1;
      context.globalAlpha = .84;
      circle(cx, cy, radius + 4);
      context.stroke();
    }
    context.globalAlpha = alpha;
    if (!space && showTrophies || selected) paintTrophy(mark, radius, selected ? 1 : .68 + .32 * entrance);
    if (!space) paintWaveAt(mark, radius, selected ? 1 : opacity);
  }

  context.save();
  context.lineCap = "round";
  if (!space) for (const [edge, strength] of motion.edges) paintEdge(edge, strength);
  for (const mark of onscreen) {
    if (mark.n !== chosen && (!space || mark.n !== focus)) paintMark(mark);
  }
  const selected = hits.find(({ n: node }) => node === chosen);
  if (selected) paintMark(selected, true);
  if (space && focus && focus !== chosen) {
    const inspected = positions.get(focus);
    if (inspected) paintMark(inspected);
  }
  context.restore();
}
