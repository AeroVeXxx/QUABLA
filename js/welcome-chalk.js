export const TAU = Math.PI * 2;
export const limit = value => Math.max(0, Math.min(1, value));
export const mix = (a, b, amount) => a + (b - a) * amount;

export function curve(pointAt, samples = 52) {
  return Array.from({ length: samples + 1 }, (_, index) => pointAt(index / samples));
}

export function ellipse(x, y, rx, ry = rx, roll = 0, begin = 0, span = TAU) {
  const cosine = Math.cos(roll), sine = Math.sin(roll);
  return (progress) => {
    const angle = begin + span * progress;
    const across = Math.cos(angle) * rx, along = Math.sin(angle) * ry;
    return [x + across * cosine - along * sine, y + across * sine + along * cosine];
  };
}

export function stroke(points, start, end, color = "ink", options = {}) {
  const anchors = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i];
    const [lastX, lastY] = points[i - 1];
    const steps = Math.ceil(Math.hypot(x - lastX, y - lastY) / 11);
    for (let step = 1; step <= steps; step++) {
      const amount = step / steps;
      anchors.push([mix(lastX, x, amount), mix(lastY, y, amount)]);
    }
  }

  let length = 0;
  const trace = anchors.map(([x, y], i) => {
    if (i > 0) length += Math.hypot(x - anchors[i - 1][0], y - anchors[i - 1][1]);
    const ripple = i === 0 || i === anchors.length - 1 ? 0 : Math.sin(i * 2.67 + anchors[0][0] * .042);
    return [x + ripple * .42, y + ripple * .37, length];
  });
  return {
    trace, length, start, end, color, width: options.width ?? 1.55,
    alpha: options.alpha ?? 1, dash: options.dash ?? false,
  };
}

export function label(text, x, y, start, options = {}) {
  return {
    text, x, y, start, color: options.color ?? "ink", size: options.size ?? 16,
    align: options.align ?? "center", width: options.width ?? 158, math: options.math ?? false,
  };
}

function traceTo(context, line, amount) {
  const { trace, length } = line;
  const target = length * amount;
  context.beginPath();
  context.moveTo(trace[0][0], trace[0][1]);
  let before = trace[0], after = trace[1] ?? before;
  for (let i = 1; i < trace.length; i++) {
    after = trace[i];
    if (after[2] >= target) break;
    context.lineTo(after[0], after[1]);
    before = after;
  }
  const fraction = after[2] === before[2] ? 0 : (target - before[2]) / (after[2] - before[2]);
  const x = mix(before[0], after[0], fraction), y = mix(before[1], after[1], fraction);
  context.lineTo(x, y);
  return { x, y, target, angle: Math.atan2(after[1] - before[1], after[0] - before[0]) };
}

function paintStroke(context, line, amount, palette, compact) {
  const { trace, color, width, alpha, dash } = line;
  const tip = traceTo(context, line, amount);
  context.strokeStyle = palette[color];
  context.setLineDash(dash ? [3.8, 5.6] : []);
  context.globalAlpha = alpha * .12;
  context.lineWidth = width + 2.15;
  context.stroke();
  context.globalAlpha = alpha * .87;
  context.lineWidth = width;
  context.stroke();
  if (dash) context.setLineDash([]);
  if (dash || width < 1 || alpha < .35) return tip;

  const step = compact ? 4 : 3;
  context.globalAlpha = alpha * .32;
  context.fillStyle = palette[color];
  for (let i = 1; i < trace.length && trace[i][2] <= tip.target; i += step) {
    const [x, y] = trace[i];
    const drift = Math.sin(x * .89 + y * 1.12);
    context.fillRect(x + 1.65 * drift, y - 1.5 * drift, .84, .76);
  }
  return tip;
}

function paintTip(context, tip, palette, progress) {
  const opacity = Math.min(1, progress * 9, (1 - progress) * 10);
  context.save();
  context.translate(tip.x, tip.y);
  context.rotate(tip.angle);
  context.globalAlpha = opacity * .9;
  context.fillStyle = palette.ink;
  context.beginPath();
  context.moveTo(-9, -4);
  context.lineTo(.6, -.9);
  context.lineTo(-.6, 1.65);
  context.lineTo(-9.8, -1.1);
  context.closePath();
  context.fill();
  context.globalAlpha = opacity * .51;
  for (let grain = 1; grain < 6; grain++) {
    const distance = grain * 1.63;
    context.fillRect(-distance, Math.sin(progress * 47 + grain) * (2.5 + distance * .27), .8, .82);
  }
  context.restore();
}

export function writeChalk(context, sheet, progress, palette, compact, writing = true) {
  context.save();
  context.lineJoin = "round";
  context.lineCap = "round";
  let current;
  for (const line of sheet.strokes) {
    const amount = limit((progress - line.start) / (line.end - line.start));
    if (!amount) continue;
    const head = paintStroke(context, line, amount, palette, compact);
    if (amount < 1 && !line.dash && line.alpha > .52) current = head;
  }
  for (const word of sheet.labels) {
    const opacity = limit((progress - word.start) / .11);
    if (!opacity) continue;
    context.font = word.math ? "italic " + word.size + "px Georgia, serif"
      : "600 " + word.size + "px " + palette.font;
    context.textAlign = word.align;
    context.textBaseline = "middle";
    context.globalAlpha = opacity * .96;
    context.fillStyle = palette[word.color];
    context.fillText(word.text, word.x, word.y, word.width);
  }
  if (current && writing) paintTip(context, current, palette, progress);
  context.restore();
}

export function chalkPoint(context, x, y, radius, color, opacity = 1) {
  context.save();
  context.fillStyle = color;
  context.globalAlpha = opacity * .25;
  context.beginPath();
  context.arc(x, y, radius + 1.2, 0, TAU);
  context.fill();
  context.globalAlpha = opacity * .92;
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.fill();
  context.restore();
}

export function lineInk(context, points, color, width, opacity = 1, dash = []) {
  if (points.length < 2 || opacity <= 0) return;
  context.save();
  context.strokeStyle = color;
  context.globalAlpha = opacity;
  context.lineWidth = width;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.setLineDash(dash);
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) context.lineTo(points[i][0], points[i][1]);
  context.stroke();
  context.restore();
}

export function chalkRing(context, x, y, radius, color, opacity = 1) {
  context.save();
  context.globalAlpha = opacity;
  context.strokeStyle = color;
  context.lineWidth = 1.1;
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.stroke();
  context.restore();
}
