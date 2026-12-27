// Makes the mural. Two heads are sculpted with distance fields, lit, then cut into
// straight-edged shards wherever the picture changes most. Run: node art/build-art.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { dishes } from "./dishes.mjs";

let W = 560, H = 440;              // sample grid
let SHARDS = 620;

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

// ---- distance field helpers
const len = (x, y, z) => Math.hypot(x, y, z);
const ell = (p, c, r) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const k0 = len(x / r[0], y / r[1], z / r[2]);
  const k1 = len(x / r[0] ** 2, y / r[1] ** 2, z / r[2] ** 2);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
const sph = (p, c, r) => len(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
const cap = (p, a, b, r, r2 = r) => {
  const pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const h = Math.max(0, Math.min(1, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)));
  return len(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - (r + (r2 - r) * h);
};
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

const SKIN = 1, HAIR = 2, WHITE = 3, DARK = 4, LIPS = 5, MUG = 6, SHIRT = 7, GLASS = 8, METAL = 9, TEETH = 10;
const MAT = { WHITE, DARK, MUG, METAL, COFFEE: 12, CRUST: 13, CHEESE: 14, GREEN: 15, AMBER: 16, ICE: 17, MEAT: 18, SUNSET: 19, CITRUS: 20, FAT: 21, ENAMEL: 22, RICE: 23 };

function skin(p, open) {
  const m = [Math.abs(p[0]), p[1], p[2]];
  let d = ell(p, [0, 0.36, -0.1], [0.76, 0.86, 0.9]);
  d = smin(d, ell(p, [0, -0.3, 0.14], [0.56, 0.74, 0.62]), 0.25);
  d = smin(d, sph(p, [0, open ? -1.0 : -0.9, 0.44], 0.19), 0.25);
  d = smin(d, sph(m, [0.4, -0.14, 0.48], 0.2), 0.2);
  d = smin(d, cap(m, [0.08, 0.23, 0.77], [0.44, 0.24, 0.6], 0.09), 0.14);
  d = smax(d, -sph(m, [0.29, 0.03, 0.93], 0.19), 0.12);
  d = smin(d, cap(p, [0, 0.15, 0.8], [0, -0.2, 1.02], 0.06, 0.09), 0.09);
  d = smin(d, sph(p, [0, -0.23, 1.02], 0.115), 0.05);
  d = smin(d, sph(m, [0.11, -0.27, 0.91], 0.08), 0.05);
  d = smin(d, ell(m, [0.77, 0.0, -0.05], [0.09, 0.22, 0.15]), 0.06);
  d = smin(d, cap(p, [0, -0.7, -0.15], [0, -2, -0.35], 0.36), 0.2);
  return d;
}

const curls = [];
for (let i = 0; i < 90; i++) {
  const y = 1 - (i / 89) * 1.35, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
  const c = [Math.cos(a) * r * 1.0, 0.45 + y * 0.92, -0.25 + Math.sin(a) * r * 0.9];
  if (!(c[2] > 0.25 && c[1] < 0.85)) curls.push([c, 0.27 + 0.09 * Math.sin(i * 1.7)]);
}

// Side A: hidden behind a big mug, eyes wide open
function morning(p) {
  const m = [Math.abs(p[0]), p[1], p[2]];
  const out = [[skin(p), SKIN]];
  let hair = 9; for (const [c, r] of curls) hair = Math.min(hair, sph(p, c, r));
  out.push([hair, HAIR]);
  const eye = sph(m, [0.29, 0.03, 0.66], 0.175);
  const gaze = len(m[0] - 0.29 , p[1] - 0.06, 0);
  out.push([eye, gaze < 0.085 ? DARK : WHITE]);
  out.push([Math.max(sph(m, [0.29, 0.04, 0.66], 0.198), -(p[1] - 0.115 + 0.1 * Math.abs(m[0] - 0.29))), SKIN]);
  out.push([cap(m, [0.13, 0.36, 0.86], [0.47, 0.42, 0.62], 0.05, 0.03), HAIR]);
  // Mid-sip: the mug leans toward the face, so we see its side and never the coffee
  const tip = -0.35, my = p[1] + 0.86, mz = p[2] - 1.2;
  const q = [p[0] - 0.02, my * Math.cos(tip) + mz * Math.sin(tip), -my * Math.sin(tip) + mz * Math.cos(tip)];
  const rr = Math.hypot(q[0], q[2]);
  const cup = Math.max(rr - 0.35 - q[1] * 0.05, Math.abs(q[1]) - 0.38);
  out.push([Math.max(cup, -Math.max(rr - 0.3, 0.2 - q[1])), Math.abs(q[1] + 0.02) < 0.07 ? MAT.SUNSET : WHITE]);
  out.push([Math.hypot(Math.hypot(q[0] - 0.42, q[1] + 0.02) - 0.17, q[2]) - 0.06, WHITE]);
  for (let i = 0; i < 4; i++) {
    const y = -0.71 - i * 0.135, z = 1.2 - (y + 0.86) * 0.365;
    out.push([cap(p, [-0.44, y - 0.03, z + 0.02], [-0.1, y, z + 0.39], 0.075, 0.062), SKIN]);
  }
  out.push([cap(p, [-0.47, -0.95, 1.1], [-0.8, -1.9, 0.8], 0.17, 0.2), SKIN]);
  out.push([ell(p, [0, -1.75, -0.35], [1.35, 0.62, 0.6]), SHIRT]);
  return out;
}

// Side B: shades on, singing into a microphone
function night(p) {
  const m = [Math.abs(p[0]), p[1], p[2]];
  let s = skin(p, true);
  const mouth = ell(p, [0, -0.63, 0.82], [0.2, 0.2, 0.3]);
  s = smax(s, -mouth, 0.03);
  const out = [[s, SKIN], [Math.max(ell(p, [0, -0.63, 0.72], [0.24, 0.25, 0.1]), 0), DARK]];
  const ring = Math.hypot(Math.hypot(p[0] / 1.05, p[1] + 0.63) - 0.215, p[2] - 0.8 + Math.abs(p[0]) * 0.35) - 0.055;
  out.push([ring, LIPS]);
  out.push([ell(p, [0, -0.5, 0.8], [0.15, 0.05, 0.06]), TEETH]);
  // Swept-up hair
  let hair = ell(p, [0, 0.62, -0.28], [0.84, 0.72, 0.86]);
  for (let i = 0; i < 7; i++) {
    const x = -0.62 + i * 0.2;
    hair = smin(hair, cap(p, [x, 0.86, 0.42], [x * 1.15 + 0.42, 1.32 + 0.1 * Math.sin(i * 2), 0.35 - i * 0.03], 0.17, 0.1), 0.06);
  }
  out.push([hair, HAIR]);
  const g = [m[0] - 0.33, p[1] - 0.05 - (m[0] - 0.33) * 0.12, p[2] - 0.86 + m[0] * 0.28];
  const box = [Math.abs(g[0]) - 0.21, Math.abs(g[1]) - 0.13, Math.abs(g[2]) - 0.02];
  out.push([len(Math.max(box[0], 0), Math.max(box[1], 0), Math.max(box[2], 0)) + Math.min(Math.max(...box), 0) - 0.06, GLASS]);
  out.push([cap(m, [0, 0.12, 0.98], [0.15, 0.12, 0.92], 0.03), GLASS]);
  out.push([cap(m, [0.55, 0.12, 0.7], [0.8, 0.08, 0.0], 0.035), GLASS]);
  out.push([sph(m, [0.8, -0.32, 0.0], 0.07), METAL]);
  out.push([sph(p, [0.2, -0.88, 1.3], 0.23), METAL]);
  out.push([cap(p, [0.26, -1.02, 1.32], [0.62, -1.9, 1.35], 0.12, 0.09), DARK]);
  for (let i = 0; i < 3; i++) out.push([cap(p, [0.16 + i * 0.05, -1.13 - i * 0.14, 1.36], [0.5 + i * 0.05, -1.03 - i * 0.14, 1.5], 0.085), SKIN]);
  out.push([ell(p, [0, -1.85, -0.35], [1.45, 0.66, 0.6]), SHIRT]);
  return out;
}

// scale: head units to record radius. base: head height that sits on the record's center line.
function render(scene, yaw, pitch, roll, SCALE, BASE, SHIFT = 0, CENTERED = false) {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  const turn = ([x, y, z]) => {
    [x, y] = [x * cz + y * sz, -x * sz + y * cz];
    [y, z] = [y * cx + z * sx, -y * sx + z * cx];
    return [x * cy - z * sy, y, x * sy + z * cy];
  };
  const map = (p) => { let best = [9, 0]; for (const s of scene(turn(p))) if (s[0] < best[0]) best = s; return best; };
  const L = [-0.56, 0.55, 0.62];
  const px = new Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const rx = ((i + 0.5) / W - 0.5) * (W / H), ry = 1 - (j + 0.5) / H;
    const x = rx / SCALE + SHIFT, y = (CENTERED ? ry - 0.5 : ry) / SCALE + BASE;
    let z = 2.6, hit = 0;
    for (let k = 0; k < 90 && z > -2; k++) { const [d, m] = map([x, y, z]); if (d < 0.004) { hit = m; break; } z -= d * 0.8; }
    if (!hit) { px[j * W + i] = [0, 0, 0, -2]; continue; }
    const e = 0.006, d0 = map([x, y, z])[0];
    let n = [map([x + e, y, z])[0] - d0, map([x, y + e, z])[0] - d0, map([x, y, z + e])[0] - d0];
    const l = len(...n) || 1; n = n.map((v) => v / l);
    let light = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
    if (light > 0) for (let t = 0.07, k = 0; k < 24 && t < 2; k++) {
      const d = map([x + L[0] * t, y + L[1] * t, z + L[2] * t])[0];
      if (d < 0.004) { light *= 0.25; break; } t += Math.max(d, 0.03);
    }
    const rim = Math.max(0, n[0] * 0.85 + 0.1) * (1 - Math.max(0, n[2])) * 0.9;
    px[j * W + i] = [Math.min(1, 0.06 + light * 0.98), hit, rim, z];
  }
  return px;
}

