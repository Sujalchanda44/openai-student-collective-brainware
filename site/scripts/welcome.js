(() => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const stackedHero = window.matchMedia("(max-width: 680px)");
  const seenKey = "brainware-chapter.welcome-seen";
  const navigation = performance.getEntriesByType("navigation")[0];

  function firstVisitInTab() {
    try {
      if (sessionStorage.getItem(seenKey)) return false;
      sessionStorage.setItem(seenKey, "1");
    } catch {
      // Sandboxed file previews can expose history even when storage is disabled.
      try {
        const state = history.state;
        if (state?.[seenKey]) return false;
        if (state === null || Object.getPrototypeOf(state) === Object.prototype) {
          history.replaceState({ ...state, [seenKey]: true }, "");
        }
      } catch {
        // Navigation timing still distinguishes reloads and history returns.
      }
    }
    return true;
  }

  function computeGlobeArc() {
    const globe = document.getElementById("campus-globe");
    const vw = window.innerWidth || 1200;
    const vh = window.innerHeight || 800;
    const compact = stackedHero.matches;
    if (!globe) {
      return {
        vw, vh,
        cx: vw * (compact ? 0.91 : 0.94),
        cy: vh * (compact ? 0.8 : 0.54),
        r: Math.min(vw * 0.5, vh * 0.65)
      };
    }
    const box = globe.getBoundingClientRect();
    if (box.width < 10 || box.height < 10) {
      return {
        vw, vh,
        cx: vw * (compact ? 0.91 : 0.94),
        cy: vh * (compact ? 0.8 : 0.54),
        r: Math.min(vw * 0.5, vh * 0.65)
      };
    }
    return {
      vw,
      vh,
      cx: box.left + box.width * (compact ? 0.91 : 0.94),
      cy: box.top + box.height * (compact ? 0.8 : 0.54),
      r: Math.min(box.width * (compact ? 0.59 : 0.86), box.height * (compact ? 0.78 : 0.94))
    };
  }

  function polarPoint(cx, cy, r, deg) {
    const a = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }

  function showWelcome() {
    if (document.hidden) return;
    document.removeEventListener("visibilitychange", showWelcome);
    if (location.hash || window.scrollY > 1 || motion.matches) return;

    const root = document.documentElement;
    root.classList.add("has-welcome-active");

    const intro = document.createElement("section");
    intro.className = "chapter-welcome";
    intro.setAttribute("aria-labelledby", "chapter-welcome-title");
    intro.innerHTML = `
      <svg class="chapter-welcome__arc-svg" aria-hidden="true" focusable="false">
        <g class="chapter-welcome__arc-group">
          <path class="chapter-welcome__arc" d=""/>
        </g>
      </svg>
      <div class="chapter-welcome__center">
        <p class="chapter-welcome__title" id="chapter-welcome-title">
          <strong>OpenAI</strong> <span>Student Collective</span>
        </p>
      </div>
      <button class="chapter-welcome__skip" type="button">Skip intro
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 8h11M9 3.5 13.5 8 9 12.5"/></svg>
      </button>`;

    document.body.prepend(intro);
    if (getComputedStyle(intro).getPropertyValue("--welcome-ready").trim() !== "1") {
      root.classList.remove("has-welcome-active");
      intro.remove();
      return;
    }

    const arcSvg = intro.querySelector(".chapter-welcome__arc-svg");
    const arcGroup = intro.querySelector(".chapter-welcome__arc-group");
    const arcPath = intro.querySelector(".chapter-welcome__arc");
    const skipBtn = intro.querySelector(".chapter-welcome__skip");

    function syncArcGeometry() {
      const { vw, vh, cx, cy, r } = computeGlobeArc();
      arcSvg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
      // Illuminated top-left horizon rim (approx 165 deg -> 270 deg in screen coordinates)
      const [sx, sy] = polarPoint(cx, cy, r, 162);
      const [ex, ey] = polarPoint(cx, cy, r, 266);
      arcPath.setAttribute("d", `M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${ex.toFixed(1)} ${ey.toFixed(1)}`);
      const len = arcPath.getTotalLength ? arcPath.getTotalLength() : r * 1.82;
      arcPath.style.setProperty("--arc-len", len.toFixed(1));
      // Expand from a smaller curve near the centered title out to the exact globe rim (cx, cy, r)
      const startShiftX = (vw * 0.58 - cx) * 0.42;
      const startShiftY = (vh * 0.52 - cy) * 0.35;
      arcGroup.style.transformOrigin = `${cx.toFixed(1)}px ${cy.toFixed(1)}px`;
      arcGroup.style.setProperty("--arc-dx", `${startShiftX.toFixed(1)}px`);
      arcGroup.style.setProperty("--arc-dy", `${startShiftY.toFixed(1)}px`);
    }
    syncArcGeometry();

    const events = new AbortController();
    const options = { signal: events.signal };
    let revealTimer = 0;
    let cleanupTimer = 0;
    let heroCleanTimer = 0;

    function triggerReveal() {
      if (!root.classList.contains("has-welcome-revealing")) {
        root.classList.add("has-welcome-revealing");
        window.dispatchEvent(new CustomEvent("chapter:welcomereveal"));
        heroCleanTimer = window.setTimeout(() => {
          root.classList.remove("has-welcome-active", "has-welcome-revealing");
        }, 720);
      }
    }

    function removeIntro() {
      clearTimeout(cleanupTimer);
      intro.remove();
    }

    function dismissNow() {
      clearTimeout(revealTimer);
      clearTimeout(cleanupTimer);
      clearTimeout(heroCleanTimer);
      events.abort();
      root.classList.remove("has-welcome-active", "has-welcome-revealing");
      window.dispatchEvent(new CustomEvent("chapter:welcomeskip"));
      intro.remove();
    }

    function skipSmoothly() {
      clearTimeout(revealTimer);
      clearTimeout(cleanupTimer);
      events.abort();
      window.dispatchEvent(new CustomEvent("chapter:welcomeskip"));
      triggerReveal();
      intro.classList.add("is-skipping");
      intro.addEventListener("transitionend", removeIntro, { once: true });
      cleanupTimer = window.setTimeout(removeIntro, 280);
    }

    skipBtn.addEventListener("click", event => {
      event.stopPropagation();
      skipSmoothly();
    }, options);
    intro.addEventListener("click", skipSmoothly, options);
    intro.addEventListener("animationend", event => {
      if (event.target === intro && event.animationName === "chapter-welcome-away") {
        events.abort();
        removeIntro();
      }
    }, options);

    window.addEventListener("resize", syncArcGeometry, { ...options, passive: true });
    for (const eventName of ["hashchange", "pagehide"]) {
      window.addEventListener(eventName, dismissNow, options);
    }
    for (const eventName of ["wheel", "touchmove"]) {
      window.addEventListener(eventName, skipSmoothly, { ...options, passive: true });
    }
    window.addEventListener("keydown", event => {
      if (["Shift", "Alt", "Control", "Meta"].includes(event.key)) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      skipSmoothly();
    }, { ...options, capture: true });
    document.addEventListener("focusin", event => {
      if (!intro.contains(event.target)) dismissNow();
    }, options);
    document.addEventListener("visibilitychange", dismissNow, options);
    motion.addEventListener("change", dismissNow, options);

    // 0-580ms title enter, ~1s hold, 1520ms draw arc & expand to globe rim, 2240ms crossfade (~3s total).
    revealTimer = window.setTimeout(triggerReveal, 2240);
    cleanupTimer = window.setTimeout(dismissNow, 3100);
  }

  if (!firstVisitInTab() || location.hash || motion.matches || window.scrollY > 1) return;
  if (navigation?.type === "reload" || navigation?.type === "back_forward") return;
  if (document.hidden) document.addEventListener("visibilitychange", showWelcome);
  else showWelcome();
})();
