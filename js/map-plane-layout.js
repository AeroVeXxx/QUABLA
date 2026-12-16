export function nearbyPairs(points, radius, visit) {
  const grid = new Map();
  const rowStride = 65536;
  const neighbors = [1, rowStride - 1, rowStride, rowStride + 1];
  for (const point of points) {
    const cell = Math.floor(point.x / radius) + Math.floor(point.y / radius) * rowStride;
    const bucket = grid.get(cell);
    if (bucket) bucket.push(point);
    else grid.set(cell, [point]);
  }
  const cutoff = radius * radius;
  for (const [cell, bucket] of grid) {
    for (let index = 0; index < bucket.length; index++) {
      const point = bucket[index];
      for (let next = index + 1; next < bucket.length; next++) {
        compare(point, bucket[next]);
      }
      for (const offset of neighbors) {
        const adjacent = grid.get(cell + offset);
        if (adjacent) for (const other of adjacent) compare(point, other);
      }
    }
  }

  function compare(first, second) {
    const dx = second.x - first.x;
    const dy = second.y - first.y;
    const squared = dx * dx + dy * dy;
    if (squared < cutoff) visit(first, second, dx, dy, squared);
  }
}

export function* relaxTopicPlane(points, edges) {
  const links = edges.map(([a, b, strength]) => ({ from: points[a], to: points[b], strength }));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const iterations = 60;
  for (let step = 0; step < iterations; step++) {
    for (const point of points) {
      point.dx = .009 * (point.ax - point.x) - .004 * point.x;
      point.dy = .009 * (point.ay - point.y) - .004 * point.y;
    }
    nearbyPairs(points, 74, (first, second, dx, dy, squared) => {
      const softened = squared + 170;
      const repulsion = 390 * (1 - squared / (74 * 74)) / (softened * Math.sqrt(softened));
      first.dx -= dx * repulsion;
      first.dy -= dy * repulsion;
      second.dx += dx * repulsion;
      second.dy += dy * repulsion;
    });
    for (const { from, to, strength } of links) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const distance = Math.sqrt(dx * dx + dy * dy) || 1;
      const pull = (distance - 43) / distance * strength;
      from.dx += dx * pull;
      from.dy += dy * pull;
      to.dx -= dx * pull;
      to.dy -= dy * pull;
    }
    const damping = 1 - .7 * step / iterations;
    for (const point of points) {
      point.x += clamp(point.dx, -18, 18) * damping;
      point.y += clamp(point.dy, -18, 18) * damping;
    }
    yield;
  }
  return points;
}
