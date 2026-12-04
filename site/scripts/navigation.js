(() => {
  const chapter = window.chapterContent || {};
  for (const link of document.querySelectorAll("[data-community], [data-calendar]")) {
    const url = link.hasAttribute("data-community") ? chapter.communityUrl : chapter.calendarUrl;
    if (typeof url === "string" && /^https?:\/\//i.test(url)) {
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
  }
  const toggle = document.getElementById("menu-toggle");
  const menu = document.getElementById("mobile-nav");
  const icon = toggle.querySelector("use");
  const wide = window.matchMedia("(min-width: 791px)");

  function setOpen(open) {
    menu.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    icon.setAttribute("href", open ? "#icon-close" : "#icon-menu");
  }

  toggle.addEventListener("click", () => setOpen(menu.hidden));
  document.addEventListener("click", event => {
    if (menu.hidden || toggle.contains(event.target)) return;
    const link = event.target.closest("a");
    if (link && menu.contains(link)) {
      setOpen(false);
      const section = document.getElementById(link.hash.slice(1));
      section?.focus({ preventScroll: true });
    } else if (!menu.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("focusin", event => {
    if (!menu.hidden && !menu.contains(event.target) && !toggle.contains(event.target)) setOpen(false);
  });
  wide.addEventListener("change", () => { if (wide.matches) setOpen(false); });
})();