// ---- cut into shards
const KEY = Array.from({ length: 24 }, (_, m) => [Math.sin(m * 12.9) * 0.55, Math.sin(m * 78.2 + 1) * 0.55, m ? 0.35 : -0.6]);
function shatter(px) {
  const area = (P) => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  const feat = (i) => { const p = px[i], k = KEY[p[1]]; return [p[0] * 1.15, k[0], k[1], k[2], p[2] * 0.6]; };
  const F = px.map((_, i) => feat(i));
  const err = (ids) => {
    const s = [0, 0, 0, 0, 0]; let q = 0;
    for (const i of ids) for (let c = 0; c < 5; c++) { const v = F[i][c]; s[c] += v; q += v * v; }
    return ids.length ? q - s.reduce((a, v) => a + v * v, 0) / ids.length : 0;
  };
  const cell = (poly, ids) => ({ poly, ids, e: err(ids) });
  const cells = [cell([[0, 0], [W, 0], [W, H], [0, H]], px.map((_, i) => i))];
  const clip = (P, a, b, c, s) => {
    const out = [];
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length], dp = s * (a * p[0] + b * p[1] - c), dq = s * (a * q[0] + b * q[1] - c);
      if (dp >= 0) out.push(p);
      if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
    });
    return out;
  };
  while (cells.length < SHARDS) {
    let k = 0; for (let i = 1; i < cells.length; i++) if (cells[i].e > cells[k].e) k = i;
    const c = cells[k]; if (c.e < 0.5) break;
    const step = Math.max(1, Math.floor(c.ids.length / 1400)), sample = c.ids.filter((_, i) => i % step === 0);
    let best = null;
    for (let t = 0; t < 110; t++) {
      const i = sample[(rnd() * sample.length) | 0], a = rnd() * Math.PI, nx = Math.cos(a), ny = Math.sin(a);
      const d = nx * ((i % W) + 0.5) + ny * (((i / W) | 0) + 0.5), A = [], B = [];
      for (const s of sample) (nx * ((s % W) + 0.5) + ny * (((s / W) | 0) + 0.5) >= d ? A : B).push(s);
      if (A.length < 3 || B.length < 3) continue;
      const e = err(A) + err(B);
      if (!best || e < best.e) best = { e, nx, ny, d };
    }
    if (!best) { c.e = 0; continue; }
    const { nx, ny, d } = best, A = [], B = [];
    for (const s of c.ids) (nx * ((s % W) + 0.5) + ny * (((s / W) | 0) + 0.5) >= d ? A : B).push(s);
    const pa = clip(c.poly, nx, ny, d, 1), pb = clip(c.poly, nx, ny, d, -1);
    if (pa.length < 3 || pb.length < 3 || area(pa) < 14 || area(pb) < 14) { c.e *= 0.5; continue; }
    cells.splice(k, 1, cell(pa, A), cell(pb, B));
  }
  return cells;
}

