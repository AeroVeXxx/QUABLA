import { limit, mix, TAU } from "./welcome-chalk.js";

const smooth = value => {
  const t = limit(value);
  return t * t * (3 - 2 * t);
};

function curveAt(start, first, second, end, t) {
  const rest = 1 - t;
  return rest ** 3 * start + 3 * rest * t * (rest * first + t * second) + t ** 3 * end;
}

export function createEntranceScatter(orbits, { canvas: map, width, height, hits, colors }, compact) {
  const bounds = map.getBoundingClientRect();
  if (!width || !height || !bounds.width || !bounds.height) return null;
  const widthScale = bounds.width / width;
  const heightScale = bounds.height / height;
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const centerX = bounds.left + bounds.width / 2;
  const centerY = bounds.top + bounds.height / 2;
  const groups = orbits.map(({ discipline, ink, bubbles }) => {
    const destinations = [];
    for (const { n, cx, cy, r } of hits) {
      if (n.d !== discipline || cx < 0 || cy < 0 || cx > width || cy > height) continue;
      const x = bounds.left + cx * widthScale;
      const y = bounds.top + cy * heightScale;
      if (x < 0 || x > viewportWidth || y < 0 || y > viewportHeight) continue;
      destinations.push({ x, y, radius: r * widthScale, angle: Math.atan2(y - centerY, x - centerX) });
    }
    destinations.sort((a, b) => a.angle - b.angle);
    const count = Math.min(destinations.length, compact ? 14 : 36);
    const particles = Array.from({ length: count }, (_, index) => {
      const end = destinations[Math.floor((index + .5) * destinations.length / count)];
      const band = index * bubbles.length / count;
      const start = bubbles[Math.floor(band)];
      const head = index === Math.ceil(Math.floor(band) * count / bubbles.length);
      const dx = end.x - start.x, dy = end.y - start.y;
      const bend = (index % 2 ? 1 : -1) * (.12 + (index % 5) * .024);
      const release = Math.min(84, 20 + .24 * Math.hypot(dx, dy)) / Math.max(1, Math.hypot(start.dx, start.dy));
      return {
        start, end, head,
        firstX: start.x + release * start.dx, firstY: start.y + release * start.dy,
        secondX: mix(start.x, end.x, .78) - dy * bend,
        secondY: mix(start.y, end.y, .78) + dx * bend,
        delay: head ? 0 : .045 + (index % 7) * .018,
      };
    });
    return { ink, tint: colors[discipline], particles };
  });
  if (!groups.some(group => group.particles.length)) return null;

  const canvas = document.createElement("canvas");
  canvas.className = "app-entrance-particles";
  canvas.setAttribute("aria-hidden", "true");
  const context = canvas.getContext("2d");
  if (!context) return null;
  const density = Math.min(devicePixelRatio || 1, compact ? 1 : 1.5,
    Math.sqrt((compact ? 430_000 : 1_400_000) / (viewportWidth * viewportHeight)));
  canvas.width = Math.ceil(viewportWidth * density);
  canvas.height = Math.ceil(viewportHeight * density);
  context.scale(density, density);
  document.body.append(canvas);

  function paint(progress) {
    context.clearRect(0, 0, viewportWidth + 1, viewportHeight + 1);
    const trail = (1 - smooth((progress - .35) / .43)) * smooth(progress / .11);
    const mapColor = smooth((progress - .51) / .34);
    for (const { ink, tint, particles } of groups) {
      context.fillStyle = mapColor < .5 ? ink : tint;
      context.fillStyle = `color-mix(in srgb, ${ink}, ${tint} ${Math.round(mapColor * 100)}%)`;
      for (const { start, end, head, firstX, firstY, secondX, secondY, delay } of particles) {
        if (progress < delay) continue;
        const flight = limit((progress - delay) / (.86 - delay));
        const t = flight * (1 + flight * (1 - flight));
        const x = curveAt(start.x, firstX, secondX, end.x, t);
        const y = curveAt(start.y, firstY, secondY, end.y, t);
        const landing = smooth((progress - .75) / .25);
        const launch = head ? 1 : smooth(flight / .25);
        const radius = mix(head ? start.radius : start.radius * .38, end.radius, t);

        if (head && trail > .01) {
          const behind = Math.max(0, t - .08);
          const tailX = curveAt(start.x, firstX, secondX, end.x, behind);
          const tailY = curveAt(start.y, firstY, secondY, end.y, behind);
          context.globalAlpha = trail * .46 * start.opacity;
          context.strokeStyle = ink;
          context.lineWidth = Math.max(1, radius * .76);
          context.lineCap = "round";
          context.beginPath();
          context.moveTo(tailX, tailY);
          context.lineTo(x, y);
          context.stroke();
        }

        const outline = head ? (1 - smooth(flight / .45)) * start.opacity : 0;
        context.beginPath();
        context.arc(x, y, radius, 0, TAU);
        context.globalAlpha = launch * (1 - landing) * (1 - outline * .76);
        context.fill();
        if (outline > .01) {
          context.globalAlpha = outline * .88;
          context.strokeStyle = ink;
          context.lineWidth = Math.max(.8, radius * .18);
          context.stroke();
        }
      }
    }
  }

  return { canvas, paint };
}
