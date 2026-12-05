(() => {
  const side = document.getElementById("site-nav");
  const openBtn = document.getElementById("menu-open");
  const closeBtn = document.getElementById("menu-close");
  const scrim = document.getElementById("scrim");
  const content = document.getElementById("content");
  const toTop = document.getElementById("to-top");
  const topbar = document.querySelector(".topbar");
  const narrow = window.matchMedia("(max-width: 959.98px)");
  if (!side || !openBtn) return;

  function setOpen(open, restoreFocus) {
    side.classList.toggle("is-open", open);
    scrim.hidden = !open;
    openBtn.setAttribute("aria-expanded", String(open));
    content.inert = open;
    if (topbar) topbar.inert = open;
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) closeBtn.focus();
    else if (restoreFocus) openBtn.focus();
  }
  const isOpen = () => side.classList.contains("is-open");

  openBtn.addEventListener("click", () => setOpen(true));
  closeBtn.addEventListener("click", () => setOpen(false, true));
  scrim.addEventListener("click", () => setOpen(false, true));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isOpen()) setOpen(false, true);
  });
  // Links inside the drawer close it so the reader lands on the section.
  side.addEventListener("click", (e) => {
    if (isOpen() && e.target.closest("a")) setOpen(false);
  });
  narrow.addEventListener("change", () => { if (!narrow.matches && isOpen()) setOpen(false); });

  // Opening a section from the menu also opens its details panel.
  function openTarget() {
    const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && el.tagName === "DETAILS") el.open = true;
  }
  window.addEventListener("hashchange", openTarget);
  openTarget();

  // Current section marker, driven by what is on screen.
  const links = [...side.querySelectorAll("a[data-spy]")];
  const targets = new Map();
  for (const a of links) {
    const el = document.getElementById(a.dataset.spy);
    if (el) targets.set(el, a);
  }
  if ("IntersectionObserver" in window && targets.size) {
    const seen = new Set();
    const mark = () => {
      const order = [...targets.keys()];
      const current = order.filter((el) => seen.has(el)).pop() || order[0];
      for (const [el, a] of targets) {
        if (el === current) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      }
    };
    const spy = new IntersectionObserver((entries) => {
      for (const en of entries) en.isIntersecting ? seen.add(en.target) : seen.delete(en.target);
      mark();
    }, { rootMargin: "-20% 0px -55% 0px" });
    for (const el of targets.keys()) spy.observe(el);
    // At the very bottom the last section (sign-up) is the current one.
    window.addEventListener("scroll", () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        const last = [...targets.entries()].pop();
        for (const [el, a] of targets) el === last[0] ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
      }
    }, { passive: true });
  }

  // Back to top appears once the hero has scrolled away.
  const hero = document.getElementById("top");
  if (toTop && hero && "IntersectionObserver" in window) {
    new IntersectionObserver(([en]) => { toTop.hidden = en.isIntersecting; }).observe(hero);
  }
  if (toTop) toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    document.getElementById("main")?.focus({ preventScroll: true });
  });
})();
