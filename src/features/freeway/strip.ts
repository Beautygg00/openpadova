import { Shape, PAINT, type P3 } from '../bridges/shape';
export interface Way { id: number; name: string; pts: Float32Array; at: Float32Array; len: number; ys?: Float32Array; wl: number; wr: number; lanes: number; link: boolean; deck: boolean;   theirs: boolean }
export interface Sect { x: number; y: number; z: number; rx: number; rz: number; s: number; dl: number; dr: number }
export const spans = (w: Way, x: number, z: number) => { if (!w.theirs) return false; const u = (z + 130) * .99985 - (x + 2348) * .01724; return u > -47 && u < 221; };
export const MOTORWAY = (cls: string, name: string) => cls === 'motorway' || cls === 'motorway_link' || name === 'Clydeside Expressway';
export function levelOf(w: Way, s: number) { const y = w.ys!, f = Math.min(Math.max(s / (w.len || 1), 0), 1), t = f * (y.length - 1), k = Math.min(t | 0, y.length - 2); return y[k] + (y[k + 1] - y[k]) * (t - k); }
export function sections(w: Way, height: (s: number, x: number, z: number) => number, step: number, from = 0, to = w.len): Sect[] {
  const ss = [from, to], m = w.at.length; for (const s of w.at) if (s > from && s < to) ss.push(s); for (let s = from + step; s < to; s += step) ss.push(s); ss.sort((a, b) => a - b);
  const out: Sect[] = [], dir = (k: number) => { const x = w.pts[k * 2 + 2] - w.pts[k * 2], z = w.pts[k * 2 + 3] - w.pts[k * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; }; let k = 0, was = -9;
  for (const s of ss) {
    if (s - was < .3 && s !== to) continue; was = s; while (k < m - 2 && w.at[k + 1] <= s + 1e-4) k++; const d = dir(k), e = s - w.at[k], a = e < 1e-3 && k > 0 ? dir(k - 1) : d; let x = a[0] + d[0], z = a[1] + d[1]; const l = Math.hypot(x, z) || 1; x /= l; z /= l; const c = 1 / Math.max(.7, x * d[0] + z * d[1]);
    const px = w.pts[k * 2] + d[0] * e, pz = w.pts[k * 2 + 1] + d[1] * e; out.push({ x: px, y: height(s, px, pz), z: pz, rx: -z * c, rz: x * c, s, dl: 0, dr: 0 });
  }
  return out;
}
export const at = (w: { wl: number; wr: number }, q: Sect, v: number, dy = 0): P3 => [q.x + q.rx * v, q.y + dy + (v < 0 ? q.dl * Math.min(-v / w.wl, 1) : q.dr * Math.min(v / w.wr, 1)), q.z + q.rz * v];
export function surface(sh: Shape, w: Way, a: Sect, b: Sect, lift = 0) {
  const W = w.wl + w.wr, lanes = Math.max(1, Math.min(8, w.lanes || 2)), code = lanes + (!w.link && W - lanes * 3.5 > 2.6 ? 32 : 0);
  for (const [v0, v1] of [[-w.wl, 0], [0, w.wr]]) sh.quad(at(w, a, v0, lift), at(w, a, v1, lift), at(w, b, v1, lift), at(w, b, v0, lift), [[v0 + w.wl, a.s, W, code], [v1 + w.wl, a.s, W, code], [v1 + w.wl, b.s, W, code], [v0 + w.wl, b.s, W, code]]);
}
export function guardrail(sh: Shape, w: Way, a: Sect, b: Sect, v: number, face: number) {
  const prof = [[0, .45], [face * .07, .53], [0, .61], [face * .07, .69], [0, .76]];
  for (let k = 0; k + 1 < prof.length; k++) { const [u0, y0] = prof[k], [u1, y1] = prof[k + 1], A = at(w, a, v + u0, y0), B = at(w, b, v + u0, y0), C = at(w, b, v + u1, y1), D = at(w, a, v + u1, y1); sh.tint(PAINT.silver, k % 2 ? .95 : .8); face > 0 ? sh.quad(A, B, C, D) : sh.quad(B, A, D, C); sh.tint(PAINT.silver2, .65); face > 0 ? sh.quad(B, A, D, C) : sh.quad(A, B, C, D); }
  const n = Math.max(1, Math.round((b.s - a.s) / 2)); for (let j = 0; j < n; j++) { const f = (j + .5) / n, A = at(w, a, v - face * .06), B = at(w, b, v - face * .06), x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, z = A[2] + (B[2] - A[2]) * f; sh.tint(PAINT.silver2, .7).block(x - .05, y - .15, z - .05, x + .05, y + .74, z + .05, 'v'); }
}
export function wall(sh: Shape, w: Way, a: Sect, b: Sect, v: number) {
  const prof = [[-.3, -.02], [-.27, .1], [-.13, .32], [-.09, .9], [.09, .9], [.13, .32], [.27, .1], [.3, -.02]];
  for (let k = 0; k + 1 < prof.length; k++) { const [u0, y0] = prof[k], [u1, y1] = prof[k + 1]; sh.tint(PAINT.pale, k < 1 || k > 5 ? .65 : k === 3 ? 1 : .88); sh.quad(at(w, a, v + u0, y0), at(w, a, v + u1, y1), at(w, b, v + u1, y1), at(w, b, v + u0, y0)); }
}
