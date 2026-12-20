/* InnerG key slider ~ scene drawing and timing.
   Shared by the page (index.html) and the MP4 renderer, so both show the same thing.
   Everything is drawn as SVG in a 1000 x 200 box. */
(function (root) {
  const N = 17, PITCH = 29, PW = 25, PX0 = 285, PIN_TOP = 86;
  const BOW_R = 34, KEY_Y = 82, KEY_X0 = 90, TRAVEL = 656;
  const IDLE = ' SWIPE TO ENTER  ';
  const OPEN = 'INNERGINTEL.STUDY';
  const CUTS = [5, 11, 3, 9, 12, 4, 8];

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = {
    inOut: t => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2),
    out: t => 1 - ((1 - t) ** 3),
    in: t => t * t * t,
    back: t => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * ((t - 1) ** 3) + c1 * ((t - 1) ** 2); }
  };
  const f = n => Math.round(n * 10) / 10;

  function tooth(lx) {
    const s = (lx - 48) / 17;
    const k = Math.floor(s);
    if (k < 0 || k >= CUTS.length) return 0;
    const u = s - k;
    return CUTS[k] * Math.min(1, (1 - Math.abs(2 * u - 1)) * 1.7);
  }

  // lowest point of the key above absolute x, or null when the key is not over x
  function keyBottom(x, bx, sq) {
    const lx = x - bx;
    if (Math.abs(lx) <= BOW_R) return KEY_Y + Math.sqrt(BOW_R * BOW_R - lx * lx) * sq;
    if (lx > BOW_R && lx <= 46) return KEY_Y + 15 * sq;
    if (lx > 46 && lx <= 172) return KEY_Y + 7 + tooth(lx);
    if (lx > 172 && lx <= 180) return KEY_Y + 7 - (lx - 172);
    return null;
  }

  function defs() {
    return `<defs>
<linearGradient id="ik-pill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4c51"/><stop offset=".45" stop-color="#2c2d31"/><stop offset="1" stop-color="#1c1d20"/></linearGradient>
<linearGradient id="ik-rim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>
<linearGradient id="ik-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".7"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0d0e10" stop-opacity=".95"/></linearGradient>
<linearGradient id="ik-pin" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f8b81"/><stop offset=".2" stop-color="#e4e1d8"/><stop offset=".44" stop-color="#fff"/><stop offset=".62" stop-color="#f1eee6"/><stop offset=".86" stop-color="#c2beb3"/><stop offset="1" stop-color="#85817a"/></linearGradient>
<linearGradient id="ik-pinY" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a8700"/><stop offset=".2" stop-color="#e6e200"/><stop offset=".44" stop-color="#fffda8"/><stop offset=".62" stop-color="#fdf904"/><stop offset=".86" stop-color="#d3cf00"/><stop offset="1" stop-color="#858200"/></linearGradient>
<linearGradient id="ik-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".25" stop-color="#f0cf6a"/><stop offset=".55" stop-color="#c99a35"/><stop offset=".8" stop-color="#8f6a1f"/><stop offset="1" stop-color="#d9b35a"/></linearGradient>
<radialGradient id="ik-bow" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#fff6c8"/><stop offset=".35" stop-color="#efcb62"/><stop offset=".75" stop-color="#be8d2b"/><stop offset="1" stop-color="#7a5716"/></radialGradient>
<linearGradient id="ik-lock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b0"/><stop offset=".2" stop-color="#f3d06d"/><stop offset=".5" stop-color="#d1a243"/><stop offset=".78" stop-color="#946d22"/><stop offset="1" stop-color="#ddb85c"/></linearGradient>
<linearGradient id="ik-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0d27a"/><stop offset=".5" stop-color="#ad8330"/><stop offset="1" stop-color="#6f4f14"/></linearGradient>
<radialGradient id="ik-ledR" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#ffd0cb"/><stop offset=".35" stop-color="#ff3b30"/><stop offset="1" stop-color="#8f0f08"/></radialGradient>
<radialGradient id="ik-ledG" cx=".38" cy=".32" r=".7"><stop offset="0" stop-color="#e2ffd9"/><stop offset=".35" stop-color="#3ee06c"/><stop offset="1" stop-color="#0d6b2a"/></radialGradient>
<pattern id="ik-brush" width="240" height="5" patternUnits="userSpaceOnUse"><rect width="240" height="1" fill="#fff" opacity=".035"/><rect y="2" width="120" height="1" fill="#fff" opacity=".05"/><rect x="140" y="3" width="100" height="1" fill="#000" opacity=".25"/></pattern>
<filter id="ik-blur" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="ik-blur2" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
<clipPath id="ik-track"><rect x="34" y="46" width="932" height="108" rx="54"/></clipPath>
<clipPath id="ik-body"><rect x="790" y="54" width="160" height="76" rx="14"/></clipPath>
</defs>`;
  }

  function pin(i, top, ch, yellow) {
    const x = PX0 + i * PITCH, cx = x + PW / 2;
    let s = `<rect x="${x}" y="${f(top)}" width="${PW}" height="96" rx="9" fill="url(#ik-pin${yellow ? 'Y' : ''})"/>`;
    s += `<rect x="${x + 3}" y="${f(top + 2)}" width="${PW - 6}" height="3" rx="1.5" fill="#fff" opacity="${yellow ? .55 : .7}"/>`;
    if (ch && ch !== ' ') {
      const t = ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch;
      s += `<text x="${cx}" y="${f(top + 30)}" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="21" fill="#18181a">${t}</text>`;
    }
    return s;
  }

  function key(bx, sq) {
    const d = (1 - sq);
    let teeth = 'M48,7';
    for (let k = 0; k < CUTS.length; k++) {
      const x0 = 48 + k * 17;
      teeth += ` L${x0 + 2},7 L${x0 + 8.5},${7 + CUTS[k]} L${x0 + 15},7`;
    }
    teeth += ' L168,7 Z';
    return `<g transform="translate(${f(bx)},${KEY_Y})">
<g transform="translate(4,7)" opacity=".45" filter="url(#ik-blur2)"><path d="M44,-11 L166,-11 L180,-2 L172,7 L44,7 Z" fill="#000"/><circle r="${BOW_R}" fill="#000" transform="scale(1,${f(sq * 100) / 100})"/></g>
<path d="${teeth}" fill="url(#ik-brass)"/>
<path d="M44,-11 L166,-11 L180,-2 L172,7 L44,7 Z" fill="url(#ik-brass)"/>
<path d="M50,-3 L164,-3" stroke="#7a5716" stroke-width="2.2" opacity=".55"/>
<path d="M50,-9 L162,-9" stroke="#fff8d6" stroke-width="1.4" opacity=".7"/>
<g transform="scale(1,${f(sq * 1000) / 1000})">
<rect x="28" y="-15" width="18" height="30" rx="4" fill="url(#ik-brass)"/>
<circle r="${BOW_R}" fill="url(#ik-bow)"/>
<circle r="${BOW_R - 4}" fill="none" stroke="#7a5716" stroke-width="1.5" opacity=".5"/>
<circle cx="-14" r="9" fill="#141517"/>
<circle cx="-14" r="9" fill="none" stroke="#6b4c12" stroke-width="2"/>
<text x="10" y="11" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="30" fill="#fff4c4" opacity=".6">G</text>
<text x="9" y="10" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="30" fill="#7c5915">G</text>
<circle r="${BOW_R}" fill="#3a2a08" opacity="${f(d * 0.55 * 100) / 100}"/>
</g></g>`;
  }

  function lock(led, turn) {
    let knurl = '';
    for (let x = 914; x < 952; x += 4) knurl += `<rect x="${x}" y="54" width="2" height="76" fill="#5e4310" opacity=".55"/>`;
    const sheen = 820 + turn * 70;
    const halo = led < 0.5 ? '#ff3b30' : '#3ee06c';
    return `<g>
<rect x="788" y="60" width="164" height="80" rx="16" fill="#000" opacity=".5" filter="url(#ik-blur2)"/>
<rect x="790" y="54" width="160" height="76" rx="14" fill="url(#ik-lock)"/>
<g clip-path="url(#ik-body)">${knurl}<rect x="${f(sheen)}" y="54" width="18" height="76" fill="#fff" opacity=".18"/></g>
<rect x="786" y="49" width="30" height="86" rx="9" fill="url(#ik-face)"/>
<rect x="786" y="49" width="30" height="86" rx="9" fill="none" stroke="#fff3c0" stroke-opacity=".35"/>
<rect x="786" y="75" width="16" height="12" rx="3" fill="#111214"/>
<circle cx="866" cy="92" r="24" fill="${halo}" opacity="${f((0.28 + led * 0.1) * 100) / 100}" filter="url(#ik-blur2)"/>
<circle cx="866" cy="92" r="13" fill="#1a1a1c"/>
<circle cx="866" cy="92" r="8.5" fill="url(#ik-ledR)"/>
<circle cx="866" cy="92" r="8.5" fill="url(#ik-ledG)" opacity="${f(led * 100) / 100}"/>
<circle cx="863" cy="89" r="2.4" fill="#fff" opacity=".8"/>
</g>`;
  }

  // st: { key 0..1, turn 0..1, flips [N] 0..1, from, to, led 0..1, glow 0..1, finger 0..1 }
  function body(st) {
    const k = clamp(st.key || 0), turn = clamp(st.turn || 0);
    const bx = KEY_X0 + k * TRAVEL;
    const sq = 1 - 0.82 * turn;
    const from = st.from || IDLE, to = st.to || OPEN;
    const g = clamp(st.glow || 0);
    let s = '';
    s += `<rect x="18" y="38" width="964" height="140" rx="70" fill="#000" opacity=".35" filter="url(#ik-blur)"/>`;
    if (g > 0) s += `<rect x="16" y="28" width="968" height="144" rx="72" fill="none" stroke="#fdf904" stroke-width="10" opacity="${f(g * 55) / 100}" filter="url(#ik-blur)"/>`;
    s += `<rect x="16" y="28" width="968" height="144" rx="72" fill="url(#ik-pill)"/>`;
    s += `<rect x="16.5" y="28.5" width="967" height="143" rx="71.5" fill="none" stroke="url(#ik-rim)"/>`;
    if (g > 0) s += `<rect x="17" y="29" width="966" height="142" rx="71" fill="none" stroke="#fdf904" stroke-width="2" opacity="${f(g * 90) / 100}"/>`;
    s += `<rect x="34" y="46" width="932" height="108" rx="54" fill="#17181b"/>`;
    s += `<rect x="34" y="46" width="932" height="108" rx="54" fill="url(#ik-brush)"/>`;
    s += `<g clip-path="url(#ik-track)">`;
    for (let i = 0; i < N; i++) {
      const cx = PX0 + i * PITCH + PW / 2;
      let kb = null;
      if (turn < 0.3) for (const dx of [-9, 0, 9]) {
        const b = keyBottom(cx + dx, bx, sq);
        if (b !== null) kb = kb === null ? b : Math.max(kb, b);
      }
      const p = clamp(st.flips ? st.flips[i] || 0 : 0);
      const drop = p < 0.5 ? ease.in(p * 2) * 66 : (1 - ease.back((p - 0.5) * 2)) * 66;
      let top = PIN_TOP + drop;
      if (kb !== null) top = Math.max(top, kb + 2);
      const txt = p < 0.5 ? from : to;
      s += pin(i, top, txt[i], txt === OPEN);
    }
    s += `</g>`;
    s += `<rect x="34" y="46" width="932" height="108" rx="54" fill="url(#ik-shade)" pointer-events="none"/>`;
    s += key(bx, sq);
    s += lock(clamp(st.led || 0), turn);
    if (st.finger > 0) s += `<circle cx="${f(bx + 4)}" cy="${KEY_Y + 4}" r="30" fill="#fff" opacity="${f(st.finger * 30) / 100}" stroke="#fff" stroke-opacity="${f(st.finger * 70) / 100}" stroke-width="2"/>`;
    return s;
  }

  // seconds since the key reached the end; k0 is where it was let go
  function unlockAt(u, k0) {
    const flips = [];
    for (let i = 0; i < N; i++) flips.push(clamp((u - 0.62 - i * 0.04) / 0.42));
    return {
      key: lerp(k0 == null ? 1 : k0, 1, ease.out(clamp(u / 0.12))),
      turn: ease.inOut(clamp((u - 0.14) / 0.36)),
      led: clamp((u - 0.44) / 0.1),
      flips, from: IDLE, to: OPEN,
      glow: ease.out(clamp((u - 1.3) / 0.5)),
      done: u >= 1.8
    };
  }

  // seconds since "lock it again"
  function lockAt(u) {
    const flips = [];
    for (let i = 0; i < N; i++) flips.push(clamp((u - (N - 1 - i) * 0.03) / 0.36));
    return {
      key: 1 - ease.inOut(clamp((u - 1.15) / 0.6)),
      turn: 1 - ease.inOut(clamp((u - 0.8) / 0.3)),
      led: 1 - clamp((u - 0.85) / 0.1),
      flips, from: OPEN, to: IDLE,
      glow: 1 - clamp(u / 0.3),
      done: u >= 1.8
    };
  }

  root.InnerGKey = { defs, body, unlockAt, lockAt, ease, clamp, lerp, N, IDLE, OPEN, TRAVEL, KEY_X0, BOW_R };
})(typeof window !== 'undefined' ? window : globalThis);
