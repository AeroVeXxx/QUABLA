import { disciplines } from "./data.js";
import { all, inLevel } from "./graph-layout.js";
import { translateText } from "./interface-language.js";
import { pendulumDuration, pendulumTrace } from "./lab-models.js";
import { topicEdges } from "./topic-network.js";
import { drawWelcomeTransition } from "./welcome-transitions.js";

export const welcomeTopics = [
  { id: "phase-space", label: "Фазовий простір", x: -.57, y: .13 },
  { id: "nonlinear-pendulum", label: "Нелінійний маятник", x: .01, y: -.28 },
  { id: "verlet", label: "Інтегратор Верле", x: .56, y: .27 },
];

const topics = inLevel(2);
const topicByDiscipline = disciplines.map(({ id }) => topics.filter(topic => topic.d === id));
export const welcomeDisciplineCounts = topicByDiscipline.map(branch => branch.length);
const subjectIndex = new Map(disciplines.map(({ id }, index) => [id, index]));
const chapterCenters = [[-.48, -.25], [.37, -.34], [-.43, .47], [.40, .43]];
const orbits = [
  { radius: .98, tilt: .70, roll: -.38, drift: .18, speed: 1.18 },
  { radius: .88, tilt: 1.21, roll: .58, drift: -.22, speed: -.93 },
  { radius: .94, tilt: -.93, roll: -.05, drift: .14, speed: 1.36 },
  { radius: .79, tilt: -.41, roll: -.55, drift: -.16, speed: -.78 },
];
const turn = Math.PI * 2;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const clamp = value => Math.min(1, Math.max(0, value));
const mix = (from, to, progress) => from + (to - from) * progress;
const fractional = value => value - Math.floor(value);

function ease(value, from, to) {
  const progress = clamp((value - from) / (to - from));
  return progress * progress * (3 - 2 * progress);
}

function ribbonPoint(from, to, progress, bend) {
  const sweep = Math.sin(Math.PI * progress) * bend;
  return {
    x: mix(from.x, to.x, progress) + (to.y - from.y) * sweep,
    y: mix(from.y, to.y, progress) - (to.x - from.x) * sweep,
    depth: mix(from.depth ?? 0, to.depth ?? 0, progress),
  };
}

function makeNetwork() {
  const anchors = new Map(welcomeTopics.map(topic => [all.get(topic.id).parent.id, topic]));
  const nodes = topicByDiscipline.flatMap((branch, field) => branch.map((topic, index) => {
    const anchor = anchors.get(topic.id);
    const [centerX, centerY] = chapterCenters[field];
    const angle = index * goldenAngle + field * 1.24;
    const radius = Math.sqrt((index + .72) / branch.length);
    return {
      id: topic.id, subject: topic.d, field, anchor,
      graphX: anchor?.x ?? centerX + Math.cos(angle) * radius * .43,
      graphY: anchor?.y ?? centerY + Math.sin(angle) * radius * .44,
      phase: (index + .25) / branch.length,
      angle, delay: (index % 13) * .008,
      fine: !anchor && index % 3 !== 0,
    };
  }));
  const positions = new Map(nodes.map((node, index) => [node.id, index]));
  const primary = welcomeTopics.map(({ id }) => positions.get(all.get(id).parent.id));
  const selection = new Set(primary);
  const links = topicEdges.flatMap(({ source, topic }, index) => {
    const a = positions.get(source.id), b = positions.get(topic.id);
    const featured = selection.has(a) || selection.has(b);
    const keep = featured ? index % 4 === 0 : index % (source.d === topic.d ? 19 : 13) === 0;
    return keep && a !== undefined && b !== undefined ? [[a, b]] : [];
  });
  return { nodes, links, primary: primary.slice(1).map((end, i) => [primary[i], end]) };
}

function orbitProjection(orbit, index, radius, center, time, x, y) {
  const yaw = .49 + index * .46 + time * orbit.drift + x * .36;
  const pitch = orbit.tilt + y * .25 + Math.sin(time * .59 + index * 1.5) * .17;
  const roll = orbit.roll + Math.sin(time * .42 + index) * .17;
  const cosYaw = Math.cos(yaw), sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch), sinPitch = Math.sin(pitch);
  const cosRoll = Math.cos(roll), sinRoll = Math.sin(roll);
  const size = radius * orbit.radius;

  return (theta, band = 1) => {
    const a = Math.cos(theta) * size * band;
    const b = Math.sin(theta) * size * band;
    const z = b * sinPitch;
    const across = a * cosYaw + z * sinYaw;
    const depth = (z * cosYaw - a * sinYaw) / radius;
    const perspective = 1 / (1 - depth * .29);
    return {
      x: center.x + (across * cosRoll - b * cosPitch * sinRoll) * perspective,
      y: center.y + (across * sinRoll + b * cosPitch * cosRoll) * perspective,
      depth,
    };
  };
}

