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
      <p class="chapter-welcome__type" id="chapter-welcome-title">
        <span class="chapter-welcome__line chapter-welcome__greeting"><span>Welcome to</span></span>
        <span class="chapter-welcome__line chapter-welcome__name"><span>OpenAI Student Collective,</span></span>
        <span class="chapter-welcome__line chapter-welcome__campus"><span>Brainware.</span></span>
      </p>
      <button class="chapter-welcome__skip" type="button">Skip intro
        <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 8h11M9 3.5 13.5 8 9 12.5"/></svg>
      </button>`;
    document.body.prepend(intro);
    if (getComputedStyle(intro).getPropertyValue("--welcome-ready").trim() !== "1") {
      intro.remove();
      return;
    }

    const events = new AbortController();
    const options = { signal: events.signal };
    let timeout;

    function dismiss() {
      clearTimeout(timeout);
      events.abort();
      intro.remove();
    }

    intro.addEventListener("click", dismiss, options);
    intro.addEventListener("animationend", event => {
      if (event.target === intro && event.animationName === "chapter-welcome-away") dismiss();
    }, options);
    for (const eventName of ["hashchange", "pagehide"]) {
      window.addEventListener(eventName, dismiss, options);
    }
    for (const eventName of ["wheel", "touchmove"]) {
      window.addEventListener(eventName, dismiss, { ...options, passive: true });
    }
    window.addEventListener("keydown", event => {
      if (["Shift", "Alt", "Control", "Meta"].includes(event.key)) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      dismiss();
    }, { ...options, capture: true });
    document.addEventListener("focusin", event => {
      if (!intro.contains(event.target)) dismiss();
    }, options);
    document.addEventListener("visibilitychange", dismiss, options);
    motion.addEventListener("change", dismiss, options);

    // Keep the page reachable if CSS animations are disabled or interrupted.
    timeout = window.setTimeout(dismiss, 1850);
  }

  if (!firstVisitInTab() || location.hash || motion.matches || window.scrollY > 1) return;
  if (navigation?.type === "reload" || navigation?.type === "back_forward") return;
  if (document.hidden) document.addEventListener("visibilitychange", showWelcome);
  else showWelcome();
})();
