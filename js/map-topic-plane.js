import{disciplines as t}from"./data.js";import{inLevel as o}from"./graph-layout.js";import{topicEdges as n}from"./topic-network.js";import{topicInProgress as e}from"./topic-progress.js";import{matchesMapNode as s}from"./map-scope.js";import{trophyPath as c}from"./ui.js";export const mapTopics=o(2);const a=new Map(mapTopics.map(t=>[t,0]));for(const{source:l,topic:h}of n){a.set(l,a.get(l)+1);a.set(h,a.get(h)+1)}const clamp=(t,o,n)=>Math.min(n,Math.max(o,t));const i=[[-84,-46],[64,-78],[-64,70],[80,54]];function* networkPositions(){const o=new Map(t.map(({id:t},o)=>[t,i[o]]));const e=Math.PI*(3-Math.sqrt(5));const s=mapTopics.map((t,n)=>{const s=n*e,c=24*Math.sqrt(n+1);const[a,i]=o.get(t.d);return{n:t,x:c*Math.cos(s),y:c*Math.sin(s),ax:a,ay:i,dx:0,dy:0}});const c=new Map(s.map(t=>[t.n,t]));const r=n.map(({source:t,topic:o,evidence:n})=>({a:c.get(t),b:c.get(o),strength:(.082+.012*Math.min(4,n.length))/Math.sqrt(Math.min(a.get(t),a.get(o)))}));for(let t=0;t<190;t++){for(const t of s){t.dx=.009*(t.ax-t.x)-.006*t.x;t.dy=.009*(t.ay-t.y)-.006*t.y}for(let t=0;t<s.length;t++){const o=s[t];for(let n=t+1;n<s.length;n++){const t=s[n],e=t.x-o.x,c=t.y-o.y;const a=e*e+c*c+180,i=480/(a*Math.sqrt(a));o.dx-=e*i;o.dy-=c*i;t.dx+=e*i;t.dy+=c*i}}for(const{a:t,b:o,strength:n}of r){const e=o.x-t.x,s=o.y-t.y,c=Math.hypot(e,s)||1;const a=(c-49)/c*n;t.dx+=e*a;t.dy+=s*a;o.dx-=e*a;o.dy-=s*a}const o=1-.73*t/190;for(const t of s){t.x+=clamp(t.dx,-18,18)*o;t.y+=clamp(t.dy,-18,18)*o}yield}return s}
let p;
let pendingLayout;

export function warmTopicPlane() {
  if (p) return Promise.resolve();
  if (pendingLayout) return pendingLayout;
  const iterations = networkPositions();
  pendingLayout = new Promise((resolve, reject) => {
    function advance() {
      try {
        const deadline = performance.now() + 9;
        do {
          const step = iterations.next();
          if (step.done) {
            p ??= step.value;
            resolve();
            return;
          }
        } while (!p && performance.now() < deadline);
        if (p) resolve();
        else setTimeout(advance, 0);
      } catch (error) {
        reject(error);
      }
    }
    advance();
  }).finally(() => { pendingLayout = undefined; });
  return pendingLayout;
}

function calculateTopicPositions() {
  const iterations = networkPositions();
  let step = iterations.next();
  while (!step.done) step = iterations.next();
  return step.value;
}

export function layoutTopicPlane(t,o){p??=calculateTopicPositions();const n=Math.min(1480,t*.96),e=Math.min(830,Math.max(107,o*.94));const s=p.map(t=>t.x),c=p.map(t=>t.y);const a=Math.min(...s),i=Math.max(...s),r=Math.min(...c),l=Math.max(...c);const h=p.map(({n:t,x:o,y:s})=>({n:t,x:n*((o-a)/(i-a)-.5),y:e*((s-r)/(l-r)-.5)}));const f=clamp(Math.sqrt(n*e/h.length)*.7,8,24);const d=f*f;for(let t=0;t<24;t++)for(let t=0;t<h.length;t++){const o=h[t];for(let s=t+1;s<h.length;s++){const t=h[s],c=t.x-o.x,a=t.y-o.y,i=c*c+a*a;if(i>=d)continue;const r=Math.sqrt(i);const p=(f-r)/2,l=r?c/r:1,m=r?a/r:0;o.x=clamp(o.x-l*p,-n/2,n/2);o.y=clamp(o.y-m*p,-e/2,e/2);t.x=clamp(t.x+l*p,-n/2,n/2);t.y=clamp(t.y+m*p,-e/2,e/2)}}const m=new Map(h.map(({n:t,x:o,y:n})=>[t,{x:o,y:n}]));return{points:m,gap:f,bounds:[-n/2,-e/2,n/2,e/2]}}export function matchesTopic(t,o,n){return s(t,o)&&(!n||e(t))}

