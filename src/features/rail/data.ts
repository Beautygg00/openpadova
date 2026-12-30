import type { Packed } from '../../core/unpack';
export const CELL = 256, LIVE = 1, TUNNEL = 2, RUNNING = 4, YARD = 8, WALL = 1, ABUT = 2, CUT = 3, GIRDER = 4;
 
export const RAIL = .17, PLAT = .915, WIRE = 4.87, CARRY = 6.25;
export type Rail = ReturnType<typeof decode>;
export function decode(p: Packed) {
  const a = p.a as any, sum = (d: ArrayLike<number>, k = 1) => { const o = new Float64Array(d.length); let s = 0; for (let i = 0; i < d.length; i++) { s += d[i]; o[i] = s * k; } return o; }, off = (n: ArrayLike<number>, w = 1) => { const o = new Int32Array(n.length + 1); for (let i = 0; i < n.length; i++) o[i + 1] = o[i] + n[i] * w; return o; }, m = (d: ArrayLike<number>, k = .01) => Float64Array.from(d as any, (v: number) => v * k);
  const x = sum(a.p_x, .01), z = sum(a.p_z, .01), y = sum(a.p_y, .01), at = off(a.t_n), seg = new Map<string, number[]>(), key = (u: number, w: number) => `${Math.floor(u / CELL)}_${Math.floor(w / CELL)}`, put = (o: Map<string, number[]>, k: string, v: number) => { const l = o.get(k); l ? l.push(v) : o.set(k, [v]); };
    const of = new Uint16Array(x.length);
  for (let t = 0; t < a.t_n.length; t++) for (let k = at[t]; k < at[t + 1]; k++) { of[k] = t; if (k + 1 < at[t + 1] && !(a.t_f[t] & TUNNEL)) put(seg, key((x[k] + x[k + 1]) / 2, (z[k] + z[k + 1]) / 2), k); }
  const w = m(a.w_p), o = m(a.o_p), q = m(a.o_q), h = m(a.h_p), g = m(a.g_p), s = m(a.s_p), f = m(a.f_p), walls = new Map<string, number[]>(), posts = new Map<string, number[]>(), spans = new Map<string, number[]>(), signs = new Map<string, number[]>(), tops = new Map<string, number[]>(), plats = new Map<string, number[]>(), ringAt = off(a.s_n, 3), polyAt = off(a.s_r), platAt = off(a.f_n);
  for (let k = 0; k < a.w_k.length; k++) put(walls, key((w[k * 8] + w[k * 8 + 2]) / 2, (w[k * 8 + 1] + w[k * 8 + 3]) / 2), k); for (let k = 0; k < a.o_k.length; k++) put(posts, key(o[k * 3], o[k * 3 + 1]), k); for (let k = 0; k < a.h_s.length; k += 2) { const i = a.h_s[k] * 3, j = a.h_s[k + 1] * 3; put(spans, key((h[i] + h[j]) / 2, (h[i + 1] + h[j + 1]) / 2), k / 2); }
  for (let k = 0; k < a.g_k.length; k++) put(signs, key(g[k * 3], g[k * 3 + 1]), k); for (let k = 0; k < a.s_r.length; k++) { const i = ringAt[polyAt[k]]; put(tops, key(s[i], s[i + 1]), k); } for (let k = 0; k < a.f_n.length; k++) { let u = 0, v = 0; for (let i = platAt[k]; i < platAt[k + 1]; i++) { u += f[i * 3]; v += f[i * 3 + 1]; } put(plats, key(u / a.f_n[k], v / a.f_n[k]), k); }
  const holds: number[][] = Array.from({ length: a.o_k.length }, () => []); for (let k = 0; k < a.h_o.length; k++) holds[a.h_o[k]].push(k);
  return { meta: p.meta as any, x, y, z, at, of, flag: a.t_f as Uint8Array, reach: a.p_w as Uint8Array, bits: a.p_f as Uint8Array, seg, w, wk: a.w_k as Uint8Array, wr: a.w_r as Uint16Array, ws: a.w_s as Uint8Array, walls, o, q, ok: a.o_k as Uint8Array, posts, h, hs: a.h_s as Uint16Array, holds, spans, g, gy: a.g_y as Float32Array, gk: a.g_k as Uint8Array, gv: a.g_v as Uint8Array, signs, s, sd: a.s_d as Uint8Array, ringAt, polyAt, tops, f, fe: a.f_e as Uint8Array, fs: a.f_s as Uint8Array, ff: a.f_f as Uint8Array, platAt, plats, a };
}
