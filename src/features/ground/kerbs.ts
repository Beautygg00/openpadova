import { KERB as LIFT, WALK, type Mesh } from '../../core/tile';
export const STONES: [number, number, number, number][] = [[1.22, .2, .024, 1], [.915, .125, .014, .45], [1.05, .19, .028, 1.3], [.9, .15, .032, 1.4]];
  const TURN = 549;
export interface Line { x: number[]; z: number[]; s: number[]; kind(s: number): number }
const FACE = 11, rnd = (a: number, b: number) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function kerbs(lines: Line[], seed: number, height: (x: number, z: number) => number, drop: (x: number, z: number) => number, cuts: (l: Line, k: number) => number[], paved: (x: number, z: number) => boolean): Mesh | null {
  let P = new Float32Array(3 << 14), Q = new Int8Array(4 << 14), C = new Uint8Array(4 << 14), n = 0; const I: number[] = [];
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, c: number, e: number, up = 0) => { if (n * 3 + 3 > P.length) { const p = P, q = Q, o = C; P = new Float32Array(p.length * 2); P.set(p); Q = new Int8Array(q.length * 2); Q.set(q); C = new Uint8Array(o.length * 2); C.set(o); } const l = 127 / (Math.hypot(nx, ny, nz) || 1); P[n * 3] = x; P[n * 3 + 1] = y; P[n * 3 + 2] = z; Q[n * 4] = nx * l; Q[n * 4 + 1] = ny * l; Q[n * 4 + 2] = nz * l; C[n * 4] = c; C[n * 4 + 1] = e; C[n * 4 + 2] = up; return n++; };
  for (const [no, l] of lines.entries()) {
    const m = l.x.length; if (m < 2) continue; const all = l.s[m - 1]; if (all < .4) continue;
    const nx: number[] = [], nz: number[] = []; for (let k = 0; k < m; k++) { let x = 0, z = 0; for (const j of [k - 1, k]) if (j >= 0 && j < m - 1) { const dx = l.x[j + 1] - l.x[j], dz = l.z[j + 1] - l.z[j], d = Math.hypot(dx, dz) || 1; x += -dz / d; z += dx / d; } const d = Math.hypot(x, z) || 1; nx.push(x / d); nz.push(z / d); }
    const place = (s: number, k: number): [number, number, number, number] => { const f = Math.min(1, Math.max(0, (s - l.s[k]) / (l.s[k + 1] - l.s[k] || 1))), a = l.x[k] + (l.x[k + 1] - l.x[k]) * f, b = l.z[k] + (l.z[k + 1] - l.z[k]) * f; let u = nx[k] + (nx[k + 1] - nx[k]) * f, v = nz[k] + (nz[k + 1] - nz[k]) * f; const d = Math.hypot(u, v) || 1; u /= d; v /= d; return [a, b, u, v]; };
    const more: number[] = []; for (let k = 0; k < m - 1; k++) { more.push(l.s[k + 1]); for (const c of cuts(l, k)) more.push(c); } more.sort((a, b) => a - b);
    let k = 0, q = 0; for (let s = 0, no2 = 0; s < all - .05; no2++) {
      const kind = l.kind(s + .02), [per, wide, round, rough] = STONES[kind], turn = Math.floor(s / TURN) * TURN, next = turn + Math.min(TURN, (Math.floor((s - turn) / per + 1e-6) + 1) * per), end = Math.min(all, next), id = seed + no * 7919 + no2; if (end - s < .02) { s = end + 1e-4; continue; }
      const up = .007 + rnd(id, 1) * .011 * rough, out = .004 + rnd(id, 2) * .009 * rough, tip = (rnd(id, 3) - .5) * .012 * rough, sunk = rnd(id, 4) < .05 * rough ? .006 : 0,   hit = rnd(id, 5), big = .02 + rnd(id, 6) * .035, r = round * (.8 + rnd(id, 7) * .5);
      const at: [number, number][] = [[s + .003, 1], [Math.min(s + .03, end), 0]]; while (q < more.length && more[q] <= s + .035) q++; for (let j = q; j < more.length && more[j] < end - .035; j++) if (more[j] - at[at.length - 1][0] > .012) at.push([more[j], 0]);
      if (hit < .1 * rough) at.splice(1, 0, [s + .02 + big, 2]); at.push([Math.max(end - .03, s), 0], [end - .003, 1]); if (hit > 1 - .1 * rough) at.splice(at.length - 2, 0, [end - .02 - big, 2]); at.sort((a, b) => a[0] - b[0]);
      let before = -1; for (const [w, how] of at) {
        while (k < m - 2 && w > l.s[k + 1]) k++; const [x, z, u, v] = place(w, k), lean = (w - s) / (end - s) * tip, down = drop(x, z), base = height(x, z), chip = hit < .1 * rough && w < s + .021 + big || hit > 1 - .1 * rough && w > end - .021 - big, R = chip && how !== 0 ? r + big * (how === 1 ? 1 : .5) : r, low = how === 1 ? .006 : 0;
        const top = Math.max(LIFT + .003, LIFT + up + lean - low - sunk) - down, o = out - low * .7, c = paved(x - u * (wide + .06), z - v * (wide + .06)) || paved(x - u * .05, z - v * .05) ? WALK : -1, bit = 1 - down / LIFT * .6, rr = R * bit;
        const a = put(x + u * o, base - .06, z + v * o, u, 0, v, FACE, kind, 0); put(x + u * o, base + top - rr, z + v * o, u, .12, v, FACE, kind, 255);
        const t = c < 0 ? FACE : WALK; put(x + u * o, base + top - rr, z + v * o, u, .12, v, t, kind, 255); put(x + u * (o - rr * .3), base + top - rr * .3, z + v * (o - rr * .3), u, 1, v, t, kind, 255); put(x + u * (o - rr), base + top, z + v * (o - rr), u * .1, 1, v * .1, t, kind, 255);
        put(x - u * (wide - .016), base + top, z - v * (wide - .016), -u * .06, 1, -v * .06, t, kind, 255); put(x - u * (wide + .012), base + LIFT - .004 - down, z - v * (wide + .012), -u * .5, 1, -v * .5, t, kind, 255);
        if (before >= 0) for (const j of [0, 2, 3, 4, 5]) I.push(before + j, a + j, before + j + 1, a + j, a + j + 1, before + j + 1); before = a;
      }
      s = end;
    }
  }
  return n ? { attrs: { position: { array: P.slice(0, n * 3), size: 3 }, normal: { array: Q.slice(0, n * 4), size: 4, norm: true }, cls: { array: C.slice(0, n * 4), size: 4, norm: true } }, index: Uint32Array.from(I) } : null;
}