// ---- paint: brightness stays true, hue is free to go wild
const warm = [["#1c0f2b"], ["#4a1259", "#6b1440"], ["#a3154f", "#b3202c"], ["#e0312a", "#e2336b"], ["#ff6a1f", "#fb5a3c"], ["#ff9d1c", "#ffa94d"], ["#ffcb3a", "#ffc58f"], ["#fff0c9"]];
const cool = [["#101a3a"], ["#1b2f7d", "#12435a"], ["#1656a8", "#0b6b70"], ["#0f8f8c", "#2f78d0"], ["#1fb3a0", "#58a8ea"], ["#6fd0b0"], ["#b5e6c5"], ["#f1f7dc"]];
const ramps = {
  [HAIR]: [["#160d22", "#1a1440"], ["#2a1150", "#1d2f7a"], ["#5a1a78", "#1656a8"], ["#8f2390", "#12817f"], ["#c42e80", "#1fa394"], ["#ef5a6a", "#4cc3a5"], ["#ffa04a"], ["#ffd36b"]],
  [WHITE]: [["#7fb8c4"], ["#a9d6cf"], ["#d9ecd6"], ["#fff6de"], ["#fff6de"], ["#ffffff"], ["#ffffff"], ["#ffffff"]],
  [DARK]: [["#120a1c"], ["#120a1c"], ["#1c1230"], ["#24183f"], ["#2f2152"], ["#3c2c66"], ["#54408a"], ["#8a78c0"]],
  [LIPS]: [["#5c0f33"], ["#8a1238"], ["#b5153d"], ["#d91f3f"], ["#f03a4a"], ["#ff6660"], ["#ff9a86"], ["#ffc9b0"]],
  [MUG]: [["#0d4a52"], ["#0f6a6c"], ["#148a86"], ["#22a89c"], ["#5cc9b4"], ["#a4e2c8"], ["#e4f5d9"], ["#fffbe6"]],
  [SHIRT]: [["#1a1030"], ["#1d2f7a", "#3a1560"], ["#1c4fb0", "#5a1a78"], ["#2f78d0", "#e0312a"], ["#ff7a1f", "#58a8ea"], ["#ffb52e"], ["#ffd76a"], ["#fff0c9"]],
  [GLASS]: [["#0c0814"], ["#120c20"], ["#1a1230"], ["#231a45"], ["#1f5fae"], ["#34a7c4"], ["#a8e6dc"], ["#ffffff"]],
  [METAL]: [["#20202e"], ["#3f4560"], ["#66708c"], ["#939cb0"], ["#bfc6cc"], ["#dfe2dc"], ["#f6f3e6"], ["#ffffff"]],
  [MAT.COFFEE]: [["#1d0b0a"], ["#34120e"], ["#521d12"], ["#752c15"], ["#9c4219"], ["#c05f22"], ["#dc8436"], ["#f0a95a"]],
  [MAT.CRUST]: [["#3a1026"], ["#7a1c22"], ["#b03a1c"], ["#d9601b"], ["#f08a22"], ["#ffac36"], ["#ffc862"], ["#ffe3a0"]],
  [MAT.CHEESE]: [["#7a2a1a"], ["#c0561a"], ["#ec8a1c"], ["#ffb021"], ["#ffc93c"], ["#ffdc6b"], ["#ffeba0"], ["#fff8d9"]],
  [MAT.GREEN]: [["#0a2f35"], ["#0d4a48"], ["#11695c"], ["#1c8a68"], ["#35ab74"], ["#6cc985"], ["#a8e09a"], ["#dcf3bd"]],
  [MAT.AMBER]: [["#2b0c1c"], ["#5a1620"], ["#8f2a1a"], ["#c04a16"], ["#e5701a"], ["#fb9828"], ["#ffc04e"], ["#ffe6a0"]],
  [MAT.ICE]: [["#1b2f7d"], ["#1f5fae"], ["#2f86c4"], ["#5bb2d8"], ["#8fd3e0"], ["#bfe9ea"], ["#e4f8f2"], ["#ffffff"]],
  [MAT.MEAT]: [["#2a0d2b"], ["#5c0f33"], ["#96173a"], ["#c9262f"], ["#ec4a26"], ["#ff7430"], ["#ffa052"], ["#ffcf90"]],
  [MAT.SUNSET]: [["#3a0f3f"], ["#741650"], ["#ad1a5a"], ["#dc2a60"], ["#f24b62"], ["#ff7770"], ["#ffa58f"], ["#ffd6bd"]],
  [MAT.CITRUS]: [["#7a2a1a"], ["#c0561a"], ["#ee7d12"], ["#ff9d1c"], ["#ffb930"], ["#ffd04f"], ["#ffe27f"], ["#fff3bd"]],
  [MAT.FAT]: [["#5a1a4a"], ["#96405a"], ["#d07a72"], ["#f0a68a"], ["#ffc9a4"], ["#ffdfc0"], ["#fff0dc"], ["#ffffff"]],
  [MAT.ENAMEL]: [["#101a3a"], ["#14245a"], ["#1b2f7d"], ["#1a3f96"], ["#1656a8"], ["#1f6fc0"], ["#2f86c4"], ["#58a8ea"]],
  [MAT.RICE]: [["#8a3a1c"], ["#b8651f"], ["#dc9434"], ["#f2b957"], ["#ffd685"], ["#ffe4a6"], ["#fff0c9"], ["#fff6de"]],
  [TEETH]: Array(8).fill(["#fffaf0"]),
};
function paint(cells, px, centered = false) {
  const out = [];
  for (const c of cells) {
    const n = {}; let bg = 0;
    for (const i of c.ids) { const m = px[i][1]; m ? (n[m] = (n[m] || 0) + 1) : bg++; }
    if (!c.ids.length || bg > c.ids.length * 0.5) continue;
    const mat = +Object.entries(n).sort((a, b) => b[1] - a[1])[0][0];
    let t = 0, r = 0, z = 0, k = 0;
    for (const i of c.ids) if (px[i][1] === mat) { t += px[i][0]; r += px[i][2]; z += px[i][3]; k++; }
    t /= k; r /= k; z /= k;
    const rimmed = r > 0.3 && t < 0.45;
    const tone = Math.min(7, Math.max(0, Math.floor((rimmed ? t + r * 0.75 : t) * (mat === HAIR ? 6.2 : 7.6) + (rnd() - 0.5) * 0.7)));
    const ramp = ramps[mat] || (rimmed || (t < 0.4 && rnd() < 0.3) || rnd() < 0.05 ? cool : warm);
    const color = ramp[tone][(rnd() * ramp[tone].length) | 0];
    const pts = c.poly.flatMap(([x, y]) => [+((x / W - 0.5) * (W / H)).toFixed(4), +(y / H - (centered ? 0.5 : 1)).toFixed(4)]);
    out.push([color, +z.toFixed(2), pts]);
  }
  return out;
}

