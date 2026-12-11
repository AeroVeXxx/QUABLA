(() => {
  const turn = 2 * Math.PI;
  const flightDuration = 340;
  const orbits = [
    { subject: "math", radius: 1, tilt: .82, roll: -.19, speed: 3.7 },
    { subject: "physics", radius: .87, tilt: 1.6, roll: .64, speed: -3.9 },
    { subject: "cs", radius: .95, tilt: .2, roll: .09, speed: 3.15 },
    { subject: "program", radius: .8, tilt: -.66, roll: -.46, speed: -3.45 },
  ];
  const clamp = value => Math.min(1, Math.max(0, value));
  const mix = (from, to, fraction) => from + (to - from) * fraction;

  function makeOrbitScene(intro) {
    const below = intro.querySelector(".site-intro-orbits");
    const above = intro.querySelector(".site-intro-points");
    const emblem = intro.querySelector(".site-intro-emblem");
    const back = below.getContext("2d");
    const front = above.getContext("2d");
    if (!front || !back) return null;
    let center, size, started, frame, flight, finished;
    const ringSteps = 64;
    const unitCircle = Array.from({ length: ringSteps + 1 }, (_, index) => {
      const angle = index / ringSteps * turn;
      return [Math.cos(angle), Math.sin(angle)];
    });
    const style = getComputedStyle(intro);
    const rings = new Map(orbits.map(orbit => [orbit.subject, {
      ...orbit,
      color: style.getPropertyValue(`--${orbit.subject}`).trim(),
    }]));

    function fit() {
      const rect = intro.getBoundingClientRect();
      const bounds = emblem.getBoundingClientRect();
      const resolution = Math.min(devicePixelRatio || 1, 2);
      center = { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
      size = bounds.width * .365;
      for (const canvas of [below, above]) {
        canvas.width = Math.round(rect.width * resolution);
        canvas.height = Math.round(rect.height * resolution);
        canvas.getContext("2d").setTransform(resolution, 0, 0, resolution, 0, 0);
      }
    }

    function project(ring, elapsed) {
      const opening = 1 - (1 - clamp(elapsed / 930)) ** 2;
      const tilt = ring.tilt + opening * .42;
      const yaw = -1.12 + opening * 2.42;
      const roll = ring.roll - .22 + opening * .44;
      const sinTilt = Math.sin(tilt), cosTilt = Math.cos(tilt);
      const sinYaw = Math.sin(yaw), cosYaw = Math.cos(yaw);
      const sinRoll = Math.sin(roll), cosRoll = Math.cos(roll);
      const radius = size * ring.radius * mix(.74, 1, opening);
      return (cos, sin) => {
        const x = radius * cos;
        const y = radius * sin * cosTilt;
        const z = radius * sin * sinTilt;
        const yawX = x * cosYaw + z * sinYaw;
        const depth = z * cosYaw - x * sinYaw;
        const scale = 1 / (1 - depth / (size * 4.8));
        return {
          x: center.x + (yawX * cosRoll - y * sinRoll) * scale,
          y: center.y + (yawX * sinRoll + y * cosRoll) * scale,
          depth,
          scale,
        };
      };
    }

    function dot(context, x, y, radius, color, opacity) {
      context.globalAlpha = opacity;
      context.fillStyle = color;
      context.beginPath();
      context.arc(x, y, radius, 0, turn);
      context.fill();
    }

    function paintOrbits(elapsed, opacity) {
      const reveal = clamp(elapsed / 340);
      for (const [index, ring] of [...rings.values()].entries()) {
        const pointAt = project(ring, elapsed);
        const phase = index * 1.65 + elapsed / 1000 * ring.speed;
        const path = unitCircle.map(([cos, sin]) => pointAt(cos, sin));
        for (let i = 0; i < ringSteps; i++) {
          const from = path[i], to = path[i + 1];
          const near = (from.depth + to.depth) / 2 > 0;
          const ctx = near ? front : back;
          const wave = (Math.cos(i / ringSteps * turn - phase) + 1) / 2;
          ctx.strokeStyle = ring.color;
          ctx.lineWidth = (near ? 1.1 : .8) + wave ** 5 * from.scale * 1.65;
          ctx.globalAlpha = (near ? .32 + wave ** 4 * .54 : .16 + wave ** 4 * .4) * reveal * opacity;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(to.x, to.y);
          ctx.stroke();
        }
        for (let bead = 0; bead < 11; bead++) {
          const angle = phase + (bead - 3) * turn / 11;
          const point = pointAt(Math.cos(angle), Math.sin(angle));
          const lead = bead === 3;
          const ctx = point.depth > 0 ? front : back;
          if (lead) dot(ctx, point.x, point.y, 6.5 * point.scale, ring.color, .13 * reveal * opacity);
          dot(ctx, point.x, point.y, (lead ? 3.2 : 1.35) * point.scale, ring.color,
            (point.depth > 0 ? .97 : .56) * reveal * opacity);
        }
      }
    }

    function paintFlight(elapsed) {
      front.globalAlpha = mix(.22, .93, 1 - (1 - clamp(elapsed / flightDuration)) ** 2.6);
      for (const [color, points] of flight.points) {
        front.fillStyle = color;
        front.beginPath();
        for (const { from, target, curvature, delay } of points) {
          const fraction = clamp((elapsed - delay) / (flightDuration - delay));
          const eased = 1 - (1 - fraction) ** 2.2;
          const curl = Math.sin(Math.PI * fraction) * curvature;
          const x = mix(from.x, target.x, eased) - (from.y - center.y) * curl;
          const y = mix(from.y, target.y, eased) + (from.x - center.x) * curl;
          const radius = mix(1.15 * from.scale, target.radius, eased);
          front.moveTo(x + radius, y);
          front.arc(x, y, radius, 0, turn);
        }
        front.fill();
      }
    }

    function draw(now) {
      back.clearRect(0, 0, innerWidth, innerHeight);
      front.clearRect(0, 0, innerWidth, innerHeight);
      const elapsed = now - started;
      if (flight) {
        const moving = now - flight.started;
        const remaining = 1 - clamp(moving / 145);
        if (remaining) paintOrbits(flight.started - started, remaining);
        paintFlight(moving);
        if (moving >= flightDuration) {
          finished();
          return;
        }
      } else {
        paintOrbits(elapsed, 1);
      }
      frame = requestAnimationFrame(draw);
    }

    return {
      start() {
        fit();
        started = performance.now();
        frame = requestAnimationFrame(draw);
      },
      fit,
      fly(targets, onFinish) {
        const now = performance.now();
        const projections = new Map([...rings].map(([key, ring]) => [key, project(ring, now - started)]));
        const points = new Map([...rings.values()].map(ring => [ring.color, []]));
        for (const target of targets) {
          const ring = rings.get(target.subject);
          const angle = Math.atan2(target.y - center.y, target.x - center.x);
          const from = projections.get(target.subject)(Math.cos(angle), Math.sin(angle));
          points.get(ring.color).push({
            from, target, curvature: Math.sign(ring.speed) * .31,
            delay: Math.min(55, Math.hypot(target.x - center.x, target.y - center.y) * .105),
          });
        }
        flight = { points, started: now };
        finished = onFinish;
      },
      stop() {
        cancelAnimationFrame(frame);
        below.width = above.width = 0;
        below.height = above.height = 0;
      },
    };
  }

  const loading = {
    uk: "Відкриваємо QUABLA…",
    en: "Opening QUABLA…",
    ru: "Открываем QUABLA…",
    "zh-Hans": "正在打开 QUABLA…",
    ja: "QUABLA を開いています…",
    es: "Abriendo QUABLA…",
  };
  const viaFile = location.protocol === "file:";
  document.querySelector(".initial p").textContent = viaFile
    ? "Serve QUABLA over HTTP. See README.md for instructions."
    : loading[document.documentElement.lang] ?? loading.en;

  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  if (viaFile || !motion.matches || document.hidden) return;

  const intro = document.querySelector(".site-intro");
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const earliestReveal = performance.now() + 850;
  let timer = setTimeout(reveal, 1250);
  let map, released = false;
  intro.hidden = false;
  const scene = makeOrbitScene(intro);
  scene?.start();

  function releaseMap(landed) {
    if (released) return;
    released = true;
    intro.dispatchEvent(new CustomEvent("quabla:reveal", { detail: { landed } }));
  }

  function reveal() {
    if (intro.hasAttribute("data-leaving")) return;
    const canFly = scene && map?.canvas.isConnected && map.points.length;
    if (canFly) {
      intro.setAttribute("data-map-flight", "");
      intro.style.setProperty("--intro-exit", `${flightDuration}ms`);
    }
    intro.setAttribute("data-leaving", "");
    if (canFly) {
      scene.fly(map.points, () => dismiss(true));
      timer = setTimeout(() => dismiss(map.canvas.isConnected), flightDuration + 100);
    } else {
      releaseMap(false);
      timer = setTimeout(dismiss, 300);
    }
  }

  function dismiss(landed = false) {
    if (intro.hidden) return;
    clearTimeout(timer);
    releaseMap(landed === true);
    intro.hidden = true;
    scene?.stop();
    listeners.abort();
  }

  document.addEventListener("quabla:ready", () => {
    if (intro.hasAttribute("data-leaving")) return;
    clearTimeout(timer);
    timer = setTimeout(reveal, Math.max(0, earliestReveal - performance.now()));
  }, { ...options, once: true });

  intro.addEventListener("quabla:map-points", event => { map = event.detail; }, options);
  window.addEventListener("resize", () => {
    if (intro.hasAttribute("data-leaving")) dismiss();
    else scene?.fit();
  }, options);
  motion.addEventListener("change", dismiss, options);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) dismiss();
  }, options);
  window.addEventListener("pointerdown", dismiss, { ...options, capture: true, passive: true });
  window.addEventListener("wheel", dismiss, { ...options, capture: true, passive: true });
  window.addEventListener("keydown", dismiss, { ...options, capture: true });
  window.addEventListener("pagehide", dismiss, options);
})();
