import { BED, CONCRETE, PLAIN, STONES, Shape, type P3, type Stuff, rnd } from './shape'; import { type Rail, CARRY, LIVE, RAIL, WIRE, YARD } from './data';
const HEAD: Stuff = { c: [196, 194, 190], l: PLAIN, r: .28, m: .85 }, DULL: Stuff = { c: [122, 88, 66], l: PLAIN, r: .7, m: .35 }, WEB: Stuff = { c: [112, 72, 50], l: PLAIN, r: .85 }, STEEL: Stuff = { c: [128, 133, 134], l: PLAIN, r: .55, m: .35 }, DARK: Stuff = { c: [58, 62, 64], l: PLAIN, r: .6, m: .2 }, POT: Stuff = { c: [122, 74, 52], l: PLAIN, r: .3 }, FOOT: Stuff = { c: [168, 164, 156], l: CONCRETE }, BLACK: Stuff = { c: [26, 27, 29], l: PLAIN, r: .6 };
export function dir(R: Rail, k: number): [number, number] { const t = R.of[k], a = Math.max(R.at[t], k - 1), b = Math.min(R.at[t + 1] - 1, k + 1), x = R.x[b] - R.x[a], z = R.z[b] - R.z[a], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
const metres = new WeakMap<Rail, Float32Array>(); const along = (R: Rail) => { let l = metres.get(R); if (!l) { l = new Float32Array(R.x.length); for (let k = 1; k < l.length; k++) l[k] = R.of[k] === R.of[k - 1] ? l[k - 1] + Math.hypot(R.x[k] - R.x[k - 1], R.z[k] - R.z[k - 1]) : 0; metres.set(R, l); } return l; };
export function track(R: Rail, key: string, S: Shape, fine: boolean) {
  const M = along(R);
  for (const k of R.seg.get(key) ?? []) {
    const t = R.of[k], f = R.flag[t], A = [k, k + 1].map(i => { const [dx, dz] = dir(R, i), wl = R.reach[i * 2] / 50, wr = R.reach[i * 2 + 1] / 50, rim = (w: number) => w > 2.7 ? .42 : .03, at = (s: number, y: number): P3 => [R.x[i] - dz * s, R.y[i] + y, R.z[i] + dx * s]; return { at, s: M[i], l: [-wl, -Math.min(2.25, wl), Math.min(2.25, wr), wr], y: [-rim(wl), -.03, -.03, -rim(wr)] }; }), [a, b] = A;
    S.use({ c: [128, (f & YARD ? .55 : .12) > rnd(t) ? 40 : 220, 128], l: BED, r: .95 }, R.bits[k] & 1 ? .95 : 1);
    for (let i = 0; i < 3; i++) if (a.l[i + 1] - a.l[i] > .02 || b.l[i + 1] - b.l[i] > .02) S.quad(a.at(a.l[i], a.y[i]), a.at(a.l[i + 1], a.y[i + 1]), b.at(b.l[i + 1], b.y[i + 1]), b.at(b.l[i], b.y[i]), undefined, [a.l[i], a.s, a.l[i + 1], a.s, b.l[i + 1], b.s, b.l[i], b.s], [0, 1, 0]);
    if (!fine) continue;
    for (const g of [-.7525, .7525]) { S.use(f & YARD ? DULL : HEAD); S.quad(a.at(g - .034, RAIL), a.at(g + .034, RAIL), b.at(g + .034, RAIL), b.at(g - .034, RAIL), undefined, undefined, [0, 1, 0]); S.use(WEB, .8); S.quad(a.at(g - .07, -.01), a.at(g - .036, RAIL - .012), b.at(g - .036, RAIL - .012), b.at(g - .07, -.01)); S.quad(a.at(g + .036, RAIL - .012), a.at(g + .07, -.01), b.at(g + .07, -.01), b.at(g + .036, RAIL - .012)); }
  }
}
export function masts(R: Rail, key: string, S: Shape, fine: boolean) {
  for (const k of R.posts.get(key) ?? []) {
    const x = R.o[k * 3], z = R.o[k * 3 + 1], y = R.o[k * 3 + 2], qx = R.q[k * 2], qz = R.q[k * 2 + 1], L = Math.hypot(qx - x, qz - z) || 1, ux = (qx - x) / L, uz = (qz - z) / L, at = (s: number, h: number, w = 0): P3 => [x + ux * s - uz * w, y + h, z + uz * s + ux * w];
    const column = (s: number, h: number) => { S.use(STEEL); if (!fine) { S.box(at(s, h / 2 - .3), [ux * .13, 0, uz * .13], [0, h / 2 + .3, 0], [-uz * .13, 0, ux * .13], 'v'); return; } for (const g of [-.125, .125]) S.box(at(s + g, h / 2 - .3), [ux * .014, 0, uz * .014], [0, h / 2 + .3, 0], [-uz * .13, 0, ux * .13], 'v'); S.box(at(s, h / 2 - .3), [ux * .115, 0, uz * .115], [0, h / 2 + .3, 0], [-uz * .01, 0, ux * .01], 'uUv'); S.use(FOOT); S.box(at(s, -.3), [ux * .36, 0, uz * .36], [0, .42, 0], [-uz * .36, 0, ux * .36], 'v'); };
    const pot = (a: P3, b: P3) => { S.use(POT); if (fine) for (let i = 0; i < 4; i++) { const p = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * (i + .15) / 4) as unknown as P3, q = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * (i + .75) / 4) as unknown as P3; S.tube(p, q, .085, .05, 7); } else S.beam(a, b, .13, .13); };
    if (R.ok[k] === 0) {
      column(0, CARRY + 1.1); const h = R.holds[k]?.[0]; if (h === undefined) continue; const s = Math.hypot(R.h[h * 3] - x, R.h[h * 3 + 1] - z), dy = R.h[h * 3 + 2] - y, top = at(s, CARRY + dy), arm = at(s - .15, WIRE + dy + .32);
      pot(at(.16, CARRY + .55), at(.62, CARRY + .5)); pot(at(.16, WIRE + .25), at(.62, WIRE + .38)); S.use(STEEL); const T = (a: P3, b: P3, r: number) => fine ? S.tube(a, b, r, r, 6) : S.beam(a, b, r * 2, r * 2);
      T(at(.62, CARRY + .5), at(s + .1, CARRY + dy + .06), .03); T(at(.62, WIRE + .38), top, .034); if (fine) { T(at(s * .55, WIRE + .38 + (CARRY - WIRE) * .5), arm, .02); T(arm, at(s, WIRE + dy + .02), .014); T(at(s - 1.1, WIRE + dy + .34), arm, .018); S.use({ c: [214, 212, 60], l: PLAIN }); S.box(at(-.145, 1.7), [ux * .004, 0, uz * .004], [0, .12, 0], [-uz * .09, 0, ux * .09]); }
    } else {
      const H = 8.1, d = .55; column(0, H); column(L, H); S.use(STEEL); const n = Math.max(2, Math.round(L / 1.25));
      if (fine) { for (const w of [-.24, .24]) { for (const h of [H - d, H]) S.beam(at(-.13, h, w), at(L + .13, h, w), .07, .07); for (let i = 0; i < n; i++) S.beam(at(L * i / n, i % 2 ? H : H - d, w), at(L * (i + 1) / n, i % 2 ? H - d : H, w), .04, .04); } for (let i = 0; i <= n; i++) S.beam(at(L * i / n, i % 2 ? H : H - d, -.24), at(L * i / n, i % 2 ? H : H - d, .24), .04, .04); }
      else for (const h of [H - d, H]) S.beam(at(0, h), at(L, h), .3, .08);
      for (const h of R.holds[k]) { const s = (R.h[h * 3] - x) * ux + (R.h[h * 3 + 1] - z) * uz, dy = R.h[h * 3 + 2] - y, e = s > L / 2 ? 1 : -1; S.use(STEEL); fine ? S.tube(at(s + e * .9, H - d), at(s + e * .9, WIRE + dy + .3), .045, .045, 6) : S.beam(at(s + e * .9, H - d), at(s + e * .9, WIRE + dy + .3), .09, .09); if (fine) { pot(at(s + e * .85, CARRY + dy), at(s + e * .4, CARRY + dy)); S.use(STEEL); S.tube(at(s + e * .4, CARRY + dy), at(s, CARRY + dy), .025, .025, 6); pot(at(s + e * .85, WIRE + dy + .36), at(s + e * .5, WIRE + dy + .34)); S.use(STEEL); S.tube(at(s + e * .5, WIRE + dy + .34), at(s - e * .1, WIRE + dy + .04), .016, .016, 5); } }
    }
  }
}
export interface Rope { at: P3; attrs: any; index: Uint32Array }
export function wires(R: Rail, key: string, at: P3): Rope | null {
  const p: number[] = [], r: number[] = [], t: number[] = [], ix: number[] = [], line = (a: P3, b: P3, w: number) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, n = p.length / 3; for (const e of [a, b]) for (const g of [1, -1]) { p.push(e[0] - at[0], e[1] - at[1], e[2] - at[2]); r.push(d[0] / l, d[1] / l, d[2] / l, g); t.push(w); } ix.push(n, n + 1, n + 3, n, n + 3, n + 2); };
  for (const s of R.spans.get(key) ?? []) {
    const i = R.hs[s * 2] * 3, j = R.hs[s * 2 + 1] * 3, h = R.h, L = Math.hypot(h[j] - h[i], h[j + 1] - h[i + 1]), n = Math.max(2, Math.round(L / 7)), sag = Math.min(1.05, L * L / 2300), c = (f: number, up: number): P3 => [h[i] + (h[j] - h[i]) * f, h[i + 2] + (h[j + 2] - h[i + 2]) * f + up, h[i + 1] + (h[j + 1] - h[i + 1]) * f]; line(c(0, WIRE), c(1, WIRE), .0065);
    for (let k = 0; k < n; k++) { const f = k / n, g = (k + 1) / n, y = (v: number) => CARRY - 4 * sag * v * (1 - v); line(c(f, y(f)), c(g, y(g)), .0085); if (k) line(c(f, y(f)), c(f, WIRE), .0035); }
  }
  return p.length ? { at, index: new Uint32Array(ix), attrs: { position: { array: new Float32Array(p), size: 3 }, run: { array: new Float32Array(r), size: 4 }, thick: { array: new Float32Array(t), size: 1 } } } : null;
}
export function signals(R: Rail, key: string, S: Shape, lights: number[]) {
  for (const k of R.signs.get(key) ?? []) {
    const x = R.g[k * 3], z = R.g[k * 3 + 1], y = R.g[k * 3 + 2], w = R.gy[k], fx = Math.sin(w), fz = -Math.cos(w), at = (s: number, h: number, o = 0): P3 => [x - fz * s + fx * o, y + h, z + fx * s + fz * o], U = (v: number): P3 => [-fz * v, 0, fx * v], V = (v: number): P3 => [0, v, 0], W = (v: number): P3 => [fx * v, 0, fz * v];
    if (R.gk[k] === 0) { S.use(STEEL); S.tube(at(0, -.4), at(0, 3.7), .07, .07, 8); S.use(BLACK); S.box(at(0, 4.35), U(.24), V(.72), W(.09)); S.box(at(0, 4.35, .02), U(.3), V(.78), W(.02)); const go = rnd(x, z) > .45, on = go ? 0 : 3; for (let i = 0; i < 4; i++) { const h = 4.86 - i * .34; S.use(i === on ? { c: go ? [60, 255, 150] : [255, 50, 30], l: PLAIN, r: .3, g: 1 } : { c: [16, 16, 18], l: PLAIN, r: .2 }); S.box(at(0, h, .1), U(.1), V(.1), W(.012)); S.use(BLACK); S.box(at(0, h + .13, .2), U(.12), V(.01), W(.11)); } lights.push(...at(0, 4.86 - on * .34, .2), go ? 11 : 12); S.use(STEEL); S.box(at(0, 3.3, .02), U(.28), V(.02), W(.3)); S.use({ c: [235, 235, 230], l: PLAIN }); S.box(at(0, 2.6, .09), U(.16), V(.2), W(.008)); }
    else if (R.gk[k] === 1) { S.use(BLACK); S.box(at(0, .45), U(.2), V(.2), W(.1)); S.use(STEEL); S.box(at(0, .1), U(.04), V(.2), W(.04)); S.use({ c: [255, 60, 40], l: PLAIN, r: .3, g: 1 }); S.box(at(-.08, .38, .11), U(.04), V(.04), W(.01)); }
    else { S.use(STEEL); S.tube(at(0, -.3), at(0, 1.8), .035, .035, 6); S.use({ c: [235, 235, 232], l: PLAIN }); S.tube(at(0, 1.75, .04), at(0, 1.75, .06), .3, .3, 16, true); S.use(BLACK); S.tube(at(0, 1.75, .03), at(0, 1.75, .055), .33, .33, 16, true); }
  }
}
