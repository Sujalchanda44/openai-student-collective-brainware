(() => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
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
      <svg class="chapter-welcome__orbit" viewBox="0 0 700 700" aria-hidden="true" focusable="false">
        <circle cx="350" cy="350" r="330"/>
        <ellipse cx="350" cy="350" rx="221" ry="330"/>
        <ellipse cx="350" cy="350" rx="88" ry="330"/>
        <ellipse cx="350" cy="350" rx="330" ry="100"/>
        <path d="M66 184c157 116 410 116 568 0M66 516c157-116 410-116 568 0"/>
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

    const events = new AbortController();
    const options = { signal: events.signal };
    let revealTimer = 0;
    let cleanupTimer = 0;
    let heroCleanTimer = 0;

    function triggerReveal() {
      if (!root.classList.contains("has-welcome-revealing")) {
        root.classList.add("has-welcome-revealing");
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
      intro.remove();
    }

    function skipSmoothly() {
      clearTimeout(revealTimer);
      clearTimeout(cleanupTimer);
      events.abort();
      triggerReveal();
      intro.classList.add("is-skipping");
      intro.addEventListener("transitionend", removeIntro, { once: true });
      cleanupTimer = window.setTimeout(removeIntro, 320);
    }

    intro.addEventListener("click", skipSmoothly, options);
    intro.addEventListener("animationend", event => {
      if (event.target === intro && event.animationName === "chapter-welcome-away") {
        events.abort();
        removeIntro();
      }
    }, options);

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

    // Begin revealing the hero right as the splash cross-fades out (~2.25s), finishing ~3.0s total.
    revealTimer = window.setTimeout(triggerReveal, 2240);
    cleanupTimer = window.setTimeout(dismissNow, 3150);
  }

  if (!firstVisitInTab() || location.hash || motion.matches || window.scrollY > 1) return;
  if (navigation?.type === "reload" || navigation?.type === "back_forward") return;
  if (document.hidden) document.addEventListener("visibilitychange", showWelcome);
  else showWelcome();
})();
