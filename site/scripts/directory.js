(() => {
  "use strict";

  const content = window.chapterContent || {};
  const drawings = {
    person: '<circle cx="12" cy="8" r="3.4"/><path d="M4.7 20v-1.6a6 6 0 0 1 6-6h2.6a6 6 0 0 1 6 6V20"/>',
    project: '<rect x="2.8" y="4.6" width="18.4" height="14.8" rx="2"/><path d="m9.1 9.3-2.4 2.6 2.4 2.5m5.8-5.1 2.4 2.6-2.4 2.5"/>',
    linkedin: '<rect x="3" y="3" width="18" height="18" rx="2" stroke-width="1.6"/><path stroke-width="2.1" d="M7.6 10.5v6.8m4-6.8v6.8m0-3.8c0-3.5 5.2-4.2 5.2-.2v4"/><circle cx="7.6" cy="7.6" r="1" fill="currentColor" stroke="none"/>',
    mail: '<rect x="2.9" y="4.9" width="18.2" height="14.2" rx="2"/><path d="m3.6 6.1 8.4 6.5 8.4-6.5"/>',
    photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.1" cy="9.2" r="1.45"/><path d="m4 18 5.5-5 3.4 2.9 3.4-4.1 4.5 5.4"/>',
    lock: '<rect x="5" y="11" width="14" height="9.5" rx="2" stroke-width="1.7"/><path stroke-width="1.7" d="M8 11V7.8a4 4 0 0 1 8 0V11"/>'
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function icon(kind) {
    // Only the fixed line drawings above are rendered as markup.
    return '<svg class="frame-icon" aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">' + drawings[kind] + '</svg>';
  }

  function imageFrame(kind, entry, title) {
    const frame = element("div", "photo-frame");
    function showPlaceholder() {
      frame.classList.add("is-placeholder");
      frame.innerHTML = icon(kind);
    }
    if (!entry.image) {
      showPlaceholder();
      return frame;
    }
    const photo = document.createElement("img");
    photo.alt = entry.imageAlt || title;
    photo.loading = "lazy";
    photo.decoding = "async";
    photo.addEventListener("error", showPlaceholder, { once: true });
    photo.src = entry.image;
    frame.append(photo);
    return frame;
  }

  function formatDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = new Date(value + "T00:00:00Z");
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }


  function framedCard(kind, entry, meta, title, extraClass = "") {
    const card = element("article", ("directory-card " + extraClass).trim());
    const caption = element("div", "card-caption");
    if (meta) caption.append(element("p", "card-meta", meta));
    caption.append(element("h3", "card-title", title));
    card.append(imageFrame(kind, entry, title), caption);
    return { card, caption };
  }

  function contactLink(kind, url, label) {
    const link = element("a", "builder-contact");
    link.href = url;
    if (kind === "linkedin") {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    link.innerHTML = icon(kind);
    link.setAttribute("aria-label", label);
    link.title = label;
    return link;
  }

  function leadCard(entry) {
    const role = entry.role || "Campus lead";
    const name = entry.name || role;
    const { card, caption } = framedCard("person", entry, role, name, "lead-card");
    const profile = entry.linkedin || entry.link;
    if (/^https?:\/\//i.test(profile || "")) caption.append(contactLink("linkedin", profile, name + " on LinkedIn"));
    if (entry.description) caption.append(element("p", "card-description", entry.description));
    return card;
  }

  const builderTargets = new Map();
  const buildersByKey = new Map();
  function slug(value) {
    return String(value || "").normalize("NFKC").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "");
  }

  function builderCard(entry, index) {
    const name = entry.name || "Student builder";
    const card = element("article", "directory-card builder-card");
    const base = "builder-" + (slug(entry.id || entry.name).replace(/^builder-/, "") || String(index + 1));
    let id = base;
    for (let suffix = 2; builderTargets.has(id); suffix++) id = base + "-" + suffix;
    card.id = id;
    card.tabIndex = -1;
    card.setAttribute("aria-labelledby", id + "-name");
    const record = { id, name, card };
    builderTargets.set(id, record);
    if (entry.id) buildersByKey.set(slug(entry.id), record);
    if (!buildersByKey.has(slug(name))) buildersByKey.set(slug(name), record);
    const portrait = element("div", "builder-portrait");
    const words = (entry.name || "").trim().split(/\s+/).filter(Boolean);
    const initials = [words[0], words.length > 1 ? words.at(-1) : ""].map(word => Array.from(word || "")[0] || "").join("");
    const monogram = element("span", "builder-initials", initials.toLocaleUpperCase());
    monogram.setAttribute("aria-hidden", "true");
    if (!initials) monogram.innerHTML = icon("person");
    portrait.append(monogram);
    if (entry.image) {
      const photo = element("img", "builder-photo");
      photo.alt = entry.imageAlt || "";
      photo.loading = "lazy";
      photo.decoding = "async";
      photo.addEventListener("error", () => photo.remove(), { once: true });
      photo.src = entry.image;
      portrait.append(photo);
    }
    const footer = element("div", "builder-footer");
    const heading = element("h3", "builder-name", name);
    heading.id = id + "-name";
    footer.append(heading);
    const contacts = element("div", "builder-contacts");
    const profile = entry.linkedin || entry.link;
    if (/^https?:\/\//i.test(profile || "")) contacts.append(contactLink("linkedin", profile, name + " on LinkedIn"));
    const email = (entry.email || "").trim().replace(/^mailto:/i, "");
    if (/^[^\s@?#]+@[^\s@?#]+$/.test(email)) contacts.append(contactLink("mail", "mailto:" + email, "Email " + name));
    if (contacts.childElementCount) footer.append(contacts);
    card.append(portrait, footer);
    return card;
  }

  function projectCard(entry) {
    const title = entry.title || "Student project";
    const card = element("article", "directory-card project-entry");
    const live = /^https?:\/\//i.test(entry.link || "");
    const preview = element(live ? "a" : "div", "project-preview");
    if (live) {
      preview.href = entry.link;
      preview.target = "_blank";
      preview.rel = "noopener noreferrer";
      preview.setAttribute("aria-label", "Open " + title + " live demo");
    }
    const source = entry.previewImage || entry.image;
    if (source) {
      const image = element("img", "project-image");
      image.alt = entry.imageAlt || title + " preview";
      image.loading = "lazy";
      image.decoding = "async";
      image.src = source;
      preview.append(image);
    } else {
      preview.innerHTML = icon("project");
    }

    const footer = element("div", "project-copy");
    footer.append(element("h3", "project-title", title));
    const authors = Array.isArray(entry.builders) ? entry.builders : (entry.builders || "").split(/,\s*/).filter(Boolean);
    const ids = Array.isArray(entry.builderIds) ? entry.builderIds : [entry.builderId].filter(Boolean);
    const byline = element("p", "project-byline", "Build by ");
    let authorCount = 0;
    for (let i = 0; i < Math.max(authors.length, ids.length); i++) {
      const author = authors[i];
      const targetKey = slug(ids[i] || author?.id || author?.name || author);
      const record = buildersByKey.get(targetKey) || builderTargets.get(targetKey);
      const name = author?.name || (typeof author === "string" ? author : "") || record?.name;
      if (!name) continue;
      if (authorCount++) byline.append(", ");
      if (record) {
        const link = element("a", "project-builder-link", name);
        link.href = "#" + record.id;
        byline.append(link);
      } else byline.append(name);
    }
    if (authorCount) footer.append(byline);
    card.append(preview, footer);
    return card;
  }

  function eventCard(entry, index) {
    const title = entry.title || entry.type || "Campus event";
    const card = element("article", "archive-card timeline-event");
    const when = element("div", "timeline-when");
    const date = element("time", "timeline-date", entry.dateLabel || formatDate(entry.date));
    if (/^\d{4}-\d{2}-\d{2}$/.test(entry.date)) date.dateTime = entry.date;
    when.append(date);
    if (entry.time) when.append(element("span", "timeline-time", entry.time));

    const copy = element("div", "archive-copy");
    const tag = element("div", "timeline-label");
    tag.append(element("span", "archive-number", "#" + String(index + 1).padStart(2, "0")));
    if (entry.type) tag.append(element("span", "archive-type", entry.type));
    const heading = element("h3", "archive-title");
    heading.id = "archive-event-" + (index + 1);
    card.setAttribute("aria-labelledby", heading.id);
    if (/^https?:\/\//i.test(entry.link || "")) {
      const link = element("a", "timeline-title-link", title);
      link.href = entry.link;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      heading.append(link);
    } else heading.textContent = title;
    let attendance = entry.attendanceLabel?.trim();
    if (!attendance && Number.isInteger(entry.checkedIn) && entry.checkedIn >= 0) {
      const count = entry.checkedIn;
      attendance = count === 0 ? "No recorded check-ins" : count.toLocaleString("en-IN") + (count === 1 ? " check-in" : " check-ins");
    }
    copy.append(tag, heading, element("p", "timeline-attendance", attendance || "Attendance unconfirmed"));
    card.append(when, copy);

    if (entry.image) {
      const poster = element("img", "timeline-poster");
      poster.alt = entry.imageAlt || title + " event poster";
      poster.loading = "lazy";
      poster.decoding = "async";
      poster.src = entry.image;
      card.append(poster);
    }
    return card;
  }

  function upcomingTeaserCard(entry) {
    const item = entry || {};
    const revealed = Boolean(item.revealed && item.title);
    const card = element("article", "upcoming-teaser " + (revealed ? "is-revealed" : "is-locked"));

    if (revealed) {
      if (item.image) {
        const media = element("div", "upcoming-teaser-media");
        const img = document.createElement("img");
        img.alt = item.imageAlt || item.title;
        img.loading = "lazy";
        img.decoding = "async";
        img.src = item.image;
        media.append(img);
        card.append(media);
      }
      const body = element("div", "upcoming-teaser-revealed-body");
      const metaParts = [];
      if (item.type) metaParts.push(item.type);
      const whenText = item.dateLabel || (item.date ? formatDate(item.date) : "");
      if (whenText) metaParts.push(whenText);
      if (item.time) metaParts.push(item.time);
      if (metaParts.length) body.append(element("p", "upcoming-teaser-meta", metaParts.join(" · ")));
      body.append(element("h4", "upcoming-teaser-title", item.title));
      if (item.venue) body.append(element("p", "upcoming-teaser-venue", item.venue));
      if (/^https?:\/\//i.test(item.link || "")) {
        const cta = element("a", "pill light upcoming-teaser-cta", item.ctaLabel || "Register");
        cta.href = item.link;
        cta.target = "_blank";
        cta.rel = "noopener noreferrer";
        body.append(cta);
      }
      card.append(body);
      return card;
    }

    const backdrop = element("div", "upcoming-teaser-backdrop");
    backdrop.setAttribute("aria-hidden", "true");
    if (item.image) {
      const blurImg = document.createElement("img");
      blurImg.alt = "";
      blurImg.loading = "lazy";
      blurImg.decoding = "async";
      blurImg.src = item.image;
      backdrop.append(blurImg);
    }
    const veil = element("div", "upcoming-teaser-veil");
    veil.innerHTML =
      '<span class="teaser-ghost-pill"></span>' +
      '<span class="teaser-ghost-line is-wide"></span>' +
      '<span class="teaser-ghost-line is-mid"></span>' +
      '<span class="teaser-ghost-line is-short"></span>';
    backdrop.append(veil);

    const glass = element("div", "upcoming-teaser-glass");
    const badge = element("span", "upcoming-teaser-badge");
    const lockWrap = element("span", "upcoming-teaser-lock");
    lockWrap.setAttribute("aria-hidden", "true");
    lockWrap.innerHTML = icon("lock");
    badge.append(lockWrap, element("span", "upcoming-teaser-badge-text", item.badge || "Reveal Soon"));

    const release = element("p", "upcoming-teaser-release", item.releaseLabel || "Coming January 2027");
    glass.append(badge, release);
    card.append(backdrop, glass);
    return card;
  }

  function renderGrid(key, cards) {
    const container = document.querySelector('[data-cards="' + key + '"]');
    if (!container) return;
    if (cards.length) container.replaceChildren(...cards);
    else container.replaceChildren(element("p", "directory-empty", "Chapter updates will appear here."));
  }

  renderGrid("leads", (content.leads || []).map(leadCard));
  renderGrid("builders", (content.builders || []).map(builderCard));
  renderGrid("projects", (content.projects || []).map(projectCard));
  const events = [...(content.events || [])].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999"));
  renderGrid("events", events.map(eventCard));
  const upcomingEvents = Array.isArray(content.upcomingEvents) && content.upcomingEvents.length
    ? content.upcomingEvents
    : [{}, {}];
  renderGrid("upcoming", upcomingEvents.map(upcomingTeaserCard));
  const campusPhotos = (content.campusPhotos || []).filter(photo => photo.image);
  const eventPhotos = events.flatMap(event => (event.photos || []).filter(photo => photo?.image).slice(0, 3).map(photo => ({
    ...photo, credit: photo.credit || event.title || event.type, caption: photo.caption || event.title || "Campus photo"
  })));
  const imageKey = path => new URL(path, document.baseURI).href;
  const usedImages = new Set(events.filter(event => event.image).map(event => imageKey(event.image)));
  const campusCards = [];
  for (const photo of [...campusPhotos, ...eventPhotos]) {
    const key = imageKey(photo.image);
    if (usedImages.has(key)) continue;
    usedImages.add(key);
    campusCards.push(framedCard("photo", photo, photo.credit || "Brainware University", photo.caption || "Campus photo", "gallery-card").card);
  }
  if (!campusCards.length) {
    for (const event of events) campusCards.push(framedCard("photo", {}, "Photo coming soon", event.title || event.type || "Campus event", "gallery-card").card);
  }
  renderGrid("gallery", campusCards);

  const gallery = document.querySelector('[data-cards="gallery"]');
  const controls = document.getElementById("gallery-controls");
  const prev = document.getElementById("gallery-prev");
  const next = document.getElementById("gallery-next");
  const motion = document.getElementById("gallery-motion");
  if (gallery && controls && prev && next && motion) {
    const cards = [...gallery.querySelectorAll(".gallery-card")];
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const section = gallery.closest("section");
    let enabled = !reducedMotion.matches;
    let visible = !window.IntersectionObserver;
    let hovered = false;
    let pointer = null;
    let holdTimer = 0;
    let animation = 0;
    let previousTime = 0;
    let position = 0;
    let origin = 0;
    let period = 0;
    let stride = 0;
    let lastWidth = 0;
    let grabX = 0;
    let grabOrigin = 0;

    gallery.id ||= "gallery-photos";
    gallery.setAttribute("role", "group");
    gallery.setAttribute("aria-roledescription", "carousel");
    for (const button of [prev, next, motion]) button.setAttribute("aria-controls", gallery.id);

    function canonicalOffset(value) {
      return origin + ((value - origin) % period + period) % period;
    }

    function stop() {
      cancelAnimationFrame(animation);
      animation = 0;
      previousTime = 0;
    }

    function tick(time) {
      if (previousTime) {
        // Keep subpixel progress even when a browser rounds scrollLeft to whole pixels.
        position = canonicalOffset(position + Math.min(time - previousTime, 64) * 0.032);
        gallery.scrollLeft = position;
      }
      previousTime = time;
      animation = requestAnimationFrame(tick);
    }

    function syncMotion() {
      const focused = section?.contains(document.activeElement) && document.activeElement !== motion;
      if (!period || !enabled || !visible || document.hidden || hovered || focused || pointer !== null || holdTimer) {
        stop();
      } else if (!animation) {
        position = canonicalOffset(gallery.scrollLeft);
        animation = requestAnimationFrame(tick);
      }
    }

    function updateToggle() {
      const label = enabled ? "Pause photo reel" : "Play photo reel";
      motion.setAttribute("aria-label", label);
      motion.setAttribute("aria-pressed", String(enabled));
      motion.title = label;
      motion.querySelector("use")?.setAttribute("href", enabled ? "#icon-pause" : "#icon-play");
      syncMotion();
    }

    function cloneCard(card) {
      const clone = card.cloneNode(true);
      clone.dataset.reelClone = "";
      clone.inert = true;
      clone.setAttribute("aria-hidden", "true");
      const photo = clone.querySelector("img");
      photo?.addEventListener("error", () => {
        const frame = clone.querySelector(".photo-frame");
        frame.classList.add("is-placeholder");
        frame.innerHTML = icon("photo");
      }, { once: true });
      return clone;
    }

    function layout() {
      controls.hidden = cards.length < 2;
      if (cards.length < 2 || !gallery.clientWidth) return;
      const width = gallery.clientWidth;
      const step = cards[1].getBoundingClientRect().left - cards[0].getBoundingClientRect().left;
      if (step <= 0 || (lastWidth === width && Math.abs(stride - step) < 0.1)) return;
      const phase = period ? (canonicalOffset(gallery.scrollLeft) - origin) / period : 0;
      stop();
      gallery.querySelectorAll("[data-reel-clone]").forEach(clone => clone.remove());
      // One viewport of inert copies on each edge allows native swiping in both directions.
      const buffer = Math.ceil(width / step) + 1;
      const before = document.createDocumentFragment();
      const after = document.createDocumentFragment();
      for (let i = 0; i < buffer; i++) {
        const index = ((i - buffer) % cards.length + cards.length) % cards.length;
        before.append(cloneCard(cards[index]));
        after.append(cloneCard(cards[i % cards.length]));
      }
      gallery.prepend(before);
      gallery.append(after);
      lastWidth = width;
      stride = step;
      period = cards.length * stride;
      origin = buffer * stride;
      gallery.scrollLeft = origin + phase * period;
      gallery.classList.add("is-looping");
      gallery.tabIndex = 0;
      syncMotion();
    }

    function hold() {
      stop();
      clearTimeout(holdTimer);
      holdTimer = window.setTimeout(() => {
        holdTimer = 0;
        if (period && pointer === null) gallery.scrollLeft = canonicalOffset(gallery.scrollLeft);
        syncMotion();
      }, 450);
    }

    function goTo(offset) {
      if (!period) return;
      hold();
      gallery.scrollTo({ left: offset, behavior: reducedMotion.matches ? "instant" : "smooth" });
    }

    function step(direction) {
      if (!period) return;
      const index = Math.round((canonicalOffset(gallery.scrollLeft) - origin) / stride);
      gallery.scrollLeft = canonicalOffset(gallery.scrollLeft);
      goTo(origin + (index + direction) * stride);
    }

    prev.addEventListener("click", () => step(-1));
    next.addEventListener("click", () => step(1));
    motion.addEventListener("click", () => {
      enabled = !enabled;
      updateToggle();
    });
    reducedMotion.addEventListener("change", () => {
      enabled = !reducedMotion.matches;
      updateToggle();
    });
    gallery.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key) || !period) return;
      event.preventDefault();
      if (event.key === "Home" || event.key === "End") goTo(origin + (event.key === "End" ? period - stride : 0));
      else step(event.key === "ArrowLeft" ? -1 : 1);
    });
    gallery.addEventListener("pointerenter", event => {
      if (event.pointerType === "mouse") { hovered = true; syncMotion(); }
    });
    gallery.addEventListener("pointerleave", () => { hovered = false; syncMotion(); });
    gallery.addEventListener("pointerdown", event => {
      if (!period || !event.isPrimary || event.button !== 0) return;
      pointer = event.pointerId;
      hold();
      if (event.pointerType === "mouse") {
        grabX = event.clientX;
        grabOrigin = gallery.scrollLeft;
        gallery.classList.add("is-dragging");
        gallery.setPointerCapture(pointer);
      }
    });
    gallery.addEventListener("pointermove", event => {
      if (event.pointerId === pointer && event.pointerType === "mouse") gallery.scrollLeft = grabOrigin + grabX - event.clientX;
    });
    function release(event) {
      if (event.pointerId !== pointer) return;
      pointer = null;
      gallery.classList.remove("is-dragging");
      hold();
    }
    gallery.addEventListener("pointerup", release);
    gallery.addEventListener("pointercancel", release);
    gallery.addEventListener("lostpointercapture", release);
    gallery.addEventListener("dragstart", event => event.preventDefault());
    gallery.addEventListener("wheel", event => { if (event.deltaX || event.shiftKey) hold(); }, { passive: true });
    gallery.addEventListener("scroll", () => { if (holdTimer) hold(); }, { passive: true });
    section?.addEventListener("focusin", syncMotion);
    section?.addEventListener("focusout", () => queueMicrotask(syncMotion));
    document.addEventListener("visibilitychange", syncMotion);
    if (window.IntersectionObserver) new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncMotion();
    }).observe(gallery);
    if (window.ResizeObserver) new ResizeObserver(layout).observe(gallery);
    else window.addEventListener("resize", layout);
    updateToggle();
    layout();
  }

  const team = document.getElementById("team");
  const tabs = [...document.querySelectorAll("[data-people]")];
  if (!team || !tabs.length) return;

  const tablist = tabs[0].parentElement;
  tablist.setAttribute("role", "tablist");
  if (!tablist.hasAttribute("aria-label")) tablist.setAttribute("aria-label", "People in the collective");

  function selectPeople(key) {
    for (const tab of tabs) {
      const panel = document.querySelector('[data-cards="' + tab.dataset.people + '"]');
      const active = key === tab.dataset.people;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      if (panel) panel.hidden = !active;
    }
  }

  function setNavigation(key) {
    const current = key === "leads" || key === "builders" ? "team" : key;
    for (const nav of document.querySelectorAll("[data-nav-tab]")) {
      const keys = nav.dataset.navTab.split(/\s+/);
      const active = keys.includes(current) || keys.includes(key);
      nav.classList.toggle("is-active", active);
      if (active) nav.setAttribute("aria-current", "location");
      else nav.removeAttribute("aria-current");
    }
  }

  function showPeople(key, scroll) {
    selectPeople(key);
    setNavigation(key);
    if (location.hash !== "#" + key) history.pushState(null, "", "#" + key);
    if (scroll) team.scrollIntoView({ block: "start" });
  }

  function hashKey(hash) {
    try { return decodeURIComponent(hash.slice(1)); }
    catch { return hash.slice(1); }
  }

  function showBuilder(record) {
    selectPeople("builders");
    setNavigation("builders");
    record.card.focus({ preventScroll: true });
    record.card.scrollIntoView({ block: "center" });
  }

  for (const tab of tabs) {
    const key = tab.dataset.people;
    const panel = document.querySelector('[data-cards="' + key + '"]');
    if (!panel) continue;
    tab.id ||= "people-tab-" + key;
    panel.id ||= "people-panel-" + key;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
    tab.addEventListener("click", event => {
      event.preventDefault();
      showPeople(key, false);
    });
    tab.addEventListener("keydown", event => {
      const index = tabs.indexOf(tab);
      const targets = { ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      const next = tabs[targets[event.key]];
      showPeople(next.dataset.people, false);
      next.focus({ preventScroll: true });
    });
  }

  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href="#leads"],a[href="#builders"],a.project-builder-link');
    if (!link || link.target === "_blank") return;
    event.preventDefault();
    const key = hashKey(link.hash);
    const record = builderTargets.get(key);
    if (record) {
      if (location.hash !== link.hash) history.pushState(null, "", link.hash);
      showBuilder(record);
    } else showPeople(key, true);
  });

  function syncHash() {
    const key = hashKey(location.hash);
    if (builderTargets.has(key)) {
      showBuilder(builderTargets.get(key));
      return;
    }
    if (key === "leads" || key === "builders") {
      selectPeople(key);
      team.scrollIntoView({ block: "start" });
    } else if (key === "team") selectPeople("leads");
    setNavigation(key || "home");
  }

  selectPeople("leads");
  window.addEventListener("hashchange", syncHash);
  syncHash();
})();