const waveDuration = 950;
const originDuration = 605;
const arrivalDuration = 235;

export function createTopicMotion() {
  let lastFrame, entranceStarted, waveStarted, lastFocus, lastActivation;
  let dim = 0;
  const opacity = new Map();
  const edges = new Map();
  const centres = new Map();
  const reveals = new Map();
  const signals = new Map();
  const arrivals = new Map();

  return (focus, view, labels, now, reduced, activation, handoff) => {
    const { visible, connections, secondary, positions } = view;
    const delta = clamp(now - (lastFrame ?? now), 8, 40);
    const easing = reduced ? 1 : 1 - Math.exp(-delta / 64);
    lastFrame = now;
    if (!handoff) entranceStarted ??= now;
    if (reduced || focus) entranceStarted = -Infinity;
    const entrance = entranceStarted === undefined ? 0 : clamp((now - entranceStarted) / 540, 0, 1);

    const activated = activation !== lastActivation && activation?.node === focus;
    if (reduced || !focus) waveStarted = undefined;
    else if (focus !== lastFocus || activated) waveStarted = now;
    lastFocus = focus;
    lastActivation = activation;
    const age = now - (waveStarted ?? -Infinity);
    const pulse = age < (connections.length ? waveDuration : originDuration) ? { node: focus, age } : null;
    if (!pulse) waveStarted = undefined;
    signals.clear();
    arrivals.clear();
    if (pulse) {
      const origin = positions.get(focus);
      for (const [index, edge] of connections.entries()) {
        const neighbor = edge.source === focus ? edge.topic : edge.source;
        const target = positions.get(neighbor);
        const delay = 64 + Math.min(index, 7) * 25;
        const duration = clamp(270 + Math.hypot(target.cx - origin.cx, target.cy - origin.cy) * .78, 325, 465);
        const travel = (age - delay) / duration;
        const arrival = (age - delay - duration) / arrivalDuration;
        if (travel >= 0 && travel < 1) signals.set(edge, travel);
        if (arrival >= 0 && arrival < 1) arrivals.set(neighbor, arrival);
      }
    }
    let running = (!handoff && entrance < 1) || Boolean(pulse);

    function approach(value, target) {
      const next = value + (target - value) * easing;
      if (Math.abs(next - target) < .012) return target;
      running = true;
      return next;
    }

    for (const node of mapTopics) {
      const target = Number(visible.has(node));
      opacity.set(node, approach(opacity.get(node) ?? target, target));
    }
    dim = approach(dim, Number(Boolean(focus)));
    const edgeTargets = new Map();
    for (const edge of connections) {
      const hasLabel = labels.has(edge.source === focus ? edge.topic : edge.source);
      const strength = secondary.has(edge) ? (hasLabel ? .53 : .27) : (hasLabel ? 1 : .66);
      edgeTargets.set(edge, strength);
      if (!edges.has(edge)) edges.set(edge, 0);
      if (!reveals.has(edge)) reveals.set(edge, { from: focus, start: now, progress: 0 });
    }
    const highlights = new Map();
    for (const [edge, value] of edges) {
      const next = approach(value, edgeTargets.get(edge) ?? 0);
      if (next === 0) {
        edges.delete(edge);
        reveals.delete(edge);
        continue;
      }
      edges.set(edge, next);
      const reveal = reveals.get(edge);
      const progress = reduced ? 1 : clamp((now - reveal.start) / 245, 0, 1);
      reveal.progress = 1 - (1 - progress) ** 2;
      if (progress < 1) running = true;
      for (const node of [edge.source, edge.topic]) {
        highlights.set(node, Math.max(highlights.get(node) ?? 0, next));
      }
    }
    if (focus && !centres.has(focus)) centres.set(focus, 0);
    for (const [node, value] of centres) {
      const next = approach(value, Number(node === focus));
      if (next) centres.set(node, next);
      else centres.delete(node);
    }
    return { dim, opacity, edges, highlights, centres, reveals, arrival: entrance, pulse, signals, arrivals, running };
  };
}

