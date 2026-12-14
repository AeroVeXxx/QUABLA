const TAU = 2 * Math.PI;
const planets = new Map();
const atmospheres = new Map();
export const impactDuration = 820;

function makeTexture(size, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const brush = canvas.getContext("2d");
  if (!brush) return null;
  draw(brush, size / 2);
  return canvas;
}

function disk(context, x, y, radius) {
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
}

function planetTexture(tint) {
  if (!planets.has(tint)) {
    const texture = makeTexture(64, (brush, center) => {
      disk(brush, center, center, 30);
      brush.fillStyle = tint;
      brush.fill();
      brush.clip();

      const light = brush.createRadialGradient(20, 18, 1, 32, 32, 32);
      light.addColorStop(0, "rgba(255,255,255,.75)");
      light.addColorStop(.42, "rgba(255,255,255,.20)");
      light.addColorStop(.58, "rgba(20,31,66,.04)");
      light.addColorStop(.86, "rgba(17,29,51,.37)");
      light.addColorStop(1, "rgba(9,19,38,.66)");
      brush.fillStyle = light;
      brush.fillRect(0, 0, 64, 64);

      brush.strokeStyle = "rgba(233,244,255,.24)";
      brush.lineWidth = 2.1;
      brush.beginPath();
      brush.ellipse(29, 29, 28, 10, -.45, .38, Math.PI - .23);
      brush.stroke();
    });
    planets.set(tint, texture);
  }
  return planets.get(tint);
}

export function drawPlanet(context, x, y, radius, tint, opacity, roundness) {
  const texture = radius > 1.68 && roundness > .06 ? planetTexture(tint) : null;
  context.fillStyle = tint;
  if (texture && roundness >= .98) {
    context.globalAlpha = opacity;
    context.drawImage(texture, x - radius, y - radius, radius * 2, radius * 2);
    return;
  }
  context.globalAlpha = opacity * (texture ? 1 - .56 * roundness : 1);
  disk(context, x, y, radius);
  context.fill();
  if (texture) {
    context.globalAlpha = opacity * roundness;
    context.drawImage(texture, x - radius, y - radius, radius * 2, radius * 2);
  }
}

function atmosphereTexture(tint) {
  if (!atmospheres.has(tint)) {
    const texture = makeTexture(220, (brush, center) => {
      const color = /^#[\da-f]{6}$/i.test(tint) ? tint : "#6f8bd8";
      const haze = brush.createRadialGradient(center, center, 4, center, center, center);
      haze.addColorStop(0, color + "04");
      haze.addColorStop(.60, color + "0c");
      haze.addColorStop(.845, color + "16");
      haze.addColorStop(.906, color + "36");
      haze.addColorStop(.946, color + "21");
      haze.addColorStop(1, color + "00");
      brush.fillStyle = haze;
      brush.fillRect(0, 0, 220, 220);

      const daylight = brush.createRadialGradient(77, 64, 1, 96, 89, 110);
      daylight.addColorStop(0, color + "22");
      daylight.addColorStop(.58, color + "0b");
      daylight.addColorStop(1, color + "00");
      brush.fillStyle = daylight;
      brush.fillRect(0, 0, 220, 220);
    });
    atmospheres.set(tint, texture);
  }
  return atmospheres.get(tint);
}

export function drawGlobeAtmosphere(context, globe, tint, spread, dim) {
  if (!globe || spread <= .30) return;
  const texture = atmosphereTexture(tint);
  if (!texture) return;
  const fade = ((spread - .30) / .70) ** 1.5;
  const radius = globe.radius * 1.104;
  context.globalAlpha = fade * (.70 - .22 * dim);
  context.drawImage(texture, globe.x - radius, globe.y - radius, radius * 2, radius * 2);
  context.globalAlpha = 1;
}

export function drawPlanetImpact(context, x, y, radius, age, tint, ink, compact, spread) {
  const progress = age / impactDuration;
  const expansion = 1 - (1 - progress) ** 2.25;
  const energy = Math.min(1, .25 + progress * 12) * (1 - progress) ** 1.42 * spread;
  if (energy <= .008) return;
  const reach = radius + 6 + expansion * (compact ? 26 : 35);
  const tilt = -.34 + .26 * progress;
  context.save();
  context.strokeStyle = tint;
  context.globalAlpha = energy * .86;
  context.lineWidth = 1.32;
  context.beginPath();
  context.ellipse(x, y, reach, reach * (.53 + .27 * expansion), tilt, 0, TAU);
  context.stroke();
  context.strokeStyle = ink;
  context.globalAlpha = energy * .63;
  context.lineWidth = .85;
  context.beginPath();
  context.ellipse(x, y, reach * .71, reach * .39, tilt - .62, -.23, Math.PI * 1.45);
  context.stroke();

  const beacon = -.55 + progress * 5.8;
  const bx = Math.cos(beacon) * reach, by = Math.sin(beacon) * reach * (.53 + .27 * expansion);
  context.globalAlpha = energy * .92;
  context.fillStyle = ink;
  disk(context, x + bx * Math.cos(tilt) - by * Math.sin(tilt),
    y + bx * Math.sin(tilt) + by * Math.cos(tilt), 1.18 + energy);
  context.fill();

  const sparkCount = compact ? 5 : 9;
  for (let index = 0; index < sparkCount; index++) {
    const angle = index * TAU / sparkCount + .80 * expansion;
    const distance = reach * (.78 + .26 * Math.sin(index * 1.87));
    const cx = x + Math.cos(angle) * distance;
    const cy = y + Math.sin(angle) * distance * .76;
    context.fillStyle = index % 3 ? tint : ink;
    context.globalAlpha = energy * (.58 + .42 * Math.cos(index * .6) ** 2);
    disk(context, cx, cy, .75 + .88 * (1 - progress) * (index % 2 ? 1 : .64));
    context.fill();
  }

  context.fillStyle = ink;
  context.globalAlpha = energy * (1 - Math.min(1, progress * 3.8)) * .86;
  disk(context, x, y, Math.max(1, radius * .76));
  context.fill();
  context.restore();
}
