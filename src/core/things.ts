import { T, type Mesh, type TileData } from './tile';
export const FROM = 1700, TO = 2025, ROOM = 128, FINE = 64; const S = 2, N = T * S;
const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v))), at = (v: number) => Math.max(0, Math.min(65535, Math.round((v + ROOM) * FINE))), dice = (a: number, b: number) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return (h ^ h >>> 16) >>> 24; };
export function things(t: TileData, built: any) {
    const a = t.a, own = new Int32Array(N * N).fill(-1), said: number[] = [];
  if (a.b_h) for (let b = 0, r = 0, p = 0; b < a.b_h.length; b++) {
    const c = a.b_ring[r], first = p; for (let q = 0; q < a.b_rings[b]; q++) p += a.b_ring[r++]; let x = 0, z = 0, z0 = 1e9, z1 = -1e9; const X: number[] = [], Z: number[] = []; for (let k = 0; k < c; k++) { const u = a.b_pts[(first + k) * 2] / 50, v = a.b_pts[(first + k) * 2 + 1] / 50; X.push(u * S); Z.push(v * S); x += u / c; z += v / c; z0 = Math.min(z0, v * S); z1 = Math.max(z1, v * S); }
    const y = a.b_year[b] || (a.b_mat?.[b] === 2 ? 1902 : a.b_mat?.[b] === 1 ? 1870 : a.b_mat?.[b] === 7 ? 1998 : 1965); said.push(x, z, byte((y - FROM) / (TO - FROM) * 255), dice(x * 7 + t.x0, z * 7 + t.z0));
    for (let j = Math.max(0, Math.floor(z0)); j <= Math.min(N - 1, Math.ceil(z1)); j++) { const cut: number[] = [], v = j + .5; for (let k = 0; k < c; k++) { const l = (k + 1) % c; if (Z[k] > v !== Z[l] > v) cut.push(X[k] + (X[l] - X[k]) * (v - Z[k]) / (Z[l] - Z[k])); } cut.sort((q, w) => q - w); for (let k = 0; k + 1 < cut.length; k += 2) for (let i = Math.max(0, Math.round(cut[k])); i < Math.min(N, Math.round(cut[k + 1])); i++) own[j * N + i] = b; }
  }
  const inside = own.slice(); for (let n = 0; n < 3 * S; n++) { const was = own.slice(); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; if (was[o] >= 0) continue; own[o] = i && was[o - 1] >= 0 ? was[o - 1] : i < N - 1 && was[o + 1] >= 0 ? was[o + 1] : j && was[o - N] >= 0 ? was[o - N] : j < N - 1 ? was[o + N] : -1; } }
  const map = new Uint8Array(T * T * 4); for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) { const q = (j * S + 1) * N + i * S + 1, b = own[q] * 4, o = (j * T + i) * 4; if (b < 0) continue; map[o] = byte(said[b] - i - .5 + 128); map[o + 1] = byte(said[b + 1] - j - .5 + 128); map[o + 2] = said[b + 2]; map[o + 3] = said[b + 3] & 252 | (inside[q] < 0 ? 1 : 2); }
  for (const [name, v] of Object.entries(built)) if (name !== 'ground') each(v, m => mark(m, t, own, said)); built.things = map;
}
function each(v: any, f: (m: Mesh) => void, deep = 0) { if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || deep > 3) return; if (v.attrs) { if (v.attrs.position?.array instanceof Float32Array && v.attrs.position.size === 3 && Object.keys(v.attrs).length < 8) f(v); return; } for (const x of Array.isArray(v) ? v.length < 60 ? v : [] : Object.values(v)) each(x, f, deep + 1); }
function mark(m: Mesh, t: TileData, own: Int32Array, said: number[]) {
  const P = m.attrs.position.array as Float32Array, n = P.length / 3, I = m.index, count = I ? I.length : n, up = new Int32Array(n); for (let k = 0; k < n; k++) up[k] = k; const root = (k: number) => { while (up[k] !== k) k = up[k] = up[up[k]]; return k; };
  if (I) for (let k = 0; k < count; k += 3) { const a = root(I[k]), b = root(I[k + 1]); if (a !== b) up[b] = a; const c = root(I[k + 2]), d = root(a); if (c !== d) up[c] = d; }
  const who = new Int32Array(n).fill(-1), votes = new Int32Array(n);
  for (let k = 0; k < count; k += 3) {
    const a = (I ? I[k] : k) * 3, b = (I ? I[k + 1] : k + 1) * 3, c = (I ? I[k + 2] : k + 2) * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, nz = ux * vy - uy * vx, l = Math.hypot(nx, nz) || 1, x = (P[a] + P[b] + P[c]) / 3 - nx / l * .3, z = (P[a + 2] + P[b + 2] + P[c + 2]) / 3 - nz / l * .3;
    const h = own[Math.max(0, Math.min(N - 1, Math.floor(z * S))) * N + Math.max(0, Math.min(N - 1, Math.floor(x * S)))], r = root(a / 3); if (votes[r] === 0) { who[r] = h; votes[r] = 1; } else votes[r] += who[r] === h ? 1 : -1;
  }
  const out = new Uint16Array(n * 4); for (let k = 0; k < n; k++) { const r = root(k), h = who[r] * 4, o = k * 4, x = h < 0 ? P[r * 3] : said[h], z = h < 0 ? P[r * 3 + 2] : said[h + 1]; out[o] = at(x); out[o + 1] = at(z); out[o + 2] = (h < 0 ? 230 : said[h + 2]) * 257; out[o + 3] = (h < 0 ? dice(x / 12 + t.x0, z / 12 + t.z0) : said[h + 3]) * 257; }
  m.attrs.thing = { array: out, size: 4, norm: true };
}
