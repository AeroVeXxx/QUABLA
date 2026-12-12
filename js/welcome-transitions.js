const turn = Math.PI * 2;
const fieldAngles = [-2.54, -.62, 2.55, .59];
const segments = 24;
// Draw each ribbon before reusing the scratch buffer for the next discipline.
const coordinates = new Float32Array(4 * (segments + 1));

function tracePoint(chapter, field, u, progress, time, offset, left, top, scale) {
  const fold = Math.sin(Math.PI * u);
  const angle = fieldAngles[field];
  const lane = field - 1.5;
  let x, y;
  if (chapter === 0) {
    const sweep = angle + (u - .51) * (1.84 - 1.26 * progress) + Math.sin(time * 1.6 + field) * .15;
    const radius = .11 + .77 * u + .10 * fold;
    x = Math.cos(sweep) * radius;
    y = Math.sin(sweep) * radius * .86;
  } else if (chapter === 1) {
    const braid = Math.sin(u * turn * (1.42 - .58 * progress) + field * Math.PI / 2 - time * 2.2);
    const envelope = .28 + .37 * fold;
    x = 1.94 * u - .97;
    y = braid * envelope * .48 + .20 * lane * (1 - progress);
  } else if (chapter === 2) {
    const sweep = angle + .97 * (u - .5) + .34 * progress + .18 * Math.sin(u * turn - time * 1.5);
    const radius = (.16 + .77 * u) * (.83 + .17 * progress);
    x = Math.cos(sweep) * radius;
    y = Math.sin(sweep) * radius * .87;
  } else {
    const hinge = Math.abs(2 * u - 1);
    const foldAngle = (1 - progress) * Math.sin(field * 1.09 + u * turn - time * 1.4);
    x = 1.84 * u - .92;
    y = .30 * lane + foldAngle * (.16 + .21 * hinge);
  }
  coordinates[offset] = left + x * scale;
  coordinates[offset + 1] = top + y * scale;
  const width = (.15 + .85 * fold) * scale * (chapter === 3 ? .077 : .063);
  coordinates[offset + 2] = width * Math.cos(time * 2.2 - u * turn + progress * 5 + field);
}

export function drawWelcomeTransition(context, { width, height, position, time, colors, detail, reduced = false }) {
  const chapter = Math.floor(position);
  const progress = position - chapter;
  if (reduced || chapter < 0 || chapter > 3 || progress <= .07 || progress >= .94) return;

  const visibility = Math.sin(Math.PI * (progress - .07) / .87) ** 1.3;
  const count = detail ? segments : 12;
  const radius = Math.min(width, height) * .48;
  const left = width * .5;
  const top = height * .49;
  context.save();
  for (let field = 0; field < 4; field++) {
    for (let i = 0; i <= count; i++) {
      tracePoint(chapter, field, i / count, progress, time, i * 4, left, top, radius);
    }
    for (let i = 0; i <= count; i++) {
      const j = i * 4;
      const previous = Math.max(0, j - 4);
      const next = Math.min(count * 4, j + 4);
      const dx = coordinates[next] - coordinates[previous];
      const dy = coordinates[next + 1] - coordinates[previous + 1];
      const thickness = coordinates[j + 2] / Math.max(1, Math.hypot(dx, dy));
      coordinates[j + 2] = -dy * thickness;
      coordinates[j + 3] = dx * thickness;
    }

    const color = colors[field];
    context.fillStyle = context.strokeStyle = color;
    context.beginPath();
    context.moveTo(coordinates[0] + coordinates[2], coordinates[1] + coordinates[3]);
    for (let i = 1; i <= count; i++) {
      const j = i * 4;
      context.lineTo(coordinates[j] + coordinates[j + 2], coordinates[j + 1] + coordinates[j + 3]);
    }
    for (let i = count; i >= 0; i--) {
      const j = i * 4;
      context.lineTo(coordinates[j] - coordinates[j + 2], coordinates[j + 1] - coordinates[j + 3]);
    }
    context.closePath();
    context.globalAlpha = visibility * .16;
    context.fill();
    context.globalAlpha = visibility * .38;
    context.lineWidth = detail ? 1.05 : .85;
    context.stroke();

    // Moving cross sections make the twist visible without a second canvas or blur.
    const separation = detail ? 3 : 4;
    const start = 1 + Math.floor(time * 10 + field) % separation;
    context.beginPath();
    for (let i = start; i < count; i += separation) {
      const j = i * 4;
      context.moveTo(coordinates[j] - coordinates[j + 2], coordinates[j + 1] - coordinates[j + 3]);
      context.lineTo(coordinates[j] + coordinates[j + 2], coordinates[j + 1] + coordinates[j + 3]);
    }
    context.globalAlpha = visibility * .48;
    context.stroke();

    const head = ((time * .43 + field * .23) % 1 + 1) % 1 * count;
    const index = Math.floor(head) * 4;
    const mix = head - Math.floor(head);
    const x = coordinates[index] + (coordinates[index + 4] - coordinates[index]) * mix;
    const y = coordinates[index + 1] + (coordinates[index + 5] - coordinates[index + 1]) * mix;
    context.beginPath();
    context.arc(x, y, detail ? 2.8 : 2.25, 0, turn);
    context.globalAlpha = visibility * .84;
    context.fill();
  }
  context.restore();
}
