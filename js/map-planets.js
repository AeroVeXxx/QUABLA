const TAU = Math.PI * 2;
const stamps = new Map();
export const impactDuration = 510;

function circle(brush, x, y, radius) {
  brush.beginPath();
  brush.arc(x, y, radius, 0, TAU);
}

function rgb(tint) {
  const hex = /^#[\da-f]{6}$/i.test(tint) ? Number.parseInt(tint.slice(1), 16) : 0x739cd6;
  return [hex >> 16, (hex >> 8) & 255, hex & 255];
}

function shade(color, target, amount) {
  const [r, g, b] = color.map((channel, i) => Math.round(channel + (target[i] - channel) * amount));
  return `rgb(${r},${g},${b})`;
}

function orbStamp(tint, hub, dark) {
  const key = `${tint}|${hub}|${dark}`;
  if (stamps.has(key)) return stamps.get(key);
  const canvas = document.createElement("canvas");
  const center = 36;
  const radius = 31;
  canvas.width = canvas.height = center * 2;
  const brush = canvas.getContext("2d");
  if (!brush) return null;
  const color = rgb(tint);
  const light = [246, 249, 255], shadow = [20, 32, 63];
  const surface = brush.createRadialGradient(24, 20, 0, 39, 40, 48);
  surface.addColorStop(0, shade(color, light, hub ? .93 : .80));
  surface.addColorStop(.24, shade(color, light, hub ? .67 : .43));
  surface.addColorStop(.58, shade(color, shadow, dark ? .12 : .04));
  surface.addColorStop(1, shade(color, shadow, dark ? .58 : .59));
  brush.fillStyle = surface;
  circle(brush, center, center, radius);
  brush.fill();

  brush.save();
  brush.clip();
  const lift = brush.createRadialGradient(43, 55, 2, 43, 55, 22);
  lift.addColorStop(0, dark ? "#cadbff61" : "#c1cfff59");
  lift.addColorStop(1, "#c1cfff00");
  brush.fillStyle = lift;
  brush.fillRect(0, 0, 72, 72);

  const glint = brush.createRadialGradient(27, 22, 0, 27, 22, hub ? 13 : 11);
  glint.addColorStop(0, "#ffffffd9");
  glint.addColorStop(.43, "#ffffff66");
  glint.addColorStop(1, "#ffffff00");
  brush.fillStyle = glint;
  brush.fillRect(0, 0, 72, 72);
  brush.restore();

  stamps.set(key, canvas);
  return canvas;
}

export function drawTopicOrb(context, x, y, radius, tint, opacity, spread, hub, dark) {
  context.globalAlpha = opacity;
  if (spread < .18 || radius < 2.0 && !hub) {
    context.fillStyle = tint;
    circle(context, x, y, radius);
    context.fill();
    return;
  }
  const stamp = orbStamp(tint, hub, dark);
  if (stamp) {
    const extent = radius * 36 / 31;
    context.drawImage(stamp, x - extent, y - extent, extent * 2, extent * 2);
  }
}

export function drawOrbPulse(context, x, y, radius, tint, energy) {
  if (energy < .012) return;
  const extent = radius * (1.12 + .60 * energy);
  const [r, g, b] = rgb(tint);
  const halo = context.createRadialGradient(x, y, radius * .78, x, y, extent);
  halo.addColorStop(0, `rgba(${r},${g},${b},.58)`);
  halo.addColorStop(.45, `rgba(${r},${g},${b},.18)`);
  halo.addColorStop(1, `rgba(${r},${g},${b},0)`);
  context.globalAlpha = energy;
  context.fillStyle = halo;
  circle(context, x, y, extent);
  context.fill();
}
