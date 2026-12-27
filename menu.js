// Draws both records. The one on the opening screen scrolls away with the sign, untouched.
// The one in the menu plays five dishes, then becomes the face as the back cover slides over it.
// "q" is where we are in that chain (0 to 4 are dishes, 5 is the face). The shards of one picture
// always become the shards of the next, so there is nothing to interrupt.
(() => {
  const stage = $("stage"), menu = $("menu"), back = $("back"), deck = $("deck"), sleeve = stage.querySelector(".sleeve");
  const disc = $("disc"), hero = canvas.getContext("2d"), plays = disc.getContext("2d"), g = deck.getContext("2d");
  let c = plays, drawn = "";
  const rows = Object.fromEntries(["a", "b"].map((s) => [s, [...document.querySelectorAll(`[data-list="${s}"] li`)].map((li) => ({ li, button: li.firstElementChild, name: li.querySelector(".name"), note: li.querySelector(".note"), h: 0, was: "" }))]));
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  let W = 0, H = 0, home, small = false, top = 0, end = 0;
  let side = "a", now = -1, frame = 0, before = 0, moved = 0, timer = 0, spread = -1;
  // Two springs: y follows the page, q follows the picture
  const y = { at: 0, v: 0 }, q = { at: 0, v: 0 };
  const spring = (s, to, pull, dt) => { for (let i = 0; i < 2; i++) { s.v += ((to - s.at) * pull * pull - 2 * pull * s.v) * dt / 2; s.at += s.v * dt / 2; } };

  // ---- pictures
  const rand = (i) => { const r = Math.sin(i * 91.7) * 43758.5453; return r - Math.floor(r); };
  function shape(list, scale) {
    return list.map(([fill, z, p], i) => {
      let x = 0, yy = 0;
      for (let k = 0; k < p.length; k += 2) { x += p[k]; yy += p[k + 1]; }
      x /= p.length / 2; yy /= p.length / 2;
      const out = Math.atan2(yy + 0.45, x) + (rand(i) - 0.5) * 1.2, far = 0.12 + rand(i + 0.5) * 0.6, n = parseInt(fill.slice(1), 16);
      return { fill, rgb: [n >> 16, (n >> 8) & 255, n & 255], z, x: x * scale, y: yy * scale, p: p.map((v, k) => (v - (k % 2 ? yy : x)) * scale), dx: Math.cos(out) * far, dy: Math.sin(out) * far, spin: (rand(i + 0.3) - 0.5) * 5 };
    });
  }
  let shapes = {}, pairs = {};
  const get = (s, i) => {
    const key = i < 0 || i > 4 ? `face-${s}` : rows[s][i].button.dataset.dish;
    return { key, list: (shapes[key] ||= key.startsWith("face") ? shape(MURAL[s], 1) : shape(DISHES[key], small ? 1.2 : 1.4)) };
  };
  // Match every shard with a nearby one in the next picture. Leftovers shrink into a neighbor.
  function pair(A, B) {
    const key = `${A.key}>${B.key}`;
    if (pairs[key]) return pairs[key];
    const flip = A.list.length < B.list.length, [many, few] = flip ? [B.list, A.list] : [A.list, B.list];
    const used = new Set();
    return (pairs[key] = many.map((_, n) => (n * 7919) % many.length).map((n, i) => {
      const m = many[n]; let best = null, cost = 1e9;
      for (const f of few) {
        if (used.size < few.length && used.has(f)) continue;
        const d = (f.x - m.x) ** 2 + (f.y - m.y) ** 2 + ((f.rgb[0] - m.rgb[0]) ** 2 + (f.rgb[1] - m.rgb[1]) ** 2 + (f.rgb[2] - m.rgb[2]) ** 2) / 1.3e6;
        if (d < cost) { cost = d; best = f; }
      }
      const spare = used.size >= few.length; used.add(best);
      const other = spare ? { x: best.x, y: best.y, rgb: m.rgb, p: [0, 0] } : best;
      const [a, b] = flip ? [other, m] : [m, other], na = a.p.length / 2, nb = b.p.length / 2, size = Math.max(na, nb);
      // Start both outlines at the corner facing the same way
      let turnBy = 0, near = -9;
      for (let k = 0; k < nb; k++) { const dot = (a.p[0] * b.p[k * 2] + a.p[1] * b.p[k * 2 + 1]) / (Math.hypot(b.p[k * 2], b.p[k * 2 + 1]) || 1); if (dot > near) { near = dot; turnBy = k; } }
      const pa = [], pb = [];
      for (let k = 0; k < size; k++) { const i1 = Math.floor((k * na) / size) * 2, i2 = ((Math.floor((k * nb) / size) + turnBy) % nb) * 2; pa.push(a.p[i1], a.p[i1 + 1]); pb.push(b.p[i2], b.p[i2 + 1]); }
      return { a, b, pa, pb, wait: rand(i) * 0.3, swing: 0.25 + rand(i + 0.5) * 0.45, spin: (rand(i + 0.7) - 0.5) * 1.5 };
    }));
  }
  // Work out every change while the page is idle, so the first scroll through does not hitch
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 60));
  let todo = [];
  function prepare() {
    const waiting = todo.length; todo = [];
    for (const s of [side, side === "a" ? "b" : "a"]) for (let i = 0; i < 5; i++) todo.push([s, i, s, i + 1]);
    for (let i = 0; i < 5; i++) todo.push(["a", i, "b", i]);
    if (!waiting) idle(next);
  }
  function next() {
    const [s1, i1, s2, i2] = todo.shift(); pair(get(s1, i1), get(s2, i2));
    if (todo.length) idle(next);
  }
  function poly(p, x, yy, cos, sin, fill) {
    c.beginPath();
    for (let k = 0; k < p.length; k += 2) c.lineTo(x + p[k] * cos - p[k + 1] * sin, yy + p[k] * sin + p[k + 1] * cos);
    c.closePath(); c.fillStyle = c.strokeStyle = fill; c.fill(); c.stroke();
  }
  function whole(list, R, near) {
    for (const t of list) { const d = (t.z + 0.2) * 0.012 * near; poly(t.p, (t.x + look.x * d) * R, (t.y + look.y * d) * R, R, 0, t.fill); }
  }
  const buffer = [];
  function between(A, B, t, R) {
    if (t < 0.002) return whole(A.list, R, A.key.startsWith("face") ? 1 : 0);
    if (t > 0.998) return whole(B.list, R, B.key.startsWith("face") ? 1 : 0);
    for (const s of pair(A, B)) {
      const k = ease((t - s.wait) / 0.7), air = Math.sin(k * PI), turnBy = air * s.swing, grow = 1 + air * 0.22;
      const x = mix(s.a.x, s.b.x, k) * grow, yy = mix(s.a.y, s.b.y, k) * grow, C = Math.cos(turnBy), S = Math.sin(turnBy);
      const size = R * (1 - air * 0.16), a = air * s.spin;
      buffer.length = s.pa.length;
      for (let i = 0; i < buffer.length; i++) buffer[i] = mix(s.pa[i], s.pb[i], k);
      const [r1, g1, b1] = s.a.rgb, [r2, g2, b2] = s.b.rgb;
      poly(buffer, (x * C - yy * S) * R, (x * S + yy * C) * R, Math.cos(a) * size, Math.sin(a) * size, `rgb(${mix(r1, r2, k) | 0},${mix(g1, g2, k) | 0},${mix(b1, b2, k) | 0})`);
    }
  }
  // The opening flip: both faces ride the record and break apart on the way round
  function faces(R) {
    const burst = calm ? 0 : Math.sin(angle) ** 2;
    if (burst < 0.0004) return whole(get(side, -1).list, R, 1);
    c.save(); c.rotate(angle);
    ["a", "b"].forEach((s, n) => {
      c.save(); if (n) c.rotate(PI);
      if (burst < 0.02) { c.beginPath(); c.rect(-R * 2, -R * 2, R * 4, R * 2); c.clip(); }
      const near = Math.cos(angle) * (n ? -1 : 1), k = R * (1 - burst * 0.25);
      for (const t of get(s, -1).list) {
        const d = (t.z + 0.2) * 0.012 * near, a = t.spin * burst;
        poly(t.p, (t.x + t.dx * burst + look.x * d) * R, (t.y + t.dy * burst + look.y * d) * R, Math.cos(a) * k, Math.sin(a) * k, t.fill);
      }
      c.restore();
    });
    c.restore();
  }

  function rimText(text, start, R) {
    c.font = `700 ${R * 0.034}px "Familjen Grotesk", sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    const r = R * 0.957, widths = [...text].map((ch) => c.measureText(ch).width + R * 0.0045);
    let a = start - widths.reduce((s, v) => s + v, 0) / r / 2;
    [...text].forEach((ch, i) => { a += widths[i] / r / 2; c.save(); c.rotate(a); c.fillText(ch, 0, -r); c.restore(); a += widths[i] / r / 2; });
  }

  // ---- layout
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight; top = menu.offsetTop; end = back.offsetTop - H;
    const was = small; small = matchMedia("(max-width: 46rem) and (min-height: 34rem), (max-aspect-ratio: 1/1)").matches;
    if (was !== small || !home) { shapes = {}; pairs = {}; prepare(); }
    canvas.width = w * dpr; canvas.height = h * dpr; hero.setTransform(dpr, 0, 0, dpr, 0, 0);
    disc.width = W * dpr; disc.height = H * dpr; plays.setTransform(dpr, 0, 0, dpr, 0, 0); drawn = "";
    deck.width = W; deck.height = H; spread = -1;
    measure();
    if (small) {
      // The list gets the room it needs, and the record takes the rest
      const parts = [...stage.querySelector(".sleeve").children].map((e) => e.offsetHeight).filter(Boolean), fold = clamp(1 - (parts.reduce((s, v) => s + v, 0) + 38) / H, 0.28, 0.43);
      stage.style.setProperty("--fold", `${fold * 100}%`);
      const R = Math.min(W * 0.6, H * (fold - 0.155)); home = { R, x: W * 0.44, y: H * (fold - 0.025) - R * 0.9 };
    }
    else home = { R: Math.min(H * 0.56, W * 0.285), x: W * 0.15, y: H * 0.52 };
    go();
  }
  function measure() {
    // Both sides are measured together, so the menu keeps one layout when the record turns
    const all = [...rows.a, ...rows.b], lists = [...stage.querySelectorAll(".tracks")];
    lists.forEach((e) => { e.style.display = "block"; });
    for (const r of all) r.h = r.note.offsetHeight;
    lists.forEach((e) => { e.style.display = ""; });
    stage.style.setProperty("--note-h", `${Math.max(...all.map((r) => r.h))}px`);
  }

  // Where the picture wants to be: it rests on each track and moves in between
  const step = (v) => { const i = Math.floor(v); return i + ease((v - i - 0.22) / 0.56); };
  const tracks = () => ((scrollY - top) / (end - top)) * 5 - 0.5;
  function goal() {
    let to;
    if (scrollY < top) to = 0;
    else if (scrollY > end) to = 4 + ease((scrollY - end) / H / 0.55);
    else to = step(clamp(tracks(), 0, 4));
    // Never stop halfway through a change
    return calm || performance.now() - moved > 170 ? Math.round(to) : to;
  }

  function list() {
    const at = clamp(q.at, 0, 4); let drop = 0;
    for (const r of rows[side]) {
      const on = clamp(1 - Math.abs(at - rows[side].indexOf(r)));
      const is = `${on.toFixed(4)} ${drop.toFixed(2)}`;
      if (is !== r.was) {
        r.was = is; r.li.style.translate = `0 ${drop.toFixed(2)}px`;
        r.name.style.setProperty("--on", on.toFixed(4)); r.note.style.setProperty("--on", on.toFixed(4));
      }
      drop += on * r.h;
    }
    const i = Math.round(at);
    if (i === now) return;
    now = i;
    for (const [s, all] of Object.entries(rows)) all.forEach((r, k) => { const on = s === side && k === i; r.li.classList.toggle("playing", on); on ? r.button.setAttribute("aria-current", "true") : r.button.removeAttribute("aria-current"); });
  }

  function platter(R) {
    c.fillStyle = color.vinyl; c.beginPath(); c.arc(0, 0, R, 0, PI * 2); c.fill();
    c.strokeStyle = color.groove; c.lineWidth = 1;
    for (let r = 0.2; r < 0.925; r += 0.019) { c.beginPath(); c.arc(0, 0, R * r, 0, PI * 2); c.stroke(); }
  }
  function opening() {
    const key = [angle, look.x, look.y].join();
    if (scrollY >= top || key === drawn) return;
    drawn = key; c = hero;
    c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h);
    platter(radius);
    // On phones the rim runs off both edges, so the lettering is left out
    if (w >= 736) {
      c.save(); c.rotate(angle);
      c.fillStyle = color.a; rimText("LAST NAME: HUNGRY", -0.7, radius); rimText("FIRST NAME: ALWAYS", 0.7, radius);
      c.fillStyle = color.paper; rimText("ONE MORE SONG", PI - 0.7, radius); rimText("ONE MORE ROUND", PI + 0.7, radius);
      c.restore();
    }
    c.lineWidth = 1; c.lineJoin = "round"; faces(radius);
    c.restore(); c = plays;
  }

  function paint() {
    opening();
    const p = clamp(y.at / top), o = clamp((y.at - end) / H), over = (1 - Math.cos(angle)) / 2;
    // The other side's color spreads out from the record as it turns
    if (over !== spread) {
      spread = over; g.fillStyle = color.a; g.fillRect(0, 0, W, H);
      if (over > 0.0005) { g.fillStyle = color.b; g.beginPath(); g.arc(home.x, home.y, Math.hypot(W, H) * 1.15 * over, 0, PI * 2); g.fill(); }
    }
    sleeve.style.opacity = 1 - ease(o * 2.5);
    list();

    c.clearRect(0, 0, W, H);
    if (o >= 1) return;
    const out = ease(o / 0.6), R = mix(home.R, radius, out);
    const x = mix(home.x, W / 2, out), yy = mix(home.y, H * (small ? 0.5 : 0.56), out);
    const live = over > 0.5 ? color.b : color.a, arm = ease((p - 0.72) / 0.28) * (1 - ease(o * 3));

    c.save(); c.translate(x, yy);
    platter(R);
    const spin = calm ? 0 : (y.at / H) * 1.9, reach = R * (0.93 - clamp(q.at, 0, 4) * 0.052);
    // The ring that is playing, drawn round as the needle lands
    if (arm > 0.01) { c.save(); c.rotate(spin + angle); c.strokeStyle = live; c.lineWidth = R * 0.018; c.beginPath(); c.arc(0, 0, reach, 0.25, 0.25 + (PI * 2 - 0.5) * arm); c.stroke(); c.restore(); }

    c.lineWidth = 1; c.lineJoin = "round";
    const i = clamp(Math.floor(q.at), 0, 4);
    if (q.at < 4.5 && over > 0.0005 && over < 0.9995) { const k = clamp(Math.round(q.at), 0, 4); between(get("a", k), get("b", k), over, R); }
    else between(get(side, i), get(side, i + 1), clamp(q.at - i), R);
    c.restore();

    if (arm > 0.001) {
      const away = 1 - arm, px = small ? W - 26 + away * W * 0.6 : home.x + home.R * 0.98, py = small ? home.y + home.R * 0.18 : home.y - home.R * 0.98 - away * H * 0.8;
      const aim = small ? 0.62 : -0.3, nx = home.x + Math.cos(aim) * reach + (small ? away * W * 0.6 : 0), ny = home.y + Math.sin(aim) * reach - (small ? 0 : away * H * 0.8), r = home.R;
      c.lineCap = "round"; c.strokeStyle = color.paper; c.lineWidth = r * 0.03;
      c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke();
      c.save(); c.translate(nx, ny); c.rotate(Math.atan2(ny - py, nx - px));
      c.fillStyle = color.paper; c.beginPath(); c.moveTo(-r * 0.1, -r * 0.045); c.lineTo(r * 0.03, -r * 0.035); c.lineTo(r * 0.03, r * 0.035); c.lineTo(-r * 0.1, r * 0.045); c.fill(); c.restore();
      c.fillStyle = over > 0.5 ? color.paper : color.vinyl; c.beginPath(); c.arc(px, py, r * 0.065, 0, PI * 2); c.fill();
    }
  }

  function loop(time) {
    const dt = clamp((time - before) / 1000 || 0.016, 0.001, 0.034); before = time;
    const to = goal();
    if (calm) { y.at = scrollY < top / 2 ? 0 : clamp(scrollY, top, end); if (scrollY > end + H - 1) y.at = scrollY; q.at = clamp(to, 0, 4); }
    else { spring(y, scrollY, 16, dt); spring(q, to, 11, dt); }
    const busy = !calm && (Math.abs(scrollY - y.at) > 0.3 || Math.abs(to - q.at) > 0.001 || Math.abs(q.v) > 0.004);
    if (!busy && !calm) { y.at = scrollY; q.at = to; y.v = q.v = 0; }
    paint();
    frame = busy ? requestAnimationFrame(loop) : 0;
  }
  const go = () => { if (!frame) { before = performance.now(); frame = requestAnimationFrame(loop); } };

  addEventListener("scroll", () => { moved = performance.now(); clearTimeout(timer); timer = setTimeout(go, 190); go(); }, { passive: true });
  for (const all of Object.values(rows)) all.forEach((r, i) => r.button.addEventListener("click", () => scrollTo({ top: top + ((end - top) * (i + 0.5)) / 5, behavior: calm ? "auto" : "smooth" })));
  $("turn").addEventListener("click", () => { flip.classList.add("used"); turn(); });
  document.addEventListener("turning", ({ detail }) => {
    if (detail.side !== side) { side = detail.side; $("sideName").textContent = side.toUpperCase(); now = -1; }
    go();
  });

  side = document.body.dataset.side; $("sideName").textContent = side.toUpperCase();
  y.at = scrollY;
  const watch = new ResizeObserver(size); [stage, wall].forEach((e) => watch.observe(e));
  document.fonts?.ready.then(size); // the list wraps differently once the real font is in
  document.fonts?.ready.then(size);
  size(); q.at = Math.round(goal());
})();