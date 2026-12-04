(() => {
  if (!("IntersectionObserver" in window)) return;

  const selector = [
    "[data-reveal]", ".about-header", ".collective-photos > figure", ".activities",
    ".section-heading", ".event-layout > :first-child", "[data-cards='events'] > article",
    "[data-cards='leads'] > article", "[data-cards='builders'] > article",
    "[data-cards='projects'] > article"
  ].join(",");
  const excluded = ".gallery-track, [data-cards='gallery'], dialog, [data-no-reveal]";
  const tracked = new WeakSet();
  const motionAllowed = matchMedia("screen and (prefers-reduced-motion: no-preference)");

  function visible(element) {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight &&
      box.right > 0 && box.left < document.documentElement.clientWidth;
  }

  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (motionAllowed.matches && !target.contains(document.activeElement)) {
        target.classList.add("reveal-entering");
      }
    }
  }, {rootMargin: "0px 0px -12px 0px"});

  function track(element) {
    if (tracked.has(element) || element.closest(excluded)) return;
    tracked.add(element);
    if (!visible(element)) observer.observe(element);
  }

  function scan(root) {
    if (root.matches?.(excluded) || root.closest?.(excluded)) return;
    if (root.matches?.(selector)) track(root);
    root.querySelectorAll(selector).forEach(track);
  }

  scan(document);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node instanceof Element) scan(node);
      }
    }
  }).observe(document.body, {childList: true, subtree: true});

  document.addEventListener("animationend", event => {
    if (event.animationName === "chapter-scroll-entry") event.target.classList.remove("reveal-entering");
  });
  motionAllowed.addEventListener("change", () => {
    if (!motionAllowed.matches) {
      document.querySelectorAll(".reveal-entering").forEach(el => el.classList.remove("reveal-entering"));
    }
  });

  // Restoring scroll position should show the previous view immediately.
  function settleRestoredView() {
    requestAnimationFrame(() => {
      for (const element of document.querySelectorAll(selector)) {
        if (!visible(element)) continue;
        observer.unobserve(element);
        element.classList.remove("reveal-entering");
      }
    });
  }
  window.addEventListener("popstate", settleRestoredView);
  window.addEventListener("pageshow", event => {
    if (event.persisted) settleRestoredView();
  });
})();
