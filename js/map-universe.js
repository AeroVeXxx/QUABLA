const TAU = 2 * Math.PI;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const relationWeight = { prerequisite: 2.15, application: 2.55, proof: 2.55, cross: 1.45, related: 1 };

function fraction(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d);
  return ((hash ^ (hash >>> 15)) >>> 0) / 4294967296;
}

function connections(topics, edges) {
  const neighbors = new Map(topics.map(topic => [topic, []]));
  for (const { source, topic, evidence, note } of edges) {
    if (!neighbors.has(source) || !neighbors.has(topic)) continue;
    const weight = evidence.reduce((sum, { type }) => sum + (relationWeight[type] ?? 1), note ? 2.6 : 0);
    neighbors.get(source).push({ topic, weight });
    neighbors.get(topic).push({ topic: source, weight });
  }
  return neighbors;
}

function findStars(topics, neighbors) {
  const coverage = new Map();
  const centrality = new Map();
  for (const topic of topics) {
    const links = neighbors.get(topic);
    coverage.set(topic, links.reduce((sum, link) => sum + Math.min(4.6, link.weight), 0));
    const bridges = links.reduce((sum, link) => sum + (link.topic.d !== topic.d ? Math.min(4.6, link.weight) : 0), 0);
    centrality.set(topic, 1.4 * Math.sqrt(links.length) + bridges * .34);
  }
  const stars = new Set();
  const covered = new Set();
  const byField = new Map();
  const bySection = new Map();
  const count = Math.min(24, Math.ceil(Math.sqrt(topics.length) * .60));
  function cover(topic) {
    if (covered.has(topic)) return;
    covered.add(topic);
    for (const link of neighbors.get(topic)) {
      coverage.set(link.topic, coverage.get(link.topic) - .84 * Math.min(4.6, link.weight));
    }
  }
  while (stars.size < count) {
    let best, high = -Infinity;
    for (const topic of topics) {
      if (stars.has(topic)) continue;
      const section = bySection.get(topic.parent) ?? 0;
      const field = byField.get(topic.d) ?? 0;
      const score = (coverage.get(topic) + centrality.get(topic)) / (1 + .55 * section + .115 * field);
      if (score > high) {
        best = topic;
        high = score;
      }
    }
    stars.add(best);
    byField.set(best.d, (byField.get(best.d) ?? 0) + 1);
    bySection.set(best.parent, (bySection.get(best.parent) ?? 0) + 1);
    cover(best);
    for (const { topic } of neighbors.get(best)) cover(topic);
  }
  return stars;
}

function orbitPlane(angle, tilt, major, minor) {
  const x = Math.cos(angle), y = Math.sin(angle);
  const flat = minor * Math.cos(tilt);
  return { u: [major * x, major * y, 0], v: [-flat * y, flat * x, minor * Math.sin(tilt)] };
}

function binaryPlane(first, second, rank) {
  const delta = second.center.map((value, i) => value - first.center[i]);
  const span = Math.hypot(...delta);
  const across = Math.hypot(delta[0], delta[1]) || 1;
  const major = .55 + rank * .045;
  const minor = Math.min(.28, span * .26 + .035 + rank * .026);
  return {
    u: delta.map(value => value * major),
    v: [-delta[1] / across * minor, delta[0] / across * minor, minor * (.43 - rank * .45)],
  };
}

