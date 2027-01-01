(() => {
  "use strict";

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.className = "chapter-snowfall";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100%",
    height: "100%",
    pointerEvents: "none",
    zIndex: "40"
  });

  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return;
  document.body.append(canvas);

  // Sprite 1: soft glowing snowflake visible over both dark and light sections.
  const spriteSize = 32;
  const glowSprite = document.createElement("canvas");
  glowSprite.width = spriteSize;
  glowSprite.height = spriteSize;
  const gctx = glowSprite.getContext("2d");
  if (gctx) {
    const mid = spriteSize / 2;
    const glow = gctx.createRadialGradient(mid, mid, 1, mid, mid, mid - 1);
    glow.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    glow.addColorStop(0.38, "rgba(248, 250, 255, 0.80)");
    glow.addColorStop(0.68, "rgba(130, 118, 168, 0.18)");
    glow.addColorStop(1, "rgba(130, 118, 168, 0)");
    gctx.fillStyle = glow;
    gctx.fillRect(0, 0, spriteSize, spriteSize);
  }

  // Sprite 2: crisp 6-point crystal flake for foreground detail.
  const crystalSprite = document.createElement("canvas");
  crystalSprite.width = spriteSize;
  crystalSprite.height = spriteSize;
  const cctx = crystalSprite.getContext("2d");
  if (cctx) {
    const mid = spriteSize / 2;
    cctx.drawImage(glowSprite, 0, 0);
    cctx.save();
    cctx.translate(mid, mid);
    cctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    cctx.shadowColor = "rgba(110, 96, 150, 0.28)";
    cctx.shadowBlur = 2;
    cctx.lineWidth = 1.4;
    cctx.lineCap = "round";
    for (let arm = 0; arm < 3; arm++) {
      cctx.rotate(Math.PI / 3);
      cctx.beginPath();
      cctx.moveTo(0, -10);
      cctx.lineTo(0, 10);
      cctx.stroke();
    }
    cctx.restore();
  }

  let width = 0;
  let height = 0;
  let flakes = [];
  let trailFlakes = [];
  let frameId = 0;
  let lastTime = 0;

  let pointerActive = false;
  let pointerX = 0;
  let pointerY = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastPointerTime = 0;
  let cursorVx = 0;
  let cursorVy = 0;
  let windX = 0;

  function makeFlake(randomY) {
    const depth = 0.3 + Math.random() * 0.7;
    return {
      x: Math.random() * width,
      y: randomY ? Math.random() * height : -14 - Math.random() * 48,
      vx: 0,
      vy: 0,
      depth,
      size: 6.5 + depth * 11.5,
      speedY: 22 + depth * 36,
      swayAmp: 9 + Math.random() * 16,
      swaySpeed: 0.45 + Math.random() * 0.8,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.38 + depth * 0.56,
      crystal: depth > 0.78 && Math.random() > 0.45
    };
  }

  function spawnTrailFlake(x, y, vx, vy) {
    if (trailFlakes.length >= 42) trailFlakes.shift();
    const size = 5 + Math.random() * 7.5;
    trailFlakes.push({
      x: x + (Math.random() - 0.5) * 18,
      y: y + (Math.random() - 0.5) * 18,
      vx: vx * (0.22 + Math.random() * 0.22) + (Math.random() - 0.5) * 32,
      vy: vy * (0.14 + Math.random() * 0.16) + 18 + Math.random() * 26,
      size,
      life: 0,
      maxLife: 0.65 + Math.random() * 0.55,
      alpha: 0.55 + Math.random() * 0.35
    });
  }

  function syncPopulation() {
    const target = Math.min(180, Math.max(75, Math.round((width * height) / 8500)));
    if (flakes.length === 0) {
      for (let i = 0; i < target; i++) flakes.push(makeFlake(true));
    } else if (flakes.length < target) {
      while (flakes.length < target) flakes.push(makeFlake(true));
    } else if (flakes.length > target) {
      flakes.length = target;
    }
  }

  function resize() {
    width = window.innerWidth || document.documentElement.clientWidth || 0;
    height = window.innerHeight || document.documentElement.clientHeight || 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (width > 0 && height > 0) syncPopulation();
  }

  function stop() {
    if (frameId) {
      window.cancelAnimationFrame(frameId);
      frameId = 0;
    }
    lastTime = 0;
  }

  function drawFrame(time) {
    if (reducedMotion.matches || document.hidden || width < 2 || height < 2) return;
    if (!lastTime) lastTime = time;
    const dt = Math.min(Math.max(0, (time - lastTime) / 1000), 0.064);
    lastTime = time;
    const tSec = time / 1000;

    // Smoothly decay cursor velocity & steer global wind toward cursor motion.
    const decay = Math.pow(0.06, dt);
    cursorVx *= decay;
    cursorVy *= decay;

    const targetWind = pointerActive
      ? Math.max(-110, Math.min(110, (pointerX / Math.max(width, 1) - 0.5) * 44 + cursorVx * 0.20))
      : 0;
    windX += (targetWind - windX) * Math.min(1, dt * 4.5);

    const wakeRadius = 185;
    const wakeRadiusSq = wakeRadius * wakeRadius;

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const sway = Math.sin(tSec * f.swaySpeed + f.phase) * f.swayAmp;

      if (pointerActive) {
        const dx = pointerX - f.x;
        const dy = pointerY - f.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 4 && d2 < wakeRadiusSq) {
          const dist = Math.sqrt(d2);
          const influence = (1 - dist / wakeRadius) * f.depth;
          // Follow cursor motion & softly curve toward its live wake.
          f.vx += ((dx / dist) * 145 + cursorVx * 0.42 - dy * 0.22) * influence * dt;
          f.vy += ((dy / dist) * 105 + cursorVy * 0.34 + dx * 0.16) * influence * dt;
        }
      }

      const damping = Math.pow(0.18, dt);
      f.vx *= damping;
      f.vy *= damping;

      f.x += (sway + windX * f.depth + f.vx) * dt;
      f.y += (f.speedY + f.vy) * dt;

      if (f.y > height + f.size) {
        f.y = -f.size;
        f.x = Math.random() * width;
        f.vx = 0;
        f.vy = 0;
      } else if (f.y < -f.size * 3) {
        f.y = height + f.size;
      }
      if (f.x < -f.size) f.x = width + f.size;
      else if (f.x > width + f.size) f.x = -f.size;

      ctx.globalAlpha = f.alpha;
      const tex = f.crystal ? crystalSprite : glowSprite;
      ctx.drawImage(tex, f.x - f.size * 0.5, f.y - f.size * 0.5, f.size, f.size);
    }

    // Update and draw cursor-following trail sparkles.
    for (let i = trailFlakes.length - 1; i >= 0; i--) {
      const s = trailFlakes[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        trailFlakes.splice(i, 1);
        continue;
      }
      const drag = Math.pow(0.32, dt);
      s.vx *= drag;
      s.vy += 26 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const fade = 1 - s.life / s.maxLife;
      ctx.globalAlpha = s.alpha * fade;
      ctx.drawImage(glowSprite, s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
    }

    ctx.globalAlpha = 1;
  }

  function tick(time) {
    frameId = 0;
    if (reducedMotion.matches || document.hidden || width < 2 || height < 2) return;
    drawFrame(time);
    frameId = window.requestAnimationFrame(tick);
  }

  function syncMotion() {
    stop();
    if (reducedMotion.matches) {
      canvas.hidden = true;
      trailFlakes.length = 0;
      ctx.clearRect(0, 0, width, height);
      return;
    }
    canvas.hidden = false;
    if (!document.hidden && width > 0 && height > 0) {
      drawFrame(performance.now());
      frameId = window.requestAnimationFrame(tick);
    }
  }

  window.addEventListener("pointermove", event => {
    if (reducedMotion.matches) return;
    const now = performance.now();
    const dt = lastPointerTime ? Math.max(0.008, (now - lastPointerTime) / 1000) : 0.016;
    const vx = pointerActive ? (event.clientX - lastPointerX) / dt : 0;
    const vy = pointerActive ? (event.clientY - lastPointerY) / dt : 0;

    pointerActive = true;
    pointerX = event.clientX;
    pointerY = event.clientY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastPointerTime = now;

    cursorVx = Math.max(-750, Math.min(750, vx));
    cursorVy = Math.max(-750, Math.min(750, vy));

    const speed = Math.hypot(cursorVx, cursorVy);
    if (speed > 45) {
      const count = speed > 280 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        spawnTrailFlake(pointerX, pointerY, cursorVx, cursorVy);
      }
    }
  }, { passive: true });

  function clearPointer() {
    pointerActive = false;
  }

  document.addEventListener("pointerleave", clearPointer);
  window.addEventListener("blur", clearPointer);
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", syncMotion);
  reducedMotion.addEventListener("change", syncMotion);

  resize();
  syncMotion();
})();