function fieldPoint(field, fraction, shape, time) {
  const { x, y, r } = shape;
  const angle = fraction * turn;
  if (field === 0) {
    const radius = r * (.64 + .26 * Math.cos(3 * angle));
    const rotate = angle + time * .23 - Math.PI / 2;
    return { x: x + radius * Math.cos(rotate), y: y + radius * Math.sin(rotate) };
  }
  if (field === 1) {
    const wave = 1.0 - .42 * Math.cos(angle - .5);
    return { x: x + r * 1.25 * (2 * fraction - 1), y: y - r * .37 * Math.sin(3 * angle - time * 2.4) * wave };
  }
  if (field === 2) {
    const vertex = Math.floor(fraction * 6);
    const next = (vertex + 1) % 6;
    const a = (vertex * 2 + (vertex % 2)) * Math.PI / 6 - Math.PI / 2;
    const b = (next * 2 + (next % 2)) * Math.PI / 6 - Math.PI / 2;
    const part = fraction * 6 - vertex;
    return { x: x + r * .93 * mix(Math.cos(a), Math.cos(b), part), y: y + r * .79 * mix(Math.sin(a), Math.sin(b), part) };
  }
  const step = Math.min(7, Math.floor(fraction * 8));
  const local = fraction * 8 - step;
  const pattern = [0, 1, 1, 0, 1, 0, 0, 1, 0];
  const lift = ease(local, .68, .94);
  return { x: x + r * 1.22 * (2 * fraction - 1), y: y + r * .46 * mix(1 - 2 * pattern[step], 1 - 2 * pattern[step + 1], lift) };
}

function pendulumCycle() {
  const { nonlinear, periods } = pendulumTrace({ length: 1.05, angle: 57, gravity: 9.81, damping: 0 });
  const dt = pendulumDuration / (nonlinear.length - 1);
  const phase = [...nonlinear.slice(0, Math.ceil(periods.large / dt) + 1)].map((angle, index) => {
    const previous = Math.max(0, index - 1);
    const angularVelocity = (nonlinear[index + 1] - nonlinear[previous]) / ((index + 1 - previous) * dt);
    return { angle: angle * Math.PI / 180, omega: angularVelocity * Math.PI / 180 };
  });
  phase[0].omega = 0;
  return { phase, dt, period: periods.large, omega: Math.max(...phase.map(sample => Math.abs(sample.omega))) };
}

