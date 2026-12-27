// Food and drinks, sculpted the same way as the faces.
// Each scene returns [distance, material] pairs. y is up, the plate sits near y = -0.4.
export function dishes({ ell, sph, cap, smin, MAT }) {
  const { WHITE, DARK, MUG, METAL, COFFEE, CRUST, CHEESE, GREEN, AMBER, ICE, MEAT, SUNSET, CITRUS, FAT, ENAMEL, RICE } = MAT;
  const cyl = (p, c, r, h, flare = 0) => {
    const y = p[1] - c[1], d = Math.hypot(p[0] - c[0], p[2] - c[2]) - r - y * flare;
    const e = Math.abs(y) - h;
    return Math.min(Math.max(d, e), 0) + Math.hypot(Math.max(d, 0), Math.max(e, 0));
  };
  const box = (p, c, s, a = 0, b = 0) => {
    let x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
    [x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
    [x, y] = [x * Math.cos(b) + y * Math.sin(b), -x * Math.sin(b) + y * Math.cos(b)];
    const q = [Math.abs(x) - s, Math.abs(y) - s, Math.abs(z) - s];
    return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(Math.max(...q), 0) - 0.03;
  };
  const plate = (p) => [Math.min(cyl(p, [0, -0.46, 0], 1.12, 0.03, 1.2), cyl(p, [0, -0.5, 0], 0.7, 0.05)), MUG];
  const flecks = (p, list, r, m) => [Math.min(...list.map((c) => sph(p, c, r))), m];
  const hollow = (p, c, r, h, wall, flare = 0) => Math.max(cyl(p, c, r, h, flare), -cyl(p, [c[0], c[1] + 0.12, c[2]], r - wall, h, flare));

  function coffee(p) {
    const heart = (() => { const x = p[0] * 2.7, y = -(p[2] - 0.05) * 2.7; return (x * x + y * y - 1) ** 3 - x * x * y * y * y; })();
    const ring = Math.hypot(Math.hypot(p[0] - 0.68, p[1] + 0.02) - 0.25, p[2]) - 0.085;
    return [
      [hollow(p, [0, 0, 0], 0.66, 0.44, 0.08, 0.12), WHITE], [ring, WHITE],
      [cyl(p, [0, 0.24, 0], 0.6, 0.03, 0.12), heart < 0 ? WHITE : COFFEE],
      [cyl(p, [0, -0.5, 0], 1.1, 0.04, 1.2), MUG],
    ];
  }
  function tocilog(p) {
    const out = [[plate(p)[0], ENAMEL]];
    out.push([ell(p, [-0.42, -0.36, -0.3], [0.5, 0.46, 0.44]) - 0.012 * Math.sin(p[0] * 40) * Math.sin(p[2] * 38), RICE]);
    out.push(flecks(p, [[-0.5, 0.07, -0.12], [-0.3, 0.08, -0.25], [-0.42, 0.1, -0.35], [-0.62, 0.0, -0.1], [-0.2, 0.0, -0.05]], 0.05, CRUST));
    const a = Math.atan2(p[2] + 0.3, p[0] - 0.45);
    out.push([(ell(p, [0.45, -0.39, -0.3], [0.5, 0.08, 0.42]) - 0.05 * Math.sin(a * 3 + 1)) * 0.6, WHITE], [ell(p, [0.42, -0.3, -0.28], [0.2, 0.17, 0.2]), CITRUS]);
    for (const [x, z, t, y] of [[-0.42, 0.5, 0.3, -0.36], [-0.02, 0.44, -0.2, -0.3], [0.36, 0.5, 0.4, -0.35], [0.12, 0.72, 0.1, -0.33]]) {
      const u = p[0] - x, v = p[2] - z, q = [u * Math.cos(t) + v * Math.sin(t), p[1] - y - u * 0.15, -u * Math.sin(t) + v * Math.cos(t)];
      out.push([ell(q, [0, 0, 0], [0.32, 0.075, 0.2]), Math.abs(q[2]) > 0.14 ? SUNSET : MEAT]);
    }
    for (const x of [0.72, 0.84]) out.push([cyl(p, [x, -0.36 + (x - 0.72) * 0.5, 0.26 - (x - 0.72)], 0.17, 0.03), Math.hypot(p[0] - x, p[2] - 0.2) < 0.12 ? FAT : GREEN]);
    return out;
  }
  function karekare(p) {
    const bowl = Math.max(ell(p, [0, 0.12, 0], [1.04, 0.72, 1.04]), p[1] - 0.12), inner = ell(p, [0, 0.14, 0], [0.94, 0.62, 0.94]);
    const out = [[Math.max(bowl, -inner), MUG], [Math.max(inner + 0.01, p[1] - 0.0), CITRUS]];
    for (const [x, z, r] of [[-0.3, 0.2, 0.24], [0.28, 0.32, 0.22], [0.05, -0.2, 0.25], [-0.48, -0.25, 0.18]]) out.push([ell(p, [x, 0.02, z], [r * 1.15, r * 0.75, r]), MEAT]);
    for (const [x, z, t] of [[0.48, -0.22, 0.6], [0.6, 0.02, 1.2], [0.36, -0.46, 0.1]]) {
      out.push([cap(p, [x - Math.cos(t) * 0.22, 0.04, z + Math.sin(t) * 0.22], [x + Math.cos(t) * 0.2, 0.18, z - Math.sin(t) * 0.2], 0.05, 0.13), GREEN]);
    }
    for (const x of [-0.2, -0.08, 0.05]) out.push([cap(p, [x - 0.34, 0.06, 0.58 + x * 0.3], [x + 0.36, 0.1, 0.5 - x * 0.3], 0.045), GREEN]);
    out.push([cyl(p, [-0.62, 0.05, 0.1], 0.15, 0.05), Math.hypot(p[0] + 0.62, p[2] - 0.1) < 0.115 ? FAT : DARK]);
    return out;
  }
  function wings(p) {
    const out = [plate(p)];
    const w = [[-0.62, -0.26, 0.32, 0.02, -0.18, 0.62], [0.68, -0.26, 0.36, 0.2, -0.24, -0.12], [-0.5, -0.24, -0.42, 0.12, -0.2, -0.5], [-0.28, 0.1, 0.1, 0.42, 0.16, 0.36], [0.4, 0.12, -0.2, -0.22, 0.3, -0.3]];
    for (const [ax, ay, az, bx, by, bz] of w) {
      out.push([smin(cap(p, [ax, ay, az], [bx, by, bz], 0.27, 0.12), sph(p, [ax, ay + 0.05, az], 0.26), 0.1), MEAT]);
      const e = [bx + (bx - ax) * 0.3, by + (by - ay) * 0.3 + 0.02, bz + (bz - az) * 0.3];
      out.push([Math.min(cap(p, [bx, by, bz], e, 0.06), sph(p, e, 0.09)), WHITE]);
    }
    out.push(flecks(p, [[-0.5, 0.0, 0.42], [-0.2, 0.36, 0.2], [0.05, 0.38, 0.3], [0.38, 0.38, -0.1], [0.62, 0.02, 0.45], [0.1, 0.4, -0.2]], 0.055, CHEESE));
    out.push(flecks(p, [[-0.3, 0.33, 0.25], [0.2, 0.36, 0.38], [0.5, 0.03, 0.5], [-0.62, 0.02, 0.2]], 0.05, GREEN));
    return out;
  }
  function ribs(p) {
    const out = [plate(p)];
    let rack = 9;
    for (let i = 0; i < 6; i++) {
      const x = -0.7 + i * 0.28, y = -0.12 + 0.12 * Math.cos((i - 2.5) * 0.7);
      rack = smin(rack, cap(p, [x, y, -0.42], [x, y - 0.04, 0.36], 0.185), 0.07);
      out.push([Math.min(cap(p, [x, y - 0.03, 0.4], [x, y - 0.06, 0.74], 0.055), sph(p, [x, y - 0.06, 0.76], 0.08)), WHITE]);
    }
    out.push([rack, Math.sin(p[2] * 13 + p[0] * 5) > 0.72 ? DARK : MEAT]);
    out.push(flecks(p, [[-0.5, 0.18, -0.1], [-0.1, 0.24, 0.1], [0.2, 0.24, -0.25], [0.5, 0.18, 0.05], [-0.3, 0.2, 0.25]], 0.05, GREEN));
    return out;
  }
  function mais(p) {
    const y = p[1], a = Math.atan2(p[2], p[0]);
    const out = [
      [cyl(p, [0, -0.2, 0], 0.46, 0.5, 0.35) * 0.9, y > 0.2 ? ICE : y > 0.02 ? WHITE : y > -0.32 ? (Math.sin(a * 12) * Math.sin(y * 34) > -0.1 ? CHEESE : CRUST) : WHITE],
      [cap(p, [0, -0.7, 0], [0, -0.92, 0], 0.09), ICE], [cyl(p, [0, -0.96, 0], 0.4, 0.035), ICE],
      [ell(p, [0, 0.34, 0], [0.62, 0.5, 0.62]) - 0.03 * Math.sin(p[0] * 13) * Math.sin(p[2] * 11 + y * 9), WHITE],
      [cap(p, [0.3, 0.5, -0.1], [0.62, 1.2, -0.25], 0.045, 0.06), METAL],
    ];
    const k = []; for (let i = 0; i < 16; i++) { const t = i * 2.4, r = 0.1 + i * 0.03; k.push([Math.cos(t) * r, 0.34 + Math.sqrt(Math.max(0, 1 - (r / 0.62) ** 2)) * 0.5, Math.sin(t) * r]); }
    out.push(flecks(p, k, 0.095, CHEESE));
    return out;
  }

  const bottle = (p, x, z, base, s = 1) => {
    const q = [(p[0] - x) / s, (p[1] - base) / s, (p[2] - z) / s], r = Math.hypot(q[0], q[2]);
    const body = smin(cyl(q, [0, 0.45, 0], 0.27, 0.45), cap(q, [0, 0.9, 0], [0, 1.5, 0], 0.17, 0.1), 0.25);
    return [[body * s, q[1] > 0.18 && q[1] < 0.68 && r > 0.2 ? (Math.abs(q[1] - 0.43) < 0.07 ? SUNSET : WHITE) : AMBER], [cyl(q, [0, 1.58, 0], 0.115, 0.05) * s, METAL]];
  };
  const beer = (p) => bottle(p, 0, 0, -0.98, 1.16);
  const wheel = (p, c, r) => {
    const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], d = Math.hypot(x, y), a = Math.atan2(y, x);
    return [Math.max(d - r, Math.abs(z) - 0.035), d > r * 0.84 ? GREEN : d > r * 0.74 || Math.abs(Math.sin(a * 4)) < 0.2 ? WHITE : CITRUS];
  };
  function tall(p) {
    const y = p[1];
    return [
      [cyl(p, [0, -0.15, 0], 0.4, 0.72, 0.08), y > 0.44 ? ICE : y > 0.05 ? CITRUS : y > -0.4 ? SUNSET : MEAT],
      [box(p, [-0.12, 0.62, 0.1], 0.13, 0.5, 0.3), ICE], [box(p, [0.14, 0.6, -0.1], 0.13, 1.1, 0.6), ICE],
      [cap(p, [0, 0.4, -0.05], [-0.34, 1.2, -0.1], 0.04), MUG], wheel(p, [0.42, 0.66, 0.12], 0.33),
    ];
  }
  function short(p) {
    return [
      [hollow(p, [0, -0.12, 0], 0.66, 0.5, 0.06, 0.06), p[1] < -0.45 || p[1] > 0.12 ? ICE : AMBER],
      [cyl(p, [0, 0.0, 0], 0.6, 0.1, 0.06), AMBER], [box(p, [-0.05, 0.16, 0.02], 0.23, 0.6, 0.25), ICE],
      [cap(p, [0.3, 0.26, 0.25], [0.62, 0.62, 0.1], 0.07), CITRUS], [cap(p, [0.62, 0.62, 0.1], [0.78, 0.4, 0.2], 0.07, 0.05), CITRUS],
    ];
  }
  function bucket(p) {
    const out = [[hollow(p, [0, -0.42, 0], 0.68, 0.46, 0.06, 0.28), Math.abs(p[1] + 0.4) < 0.1 ? SUNSET : METAL]];
    for (const [x, z, t] of [[-0.36, 0.1, 0.22], [0.02, -0.2, 0.0], [0.36, 0.08, -0.24], [0.02, 0.3, 0.04]]) {
      const q = [p[0] * Math.cos(t) + (p[1] + 0.5) * Math.sin(t), -p[0] * Math.sin(t) + (p[1] + 0.5) * Math.cos(t) - 0.5, p[2]];
      out.push(...bottle(q, x, z, -0.72, 0.92));
    }
    for (let i = 0; i < 9; i++) out.push([box(p, [Math.cos(i * 2.4) * 0.5, 0.06, Math.sin(i * 2.4) * 0.5], 0.11, i, i * 0.7), ICE]);
    return out;
  }
  // scene, then yaw, pitch (how far above we look from), roll, size, and vertical center
  return {
    coffee: [coffee, 0.25, 0.75, 0, 0.8, 0], tocilog: [tocilog, 0, 0.85, 0, 0.82, -0.1], karekare: [karekare, 0.2, 0.85, 0, 0.88, -0.1], ribs: [ribs, 0.45, 0.75, 0, 0.82, -0.05], mais: [mais, 0.1, 0.35, 0.06, 0.92, 0.08], wings: [wings, 0, 0.75, 0, 0.8, 0],
    beer: [beer, 0.3, 0.12, -0.22, 0.88, -0.05], tall: [tall, 0.1, 0.4, 0.1, 0.92, 0.12], short: [short, 0.2, 0.55, 0, 1.05, 0], bucket: [bucket, 0.15, 0.35, 0, 0.82, 0.02],
  };
}
