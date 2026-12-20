(() => {
  const STORE = "innerg_entry_unlocked";
  const root = document.documentElement;
  const gate = document.getElementById("entry-gate");
  const svg = document.getElementById("lock");
  const status = document.getElementById("entry-status");
  const shell = document.querySelector(".shell");
  const skip = document.querySelector(".skip");
  const K = window.InnerGKey;
  if (!gate || !svg || !status || !K) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const relocks = [...document.querySelectorAll(".entry-relock")];

  function storedOpen() {
    try { return sessionStorage.getItem(STORE) === "1"; } catch { return false; }
  }
  function persist(open) {
    try {
      if (open) sessionStorage.setItem(STORE, "1");
      else sessionStorage.removeItem(STORE);
    } catch {}
  }

  svg.innerHTML = K.defs() + '<g id="dyn"></g>';
  const dyn = svg.querySelector("#dyn");

  let mode = "idle", key = 0, t0 = 0, k0 = 0, touched = false, drag = null, raf = 0, last = "";
  let lockedUi = !storedOpen();

  const idleState = () => ({ key, flips: [], from: K.IDLE, to: K.OPEN });
  function draw(s) {
    const html = K.body(s);
    if (html !== last) { dyn.innerHTML = html; last = html; }
    svg.setAttribute("aria-valuenow", Math.round(key * 100));
    svg.setAttribute("aria-valuetext", mode === "open" ? "Unlocked" : Math.round(key * 100) + " percent");
  }
  const animating = () => mode === "return" || mode === "unlocking" || mode === "locking" || (mode === "idle" && !touched && !reduce && lockedUi);

  function loop(now) {
    raf = 0;
    let s;
    if (mode === "return") {
      const u = (now - t0) / 1000;
      key = K.lerp(k0, 0, K.ease.out(K.clamp(u / 0.35)));
      if (u >= 0.35) { mode = "idle"; key = 0; }
      s = idleState();
    } else if (mode === "unlocking") {
      s = K.unlockAt(reduce ? 9 : (now - t0) / 1000, k0);
      key = s.key;
      if (s.done) { mode = "open"; opened(); }
    } else if (mode === "open") {
      s = K.unlockAt(9, 1);
    } else if (mode === "locking") {
      s = K.lockAt(reduce ? 9 : (now - t0) / 1000);
      key = s.key;
      if (s.done) { mode = "idle"; key = 0; locked(); }
    } else if (mode === "idle" && !touched && !reduce && lockedUi) {
      const c = (now % 3600) / 1000;
      key = c > 2.6 ? Math.sin((c - 2.6) * Math.PI) * 0.035 : 0;
      s = idleState();
    } else {
      s = idleState();
    }
    draw(s);
    if (animating()) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  function setPageLocked(on) {
    lockedUi = on;
    root.classList.toggle("entry-locked", on);
    root.classList.toggle("entry-open", !on);
    if (shell) shell.inert = on;
    if (skip) skip.inert = on;
    const topBtn = document.getElementById("to-top");
    if (topBtn) topBtn.inert = on;
    if (on) {
      gate.hidden = false;
      gate.classList.remove("is-out");
      gate.setAttribute("aria-hidden", "false");
    }
  }

  function startUnlock() {
    mode = "unlocking"; k0 = key; t0 = performance.now();
    svg.classList.remove("grab");
    status.textContent = "Unlocking";
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) {}
    kick();
  }

  function revealSite() {
    persist(true);
    setPageLocked(false);
    gate.classList.add("is-out");
    const hide = () => {
      gate.hidden = true;
      gate.classList.remove("is-out");
      gate.setAttribute("aria-hidden", "true");
    };
    if (reduce) hide();
    else window.setTimeout(hide, 450);
    const main = document.getElementById("main");
    if (main) main.focus({ preventScroll: true });
  }

  function opened() {
    status.textContent = "Open";
    gate.classList.add("is-open");
    revealSite();
  }

  function locked() {
    status.textContent = "Locked";
    gate.classList.remove("is-open");
    svg.focus({ preventScroll: true });
  }

  function showGate() {
    persist(false);
    window.scrollTo(0, 0);
    setPageLocked(true);
    gate.classList.remove("is-open");
    if (mode === "open") {
      mode = "locking";
      t0 = performance.now();
      status.textContent = "Locking";
      kick();
    } else {
      mode = "idle";
      key = 0;
      touched = false;
      status.textContent = "Locked";
      draw(idleState());
      kick();
      svg.focus({ preventScroll: true });
    }
  }

  function clientPoint(e) {
    if (e.touches && e.touches[0]) return e.touches[0];
    if (e.changedTouches && e.changedTouches[0]) return e.changedTouches[0];
    return e;
  }
  function toX(e) {
    const pt = clientPoint(e);
    const p = svg.createSVGPoint();
    p.x = pt.clientX; p.y = pt.clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return 0;
    return p.matrixTransform(ctm.inverse()).x;
  }

  function onDown(e) {
    if (mode !== "idle" && mode !== "return") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    touched = true; mode = "drag";
    drag = { x: toX(e), k: key, id: e.pointerId };
    if (e.pointerId != null) {
      try { svg.setPointerCapture(e.pointerId); } catch (err) {}
    }
    svg.classList.add("grab");
    e.preventDefault();
    draw(idleState());
  }
  function onMove(e) {
    if (mode !== "drag") return;
    if (drag && drag.id != null && e.pointerId != null && e.pointerId !== drag.id) return;
    key = K.clamp(drag.k + (toX(e) - drag.x) / K.TRAVEL);
    if (key >= 0.985) { startUnlock(); return; }
    draw(idleState());
    e.preventDefault();
  }
  function release() {
    if (mode !== "drag") return;
    svg.classList.remove("grab");
    drag = null;
    if (key >= 0.82) { startUnlock(); return; }
    mode = "return"; k0 = key; t0 = performance.now(); kick();
  }

  if (window.PointerEvent) {
    svg.addEventListener("pointerdown", onDown);
    svg.addEventListener("pointermove", onMove);
    svg.addEventListener("pointerup", release);
    svg.addEventListener("pointercancel", release);
    svg.addEventListener("lostpointercapture", release);
  } else {
    svg.addEventListener("touchstart", onDown, { passive: false });
    svg.addEventListener("touchmove", onMove, { passive: false });
    svg.addEventListener("touchend", release);
    svg.addEventListener("touchcancel", release);
    svg.addEventListener("mousedown", onDown);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", release);
  }
  svg.addEventListener("touchmove", e => { if (mode === "drag" || lockedUi) e.preventDefault(); }, { passive: false });

  svg.addEventListener("keydown", e => {
    if (mode === "open" || mode === "unlocking" || mode === "locking") return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      touched = true; mode = "idle"; key = K.clamp(key + 0.1);
      if (key >= 0.985) startUnlock(); else draw(idleState());
      e.preventDefault();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      touched = true; mode = "idle"; key = K.clamp(key - 0.1);
      draw(idleState()); e.preventDefault();
    } else if (e.key === "Enter" || e.key === " " || e.key === "End") {
      touched = true; startUnlock(); e.preventDefault();
    }
  });

  document.addEventListener("touchmove", e => {
    if (lockedUi) e.preventDefault();
  }, { passive: false });

  for (const btn of relocks) {
    btn.addEventListener("click", () => {
      const side = document.getElementById("site-nav");
      const closeBtn = document.getElementById("menu-close");
      if (side && side.classList.contains("is-open") && closeBtn) closeBtn.click();
      showGate();
    });
  }

  if (storedOpen()) {
    mode = "open";
    key = 1;
    status.textContent = "Open";
    gate.classList.add("is-open");
    setPageLocked(false);
    gate.hidden = true;
    gate.setAttribute("aria-hidden", "true");
    draw(K.unlockAt(9, 1));
  } else {
    setPageLocked(true);
    gate.hidden = false;
    gate.setAttribute("aria-hidden", "false");
    draw(idleState());
    kick();
    svg.focus({ preventScroll: true });
  }
})();
