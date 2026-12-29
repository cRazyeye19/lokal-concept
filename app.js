// Turns the record. Loads after mural.js and before menu.js and back.js, which use names declared here.
// Each of those files lists what it uses at the top. The checks in site-kit.config.mjs also read wall and radius.
const $ = (id) => document.getElementById(id);
const [wall, world, canvas, flip, letterA, sideA, sideB] = ["wall", "world", "art", "flip", "letterA", "sideA", "sideB"].map($);
const token = (n) => getComputedStyle(document.documentElement).getPropertyValue(`--${n}`).trim();
const color = { vinyl: token("vinyl"), groove: token("groove"), a: token("side-a"), b: token("side-b"), paper: token("paper") };
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let calm = reduce.matches;
const params = new URLSearchParams(location.search);
const PI = Math.PI;

// Angle 0 is Side A, half a turn is Side B. It can keep turning either way.
let angle = 0, speed = 0, target = 0, held = null, raf = 0, last = 0;
let w = 0, h = 0, radius = 0;
const look = { x: 0, y: 0, tx: 0, ty: 0 };

function size() {
  const box = wall.getBoundingClientRect();
  w = box.width; h = box.height;
  radius = w < 736 ? Math.min(h * 0.68, w * 0.92) : Math.min(h * 0.965, w * 0.46);
  // Stop short of the words on both sides, so they are never covered and the record keeps one size
  for (const e of document.querySelectorAll(".copy .line, .copy .aside")) {
    const x = Math.max(e.offsetLeft - w / 2, 0, w / 2 - e.offsetLeft - e.offsetWidth), y = h - e.offsetTop - e.offsetHeight;
    radius = Math.min(radius, Math.max(60, Math.hypot(x, Math.max(y, 0)) - 12));
  }
 draw();
}

function draw() {
  world.style.transform = letterA.style.transform = `rotate(${angle}rad)`;

  const side = Math.cos(angle) >= -1e-9 ? "a" : "b";
  if (document.body.dataset.side !== side) {
    document.body.dataset.side = side;
    document.querySelector('meta[name="theme-color"]').content = color[side];
    flip.setAttribute("aria-label", side === "a" ? "Flip to Side B, night" : "Flip to Side A, day");
  }
  document.dispatchEvent(new CustomEvent("turning", { detail: { angle, side } }));
  sideA.inert = side === "b"; sideB.inert = side === "a";
}

function tick(now) {
  const dt = Math.min((now - last) / 1000 || 0.016, 0.032); last = now;
  if (!held) {
    speed += ((target - angle) * 34 - speed * 8.2) * dt;
    angle += speed * dt;
  }
  look.x += (look.tx - look.x) * Math.min(1, dt * 7);
  look.y += (look.ty - look.y) * Math.min(1, dt * 7);
  const still = !held && Math.abs(target - angle) < 0.0004 && Math.abs(speed) < 0.002 && Math.abs(look.tx - look.x) + Math.abs(look.ty - look.y) < 0.004;
  if (still) { angle = target; speed = 0; }
  draw();
  raf = still ? 0 : requestAnimationFrame(tick);
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

function turn(direction = 1) {
  target = Math.round(target / PI) * PI + PI * direction;
  if (calm) { angle = target; draw(); } else wake();
}
flip.addEventListener("click", () => { flip.classList.add("used"); turn(); });

// The setting can change while the page is open. Finish any turn at once instead of playing it out.
reduce.addEventListener("change", () => {
  calm = reduce.matches;
  if (!calm || held) return;
  cancelAnimationFrame(raf); raf = 0;
  angle = target; speed = look.x = look.y = look.tx = look.ty = 0;
  draw();
});

// Grab the record and spin it by hand
const at = (e) => { const b = wall.getBoundingClientRect(); return Math.atan2(e.clientY - b.bottom, e.clientX - b.left - b.width / 2); };
wall.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  held = { a: at(e), t: e.timeStamp, from: angle };
  speed = 0; wall.setPointerCapture(e.pointerId); wake();
});
wall.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse" && !calm) { look.tx = (e.clientX / innerWidth - 0.5) * 2; look.ty = (e.clientY / innerHeight - 0.5) * 2; wake(); }
  if (!held) return;
  const a = at(e); let d = a - held.a;
  if (d > PI) d -= PI * 2; if (d < -PI) d += PI * 2;
  const dt = Math.max(e.timeStamp - held.t, 1) / 1000;
  angle += d; speed = speed * 0.6 + (d / dt) * 0.4;
  held.a = a; held.t = e.timeStamp;
});
const drop = () => {
  if (!held) return;
  // A short pull is enough to carry it over to the other side
  const moved = angle - held.from + speed * 0.12, start = Math.round(held.from / PI);
  const halves = Math.abs(moved) < 0.45 ? 0 : Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved) / PI));
  target = (start + halves) * PI;
  speed = Math.max(-9, Math.min(9, speed));
  held = null; wake();
};
wall.addEventListener("pointerup", drop);
wall.addEventListener("pointercancel", drop);

new ResizeObserver(size).observe(wall);
document.fonts?.ready.then(size);

// ?side=b opens on Side B. ?turn=60 freezes partway, for checking the flip.
if (params.has("turn")) { angle = target = (Number(params.get("turn")) * PI) / 180; size(); }
else {
  target = params.get("side") === "b" ? PI : 0;
  angle = calm ? target : target - PI * 0.8;
  size(); if (!calm) wake();
}