export function projectTopicPlane({screen:t,width:o,height:e,zoom:s,scope:c,started:i,type:r,over:p,expanded:l,layout:h}){const f=new Set(mapTopics.filter(t=>matchesTopic(t,c,i)));const d=c.sections.size>1;const m=c.disciplines.size>1;const u=[],g=[];if(d||m||f.has(p))for(const t of n){const{source:o,topic:n,evidence:e}=t,s=o.d!==n.d;if(!f.has(o)||!f.has(n))continue;if(r==="cross"&&!s)continue;const c=!r||r==="all"||r==="cross"?e.length:e.filter(t=>t.type===r).length;if(!c)continue;const a=c+2*Number(!!t.note);if(m?s:d&&o.parent!==n.parent)g.push(t);if(o===p||n===p){const e=o===p?n:o;u.push({edge:t,neighbor:e,score:a,cross:s})}}u.sort((t,o)=>o.score-t.score||Number(o.cross)-Number(t.cross)||t.neighbor.title.localeCompare(o.neighbor.title,"uk"));const y=o<560?4:6;const x=Math.max(0,u.length-y);const M=l?u:u.slice(0,y);const b=M.map(({edge:t})=>t),w=new Set(b.slice(y));const T=new Map,v=[],P=[];const k=clamp(Math.min(h.gap*.21,4.7)*s**.38,2.65,7.35);for(const n of mapTopics){const{x:s,y:c}=h.points.get(n);const[i,r]=t(s,c),p=14;const l=k*(.67+.32*Math.min(1,Math.sqrt(a.get(n)/10)));const d={n:n,x:i-p,y:r-p,w:p*2,h:p*2,cx:i,cy:r,r:l};T.set(n,d);if(i>=-p&&i<=o+p&&r>=-p&&r<=e+p){v.push(d);if(f.has(n))P.push(d)}}const S=M.map(({edge:t,neighbor:o})=>({...T.get(o),secondary:w.has(t)}));return{positions:T,onscreen:v,related:S,hits:P,connections:b,secondary:w,remaining:x,scopeLinks:g,visible:f,radius:k,showTrophies:c.olympiads.size>0||s>=(o<620?1.75:1.28),empty:!f.size}}

let trophyShape;

function curvePoint(start, control, end, progress) {
  const rest = 1 - progress;
  return {
    x: rest ** 2 * start.cx + 2 * rest * progress * control.cx + progress ** 2 * end.cx,
    y: rest ** 2 * start.cy + 2 * rest * progress * control.cy + progress ** 2 * end.cy,
  };
}