export function createWelcomeScene(canvas, frontCanvas) {
  const back = canvas.getContext("2d");
  const front = frontCanvas.getContext("2d");
  if (!back || !front) return null;
  const { nodes, links, primary } = makeNetwork();
  const cycle = pendulumCycle();
  const points = nodes.map(node => ({ ...node }));
  const groupings = disciplines.map((_, field) => points.filter(point => point.field === field));
  const corePoints = points.filter(point => !point.fine);
  const coreGroups = groupings.map(group => group.filter(point => !point.fine));
  const fineGroups = groupings.map(group => group.filter(point => point.fine));
  const highlights = points.filter(point => point.anchor);
  let width = 1, height = 1, palette, fields, captions, inkFont;
  let archive, problemSheets = [];
  let frontActive = false, compact = false, visiblePoints = [];
  let settledGraph = false;
  let graphPaths, graphEdges;
  let sphereKey, sphere;

  function readStyle() {
    const style = getComputedStyle(canvas);
    palette = Object.fromEntries(["brand", "ink", "hair", "quiet", "welcome-ground", "welcome-halo"].map(key =>
      [key, style.getPropertyValue(`--${key}`).trim()]));
    fields = disciplines.map(({ id }) => style.getPropertyValue(`--${id}`).trim());
    captions = disciplines.map(({ title }) => translateText(title));
    for (const point of highlights) point.label = translateText(point.anchor.label);
    inkFont = style.getPropertyValue("--sans").trim();
    sphereKey = undefined;
  }

  function layoutSheets() {
    if (!archive) return;
    problemSheets = [archive.mathematics, archive.physics].map((count, field) => {
      const columns = Math.max(1, Math.ceil(Math.sqrt(count * 1.22)));
      const rows = Math.max(1, Math.ceil(count / columns));
      const cell = Math.min(width * .415 / columns, height * .53 / rows, Math.min(width, height) * .035);
      const x = width * (field === 0 ? .265 : .735);
      const y = height * .5;
      const sheet = { count, columns, rows, cell, x, y, field };
      const paths = Array.from({ length: 3 }, () => new Path2D());
      const rowPaths = Array.from({ length: rows }, () => new Path2D());
      const side = cell * .68;
      for (let i = 0; i < count; i++) {
        const point = sheetPoint(sheet, i);
        paths[i % paths.length].rect(point.x - side / 2, point.y - side / 2, side, side);
        rowPaths[Math.floor(i / columns)].rect(point.x - side / 2, point.y - side / 2, side, side);
      }
      return { ...sheet, paths, rowPaths };
    });
  }

  function resize(w, h, useCompact = w < 500) {
    const dpr = Math.min(window.devicePixelRatio || 1, useCompact ? 1.25 : 2);
    const nextWidth = Math.max(1, Math.round(w)), nextHeight = Math.max(1, Math.round(h));
    const pixelWidth = Math.round(nextWidth * dpr), pixelHeight = Math.round(nextHeight * dpr);
    if (width === nextWidth && height === nextHeight && compact === useCompact &&
        canvas.width === pixelWidth && canvas.height === pixelHeight) return;
    compact = useCompact;
    width = nextWidth;
    height = nextHeight;
    sphereKey = undefined;
    settledGraph = false;
    for (const [layer, context] of [[canvas, back], [frontCanvas, front]]) {
      if (layer.width !== pixelWidth || layer.height !== pixelHeight) {
        layer.width = pixelWidth;
        layer.height = pixelHeight;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.lineCap = "round";
      context.lineJoin = "round";
    }
    layoutSheets();
  }

  function dot(context, x, y, radius, color, alpha) {
    context.globalAlpha = alpha;
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, turn);
    context.fill();
  }

  function line(context, points, color, alpha, weight = 1) {
    if (points.length < 2 || alpha < .01) return;
    context.globalAlpha = alpha;
    context.strokeStyle = color;
    context.lineWidth = weight;
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) context.lineTo(points[i].x, points[i].y);
    context.stroke();
  }

  function circle(context, x, y, radius, color, alpha, weight = 1) {
    context.globalAlpha = alpha;
    context.strokeStyle = color;
    context.lineWidth = weight;
    context.beginPath();
    context.arc(x, y, radius, 0, turn);
    context.stroke();
  }

  function paintOrbits(projections, center, radius, opening, opacity, time) {
    if (opacity < .01) return;
    circle(back, center.x, center.y, radius * .96, palette.quiet, opacity * .20);
    circle(back, center.x, center.y, radius * .925, palette.hair, opacity * .46);
    const size = Math.round(radius);
    if (sphereKey !== size) {
      sphereKey = size;
      sphere = back.createRadialGradient(center.x - size * .29, center.y - size * .30, 0, center.x, center.y, size * .76);
      sphere.addColorStop(0, palette["welcome-halo"]);
      sphere.addColorStop(1, "transparent");
    }
    dot(back, center.x, center.y, radius * .80, sphere, opacity * .56);

    back.strokeStyle = palette.brand;
    back.globalAlpha = opacity * .37;
    back.lineWidth = .8;
    back.beginPath();
    const ticks = compact ? 38 : 66;
    for (let tick = 0; tick < ticks; tick++) {
      const angle = (tick / ticks + time * .018) * turn;
      if (tick % 11 > 8) continue;
      const inset = tick % 5 === 0 ? .941 : .951;
      back.moveTo(center.x + radius * inset * Math.cos(angle), center.y + radius * inset * Math.sin(angle));
      back.lineTo(center.x + radius * .964 * Math.cos(angle), center.y + radius * .964 * Math.sin(angle));
    }
    back.stroke();

    for (const [field, project] of projections.entries()) {
      const samples = compact ? 48 : 84;
      const phase = time * orbits[field].speed + field * 1.57;
      const end = Math.max(4, Math.ceil(samples * opening));
      const path = Array.from({ length: end + 1 }, (_, i) => project(i * turn / samples + phase * .12));
      const color = fields[field];
      for (const near of [false, true]) {
        const context = near ? front : back;
        context.lineCap = "butt";
        context.beginPath();
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i];
          if (((a.depth + b.depth) / 2 > .24) !== near) continue;
          if (i === 1 || (((path[i - 2].depth + a.depth) / 2 > .24) !== near)) context.moveTo(a.x, a.y);
          context.lineTo(b.x, b.y);
        }
        context.strokeStyle = color;
        context.globalAlpha = opacity * (near ? .18 : .09);
        context.lineWidth = Math.max(3, radius * (near ? .028 : .016));
        context.stroke();
        context.lineWidth = near ? 1.65 : 1.1;
        context.globalAlpha = opacity * (near ? .71 : .43);
        context.stroke();
        context.lineCap = "round";
      }

      const satellites = compact ? 2 : 3;
      const trailPoints = compact ? 9 : 15;
      for (let satellite = 0; satellite < satellites; satellite++) {
        const head = phase + satellite * turn / satellites;
        const point = project(head);
        const context = point.depth > .24 ? front : back;
        const direction = Math.sign(orbits[field].speed);
        const streak = Array.from({ length: trailPoints }, (_, i) => project(head - direction * (1 - i / (trailPoints - 1)) * .364));
        const alpha = opacity * (satellite ? .45 : .94);
        line(context, streak, color, alpha * .24, Math.max(3, radius * .021));
        line(context, streak, color, alpha, satellite ? 1.4 : 2.9);
        dot(context, point.x, point.y, satellite ? 2.4 : 4.1, color, alpha);
      }
    }
  }

  function paintOrbitPulse(center, radius, pulse, opacity) {
    if (pulse <= 0 || opacity < .01) return;
    for (const [field, color] of fields.entries()) {
      const progress = ease(1 - pulse, field * .03, .87 + field * .04);
      const strength = Math.sin(Math.PI * progress);
      const reach = radius * mix(.29, 1.075, progress);
      const start = field * turn / fields.length - Math.PI / 2 + progress * .63;
      const sweep = mix(.80, 1.16, progress);
      front.strokeStyle = color;
      front.globalAlpha = opacity * strength * .88;
      front.lineWidth = mix(2.2, .8, progress);
      front.beginPath();
      front.ellipse(center.x, center.y, reach, reach * .82, -.25, start, start + sweep);
      front.stroke();
    }
  }

  function paintFields(shapes, time, opacity, selected) {
    if (opacity < .01) return;
    for (const [field, shape] of shapes.entries()) {
      const { x, y, r } = shape;
      const light = selected < 0 || field === selected ? opacity : opacity * .38;
      const color = fields[field];
      const segments = compact ? 48 : 78;
      const paths = Array.from({ length: segments }, (_, i) => fieldPoint(field, i / (segments - 1), shape, time));
      circle(back, x, y, r * .93, color, light * .26);
      if (field === 2) {
        const vertices = Array.from({ length: 6 }, (_, i) => fieldPoint(field, i / 6, shape, time));
        for (const [a, b] of [[0, 2], [0, 4], [1, 5], [2, 4], [1, 3]]) line(back, [vertices[a], vertices[b]], color, light * .49, 1.25);
        for (const vertex of vertices) dot(back, vertex.x, vertex.y, 3.9, color, light);
      }
      line(back, paths, color, light * .18, 5.4);
      line(back, paths, color, light * .91, 1.8);
      const pulse = fieldPoint(field, fractional(time * .29 + field * .23), shape, time);
      dot(back, pulse.x, pulse.y, 7.4, color, light * .24);
      dot(back, pulse.x, pulse.y, 3.1, color, light);
      back.globalAlpha = light;
      back.fillStyle = palette.ink;
      back.font = `650 ${width < 460 ? 12 : 15}px ${inkFont}`;
      back.textAlign = "center";
      back.fillText(captions[field], x, y + r + 21, width * .45);
      back.textAlign = "left";
    }
  }

  function phasePoint(sample, model) {
    const { x, y, rx, ry } = model.plot;
    return { x: x + sample.angle * rx, y: y - sample.omega / cycle.omega * ry };
  }

  function paintPendulum(model, time, opacity) {
    if (opacity < .01) return;
    const { pivot, arm, plot } = model;
    const index = fractional(time / cycle.period) * cycle.period / cycle.dt;
    const step = Math.floor(index), fraction = index - step;
    const sample = cycle.phase[step], next = cycle.phase[Math.min(step + 1, cycle.phase.length - 1)];
    const angle = mix(sample.angle, next.angle, fraction);
    const point = phasePoint({ angle, omega: mix(sample.omega, next.omega, fraction) }, model);
    const bob = theta => ({ x: pivot.x + arm * Math.sin(theta), y: pivot.y + arm * Math.cos(theta) });
    const color = fields[1];

    back.setLineDash([3, 6]);
    line(back, [pivot, { x: pivot.x, y: pivot.y + arm * 1.14 }], palette.quiet, opacity * .53);
    back.setLineDash([]);
    const path = Array.from({ length: 45 }, (_, i) => bob(mix(-1, 1, i / 44)));
    line(back, path, color, opacity * .45, 1.4);
    for (let echo = 6; echo > 0; echo--) {
      const trace = cycle.phase[(step - echo * 2 + cycle.phase.length) % cycle.phase.length];
      const shadow = bob(trace.angle);
      dot(back, shadow.x, shadow.y, Math.max(3.7, arm * .024), color, opacity * (7 - echo) * .047);
    }
    const mass = bob(angle);
    line(back, [pivot, mass], palette.ink, opacity * .91, 1.85);
    const arc = Array.from({ length: 23 }, (_, i) => ({
      x: pivot.x + Math.sin(angle * i / 22) * arm * .39,
      y: pivot.y + Math.cos(angle * i / 22) * arm * .39,
    }));
    line(back, arc, color, opacity, 1.75);
    dot(back, pivot.x, pivot.y, 4, palette.ink, opacity);
    circle(back, mass.x, mass.y, Math.max(13, arm * .09), color, opacity * .45);
    dot(back, mass.x, mass.y, Math.max(6, arm * .044), color, opacity);

    line(back, [{ x: plot.x - plot.rx * 1.2, y: plot.y }, { x: plot.x + plot.rx * 1.2, y: plot.y }], palette.quiet, opacity * .53);
    line(back, [{ x: plot.x, y: plot.y - plot.ry * 1.12 }, { x: plot.x, y: plot.y + plot.ry * 1.12 }], palette.quiet, opacity * .53);
    const path2 = cycle.phase.map(sample => phasePoint(sample, model));
    line(back, path2, fields[0], opacity * .56, 1.6);
    const length = Math.round(cycle.phase.length * .26);
    const trace = Array.from({ length }, (_, i) => path2[(step - length + i + path2.length) % path2.length]);
    trace.push(point);
    line(back, trace, fields[0], opacity, 2.7);
    const angleProjection = { x: point.x, y: plot.y };
    const speedProjection = { x: plot.x, y: point.y };
    back.setLineDash([2, 4]);
    line(back, [angleProjection, point, speedProjection], color, opacity * .65, 1.15);
    back.setLineDash([]);
    for (const projection of [angleProjection, speedProjection]) {
      dot(back, projection.x, projection.y, 2.55, color, opacity * .88);
    }
    dot(back, point.x, point.y, 9, fields[0], opacity * .18);
    dot(back, point.x, point.y, 4.1, fields[0], opacity);
    back.globalAlpha = opacity;
    back.fillStyle = palette.ink;
    back.font = `italic ${width < 460 ? 13 : 17}px serif`;
    back.fillText("ω", plot.x + 6, plot.y - plot.ry * 1.09);
    back.fillText("θ", plot.x + plot.rx * 1.13, plot.y - 7);
  }

  function sheetPoint(sheet, index) {
    const col = index % sheet.columns, row = Math.floor(index / sheet.columns);
    const sign = sheet.field ? 1 : -1;
    const u = (col - (sheet.columns - 1) / 2) * sheet.cell;
    const v = (row - (sheet.rows - 1) / 2) * sheet.cell;
    return { x: sheet.x + u + sign * .18 * v, y: sheet.y + v - sign * .16 * u };
  }

  function paintSheets(time, opacity) {
    if (opacity < .015) return;
    for (const sheet of problemSheets) {
      const color = fields[sheet.field];
      if (!sheet.count) continue;
      const scale = mix(.81, 1, opacity);
      back.save();
      back.translate(sheet.x, sheet.y);
      back.scale(scale, scale);
      back.translate(-sheet.x, -sheet.y);
      for (const [band, path] of sheet.paths.entries()) {
        back.fillStyle = color;
        back.globalAlpha = opacity * (.28 + band * .20);
        back.fill(path);
      }
      const sweep = fractional(time * .36 + sheet.field * .5) * sheet.rows;
      for (let row = Math.max(0, Math.floor(sweep) - 1); row <= Math.min(sheet.rows - 1, Math.ceil(sweep) + 1); row++) {
        back.globalAlpha = opacity * .48 * Math.max(0, 1 - Math.abs(row - sweep) / 2);
        back.fill(sheet.rowPaths[row]);
      }
      back.restore();
      const reach = sheet.rows * sheet.cell * .52 + 20;
      back.globalAlpha = opacity;
      back.fillStyle = palette.ink;
      back.font = `650 ${width < 460 ? 12 : 15}px ${inkFont}`;
      back.textAlign = "center";
      back.fillText(captions[sheet.field], sheet.x, sheet.y + reach, width * .44);
      back.textAlign = "left";
    }
  }

  function graphPoint(node) {
    return { x: width * (.5 + .465 * node.graphX), y: height * (.49 + .48 * node.graphY) };
  }

  function paintNetwork(opacity, time, topicEmphasis, focus) {
    if (opacity < .01) return;
    back.globalAlpha = opacity * mix(.26, .08, focus);
    back.strokeStyle = palette.quiet;
    back.lineWidth = .7;
    if (settledGraph && graphEdges) back.stroke(graphEdges);
    else {
      back.beginPath();
      for (const [a, b] of links) {
        const start = points[a], end = points[b];
        back.moveTo(start.x, start.y);
        back.lineTo(end.x, end.y);
      }
      back.stroke();
    }
    for (const [index, [a, b]] of primary.entries()) {
      const start = points[a], end = points[b];
      const weight = Math.max(topicEmphasis.get(start.anchor.id), topicEmphasis.get(end.anchor.id));
      const alpha = opacity * (1 - (focus - weight) * .76);
      const bend = (index ? -.14 : .17);
      const length = ease(opacity, .05, .92);
      const path = Array.from({ length: 29 }, (_, i) => ribbonPoint(start, end, length * i / 28, bend));
      const gradient = back.createLinearGradient(start.x, start.y, end.x, end.y);
      gradient.addColorStop(0, fields[start.field]);
      gradient.addColorStop(1, fields[end.field]);
      line(back, path, gradient, alpha * mix(.19, .29, weight), 6 + weight * 3);
      line(back, path, gradient, alpha, 2.1 + weight * .85);
      const pulse = ribbonPoint(start, end, fractional(time * .45 + index * .27) * length, bend);
      dot(back, pulse.x, pulse.y, 5.8 + weight * 2, fields[end.field], alpha * .19);
      dot(back, pulse.x, pulse.y, 2.6 + weight * 1.2, fields[end.field], alpha);
    }
  }

  function cacheGraphPaths() {
    graphPaths = groupings.map(group => {
      const path = new Path2D();
      const size = (compact ? .86 : 1) * 1.72;
      for (const point of group) {
        if (point.anchor) continue;
        path.moveTo(point.x + size, point.y);
        path.arc(point.x, point.y, size, 0, turn);
      }
      return path;
    });
    graphEdges = new Path2D();
    for (const [a, b] of links) {
      graphEdges.moveTo(points[a].x, points[a].y);
      graphEdges.lineTo(points[b].x, points[b].y);
    }
  }

  function paintLabels(opacity, topicEmphasis, focus) {
    if (opacity < .03) return;
    back.font = `650 ${width < 460 ? 11 : 14}px ${inkFont}`;
    back.textAlign = "center";
    for (const point of highlights) {
      const maxWidth = width * .31;
      const textWidth = Math.min(back.measureText(point.label).width, maxWidth);
      const x = Math.max(textWidth / 2 + 8, Math.min(width - textWidth / 2 - 8, point.x));
      const y = point.y + 25;
      const emphasis = topicEmphasis.get(point.anchor.id);
      const alpha = opacity * (1 - (focus - emphasis) * .34);
      back.globalAlpha = alpha * .94;
      back.fillStyle = palette["welcome-ground"];
      back.fillRect(x - textWidth / 2 - 8, y - 16, textWidth + 16, 23);
      back.fillStyle = palette.ink;
      back.globalAlpha = alpha;
      back.fillText(point.label, x, y, maxWidth);
    }
    back.textAlign = "left";
  }

  function paintPoints(groups, alpha, emphasis, graph, opacity = 1) {
    if (opacity < .01) return;
    for (const [field, group] of groups.entries()) {
      for (const near of [false, true]) {
        if (near && !frontActive) continue;
        const context = near ? front : back;
        context.globalAlpha = opacity * clamp(alpha[Number(near)] * (field === emphasis.field ? 1 : emphasis.rest));
        context.fillStyle = fields[field];
        context.beginPath();
        for (const point of group) {
          if (point.anchor && graph > .12 || (frontActive && point.depth > .24) !== near) continue;
          const size = (compact ? .86 : 1) * mix(1.23 + Math.max(0, point.depth) * 1.35, 1.72, graph);
          context.moveTo(point.x + size, point.y);
          context.arc(point.x, point.y, size, 0, turn);
        }
        context.fill();
      }
    }
  }

  function paint({ position, opening, time, x, y, selected, topicEmphasis, orbitPulse, reduced = false }) {
    const base = Math.min(width, height);
    const center = { x: width * .5, y: height * .49 };
    const upper = Math.min(4, Math.ceil(position));
    const lower = Math.floor(position);
    const split = position - lower;
    const orbit = (1 - ease(position, .14, 1.0)) * mix(.28, 1, opening);
    const subjects = ease(position, .26, .98) * (1 - ease(position, 1.17, 2));
    const modelAlpha = ease(position, 1.28, 1.95) * (1 - ease(position, 2.14, 2.96));
    const graph = ease(position, 2.24, 2.97) * (1 - ease(position, 3.11, 3.94));
    const practice = ease(position, 3.18, 4);
    const recoil = orbitPulse * Math.sin(Math.PI * orbitPulse);
    const radius = Math.max(1, base * .48 * mix(.65, 1, opening) * (1 + .12 * recoil));
    const orbitTime = time + recoil * .52;
    const projections = lower === 0 ? orbits.map((parameters, i) => orbitProjection(parameters, i, radius, center, orbitTime + position * .83, x, y)) : [];
    const shapes = disciplines.map((_, i) => ({ x: width * (i % 2 ? .745 : .255), y: height * (i > 1 ? .70 : .26), r: Math.min(width * .16, height * .16) }));
    const model = {
      pivot: { x: width * .25, y: center.y - base * .241 },
      arm: Math.min(base * .51, width * .267),
      plot: { x: width * .744, y: center.y + base * .03, rx: Math.min(width * .177, base * .245), ry: base * .197 },
    };

    const targets = [
      point => projections[point.field](point.angle + orbitTime * orbits[point.field].speed, .95 + .09 * Math.cos(point.phase * turn * 3)),
      point => fieldPoint(point.field, fractional(point.phase + time * .014), shapes[point.field], time),
      point => phasePoint(cycle.phase[Math.floor(fractional(point.phase + time * .30) * cycle.phase.length)], model),
      graphPoint,
      point => {
        const sheet = problemSheets[point.field % 2];
        return sheet?.count ? sheetPoint(sheet, Math.floor(point.phase * sheet.count)) : graphPoint(point);
      },
    ];

    back.clearRect(0, 0, width, height);
    if (orbit > .01 || frontActive) front.clearRect(0, 0, width, height);
    frontActive = orbit > .01;
    drawWelcomeTransition(back, { width, height, position, time, colors: fields, detail: !compact, reduced });
    paintOrbits(projections, center, radius, opening, orbit, orbitTime);
    paintFields(shapes, time, subjects, selected);
    paintPendulum(model, time * .74 + position * .43, modelAlpha);
    paintSheets(time, practice);

    const fineOpacity = ease(graph, .4, .91);
    visiblePoints = !compact || fineOpacity > 0 ? points : corePoints;
    if (!settledGraph || position !== 3) {
      const bends = [.31, -.27, .23, -.32];
      for (const point of visiblePoints) {
        const from = targets[lower](point);
        const rank = ease(split, point.delay, .93 + point.delay * .54);
        const next = lower === upper ? from : targets[upper](point);
        const place = lower === upper ? from : ribbonPoint(from, next, rank, (bends[lower] ?? 0) * (point.field % 2 ? -1 : 1));
        point.x = place.x;
        point.y = place.y;
        point.depth = place.depth ?? 0;
      }
    }
    if (!settledGraph && position === 3) cacheGraphPaths();
    settledGraph = position === 3;
    const topicFocus = graph > .03 ? Math.max(...topicEmphasis.values()) : 0;
    paintNetwork(compact ? graph * fineOpacity : graph, time, topicEmphasis, topicFocus);

    // Keep the moving cloud light on touch devices, then fill in every topic on the map.
    const layerOpacity = subjects * .31 + modelAlpha * .18 + graph * .75 + practice * .18;
    const alpha = [orbit * .34 + layerOpacity, orbit * .73 + layerOpacity];
    const emphasis = { field: selected, rest: selected < 0 ? 1 : 1 - subjects * .72 };
    if (settledGraph) {
      back.globalAlpha = alpha[0];
      for (const [field, path] of graphPaths.entries()) {
        back.fillStyle = fields[field];
        back.fill(path);
      }
    } else {
      paintPoints(compact ? coreGroups : groupings, alpha, emphasis, graph);
      if (compact) paintPoints(fineGroups, alpha, emphasis, graph, fineOpacity);
    }
    if (graph > .12) for (const point of highlights) {
      const color = fields[point.field];
      const weight = topicEmphasis.get(point.anchor.id);
      const alpha = graph * (1 - (topicFocus - weight) * .47);
      dot(back, point.x, point.y, 13 + weight * 6, color, alpha * .19);
      circle(back, point.x, point.y, 10 + weight * 5.5, color, alpha * .56);
      dot(back, point.x, point.y, 5.5 + weight * 1.4, color, alpha);
    }
    paintLabels(ease(graph, .59, .99), topicEmphasis, topicFocus);
    paintOrbitPulse(center, radius, orbitPulse, orbit);
    back.globalAlpha = front.globalAlpha = 1;
  }

  return {
    resize, readStyle, paint,
    setArchive(summary) { archive = summary; layoutSheets(); },
    points: () => visiblePoints,
  };
}

