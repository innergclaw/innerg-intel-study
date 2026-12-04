(() => {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches) return;
  try {
    if (sessionStorage.getItem("innerg_intel_splash_seen")) return;
    sessionStorage.setItem("innerg_intel_splash_seen", "1");
  } catch {
    // If storage is unavailable, the intro remains dismissible on this visit.
  }

  const splash = document.createElement("div");
  splash.className = "site-splash";
  splash.setAttribute("aria-hidden", "true");
  const seal = new Image(200, 200);
  seal.alt = "";
  seal.src = "assets/innerg-emblem.webp";
  seal.className = "site-splash-seal";
  seal.decoding = "async";
  splash.append(seal);

  let dismissed = false;
  const expiry = window.setTimeout(dismiss, 1900);
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    window.clearTimeout(expiry);
    document.removeEventListener("keydown", dismiss);
    document.documentElement.classList.remove("splash-on");
    splash.classList.add("is-out");
    window.setTimeout(() => splash.remove(), 450);
  }
  seal.addEventListener("error", dismiss, {once:true});
  splash.addEventListener("pointerdown", dismiss, {once:true});
  document.addEventListener("keydown", dismiss, {once:true});
  document.body.prepend(splash);
  document.documentElement.classList.add("splash-on");
})();
