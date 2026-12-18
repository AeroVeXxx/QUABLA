import { limit, TAU } from "./welcome-chalk.js";

// A pair of travelling waves on a twisted sheet. Only the cross sections
// change each frame, all the fine lines share their projected coordinates.
function current(side, span, height, compact, context) {
  const steps = compact ? 44 : 78;
  const strands = compact ? 19 : 34;
  const samples = Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps;
    return { u, x: side * u * span, amplitude: height * Math.pow(u, 1.3), y: 0, width: 0, twist: 0 };
  });
  const tint = context.createLinearGradient(0, 0, side * span, 0);
  tint.addColorStop(.08, "rgba(112,193,255,0)");
  tint.addColorStop(.41, "rgba(114,193,255,.44)");
  tint.addColorStop(.82, side > 0 ? "#9ea4ff" : "#63dcff");
  tint.addColorStop(1, side > 0 ? "#647af3" : "#3e9eec");
  return (seconds, strength) => {
    const phase = seconds * 1.46 + side * .31;
    for (const sample of samples) {
      const { u, amplitude } = sample;
      const angle = 6.3 * u + phase;
      sample.y = -side * amplitude * (.51 + .66 * Math.sin(angle - 4.45));
      sample.width = amplitude * .84 * Math.cos(angle + .45);
      sample.twist = amplitude * .35 * Math.sin(angle * 1.25 - .55);
    }
    context.strokeStyle = context.fillStyle = tint;
    context.lineWidth = .85;
    context.globalAlpha = .26 * strength;
    context.beginPath();
    for (let j = 0; j <= strands; j++) {
      const v = j * 2 / strands - 1;
      context.moveTo(0, 0);
      for (const p of samples) context.lineTo(p.x, p.y + p.width * v + p.twist * v * v);
    }
    context.stroke();

    // A brighter filament rolls across the surface and catches the moving points.
    const crest = .72 * Math.cos(phase);
    context.beginPath();
    for (const p of samples) context.lineTo(p.x, p.y + p.width * crest + p.twist * crest * crest);
    context.lineWidth = 8;
    context.globalAlpha = .052 * strength;
    context.stroke();
    context.lineWidth = 1.3;
    context.globalAlpha = .59 * strength;
    context.stroke();
    const points = compact ? 76 : 230;
    context.globalAlpha = .92 * strength;
    context.beginPath();
    for (let i = 0; i < points; i++) {
      const travel = i * .618034 - seconds * (.10 + i % 5 * .015);
      const t = (travel - Math.floor(travel)) * steps;
      const k = Math.floor(t);
      const p = samples[k], q = samples[k + 1];
      const v = i % 4 === 0 ? crest : (i * .414214 % 1) * 2 - 1;
      const y = p.y + p.width * v + p.twist * v * v;
      const py = y + (q.y + q.width * v + q.twist * v * v - y) * (t - k);
      const x = side * span * t / steps;
      const r = i % 11 === 0 ? 1.65 : .84;
      context.moveTo(x + r, py);
      context.arc(x, py, r, 0, TAU);
    }
    context.fill();
  };
}

export function createEntranceField(canvas, emblem) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return null;
  const compact = width < 600 || matchMedia("(pointer: coarse)").matches;
  const density = Math.min(devicePixelRatio || 1, Math.sqrt((compact ? 370000 : 1350000) / (width * height)));
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const bounds = emblem.getBoundingClientRect();
  const center = bounds.top + bounds.height * .485;
  ctx.setTransform(density, 0, 0, density, width * density / 2, center * density);
  const span = width / 2 + 2;
  const waveHeight = Math.min(height * .26, span * .67);
  const left = current(-1, span, waveHeight, compact, ctx);
  const right = current(1, span, waveHeight, compact, ctx);
  const dust = Array.from({ length: compact ? 105 : 300 }, (_, index) => ({
    x: ((index * .754877666) % 1 - .5) * width,
    y: (index * .569840291 % 1) * height - center,
    speed: .03 + (index % 11) * .008,
    size: index % 19 === 0 ? 1.35 : .5 + index % 5 * .12,
  }));

  return (elapsed, departure) => {
    const seconds = elapsed / 1000;
    const strength = limit(elapsed / 270) * (1 - departure);
    ctx.clearRect(-span, -center, width + 4, height + 2);
    if (strength <= 0) return;
    left(seconds, strength);
    right(seconds, strength);
    ctx.fillStyle = "#c3dcff";
    for (const star of dust) {
      const z = 1 + star.speed * (seconds + departure * 5);
      const x = star.x * z, y = star.y * z;
      const glint = .5 + .5 * Math.sin(star.x + seconds * 4);
      const size = star.size * z;
      ctx.globalAlpha = strength * (.27 + .63 * glint);
      ctx.fillRect(x, y, size, size);
      if (star.size > 1.3) {
        ctx.globalAlpha *= .55 * glint;
        ctx.fillRect(x - size * 2, y + .5, size * 5, .7);
        ctx.fillRect(x + .5, y - size * 2, .7, size * 5);
      }
    }
  };
}
