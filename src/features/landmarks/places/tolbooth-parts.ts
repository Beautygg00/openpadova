import { ASHLAR, rnd, TAU, type P2, type Paint, type Shape, type V } from '../kit';
import { ball, plain } from '../parts'; import { bronze } from '../paints';
export const block = (c: number, o: Partial<Paint> = {}): Paint => ({ c, s: ASHLAR, win: [12, 12], rough: .93, soot: .25, rain: .3, vary: 0, ...o });
export interface Cut { x: number; w: number; a: number; b: number }
export function stones(s: Shape, x0: number, x1: number, y0: number, y1: number, cuts: Cut[], o: { h: number; w: number; tone: (y: number, r: number, x: number) => Paint; seed?: number; out?: number; gap?: number;   wear?: number }) {
  if (s.lod) return; const out = o.out ?? .03, g = (o.gap ?? .007) / 2, seed = o.seed ?? 0; let y = y0, j = 0;
  while (y < y1 - .02) {
    let h = o.h * (.78 + rnd(seed + 7, j) * .5); if (y1 - y - h < o.h * .5) h = y1 - y; const mids = cuts.filter(c => c.b > y + .01 && c.a < y + h - .01).sort((a, b) => a.x - b.x), e = [x0, ...mids.flatMap(c => [c.x - c.w / 2, c.x + c.w / 2]), x1];
    for (let q = 0; q < e.length; q += 2) { let x = e[q], i = 0; const end = e[q + 1]; while (x < end - .02) {
      let w = o.w * (.5 + rnd(seed + j * 31 + q, i) * 1.05); if (end - x - w < o.w * .38) w = end - x; const r = rnd(seed + j * 17 + 3, i * 5 + q), d = .006 + rnd(seed + i, j * 3 + q) * out, l = x + g, t = x + w - g, a = y + g, b = y + h - g; s.paint(o.tone(y, r, x));
      const v = (n: number) => .004 + rnd(seed + i * 7 + n, j) * (o.wear ?? .008), L: V = [l + v(1), a + v(2), d], M: V = [t - v(3), a + v(4), d], N: V = [t - v(5), b - v(6), d], O: V = [l + v(7), b - v(8), d]; s.quad(L, M, N, O); s.quad(O, N, [t, b, 0], [l, b, 0]); s.quad([l, a, 0], [t, a, 0], M, L); s.quad([l, a, 0], L, O, [l, b, 0]); s.quad(M, [t, a, 0], [t, b, 0], N); x += w; i++;
    } } y += h; j++;
  }
}
export function gaps(s: Shape, x0: number, x1: number, y0: number, y1: number, H: Cut[], deep: number, foot = true) {
  const wall = s.paintNow; if (s.lod > 1) { plain(s, x0, x1, y0, y1); return; }
  const h = H, Y = [...new Set([y0, y1, ...H.flatMap(c => [c.a, c.b])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b); for (let i = 0; i < Y.length - 1; i++) { const m = (Y[i] + Y[i + 1]) / 2; let x = x0; for (const c of H.filter(c => c.a < m && c.b > m).sort((a, b) => a.x - b.x)) { plain(s, x, c.x - c.w / 2, Y[i], Y[i + 1]); x = c.x + c.w / 2; } plain(s, x, x1, Y[i], Y[i + 1]); }
  s.paint({ ...wall, ao: .7 }); for (const c of h) { const l = c.x - c.w / 2, r = c.x + c.w / 2; if (foot) s.quad([l, c.a, 0], [r, c.a, 0], [r, c.a, -deep], [l, c.a, -deep]); s.quad([l, c.b, -deep], [r, c.b, -deep], [r, c.b, 0], [l, c.b, 0]); s.quad([l, c.a, 0], [l, c.a, -deep], [l, c.b, -deep], [l, c.b, 0]); s.quad([r, c.a, -deep], [r, c.a, 0], [r, c.b, 0], [r, c.b, -deep]); } s.paint(wall);
}
export const stroke = (s: Shape, a: P2, b: P2, t: number, z: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l * t / 2, y = (b[1] - a[1]) / l * t / 2; s.quad([a[0] + y, a[1] - x, z], [b[0] + y, b[1] - x, z], [b[0] - y, b[1] + x, z], [a[0] - y, a[1] + x, z]); };
export function romans(s: Shape, y: number, z: number, w: number, h: number, r: number, blue: Paint, ink: Paint, frame: Paint) {
  s.paint(frame); s.box(0, y - h / 2 - .06, z + .02, w + .16, h + .12, .06, 'b'); s.paint(blue); plain(s, -w / 2, w / 2, y - h / 2, y + h / 2, z + .056); if (s.lod > 1) return; s.paint(ink); const n = s.lod ? 20 : 60, Z = z + .064;
  const at = (a: number, q: number): P2 => [Math.sin(a) * q, y + Math.cos(a) * q]; for (let k = 0; k < n; k++) { stroke(s, at(k / n * TAU, r), at((k + 1) / n * TAU, r), r * .035, Z); if (!s.lod) stroke(s, at(k / n * TAU, r * .67), at((k + 1) / n * TAU, r * .67), r * .018, Z); }
  if (s.lod) { for (let k = 0; k < 12; k++) stroke(s, at(k / 12 * TAU, r * .7), at(k / 12 * TAU, r * .95), r * (k % 3 ? .15 : .2), Z + .002); return; }
  const f = r * .25, u = f * .21, W: Record<string, number> = { I: u * 1.45, V: u * 3.3, X: u * 3.5 }; ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, k) => {
    const a = k / 12 * TAU, T = [...t], full = T.reduce((p, c) => p + W[c], 0), P = (x: number, v: number): P2 => { const q = r * .7 + v * f; return [Math.sin(a) * q + Math.cos(a) * x, y + Math.cos(a) * q - Math.sin(a) * x]; }; let x = -full / 2; T.forEach((c, i) => { const e = W[c], m = x + e / 2, d = Z + .003 + i % 2 * .002; if (c === 'I') { stroke(s, P(m, 0), P(m, 1), u, d); for (const v of [.03, .97]) stroke(s, P(m - e * .48, v), P(m + e * .48, v), u * .3, d + .001); } else if (c === 'V') { stroke(s, P(m - e * .36, 1), P(m, 0), u, d); stroke(s, P(m + e * .36, 1), P(m, 0), u * .5, d + .001); } else { stroke(s, P(m - e * .36, 1), P(m + e * .36, 0), u, d); stroke(s, P(m + e * .36, 1), P(m - e * .36, 0), u * .5, d + .001); } x += e; });
  });
}
export function plate(s: Shape, p: P2[], t: number) {
  let a = 0; p.forEach((q, k) => { const e = p[(k + 1) % p.length]; a += q[0] * e[1] - e[0] * q[1]; }); const r = a > 0 ? p : [...p].reverse(); s.at(0, 0, t / 2, () => s.flat(r.map(q => [q[0], -q[1]] as P2), 0), 0, 1, Math.PI / 2); s.at(0, 0, -t / 2, () => s.flat(r.map(q => [-q[0], -q[1]] as P2), 0), Math.PI, 1, Math.PI / 2);
  r.forEach((q, k) => { const e = r[(k + 1) % r.length]; s.quad([q[0], q[1], t / 2], [q[0], q[1], -t / 2], [e[0], e[1], -t / 2], [e[0], e[1], t / 2]); });
}
export const ogive = (half: number, h: number, n: number): P2[] => { const R = (half * half + h * h) / (2 * half), m = Math.asin(Math.min(1, h / R)), l = Array.from({ length: n + 1 }, (_, k): P2 => { const a = m * k / n; return [-half + R - R * Math.cos(a), R * Math.sin(a)]; }); return [...l, ...l.slice(0, n).reverse().map((p): P2 => [-p[0], p[1]])]; };
export function freeArch(s: Shape, inner: P2[], outer: P2[], y: number, z: (y: number) => number, d: number) {
  const P = (p: P2, b: number): V => [p[0], y + p[1], z(p[1]) - b]; for (let k = 0; k < inner.length - 1; k++) { const a = inner[k], b = inner[k + 1], c = outer[k + 1], e = outer[k]; s.quad(P(a, 0), P(b, 0), P(c, 0), P(e, 0)); s.quad(P(b, d), P(a, d), P(e, d), P(c, d)); s.quad(P(a, d), P(b, d), P(b, 0), P(a, 0)); s.quad(P(e, 0), P(c, 0), P(c, d), P(e, d)); }
}
export const bell = (s: Shape, x: number, y: number, z: number, r: number) => { s.paint(bronze({ c: 0x5f6b58 })); s.at(x, y, z, () => s.lathe([[r * .82, .02], [r, 0], [r * .8, r * .35], [r * .58, r * .9], [r * .52, r * 1.35], [r * .3, r * 1.6], [0, r * 1.66]], s.lod ? 7 : 16, { soft: 60 })); };
export function spirelet(s: Shape, x: number, y: number, z: number, w: number, h: number, crockets = 0) { s.at(x, y, z, () => { const o = { a0: Math.PI / 4, a1: Math.PI / 4 + TAU, flat: true }, q = w * Math.SQRT2; s.lathe(s.lod ? [[q, 0], [q * .12, h]] : [[q * 1.12, 0], [q * 1.12, h * .05], [q, h * .07], [q * .56, h * .5], [q * .62, h * .51], [q * .6, h * .54], [q * .14, h * .97]], 4, o); if (s.lod < 2) ball(s, 0, h, 0, w * .26, [1, 1, 1], s.lod ? 6 : 10); if (!s.lod) for (let c = 0; c < crockets; c++) for (let k = 0; k < 4; k++) { const t = .12 + c / crockets * .8, r = q * (1 - .88 * t) + .02, a = Math.PI / 4 + k * TAU / 4; ball(s, Math.sin(a) * r, h * t, Math.cos(a) * r, w * .17, [1, .8, 1], 6); } }); }
export function group(s: Shape, x: number, y: number, z: number, k: number) {
  if (s.lod > 1) return; s.at(x, y, z, () => {
    s.box(0, -.18, .22, 1.15, .2, .62, ''); if (s.lod) { s.box(0, 0, .22, .95, 1.5, .5, ''); s.box(0, -1.7, .1, .7, 1.5, .24, ''); return; }
    for (const q of [-1, 1]) {
      const f = 1 - .05 * ((k + (q > 0 ? 1 : 0)) % 2), L = (...p: [V, number][]) => p.slice(1).forEach((e, i) => { const m = (v: V): V => [v[0] * q, v[1] * f, v[2]]; s.rod(m(p[i][0]), m(e[0]), p[i][1], 9, e[1]); ball(s, ...m(e[0]), e[1] * 1.04, [1, 1, 1], 8); });
      ball(s, q * .27, .98 * f, .2, .2, [.95, 1.5, .8], 12); ball(s, q * .27, .62 * f, .2, .22, [1, .8, 1], 12); L([[.27, 1.2, .2], .09], [[.27, 1.36, .22], .07]); ball(s, q * .28, 1.5 * f, .25, .125, [.88, 1.15, 1], 12); ball(s, q * .28, 1.55 * f, .19, .13, [1, 1, 1], 10);
      L([[.27, .58, .28], .15], [[.36, .62, .58], .12], [[.38, .14, .56], .08], [[.4, .06, .66], .07]); L([[.2, .55, .28], .14], [[.14, .52, .6], .11], [[.12, .1, .52], .08]); L([[.42, 1.22, .18], .08], [[.55, .92, .26], .07], [[.38, .78, .5], .05]); L([[.14, 1.2, .24], .08], [[.05, .98, .42], .06], [[.16, .8, .5], .05]);
      for (let i = 0; i < 5; i++) s.rod([q * (.12 + i * .08), .56, .34 + .05 * (i % 2)], [q * (.1 + i * .1), .04, .5 + .05 * (i % 2)], .05, 6, .035);
      for (let i = 0; i < 7; i++) { const a = i / 6; ball(s, q * (.38 - .3 * a * a), -.35 - a * 1.25, .1, .1 - .03 * a, [1, 1, .9], 7); }
    }
    s.at(0, -.78, .06, () => s.lathe([[.32, 0], [.34, .05], [.26, .09], [.2, .16], [0, .2]], 18, { soft: 50 }), 0, [1, 1, 1.3], Math.PI / 2); ball(s, 0, -.3, .16, .12, [1.6, 1, 1], 9); ball(s, 0, -1.72, .08, .1, [.8, 1.7, .8], 8);
  });
}
export function pigeons(s: Shape, x0: number, x1: number, y: number, z: number, n: number, seed: number) { if (s.lod) return; for (let k = 0; k < n; k++) { const q = (i: number) => rnd(seed + k, i), x = x0 + (x1 - x0) * q(1), h = .08 + q(2) ** 2 * .4, w = .006 + q(3) * .014; s.paint(block([0x8e8a7c, 0x7f7b6d, 0xa09c8e][k % 3], { soot: 0, rain: 0 })); s.quad([x - w * .3, y - h, z], [x + w * .3, y - h, z], [x + w, y, z], [x - w, y, z]); } }