// Name pieces to redraw only those: node art/build-art.mjs a tocilog
const only = process.argv.slice(2), skip = (name) => only.length && !only.includes(name);
const saved = {};
if (only.length) new Function("window", readFileSync(new URL("../mural.js", import.meta.url), "utf8"))(saved);
const sides = {};
for (const [name, scene, ...view] of [["a", morning, -0.32, 0.04, 0.1, 0.33, -1.24, 0.08], ["b", night, 0.5, 0.16, -0.12, 0.345, -1.42, 0.12]]) {
  if (skip(name)) { sides[name] = saved.MURAL[name]; continue; }
  const px = render(scene, ...view);
  sides[name] = paint(shatter(px), px);
  console.log(name, sides[name].length, "shards");
}
W = H = 380; SHARDS = 300;
const plates = {};
for (const [name, [scene, yaw, pitch, roll, size, center]] of Object.entries(dishes({ ell, sph, cap, smin, MAT }))) {
  if (skip(name)) { plates[name] = saved.DISHES[name]; continue; }
  seed = 7; // so redrawing one dish leaves the others alone
  const px = render(scene, yaw, pitch, roll, size / 2.1, center, 0, true);
  plates[name] = paint(shatter(px), px, true);
  console.log(name, plates[name].length, "shards");
}
writeFileSync(new URL("../mural.js", import.meta.url), `// Generated by art/build-art.mjs. Do not edit by hand.\nwindow.MURAL = ${JSON.stringify(sides)};\nwindow.DISHES = ${JSON.stringify(plates)};\n`);
const svg = (s, dx, dy) => s.map(([c, , p]) => `<polygon fill="${c}" stroke="${c}" stroke-width=".002" points="${p.map((v, i) => (i % 2 ? v + dy : v + dx).toFixed(3)).join(" ")}"/>`).join("");
writeFileSync(new URL("./preview.svg", import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 5 3" width="1500" height="900"><rect width="5" height="3" fill="#140d14"/>${svg(sides.a, 0.65, 1)}${svg(sides.b, 1.95, 1)}${Object.values(plates).map((d, i) => svg(d, i < 2 ? 3.2 + i * 1.1 : 0.6 + ((i - 2) % 4) * 1.2, i < 2 ? 0.5 : i < 6 ? 1.5 : 2.5)).join("")}</svg>`);