export function drawTopicPlane(context, { width, height, color, chosen, motion, view, previewed }) {
  const { positions, onscreen, hits, showTrophies } = view;

  function circle(x, y, radius) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
  }

  function paintTrophy({ n: node, cx, cy }, radius, opacityScale = 1) {
    if (!node.olympiad || node === previewed) return;
    const size = clamp(radius * 1.95, 9, 12) * opacityScale / 24;
    trophyShape ??= new Path2D(c);
    context.save();
    context.translate(cx + radius + 4.5 - 12 * size, cy - radius - 2 - 12 * size);
    context.scale(size, size);
    context.fillStyle = color.olympiad;
    context.fill(trophyShape, "evenodd");
    context.restore();
  }

  function traceCurve(start, control, end, from, to, first, last) {
    const distance = to - from;
    const cx = first.x + distance * ((1 - from) * (control.cx - start.cx) + from * (end.cx - control.cx));
    const cy = first.y + distance * ((1 - from) * (control.cy - start.cy) + from * (end.cy - control.cy));
    context.beginPath();
    context.moveTo(first.x, first.y);
    context.quadraticCurveTo(cx, cy, last.x, last.y);
  }

  function paintEdge(edge, strength) {
    const { source, topic } = edge;
    const start = positions.get(source), end = positions.get(topic);
    if (Math.max(start.cx, end.cx) < 0 || Math.min(start.cx, end.cx) > width ||
        Math.max(start.cy, end.cy) < 0 || Math.min(start.cy, end.cy) > height) return;
    const alpha = .96 * strength * Math.min(motion.opacity.get(source), motion.opacity.get(topic));
    if (alpha <= .01) return;
    const bend = source.d === topic.d ? .06 : .11;
    const control = {
      cx: (start.cx + end.cx) / 2 + (end.cy - start.cy) * bend,
      cy: (start.cy + end.cy) / 2 + (start.cx - end.cx) * bend,
    };
    const reveal = motion.reveals.get(edge);
    const length = reveal?.progress ?? 1;
    if (length <= 0) return;
    const reverse = reveal?.from === topic;
    const lower = reverse ? 1 - length : 0;
    const upper = reverse ? 1 : length;

    const gradient = context.createLinearGradient(start.cx, start.cy, end.cx, end.cy);
    gradient.addColorStop(0, color[source.d]);
    gradient.addColorStop(1, color[topic.d]);
    context.strokeStyle = gradient;
    context.lineWidth = .9 + .9 * strength;
    context.globalAlpha = alpha;
    traceCurve(start, control, end, lower, upper,
      curvePoint(start, control, end, lower), curvePoint(start, control, end, upper));
    context.stroke();

    const signal = motion.signals.get(edge);
    if (signal === undefined) return;
    const goesToSource = motion.pulse.node === topic;
    const direction = goesToSource ? -1 : 1;
    const head = goesToSource ? 1 - signal : signal;
    if (head < lower || head > upper) return;
    const tail = clamp(head - direction * .30, lower, upper);
    if (Math.abs(head - tail) < .005) return;
    const first = curvePoint(start, control, end, tail);
    const last = curvePoint(start, control, end, head);
    const target = goesToSource ? source : topic;
    const glow = context.createLinearGradient(first.x, first.y, last.x, last.y);
    glow.addColorStop(0, "transparent");
    glow.addColorStop(.64, color[target.d]);
    glow.addColorStop(1, color.signal);
    const energy = Math.min(1, signal * 8) * Math.min(1, strength * 1.45);
    traceCurve(start, control, end, tail, head, first, last);
    context.strokeStyle = glow;
    context.globalAlpha = energy * .26;
    context.lineWidth = 6;
    context.stroke();
    context.globalAlpha = energy;
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = color.signal;
    circle(last.x, last.y, 2.55);
    context.fill();
  }

  function paintWaveAt(mark, radius, opacity) {
    const { n: node, cx, cy } = mark;
    if (motion.pulse?.node === node && motion.pulse.age < originDuration) {
      const time = motion.pulse.age / originDuration;
      context.globalAlpha = opacity * .76 * (1 - time) ** 1.5;
      context.strokeStyle = color[node.d];
      context.lineWidth = 1.35;
      circle(cx, cy, radius + 3 + 22 * (1 - (1 - time) ** 2));
      context.stroke();
    }
    const arrival = motion.arrivals.get(node);
    if (arrival === undefined) return;
    const energy = opacity * (1 - arrival) ** 1.45;
    context.globalAlpha = energy * .65;
    context.strokeStyle = color[node.d];
    context.lineWidth = 1.5;
    circle(cx, cy, radius + 3 + 12 * (1 - (1 - arrival) ** 2));
    context.stroke();
    context.globalAlpha = energy * .86;
    context.fillStyle = color.signal;
    circle(cx, cy, radius + 1.05);
    context.fill();
  }

  context.save();
  context.lineCap = "round";
  for (const [edge, strength] of motion.edges) paintEdge(edge, strength);
  for (const mark of onscreen) {
    const { n: node, cx, cy, r: baseRadius } = mark;
    const opacity = motion.opacity.get(node);
    if (!opacity || node === chosen) continue;
    const centre = motion.centres.get(node) ?? 0;
    const emphasis = Math.max(centre, motion.highlights.get(node) ?? 0);
    const distance = motion.arrival < 1 ? Math.min(1, Math.hypot((cx - width / 2) / (width / 2), (cy - height / 2) / (height / 2))) : 0;
    const progress = clamp((motion.arrival - distance * .48) / .52, 0, 1);
    const entrance = 1 - (1 - progress) ** 2;
    const radius = baseRadius * (.82 + .18 * opacity + .16 * emphasis) * (.52 + .48 * entrance);
    if (centre > .01) {
      context.globalAlpha = .24 * opacity * centre;
      context.strokeStyle = color[node.d];
      context.lineWidth = 1;
      circle(cx, cy, radius + 3 + 3 * centre);
      context.stroke();
    }
    context.globalAlpha = opacity * (.22 + .78 * entrance) * (.93 + .07 * emphasis) * (1 - .62 * motion.dim * (1 - emphasis));
    context.fillStyle = color[node.d];
    circle(cx, cy, radius);
    context.fill();
    if (showTrophies) paintTrophy(mark, radius, .68 + .32 * entrance);
    paintWaveAt(mark, radius, opacity);
  }
  const selected = hits.find(({ n: node }) => node === chosen);
  if (selected) {
    const { cx, cy, r: radius } = selected;
    context.fillStyle = context.strokeStyle = color[chosen.d];
    context.lineWidth = 1;
    context.globalAlpha = 1;
    circle(cx, cy, radius);
    context.fill();
    context.globalAlpha = .84;
    circle(cx, cy, radius + 4);
    context.stroke();
    context.globalAlpha = 1;
    paintTrophy(selected, radius);
    paintWaveAt(selected, radius, 1);
  }
  context.restore();
}