export function buildUniverse(topics, edges) {
  const neighbors = connections(topics, edges);
  const roots = findStars(topics, neighbors);
  const byTopic = new Map();
  const bodies = [];
  const orbits = [];
  const sharedCounts = new Map();

  function add(topic, parent, second, weight) {
    const depth = parent ? parent.depth + 1 : 0;
    const body = { topic, index: bodies.length, parent, second, depth, weight, children: [], seed: fraction(topic.id) };
    body.star = !parent;
    body.kind = body.star ? "star" : second ? "shared" : depth === 1 ? "planet" : "moon";
    body.system = parent?.system ?? body;
    byTopic.set(topic, body);
    bodies.push(body);
    parent?.children.push(body);
    return body;
  }

  for (const topic of roots) add(topic);
  let start = 0;
  while (bodies.length < topics.length) {
    const end = bodies.length;
    const candidates = new Map();
    for (let i = start; i < end; i++) {
      const parent = bodies[i];
      for (const link of neighbors.get(parent.topic)) {
        if (byTopic.has(link.topic)) continue;
        const picks = candidates.get(link.topic) ?? [];
        const weight = link.weight + (link.topic.parent === parent.topic.parent ? .57 : 0);
        picks.push({ parent, weight, direct: link.weight });
        candidates.set(link.topic, picks);
      }
    }
    for (const [topic, picks] of candidates) {
      picks.sort((a, b) => b.weight - a.weight || a.parent.index - b.parent.index);
      const first = picks[0];
      const second = first.parent.star && picks.find(pick => pick !== first && pick.parent.star &&
        pick.parent.topic.d !== first.parent.topic.d && pick.direct >= first.direct * .73);
      let shared;
      if (second) {
        const key = Math.min(first.parent.index, second.parent.index) + ":" + Math.max(first.parent.index, second.parent.index);
        const rank = sharedCounts.get(key) ?? 0;
        if (rank < 2) {
          sharedCounts.set(key, rank + 1);
          shared = rank;
        }
      }
      const body = add(topic, first.parent, shared === undefined ? null : second.parent, first.weight);
      body.sharedRank = shared;
    }
    if (!candidates.size) {
      // A disconnected component gets its own star. It still uses actual links.
      const next = topics.find(topic => !byTopic.has(topic));
      roots.add(next);
      add(next);
    }
    start = end;
  }

  const stars = [...roots].map(topic => byTopic.get(topic));
  stars.forEach((star, index) => {
    const radius = .89 * Math.sqrt((index + .45) / stars.length);
    const angle = index * goldenAngle + .15 * (star.seed - .5);
    star.center = [radius * Math.cos(angle), .73 * radius * Math.sin(angle),
      .30 * Math.sin(index * 1.47 + .4) + .12 * (star.seed - .5)];
    star.reveal = 0;
  });

  for (const body of bodies) {
    if (body.second) {
      const rank = body.sharedRank;
      const { u, v } = binaryPlane(body.parent, body.second, rank);
      const orbit = { u, v, speed: .088 + body.seed * .035, bodies: [body], parent: body.parent, second: body.second };
      setPhase(body, .5 + body.seed * .72 + rank * Math.PI);
      body.reveal = .9 + body.seed * .42;
      orbits.push(orbit);
    }
    const children = body.children.filter(child => !child.second);
    children.sort((a, b) => b.weight - a.weight || a.seed - b.seed);
    const rings = Math.min(children.length, body.star ? 3 : 2);
    for (let ring = 0; ring < rings; ring++) {
      const satellites = children.filter((_, i) => i % rings === ring);
      const size = body.star ? .049 + .033 * ring : (.022 + .014 * ring) / Math.sqrt(body.depth);
      const angle = TAU * body.seed + .34 * ring;
      const tilt = .38 + .65 * body.seed - .20 * ring;
      const { u, v } = orbitPlane(angle, tilt, size, size * (.91 + .045 * ring));
      const sign = body.seed > .15 ? 1 : -1;
      const orbit = { u, v, speed: sign * (body.star ? .23 : .53) * (.9 + .28 * body.seed) / (1 + .53 * ring),
        bodies: satellites, parent: body };
      satellites.forEach((satellite, index) => {
        setPhase(satellite, TAU * (body.seed + index / satellites.length) + .72 * ring);
        const rank = index * rings + ring;
        satellite.reveal = body.star ? .46 + Math.min(2.4, rank * .125)
          : Math.min(3.5, Math.max(1.48, body.reveal + .52) + .15 * rank);
      });
      orbits.push(orbit);
    }
  }

  // A parent has to be sampled before the positions of its satellites.
  orbits.sort((first, second) => first.parent.depth - second.parent.depth);
  return { byTopic, bodies, stars, orbits };
}

function setPhase(body, angle) {
  body.cosPhase = Math.cos(angle);
  body.sinPhase = Math.sin(angle);
}

export function sampleUniverse(model, output, seconds) {
  for (const star of model.stars) output.set(star.center, star.index * 3);
  for (const { u, v, speed, bodies, parent, second } of model.orbits) {
    const angle = speed * seconds;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const base = parent.index * 3;
    const other = second?.index * 3;
    const x = second ? .5 * (output[base] + output[other]) : output[base];
    const y = second ? .5 * (output[base + 1] + output[other + 1]) : output[base + 1];
    const z = second ? .5 * (output[base + 2] + output[other + 2]) : output[base + 2];
    for (const body of bodies) {
      const c = cos * body.cosPhase - sin * body.sinPhase;
      const s = sin * body.cosPhase + cos * body.sinPhase;
      const index = body.index * 3;
      output[index] = x + c * u[0] + s * v[0];
      output[index + 1] = y + c * u[1] + s * v[1];
      output[index + 2] = z + c * u[2] + s * v[2];
    }
  }
}