export function flyIntoMap(origins, colors, compact) {
  const layer = document.createElement("canvas");
  layer.className = "welcome-flight";
  layer.setAttribute("aria-hidden", "true");
  const context = layer.getContext("2d");
  if (!context) return;
  const subjectOrigins = new Map(disciplines.map(({ id }) => [id, origins.filter(point => point.subject === id)]));
  const ratio = Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 2);
  layer.width = Math.round(innerWidth * ratio);
  layer.height = Math.round(innerHeight * ratio);
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const controls = new AbortController();
  const options = { signal: controls.signal };
  let frame = 0;
  let timer = setTimeout(finish, 700);

  function finish(landed = false) {
    if (controls.signal.aborted) return;
    controls.abort();
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    layer.dispatchEvent(new CustomEvent("quabla:reveal", { detail: { landed: landed === true } }));
    layer.remove();
  }

  layer.addEventListener("quabla:map-points", ({ detail: { canvas, points } }) => {
    if (!points.length) return finish();
    const flights = points.map((target, index) => {
      const group = subjectOrigins.get(target.subject);
      const choices = group?.length ? group : origins;
      return { target, from: choices[index % choices.length], delay: (index % 13) * 3.5 };
    });
    const groups = disciplines.map(({ id }) => [colors.get(id), flights.filter(({ target }) => target.subject === id)]);
    const duration = 470;
    let started, previousFrame = -Infinity;
    layer.dataset.flying = "";
    clearTimeout(timer);
    timer = setTimeout(() => finish(canvas.isConnected), duration + 120);

    function draw(now) {
      if (!canvas.isConnected) return finish();
      started ??= now;
      if (compact && now - previousFrame < 32 && now - started < duration) {
        frame = requestAnimationFrame(draw);
        return;
      }
      previousFrame = now;
      context.clearRect(0, 0, innerWidth, innerHeight);
      context.globalAlpha = mix(.5, .90, clamp((now - started) / duration));
      for (const [color, group] of groups) {
        context.fillStyle = color;
        context.beginPath();
        for (const { from, target, delay } of group) {
          const time = clamp((now - started - delay) / (duration - delay));
          const progress = 1 - (1 - time) ** 2.8;
          const point = ribbonPoint(from, target, progress, .28 * (subjectIndex.get(target.subject) % 2 ? -1 : 1));
          const radius = mix(1.4, target.radius, progress);
          context.moveTo(point.x + radius, point.y);
          context.arc(point.x, point.y, radius, 0, turn);
        }
        context.fill();
      }
      if (now - started >= duration) finish(true);
      else frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }, { ...options, once: true });

  for (const event of ["resize", "wheel", "pointerdown", "keydown", "pagehide"]) {
    window.addEventListener(event, () => finish(), { ...options, passive: true });
  }
  document.addEventListener("visibilitychange", () => { if (document.hidden) finish(); }, options);
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => finish(), options);
  document.body.append(layer);
}
