import { relaxTopicPlane } from "./map-plane-layout.js";

self.onmessage = ({ data: { points, edges } }) => {
  const iterations = relaxTopicPlane(points, edges);
  let step = iterations.next();
  while (!step.done) step = iterations.next();
  const result = new Float64Array(points.length * 2);
  points.forEach(({ x, y }, index) => {
    result[index * 2] = x;
    result[index * 2 + 1] = y;
  });
  self.postMessage(result, [result.buffer]);
};
