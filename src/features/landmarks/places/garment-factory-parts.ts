import { GLASS, LAMP, PANE, rect, rnd, type P2, type Paint, type Shape, type V } from '../kit';
import { column, cornice, plain } from '../parts';
import { iron, paintwork, plainStone, red, step } from '../paints';
import { fielded, nook, tone } from './garment-factory-rooms';
export const STONE = red({ c: 0x91644f, win: [1.05, .36], soot: .19, rain: .34, vary: .2 }), TRIM = plainStone(STONE, { c: 0x8a5e4b, soot: .24, rain: .32 }), DARK = plainStone(STONE, { c: 0x745042, soot: .45, rain: .5 }), FRAME = paintwork({ c: 0x23282a, rough: .38 }), BLACK = paintwork({ c: 0x15171a, rough: .34 }), LEAF = paintwork({ c: 0x24282b, rough: .3 });
export function arc(x: number, w: number, a: number, b: number, rise: number, n = 7): P2[] {
  const h = w / 2; if (rise < .01) return [[x - h, a], [x - h, b], [x + h, b], [x + h, a]];
  const R = (h * h + rise * rise) / 2 / rise; return [[x - h, a], ...Array.from({ length: n + 1 }, (_, k): P2 => { const d = (k / n * 2 - 1) * h; return [x + d, b - R + Math.sqrt(Math.max(0, R * R - d * d))]; }), [x + h, a]];
}
export function shouldered(x: number, h: number, a: number, b: number, smooth = 2): P2[] {
  const l: P2[] = [[-h, a], [-h, b - 1.15], [-h, b - .95], [-h * .94, b - .72], [-h * .8, b - .5], [-h * .66, b - .36], [-h * .62, b - .2], [-h * .3, b - .04]]; if (a > b - 1.15) l.splice(1, 1); let p: P2[] = [...l.map(q => [x + q[0], q[1]] as P2), ...[...l].reverse().map(q => [x - q[0], q[1]] as P2)];
  for (let k = 0; k < smooth; k++) { const c = p.slice(1, -1), o: P2[] = [p[0], c[0]]; for (let i = 0; i < c.length - 1; i++) { const [u, v] = [c[i], c[i + 1]], at = (t: number): P2 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; if (i) o.push(at(.25)); if (i < c.length - 2) o.push(at(.75)); } p = [...o, c[c.length - 1], p[p.length - 1]]; }
  return p;
}
export function band(s: Shape, p: P2[], t: number, z0: number, z1: number) {
  const n = p.length, N = (a: P2, b: P2): P2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  const q = p.map((c, k): P2 => { const u = k ? N(p[k - 1], c) : N(c, p[1]), v = k < n - 1 ? N(c, p[k + 1]) : u, m = [u[0] + v[0], u[1] + v[1]], d = m[0] * u[0] + m[1] * u[1]; return [c[0] + m[0] / d * t, c[1] + m[1] / d * t]; });
  for (let k = 0; k < n - 1; k++) { const a = p[k], b = p[k + 1], c = q[k], d = q[k + 1]; s.quad([...c, z1], [...a, z1], [...b, z1], [...d, z1]); s.quad([...c, z0], [...c, z1], [...d, z1], [...d, z0]); s.quad([...a, z1], [...a, z0], [...b, z0], [...b, z1]); }
}
export const surround = (s: Shape, p: P2[], t = .1) => { band(s, p, t, 0, .05); band(s, p.map((c, k): P2 => { const m = p.length / 2 - .5; return [c[0] + (k < m ? -t : k > m ? t : 0), c[1] + (k && k < p.length - 1 ? t : 0)]; }), t * .8, 0, .1); };
export function ledge(s: Shape, x0: number, x1: number, z1: number, y: number, h: number, o: number) { const r = rect(x1 - x0, z1 + .3, (x0 + x1) / 2, (z1 - .3) / 2); cornice(s, r, y, h, o); s.flat(r, y + h + (s.lod > 1 ? .01 : .02)); if (s.lod < 2) s.flat(r, y, false); }
export function stepped(s: Shape, x: number, y: number, h: number, out: number, w: number) {
  if (s.lod) { s.box(x, y - h * .6, out * .35, w, h * .6, out * .7, 'b'); return; }
  const T: [number, number, number][] = [[0, .1, 1], [.1, .17, .9], [.17, .3, .74], [.3, .4, .6], [.4, .56, .5], [.56, .62, .52], [.62, .7, .4], [.7, .76, .42], [.76, .84, .31], [.84, .9, .32], [.9, 1, .2]];
  for (const [a, b, z] of T) { const v = w * (a < .17 ? 1.25 - a : a < .4 ? 1 : .8); s.box(x, y - h * b, out * z / 2, v, h * (b - a), out * z, 'b'); }
  const c = y - h * .48, d = h * .075, z = out * .5; const P: V[] = [[x - d, c, z], [x, c - d, z], [x + d, c, z], [x, c + d, z]], m: V = [x, c, z + d * .7]; P.forEach((p, k) => s.tri(p, P[(k + 1) % 4], m));
}
export type Mood = 'dark' | 'lit' | 'room';
export const mood = (k: number, j: number, lit: number): Mood => rnd(k * 3 + 1, j * 5 + 2) < lit ? 'lit' : 'dark';
export function casement(s: Shape, x: number, w: number, a: number, b: number, rise: number, z: number, k: number, m: Mood, kind = 0) {
  const r = rnd(k, 17), q = rnd(k, 71), l = x - w / 2, e = x + w / 2, near = !s.lod, y = a + (b - a) * .5, pane: Paint = m === 'dark' ? { c: 0x25272a, s: PANE, win: [1, 1, .2 + r * .1, r], rough: .3, metal: 1, glow: 0 } : { c: [0x4a4334, 0x46402f, 0x484438][k % 3], s: LAMP, rough: .16, glow: .42 + r * .25 };
  const blind = m === 'room' ? q < .5 : q < .6, d = b - (b - a) * (m === 'room' ? .1 + r * .5 : .12 + r * .6), cloth: Paint = m === 'dark' ? { c: [0x8d8c86, 0x7c7d7c, 0x99917f][k % 3], rough: .7 } : { c: [0xb9ad92, 0xa7a9a6, 0xb39a78][k % 3], s: LAMP, rough: .8, glow: .025 };
  if (!near) {
    const h = b - rise, c = (h - a) / (b - a), i = rise > .01 ? w * .2 : 0; s.paint(m === 'dark' ? { ...pane, win: [.9, .96, .2 + r * .1, r] } : m === 'room' ? tone(kind) : { c: [0x8b8371, 0x7f8587, 0x7d6a58][k % 3], s: LAMP, rough: .3, glow: .035 }); s.quad([l, a, .03], [e, a, .03], [e, h, .03], [l, h, .03], [0, 0, 1, c]); if (i) s.quad([l, h, .03], [e, h, .03], [e - i, b, .03], [l + i, b, .03], [0, c, 1, 1]);
    if (blind && d < h) { s.paint(cloth); plain(s, l + .06, e - .06, d, h, .05); } s.paint(FRAME); plain(s, l, e, y - .03, y + .03, .06); return;
  }
  if (m === 'dark') { s.paint(pane); s.quad([l, a, z], [e, a, z], [e, y, z], [l, y, z], [0, 0, 1, .5]); s.quad([l, y, z + .035], [e, y, z + .035], [e, b, z + .035], [l, b, z + .035], [0, .5, 1, 1]); }
  if (m === 'lit') nook(s, l, e, a, b, z - .02, k);
  if (blind) { s.paint(cloth); plain(s, l, e, d, b, z + .042); s.paint({ ...cloth, ao: .5 }); s.box((l + e) / 2, d - .02, z + .042, w, .03, .02, ''); }
  s.paint(FRAME); const t = .065; band(s, arc(x, w - t * 2, a, b - t, rise * .9), t, z, z + .075); s.box(x, a, z + .03, w, .09, .07, 'bu'); s.box(x, y - .03, z + .045, w - t, .055, .08, 'b');
}
export function sill(s: Shape, x: number, w: number, y: number, z: number) { s.quad([x - w / 2, y - .1, .09], [x + w / 2, y - .1, .09], [x + w / 2, y + .015, z], [x - w / 2, y + .015, z]); s.box(x, y - .24, .045, w + .16, .14, .09, 'b'); }
export function louvres(s: Shape, x: number, w: number, a: number, b: number, z: number) { s.paint({ c: 0x101113, rough: .9 }); plain(s, x - w / 2, x + w / 2, a, b, z - .08); s.paint(iron({ c: 0x34383a })); const n = Math.max(2, Math.round((b - a) / .1)); for (let k = 0; k < n; k++) { const y = a + (k + .2) * (b - a) / n; s.quad([x - w / 2, y, z + .03], [x + w / 2, y, z + .03], [x + w / 2, y + .075, z - .05], [x - w / 2, y + .075, z - .05]); } }
export function screen(s: Shape, X: number[], y0: number, y1: number, y2: number) {
  const a = X[0] - .42, b = X[2] + .42, z = .72, D = s.lod > 1 ? .4 : z;
  s.paint(DARK); ledge(s, a, b, D, y0 - .42, .42, .16); if (s.lod > 1) return;
  s.paint(TRIM); for (const x of X) stepped(s, x, y0 - .4, 1.5, .8, .46); s.box((a + b) / 2, y0 - .82, .18, b - a, .4, .36, 'b');
  for (const x of X) { s.box(x, y0, .44, .62, .22, .62, 'u'); s.box(x, y0 + .22, .44, .5, y1 - y0 - .92, .5, 'tu'); if (!s.lod) for (let k = 0; k < 5; k++) s.box(x - .18 + k * .09, y0 + .42, .7, .045, y1 - y0 - 1.35, .03, 'b'); s.box(x, y1 - .7, .44, .62, .14, .62, ''); }
  s.paint(DARK); ledge(s, a + .1, b - .1, .66, y1 - .56, .5, .14); for (const x of X) ledge(s, x - .34, x + .34, .76, y1 - .52, .5, .13);
  s.paint(TRIM); for (const x of X) { s.box(x, y1 - .06, .44, .66, .3, .66, 'u'); column(s, x, y1 + .24, .44, .245, y2 - y1 - .94); }
  s.box((a + b) / 2, y2 - .7, .44, b - a - .3, .26, .42, ''); s.paint(DARK); ledge(s, a + .1, b - .1, .66, y2 - .44, .4, .14); for (const x of X) ledge(s, x - .34, x + .34, .76, y2 - .46, .46, .13);
}
export function gable(s: Shape, x: number, y: number, foot: number, deep = .42) {
  const h: P2[] = [[2.05, 0], [1.75, .2], [1.62, .55], [1.56, .95], [1.4, 1.3], [1.12, 1.5], [1.04, 1.56], [1.04, 1.86], [.98, 2.2], [.8, 2.58], [.5, 2.86], [.27, 2.94], [.27, 3.2]], use = s.lod > 1 ? h.filter((_, k) => k % 3 === 0) : h, out: P2[] = [...use.map((p): P2 => [x - p[0], y + p[1]]), ...[...use].reverse().map((p): P2 => [x + p[0], y + p[1]])];
  s.paint(STONE); const F = (z: number, back: boolean) => s.at(0, 0, z, () => s.flat(out.map(p => [p[0], -p[1]] as P2), 0, !back), 0, 1, Math.PI / 2); F(0, false); F(-deep, true); s.paint(DARK);
  if (s.lod) { for (let k = 0; k < out.length - 1; k++) { const a = out[k], b = out[k + 1]; s.quad([...a, 0], [...b, 0], [...b, -deep], [...a, -deep]); } } else band(s, out, .11, -deep - .06, .09);
  if (s.lod > 1) return; if (!s.lod) for (let k = 0; k < out.length - 1; k++) { const a = out[k], b = out[k + 1]; s.quad([a[0], a[1] + .02, -deep - .05], [a[0], a[1] + .02, .08], [b[0], b[1] + .02, .08], [b[0], b[1] + .02, -deep - .05]); }
  s.paint(DARK); s.box(x, y + 3.16, -deep / 2, .82, .15, .74, ''); s.box(x, y + 3.31, -deep / 2, .4, .1, .4); s.at(x, y + 3.38, -deep / 2, () => { s.paint(plainStone(STONE, { c: 0x7d7355, soot: .4 })); s.lathe([[.1, 0], [.12, .06], [.24, .16], [.3, .32], [.27, .48], [.15, .6], [0, .64]], s.lod ? 7 : 18, { soft: 60 }); });
  const p = arc(x, .46, foot, y + 1.35, .23); s.paint({ c: 0x1b1d20, s: GLASS, rough: .1 }); s.at(0, 0, .012, () => s.flat(p.map(q => [q[0], -q[1]] as P2), 0, true), 0, 1, Math.PI / 2); if (s.lod) return; s.paint(TRIM); band(s, p, .13, 0, .13); s.box(x, foot - .1, .08, .8, .12, .16, 'b');
}
export function star(s: Shape, x: number, y: number, z: number, r: number) { const p = Array.from({ length: 10 }, (_, k): V => { const a = k / 10 * Math.PI * 2, q = k % 2 ? r * .42 : r; return [x - Math.sin(a) * q, y + Math.cos(a) * q, z]; }), m: V = [x, y, z + r * .28]; p.forEach((a, k) => s.tri(a, p[(k + 1) % 10], m)); }
export function slab(s: Shape, p: P2[], z: number, d: number) { s.at(0, 0, z + d, () => s.flat(p.map(q => [q[0], -q[1]] as P2), 0, true), 0, 1, Math.PI / 2); p.forEach((a, k) => { const b = p[(k + 1) % p.length]; s.quad([...a, z], [...b, z], [...b, z + d], [...a, z + d]); }); }
export function four(s: Shape, x: number, y: number, z: number, h: number, d: number) {
  const B: P2[][] = [[[.04, .5], [.162, .5], [.297, .652], [.287, .768]], [[.34, .5], [.43, .5], [.43, .9], [.34, .81]], [[.485, .84], [.565, .915], [.565, 1], [.53, 1], [.485, .955]], [[.49, .174], [.573, .174], [.573, .87], [.49, .8]],
    [[0, .37], [.44, .37], [.44, .449], [0, .449]], [[.63, .37], [.775, .37], [.775, .449], [.63, .449]], [[.34, .04], [.44, .04], [.44, .319], [.34, .319]], [[.194, .04], [.3, .04], [.3, .12], [.194, .12]], [[.493, .04], [.717, .04], [.717, .12], [.493, .12]]];
  for (const b of B) slab(s, b.map(p => [x + (p[0] - .39) * h, y + (p[1] - .04) / .96 * h] as P2), z, d); if (s.lod) return;
  s.paint(iron({ c: 0x3a3c3e })); for (const [a, b] of [[.12, .41], [.385, .6], [.53, .5], [.7, .41], [.39, .2], [.25, .08], [.6, .08], [.525, .93]]) s.box(x + (a - .39) * h, y + (b - .04) / .96 * h, z / 2, .03, .03, z, 'bf');
}
export function scissors(s: Shape, x: number, y: number, z: number, h: number, lying = false) {
  if (lying) { s.at(x, y, z, () => { const P = (u: number, v: number): V => [(.5 - v) * h, u * h, 0]; blades(s, P); }); return; } blades(s, (u, v) => [x + u * h, y + v * h, z]);
}
function blades(s: Shape, at: (u: number, v: number) => V) {
  const tri = (a: V, b: V, c: V) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? s.tri(a, b, c) : s.tri(b, a, c), face = (a: V, b: V, c: V, d: V) => { tri(a, b, c); tri(a, c, d); };
  for (const q of [-1, 1]) { const P = (u: number, v: number) => at(q * u, v); const A = P(-.02, .42), B = P(.045, .46), C = P(-.17, 1), D = P(-.12, .7); face(A, B, D, C); for (let k = 0; k < 14; k++) { const f = (i: number, r: number) => { const a = i / 14 * Math.PI * 2; return at(q * .15 + Math.cos(a) * r * .78, .17 + Math.sin(a) * r); }; face(f(k, .1), f(k, .155), f(k + 1, .155), f(k + 1, .1)); } const E = P(.02, .44), G = P(.08, .4), H = P(.14, .3), I = P(.08, .3); face(I, H, G, E); }
}
export function doors(s: Shape, x: number, w: number, a: number, b: number, z: number, paint: Paint, glass0 = 1) {
  s.paint(paint); plain(s, x - w / 2, x + w / 2, a, b, z); if (s.lod) return; const h = b - a, n = w > 1.3 ? 2 : 1, g = w / n; for (let k = 0; k < n; k++) { const c = x - w / 2 + (k + .5) * g; for (const [u, v] of [[.05, .3], [.34, .6], [.64, .95]]) { const gl = u >= glass0; s.paint(gl ? { c: 0x3a3122, s: LAMP, glow: .06, rough: .15 } : { ...paint, ao: .6 }); plain(s, c - g / 2 + .13, c + g / 2 - .13, a + u * h, a + v * h, z + .006); if (!gl) { fielded(s, c - g / 2 + .11, a + u * h, c + g / 2 - .11, a + v * h, z + .006, { ...paint, rough: .5 }); continue; } s.paint(paint); band(s, [[c - g / 2 + .13, a + u * h], [c - g / 2 + .13, a + v * h], [c + g / 2 - .13, a + v * h], [c + g / 2 - .13, a + u * h]], .05, z, z + .035); if (gl) for (const e of [-.16, 0, .16]) s.box(c + e * g, a + u * h, z + .02, .025, (v - u) * h, .03, 'btu'); } s.paint({ c: 0x8d8a82, rough: .3, metal: .8 }); const e = n > 1 ? (k ? -1 : 1) : 1; s.rod([c + e * (g / 2 - .08), a + .95, z + .06], [c + e * (g / 2 - .08), a + 1.25, z + .06], .016, 6); }
  s.paint({ ...paint, ao: .3 }); plain(s, x - .008, x + .008, a, b, z + .008);
}
export function steps(s: Shape, x: number, w: number, g: number, f: number, z0: number, deep: number) { const n = Math.max(1, Math.round((f - g) / .16)), h = (f - g) / n; s.paint(step({ c: 0x8f8a80 })); for (let k = 0; k < n; k++) { const z = z0 - k * .3, y = g + (k + 1) * h; s.quad([x - w / 2, y - h - .02, z], [x + w / 2, y - h - .02, z], [x + w / 2, y, z], [x - w / 2, y, z]); s.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y, k === n - 1 ? -deep : z - .3], [x - w / 2, y, k === n - 1 ? -deep : z - .3]); } }
