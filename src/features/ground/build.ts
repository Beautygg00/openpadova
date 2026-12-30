import { CELL, GRASS, KERB as LIFT, MIXED, N, PATH, PITCH, PLAZA, ROAD, SERVICE, T, WALK, WATER, WOOD, YARD, lift, type Mesh, type TileData } from '../../core/tile';
import { BAND, BASIN, BED, DOUBLE, EDGE, FOOT, HEAD, HIGH, KERB, LINE, MAT, MOST, NEAR, PATCH, PLATE, PLOT, RAMP, ROOM, SURF, SYM, WIDE, dec, enc, marksOf, ready } from './marks';
import { patches, ready as gardens, yard } from '../../core/yards'; import { OPEN, opened } from '../../core/open'; import { kerbs, type Line } from './kerbs'; import { heaps, MUCH } from './heap'; import { feet, floorOf, plainer } from '../seams/foot';
  export const after = true;
await ready; await gardens;
 
export const FACE = 11, WALL = 12;
 
export const CELLS = { COVER: 40, ROUND: 41, GULLY: 42, CHAMBER: 43, WATER: 44, GAS: 45, HYDRANT: 46, SLUICE: 47, CHEQUER: 48, TRAY: 50, CABLE: 52 } as const;
 
export const OFTEN = { repair: 11, taken: [.04, .3, .55, .8], gully: [24, 38], trench: .34, cover: 14 };
 
const ASPHALT = 0, FOOTWAY = 1, SETTS = 4, OLD = 13, CONCRETE = 17, WHIN = 22, SMA = 23;
 
const FAR = [0, 1, 1, 2, 3, 1, 1, 0];
interface Ramp { x: number; z: number;   nx: number; nz: number; hw: number; deep: number; flare: number; what: number }
const LIP = .016;
 
const FAMILY: Record<number, number> = { [YARD]: 1, [GRASS]: 2, [WOOD]: 2, [PATH]: 3, [PLAZA]: 4, [PITCH]: 5, [SERVICE]: 6, [WALK]: 6 };
 
const dropAt = (rs: Ramp[] | undefined, x: number, z: number) => { let m = 0; if (rs) for (const r of rs) { const ex = x - r.x, ez = z - r.z, u = ex * r.nx + ez * r.nz, v = Math.abs(ex * -r.nz + ez * r.nx), f = 1 - Math.max(0, u) / r.deep - Math.max(0, v - r.hw) / r.flare - Math.max(0, -.3 - u) / .5; if (f > m) m = f; } return Math.min(m, 1) * (LIFT - LIP); };
 
const creases = (r: Ramp): [number, number, number][] => { const tx = -r.nz, tz = r.nx, o = r.x * r.nx + r.z * r.nz, w = r.x * tx + r.z * tz, a = 1 + o / r.deep + r.hw / r.flare; return [[r.nx, r.nz, o], [r.nx, r.nz, o + r.deep], [r.nx, r.nz, o - .3], [r.nx, r.nz, o - .8], [tx, tz, w + r.hw], [tx, tz, w - r.hw], [r.nx / r.deep + tx / r.flare, r.nz / r.deep + tz / r.flare, a + w / r.flare], [r.nx / r.deep - tx / r.flare, r.nz / r.deep - tz / r.flare, a - w / r.flare]]; };
 
function split(p: number[], nx: number, nz: number, c: number): [number[], number[]] {
  const a: number[] = [], b: number[] = [], n = p.length; let lo = 0, hi = 0; for (let i = 0; i < n; i += 2) { const d = nx * p[i] + nz * p[i + 1] - c; if (d < lo) lo = d; if (d > hi) hi = d; } if (hi < 1e-6) return [p, a]; if (lo > -1e-6) return [a, p];
  for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, x = p[i], z = p[i + 1], X = p[j], Z = p[j + 1], d = nx * x + nz * z - c, D = nx * X + nz * Z - c; if (d <= 1e-6) a.push(x, z); if (d >= -1e-6) b.push(x, z); if (d < -1e-6 && D > 1e-6 || d > 1e-6 && D < -1e-6) { const f = d / (d - D), mx = x + (X - x) * f, mz = z + (Z - z) * f; a.push(mx, mz); b.push(mx, mz); } }
  return [a.length >= 6 ? a : [], b.length >= 6 ? b : []];
}
const hash = (a: number, b: number) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
 
let P = new Float32Array(3 * 60000), Q = new Int8Array(4 * 60000), C = new Uint8Array(4 * 60000), I = new Uint32Array(300000), nP = 0, nI = 0; const corners = new Int32Array(65 * 65 * 11);
const point = (x: number, y: number, z: number, nx: number, ny: number, nz: number, c: number, e: number) => { if (nP * 4 >= C.length) { const p = P, q = Q, o = C; P = new Float32Array(p.length * 2); P.set(p); Q = new Int8Array(q.length * 2); Q.set(q); C = new Uint8Array(o.length * 2); C.set(o); } const a = nP * 3, b = nP * 4; P[a] = x; P[a + 1] = y; P[a + 2] = z; Q[b] = nx * 127; Q[b + 1] = ny * 127; Q[b + 2] = nz * 127; Q[b + 3] = 0; C[b] = c; C[b + 1] = e; C[b + 2] = 0; C[b + 3] = 0; return nP++; };
const tri = (a: number, b: number, c: number) => { if (nI + 3 > I.length) { const o = I; I = new Uint32Array(o.length * 2); I.set(o); } I[nI] = a; I[nI + 1] = b; I[nI + 2] = c; nI += 3; };
export function build(t: TileData, lod: 0 | 1, built: any = {}): { ground: Mesh;   stones: Mesh | null; data: Uint32Array; litter: Float32Array | null; kinds: Uint8Array | null; ramps: Float32Array | null } {
  const cell = opened(t.i, t.j, t.a.cell as Uint8Array), holes = OPEN[`${t.i}_${t.j}`], gp = t.a.gp as Uint16Array, gi = t.a.gi, q = T / 65535, nn = [0, 0, 0], M = marksOf(t.i, t.j, t.a), near = lod === 0;
   
  const ramps: Ramp[] = [], by = new Map<number, Ramp[]>(), over = (x: number, z: number, r: number, f: (k: number) => void) => { for (let c = Math.max(0, Math.floor((x - r) / CELL)); c <= Math.min(N - 1, Math.floor((x + r) / CELL)); c++) for (let w = Math.max(0, Math.floor((z - r) / CELL)); w <= Math.min(N - 1, Math.floor((z + r) / CELL)); w++) f(w * N + c); };
   
  const sides: [number, number, number, number, number, number][] = [], kp = t.a.kp as Int16Array, ks = t.a.ks as Uint16Array;
  const slope = (r: Ramp) => { ramps.push(r); over(r.x, r.z, r.hw + r.deep + .4, c => { const v = by.get(c); v ? v.push(r) : by.set(c, [r]); }); };
  if (near) for (let k = M.at; k < M.at + M.n; k++) {
    const w2 = M.w[2][k]; if ((w2 & 255) !== RAMP) continue; const a = M.w[0][k], b = M.w[1][k], x = dec(a & 65535), z = dec(a >>> 16), dx = dec(b & 65535) - x, dz = dec(b >>> 16) - z, l = Math.hypot(dx, dz) || 1, what = w2 >>> 8 & 255, hw = (w2 >>> 16) / 1000;
    slope({ x, z, nx: dx / l, nz: dz / l, hw, deep: l, flare: what === 2 ? .5 : .42, what });
  }
  const rampsAt = (x: number, z: number) => by.get(Math.min(Math.max(z / CELL | 0, 0), N - 1) * N + Math.min(Math.max(x / CELL | 0, 0), N - 1));
   
  const nv = gp.length / 2; nP = nI = 0;
   
  const V = M.variant, thick = (c: number, r: number) => V![Math.min(Math.max(r, 0), 63) * 64 + Math.min(Math.max(c, 0), 63)] > 191 ? 1 : 0, brush = (x: number, z: number) => { if (!V) return 0; const u = x / CELL - .5, v = z / CELL - .5, c = Math.floor(u), r = Math.floor(v), a = u - c, b = v - r; return (thick(c, r) * (1 - a) + thick(c + 1, r) * a) * (1 - b) + (thick(c, r + 1) * (1 - a) + thick(c + 1, r + 1) * a) * b; };
  const put = (x: number, z: number, c: number, rs?: Ramp[], gx = 0, gz = 0, extra = 0, high = NaN) => { const X = t.x0 + x, Z = t.z0 + z; t.normal(X, Z, nn); const nx = nn[0] + gx, nz = nn[2] + gz, l = Math.hypot(nx, nn[1], nz), n = point(x, (high === high ? high : t.height(X, Z)) + lift(c) - (rs && c !== ROAD ? dropAt(rs, x, z) : 0), z, nx / l, nn[1] / l, nz / l, c, extra); if (c === GRASS || c === WOOD) C[n * 4 + 2] = brush(x, z) * 255; return n; };
  const face = (a: number, b: number, d: number) => { (P[b * 3 + 2] - P[a * 3 + 2]) * (P[d * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[d * 3 + 2] - P[a * 3 + 2]) > 0 ? tri(a, b, d) : tri(a, d, b); };
   
  const cut = (poly: number[], c: number, rs: Ramp[]) => {
    const [ax, az, bx, bz, ex, ez] = poly, ha = t.height(t.x0 + ax, t.z0 + az), hb = t.height(t.x0 + bx, t.z0 + bz) - ha, he = t.height(t.x0 + ex, t.z0 + ez) - ha, D = (bx - ax) * (ez - az) - (bz - az) * (ex - ax) || 1e-9, high = (x: number, z: number) => ha + (hb * ((x - ax) * (ez - az) - (z - az) * (ex - ax)) + he * ((bx - ax) * (z - az) - (bz - az) * (x - ax))) / D;       
    let all = [poly]; for (const r of rs) {
      const tx = -r.nz, tz = r.nx, o = r.x * r.nx + r.z * r.nz, w = r.x * tx + r.z * tz; let u0 = 99, u1 = -99, v0 = 99, v1 = -99; for (let k = 0; k < 6; k += 2) { const u = poly[k] * r.nx + poly[k + 1] * r.nz - o, v = poly[k] * tx + poly[k + 1] * tz - w; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
      if (u0 > r.deep || u1 < -.8 || v0 > r.hw + r.flare || v1 < -r.hw - r.flare) continue;
      for (const [nx, nz, c] of creases(r)) { const next: number[][] = []; for (const p of all) for (const q of split(p, nx, nz, c)) if (q.length) next.push(q); all = next; }
    }
    for (const p of all) { let x = 0, z = 0; const n = p.length, e = .002, v: number[] = []; for (let k = 0; k < n; k += 2) { x += p[k] * 2 / n; z += p[k + 1] * 2 / n; } const gx = (dropAt(rs, x + e, z) - dropAt(rs, x - e, z)) / e / 2, gz = (dropAt(rs, x, z + e) - dropAt(rs, x, z - e)) / e / 2; for (let k = 0; k < n; k += 2) v.push(put(p[k], p[k + 1], c, rs, gx, gz, 0, high(p[k], p[k + 1]))); for (let k = 2; k < v.length; k++) face(v[0], v[k - 1], v[k]); }
  };
  const snap = (v: number) => { const g = Math.round(v / CELL) * CELL; return Math.abs(v - g) < .005 ? g : v; };        
  const cover = new Float32Array(4096), id = new Int32Array(nv).fill(-1); for (const [c, s, n] of t.meta.groups) if (c !== WATER) for (let k = s; k < s + n; k += 3) {
    const v = [gi[k], gi[k + 1], gi[k + 2]], x = v.map(a => snap(gp[a * 2] * q)), z = v.map(a => snap(gp[a * 2 + 1] * q)); if (holes?.includes(Math.min((z[0] + z[1] + z[2]) / 12 | 0, 63) * 64 + Math.min((x[0] + x[1] + x[2]) / 12 | 0, 63))) continue; cover[Math.min((z[0] + z[1] + z[2]) / 12 | 0, 63) * 64 + Math.min((x[0] + x[1] + x[2]) / 12 | 0, 63)] += Math.abs((x[1] - x[0]) * (z[2] - z[0]) - (z[1] - z[0]) * (x[2] - x[0])) / 2; const rs = c === ROAD || !by.size ? undefined : rampsAt((x[0] + x[1] + x[2]) / 3, (z[0] + z[1] + z[2]) / 3); if (rs) { cut([x[0], z[0], x[1], z[1], x[2], z[2]], c, rs); continue; }
    for (let a = 0; a < 3; a++) if (id[v[a]] < 0) id[v[a]] = put(x[a], z[a], c); face(id[v[0]], id[v[1]], id[v[2]]); }
  corners.fill(-1); const corner = (c: number, r: number, k: number) => { const key = (r * 65 + c) * 11 + k; return corners[key] < 0 ? (corners[key] = put(c * CELL, r * CELL, k)) : corners[key]; };
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const k = cell[r * N + c]; if (k === MIXED || k === WATER) continue; const rs = k === ROAD ? undefined : by.get(r * N + c), x = c * CELL, z = r * CELL; if (rs) { cut([x, z, x + CELL, z, x + CELL, z + CELL], k, rs); cut([x, z, x + CELL, z + CELL, x, z + CELL], k, rs); continue; } const a = corner(c, r, k), b = corner(c + 1, r, k), d = corner(c, r + 1, k), e = corner(c + 1, r + 1, k); tri(a, d, b); tri(b, d, e); }
   
  if (near) {
     
    const low = new Float32Array(33 * 33), flat = Float32Array.from(low, (_, k) => t.height(t.x0 + k % 33 * 8, t.z0 + (k / 33 | 0) * 8)); for (let r = 0; r < 65; r++) for (let c = 0; c < 65; c++) { if (!(r & 1 || c & 1)) continue; const a = (r >> 1) * 33 + (c >> 1), b = a + (c & 1), d = a + (r & 1) * 33, e = d + (c & 1), over = (r & c & 1 ? flat[b] + flat[d] : flat[a] + flat[e]) / 2 - t.height(t.x0 + c * 4, t.z0 + r * 4) - .25; if (over > 0) for (const k of [a, b, d, e]) if (low[k] < over) low[k] = over; }
    const at = new Int32Array(33 * 33).fill(-1), v = (c: number, r: number) => { const k = r * 33 + c; if (at[k] < 0) at[k] = put(c * 8, r * 8, SERVICE, undefined, 0, 0, 0, flat[k] - .5 - low[k]); return at[k]; }; for (let r = 0; r < 32; r++) for (let c = 0; c < 32; c++) { let wet = false; for (let a = r * 2; a < r * 2 + 2; a++) for (let b = c * 2; b < c * 2 + 2; b++) { const k = a * 64 + b; if (cell[k] === WATER || cell[k] === MIXED && cover[k] < 15.9) wet = true; } if (!wet) { tri(v(c, r), v(c, r + 1), v(c + 1, r)); tri(v(c + 1, r), v(c, r + 1), v(c + 1, r + 1)); } } }
   
  const has = new Uint8Array(4096); for (let k = 0; k < 4096; k++) has[k] = cell[k] === MIXED ? 7 : cell[k] === ROAD ? 1 : cell[k] === WALK ? 2 : cell[k] === WATER ? 0 : 4; const rc: number[] = [], rp: number[] = [], w0: number[] = [], w1: number[] = [], w2: number[] = [], w3: number[] = [];
  const add = (a: number, b: number, c: number, d: number, lo: number, hi: number, fore: number, ends: number, on: number) => {       
    const n = w0.length; w0.push(a); w1.push(b); w2.push(c); w3.push(d); const x0 = dec(a & 65535), z0 = dec(a >>> 16), x1 = dec(b & 65535), z1 = dec(b >>> 16), L = Math.hypot(x1 - x0, z1 - z0) || 1e-3, ux = (x1 - x0) / L, uz = (z1 - z0) / L, ax = Math.abs(ux), az = Math.abs(uz), h = (ax + az) * 2, mv = (lo + hi) / 2, sh = (fore - ends) / 2, cx = (x0 + x1) / 2 - uz * mv + ux * sh, cz = (z0 + z1) / 2 + ux * mv + uz * sh, hl = (L + ends + fore) / 2, hw = (hi - lo) / 2, ex = ax * hl + az * hw, ez = az * hl + ax * hw;
    for (let r = Math.max(0, Math.floor((cz - ez) / CELL)); r <= Math.min(N - 1, Math.floor((cz + ez) / CELL)); r++) for (let e = Math.max(0, Math.floor((cx - ex) / CELL)); e <= Math.min(N - 1, Math.floor((cx + ex) / CELL)); e++) { if (!(has[r * N + e] & on)) continue; const dx = e * CELL + 2 - cx, dz = r * CELL + 2 - cz; if (Math.abs(dx * ux + dz * uz) <= hl + h && Math.abs(dz * ux - dx * uz) <= hw + h) { rc.push(r * N + e); rp.push(n); } }
  };
  const line = (x0: number, z0: number, x1: number, z1: number, type: number, what: number, hw: number, d: number, on: number, m = .05) => {
    if (Math.min(x0, z0, x1, z1) < -31.9 || Math.max(x0, z0, x1, z1) > 295) return; add((enc(x0) | enc(z0) << 16) >>> 0, (enc(x1) | enc(z1) << 16) >>> 0, (type | what << 8 | Math.round(hw * 1000) << 16) >>> 0, d >>> 0, -hw - m, hw + m, m, m, on); };
  const pave = new Uint8Array(4096);        
  for (let k = M.at; k < M.at + M.n; k++) {
    const a = M.w[0][k], b = M.w[1][k], c = M.w[2][k], d = M.w[3][k], type = c & 255, what = c >>> 8 & 255, hw = (c >>> 16) / 1000;
    if (type === KERB) {
      const x0 = dec(a & 65535), z0 = dec(a >>> 16), x1 = dec(b & 65535), z1 = dec(b >>> 16), l = Math.hypot(x1 - x0, z1 - z0), f = FAR[what >> 2 & 7]; sides.push([x0, z0, x1, z1, hw, what | d << 8]);
      if (f) for (let s = 0; s <= l; s += 3.5) over(x0 + (x1 - x0) * s / (l || 1), z0 + (z1 - z0) * s / (l || 1), 4, q => { pave[q] = f; }); continue;
    }
    if (type === RAMP) continue;
    if (type === BED) { add(a, b, c, d, -(c >>> 16 & 255) / 10 - (what ? .6 : 0), (c >>> 24) / 10 + (what ? .6 : 0), 0, 0, 1); continue; }
    if (!near && type === SYM) continue; const m = near ? .06 : .1; add(a, b, c, d, -hw - m, hw + m, m, m, type === BAND ? (d >>> 16 & 1 ? 4 : 0) | (d >>> 16 & 2) | (d >>> 16 & 4 ? 1 : 0) : type === SURF ? (what > 63 ? 2 : 1) : type === LINE || type === DOUBLE ? 5 : 7);
  }
   
  { const y = yard(t.i, t.j, t.a); if (y) for (const g of patches(y)) line(g.ax, g.az, g.bx, g.bz, PLOT, g.what, g.hw, Math.min(255, Math.round(g.tone * 128)), 4); }
   
  if (near) for (let k = M.at; k < M.at + M.n; k++) {
    const a = M.w[0][k], b = M.w[1][k], c = M.w[2][k]; if ((c & 255) !== BED) continue; const x0 = dec(a & 65535), z0 = dec(a >>> 16), l = Math.hypot(dec(b & 65535) - x0, dec(b >>> 16) - z0), wl = (c >>> 16 & 255) / 10, wr = (c >>> 24) / 10; if (l < 5) continue;
    const ux = (dec(b & 65535) - x0) / l, uz = (dec(b >>> 16) - z0) / l, stuff = c >>> 8 & 255, age = M.w[3][k] >>> 22 & 3, stone = stuff === SETTS || stuff === WHIN || stuff === 19 || stuff === CONCRETE, X = Math.round(t.x0 * 8 + x0 * 8), Z = Math.round(t.z0 * 8 + z0 * 8), rnd = (s: number, q: number) => hash(X + s * 131, Z + q * 7919);
     
    const slab = (s0: number, s1: number, v0: number, v1: number, what: number, tone: number, band: number, sunk: number) => { const m = (v0 + v1) / 2; line(x0 + ux * s0 - uz * m, z0 + uz * s0 + ux * m, x0 + ux * s1 - uz * m, z0 + uz * s1 + ux * m, PATCH, what, (v1 - v0) / 2, Math.min(255, Math.round(tone * 128)) | band << 8 | Math.round(sunk * 255) << 16, 5); };
    const lid = (s: number, v: number, cell: number, hl: number, hw: number) => line(x0 + ux * (s - hl) - uz * v, z0 + uz * (s - hl) + ux * v, x0 + ux * (s + hl) - uz * v, z0 + uz * (s + hl) + ux * v, SYM, cell, hw, 0, 5);
    const calm = l > 26 ? 8 : 0;       
    for (let s = calm + rnd(0, 1) * OFTEN.repair, n = 1; s < l - 1.5 - calm; s += OFTEN.repair * (.6 + rnd(n, 2) * .8), n++) {
      if (rnd(n, 3) > (stone ? age ? .3 : 0   : OFTEN.taken[age])) continue; const p = rnd(n, 4), band = stone || rnd(n, 6) < .45 ? 0 : 4 + (rnd(n, 7) * 4 | 0), what = stone ? (rnd(n, 8) < .8 ? OLD : CONCRETE) : rnd(n, 8) < .5 ? SMA : rnd(n, 8) < .8 ? ASPHALT : FOOTWAY, sunk = rnd(n, 9) ** 2, v = -wl + .7 + rnd(n, 10) * (wl + wr - 1.4), side = rnd(n, 11) < .5 ? -1 : 1, tone = (.78 + rnd(n, 5) * .42) * (what === SMA ? 1.25 : 1);
      if (p < .44) { const h = .35 + rnd(n, 12) * .6; slab(s, s + .7 + rnd(n, 13) * 1.7, Math.max(v - h, -wl), Math.min(v + h, wr), what, tone, band, sunk); }        
      else if (p < .7) { const w = .28 + rnd(n, 12) * .2, to = .3 - rnd(n, 13); slab(s, Math.min(s + w * 2, l), side < 0 ? -wl : -to, side < 0 ? to : wr, what, tone, band, sunk); }        
      else if (p < .96) { const w = .3 + rnd(n, 12) * .15, m = side * Math.max(0, (side < 0 ? wl : wr) - .75 - rnd(n, 13) * 1.6); slab(s, Math.min(s + 4 + rnd(n, 14) * 15, l), m - w, m + w, what, tone, band, sunk); }        
      else slab(s, Math.min(s + 6 + rnd(n, 14) * 16, l), side < 0 ? -wl : 0, side < 0 ? 0 : wr, what, tone, 0, 0);        
    }
    for (let s = rnd(0, 20) * OFTEN.cover, n = 1; s < l - 1; s += OFTEN.cover * (.6 + rnd(n, 21) * .8), n++) {
      const p = rnd(n, 22), v = (rnd(n, 23) < .5 ? -1 : 1) * (.35 + rnd(n, 24) * 1.9); if (v > wr - .6 || v < .6 - wl) continue;
      if (p < .3) { lid(s, v, CELLS.COVER, .34, .34); if (!stone) slab(s - .62, s + .62, v - .62, v + .62, rnd(n, 25) < .5 ? SMA : ASPHALT, .8 + rnd(n, 26) * .4, rnd(n, 27) < .5 ? 5 : 0, .3); }
      else if (p < .42) lid(s, v, CELLS.ROUND, .33, .33); else if (p < .6) lid(s, v, rnd(n, 25) < .5 ? CELLS.GAS : CELLS.WATER, .09, .09); else if (p < .68) lid(s, wr - .9, CELLS.SLUICE, .12, .1);
    }
  }
   
  const litter: number[] = [], wall = (x: number, z: number, y: number, nx: number, nz: number, c: number, e: number) => point(x, y, z, nx, 0, nz, c, e);
   
  const edges: number[] = [], UNKNOWN = 1 << 20, laid: Line[] = [];
  if (near) { let o = 0; for (const n of ks) { let s = 0, joined = false; const from = edges.length, faces: [number, number][] = []; for (let k = 0; k < n - 1; k++) {
    const x0 = kp[(o + k) * 2] / 50, z0 = kp[(o + k) * 2 + 1] / 50, x1 = kp[(o + k + 1) * 2] / 50, z1 = kp[(o + k + 1) * 2 + 1] / 50, l = Math.hypot(x1 - x0, z1 - z0); if (l < .01) continue; const ux = (x1 - x0) / l, uz = (z1 - z0) / l, nx = -uz, nz = ux;  
    const at = [0, l], paint: [number, number, number][] = []; for (let c = 4; c < l; c += 4) at.push(c);
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; for (const [ax, az, bx, bz, hw, what] of sides) {
      const r = l / 2 + 2; if (Math.min(ax, bx) - r > cx || Math.max(ax, bx) + r < cx || Math.min(az, bz) - r > cz || Math.max(az, bz) + r < cz) continue; const u = (ax - x0) * ux + (az - z0) * uz, v = (bx - x0) * ux + (bz - z0) * uz, lo = Math.max(0, Math.min(u, v)), hi = Math.min(l, Math.max(u, v)); if (hi - lo < .05) continue;
      const du = v - u || 1e-6, a = (ax - x0) * nx + (az - z0) * nz, b = (bx - x0) * nx + (bz - z0) * nz; if (Math.abs(a + (b - a) * ((lo + hi) / 2 - u) / du) > hw) continue; paint.push([lo, hi, what]); at.push(lo, hi);
    }
    if (by.size) for (let q = 0; q < ramps.length; q++) { const r = ramps[q]; if (Math.abs(r.x - cx) > l / 2 + 5 || Math.abs(r.z - cz) > l / 2 + 5) continue; const ex = r.x - x0, ez = r.z - z0, u = ex * ux + ez * uz; if (u < -4 || u > l + 4 || Math.abs(ex * nx + ez * nz) > 4) continue; for (const [a, b, c] of creases(r)) { const k = a * ux + b * uz; if (Math.abs(k) < 1e-4) continue; const d = (c - a * x0 - b * z0) / k; if (d > 0 && d < l && Math.abs(d - u) < 4) at.push(d); } }
    at.sort((a, b) => a - b); const colour = (a: number) => { let c = UNKNOWN; for (const p of paint) if (a >= p[0] && a <= p[1]) c = p[2]; return c; }; let run = 0, rcol = colour(at[0] + .001);
    const way = (m: number) => { const a = o + k + m, b = a + 1; if (k + m < 0 || k + m >= n - 1) return 0; const dx = kp[b * 2] - kp[a * 2], dz = kp[b * 2 + 1] - kp[a * 2 + 1], L = Math.hypot(dx, dz) || 1; return Math.abs(dx * uz - dz * ux) / L; }, t0 = way(-1), t1 = way(1), bent = l < 3 && Math.max(t0, t1) > .1 ? 128 : 0;        
    const flush = (a: number) => {
      if (a - run <= .005) return; const px = x0 + ux * run, pz = z0 + uz * run, qx = x0 + ux * a, qz = z0 + uz * a, c = rcol | bent, e = edges.length - 8;
      if (joined && run === 0 && !bent && edges[e + 5] === c) { const ax = edges[e], az = edges[e + 1], dx = qx - ax, dz = qz - az, L = Math.hypot(dx, dz); if (Math.abs((px - ax) * dz - (pz - az) * dx) / L < .012) { edges[e + 2] = qx; edges[e + 3] = qz; edges[e + 7] = t1 > .05 || k === n - 2 ? 5.2 : .3; return; } }        
      edges.push(px, pz, qx, qz, s + run, c, bent ? .3 : run === 0 && (t0 > .05 || k === 0) ? 5.2 : .3, bent ? .3 : a === l && (t1 > .05 || k === n - 2) ? 5.2 : .3); };
    for (let k = 1; k < at.length; k++) {
      const a = at[k - 1], b = at[k]; if (b - a < .004) continue; const col = colour((a + b) / 2); if (col !== rcol) { flush(a); run = a; rcol = col; } const v: number[] = [];
      for (const f of [a, b]) { const x = x0 + ux * f, z = z0 + uz * f, h = t.height(t.x0 + x, t.z0 + z), rs = by.size ? rampsAt(x, z) : undefined; v.push(wall(x, z, h - .04, nx, nz, FACE, 0), wall(x, z, h + LIFT - .004 - dropAt(rs, x, z), nx, nz, FACE, 0)); C[(nP - 1) * 4 + 2] = 255; } tri(v[0], v[2], v[1]); tri(v[2], v[3], v[1]); faces.push([v[0], s + (a + b) / 2]);
    }
    flush(l); s += l; joined = true;
  } o += n;
     
    let last = UNKNOWN; for (const back of [0, 1]) for (let i = from; i < edges.length; i += 8) { const k = back ? from + edges.length - 8 - i : i, c = edges[k + 5]; if (c & UNKNOWN) { if (!(last & UNKNOWN)) edges[k + 5] = last & ~128 | c & 128; } else last = c; }
    for (let i = from; i < edges.length; i += 8) if (edges[i + 5] & UNKNOWN) edges[i + 5] = edges[i + 5] & 128 | 4;        
    let e = from; for (const [v, at] of faces) { while (e + 8 < edges.length && edges[e + 12] <= at) e += 8; for (let q = 0; q < 4; q++) C[(v + q) * 4 + 1] = edges[e + 5] & 3; }
    if (edges.length > from) { const to = edges.length, l: Line = { x: [], z: [], s: [], kind: s => { let e = from; while (e + 8 < to && edges[e + 12] <= s) e += 8; return edges[e + 5] & 3; } }; let s = 0; for (let k = 0; k < n; k++) { const x = kp[(o - n + k) * 2] / 50, z = kp[(o - n + k) * 2 + 1] / 50, q = l.x.length - 1; if (q >= 0) { const d = Math.hypot(x - l.x[q], z - l.z[q]); if (d < .01) continue; s += d; } l.x.push(x); l.z.push(z); l.s.push(s); } laid.push(l); }
  } }
  let stones = !near ? null : kerbs(laid, t.i * 5003 + t.j * 911, (x, z) => t.height(t.x0 + x, t.z0 + z), (x, z) => by.size ? dropAt(rampsAt(x, z), x, z) : 0,
    (l, k) => { const o: number[] = []; if (!by.size) return o; const x0 = l.x[k], z0 = l.z[k], L = l.s[k + 1] - l.s[k] || 1, ux = (l.x[k + 1] - x0) / L, uz = (l.z[k + 1] - z0) / L; for (const r of ramps) { const ex = r.x - x0, ez = r.z - z0, u = ex * ux + ez * uz; if (u < -4 || u > L + 4 || Math.abs(ez * ux - ex * uz) > 4) continue; for (const [a, b, c] of creases(r)) { const q = a * ux + b * uz; if (Math.abs(q) < 1e-4) continue; const d = (c - a * x0 - b * z0) / q; if (d > 0 && d < L && Math.abs(d - u) < 4) o.push(l.s[k] + d); } } return o; },
    (x, z) => x > -1 && z > -1 && x < T + 1 && z < T + 1 && t.surface(t.x0 + x, t.z0 + z) === WALK);
  for (let k = 0; k < edges.length; k += 8) { const [x0, z0, x1, z1, s, c, e0, e1] = edges.slice(k, k + 8); add((enc(x0) | enc(z0) << 16) >>> 0, (enc(x1) | enc(z1) << 16) >>> 0, EDGE | (c & 255) << 8, (Math.round(s * 100) % 54900 | (c >> 8 & 255) << 16) >>> 0, c & 128 ? -.55 : -5.2, .8, e1, e0, 7); }
  { let o = 0; const pts = t.a.sp as Int16Array; for (const n of t.a.ss as Uint16Array) { for (let k = 0; k < n - 1; k++) { const x0 = pts[(o + k) * 2] / 50, z0 = pts[(o + k) * 2 + 1] / 50, x1 = pts[(o + k + 1) * 2] / 50, z1 = pts[(o + k + 1) * 2 + 1] / 50, l = Math.hypot(x1 - x0, z1 - z0); if (l < .01) continue; const nx = -(z1 - z0) / l, nz = (x1 - x0) / l, m = Math.ceil(l / 4); let p = -1, r = -1; for (let s = 0; s <= m; s++) { const x = x0 + (x1 - x0) * s / m, z = z0 + (z1 - z0) * s / m, h = t.height(t.x0 + x, t.z0 + z), a = wall(x, z, h + LIFT, -nx, -nz, WALL, 0), b = wall(x, z, Math.min(h, -1.5) - .5, -nx, -nz, WALL, 0); if (p >= 0) { tri(p, a, r); tri(r, a, b); tri(p, r, a); tri(r, b, a); } p = a; r = b; } } o += n; } }
   
  const drop = (x: number, z: number, kind: number, r: number) => { const c = t.surface(t.x0 + x, t.z0 + z); if (c !== WATER) litter.push(x, t.height(t.x0 + x, t.z0 + z) + lift(c), z, kind + r * .99); };
  if (near) {
    const nearest = (x: number, z: number, max: number) => { let best = max, o: number[] | null = null; for (let k = 0; k < edges.length; k += 8) { const ax = edges[k], az = edges[k + 1], dx = edges[k + 2] - ax, dz = edges[k + 3] - az, L = dx * dx + dz * dz, f = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / L, 0), 1), d = Math.hypot(x - ax - dx * f, z - az - dz * f); if (d < best) { best = d; const l = Math.sqrt(L); o = [dx / l, dz / l, d, (x - ax) * -dz + (z - az) * dx < 0 ? 1 : -1]; } } return o; };        
    const box = (x: number, z: number, ux: number, uz: number, l: number, hw: number, c: number, d: number, on: number) => add((enc(x - ux * l) | enc(z - uz * l) << 16) >>> 0, (enc(x + ux * l) | enc(z + uz * l) << 16) >>> 0, (c | Math.round(hw * 1000) << 16) >>> 0, d >>> 0, -hw - .05, hw + .05, .05, .05, on), tp = t.a.t_pos as Int16Array | undefined;
    if (tp) for (let k = 0; k < tp.length / 2; k++) { const x = tp[k * 2] / 50, z = tp[k * 2 + 1] / 50, c = cell[Math.min(z / CELL | 0, 63) * N + Math.min(x / CELL | 0, 63)]; if (c !== WALK && c !== MIXED && c !== PLAZA) continue; const e = nearest(x, z, 5); if (!e) continue; const s = .42 + hash(k, t.i) * .2; box(x, z, e[0], e[1], s * (1 + hash(k, 3) * .4), Math.min(s, Math.max(e[2] - .17, .3)), BASIN | (hash(k, 9) * 4 | 0) << 8, k & 255, 2);
      const kind = t.a.t_kind[k]; if (kind === 4 || kind === 5 || kind === 10) continue; const far = e[3], ox = -e[1] * far, oz = e[0] * far;       
      for (let m = 0; m < 26; m++) { const a = hash(k * 64 + m, 11), r = hash(k * 64 + m, 12), b = hash(k * 64 + m, 13), gut = m < 18, u = (a - .5) * 9, v = gut ? e[2] + .04 + r * r * .4 : (r - .5) * 3; drop(x + e[0] * u + ox * v, z + e[1] * u + oz * v, kind, b); }
      const a = hash(k, 31), m = (a - .5) * 4, l = 1.2 + hash(k, 32) * 2.4, v = e[2] + .16; line(x + e[0] * (m - l) + ox * v, z + e[1] * (m - l) + oz * v, x + e[0] * (m + l) + ox * v, z + e[1] * (m + l) + oz * v, MAT, 1, .2 + a * .22, 150 + a * 105, 1); if (a > .55) line(x - e[0] * l * .6, z - e[1] * l * .6, x + e[0] * l * .6, z + e[1] * l * .6, MAT, 1, .9, 90 + a * 80, 2); }
    let to = 9; for (let k = 0; k < edges.length; k += 8) {
      const x0 = edges[k], z0 = edges[k + 1], l = Math.hypot(edges[k + 2] - x0, edges[k + 3] - z0), ux = (edges[k + 2] - x0) / l, uz = (edges[k + 3] - z0) / l, c = edges[k + 5], s0 = edges[k + 4], kind = c >> 2 & 7, X = Math.round((t.x0 + x0) * 8), Z = Math.round((t.z0 + z0) * 8), rnd = (a: number, b: number) => hash(X + a * 131, Z + b * 7919), paved = kind !== 7; if (s0 < .01) to = 4 + rnd(0, 1) * 20;
       
      const px = (s: number, v: number) => x0 + ux * s - uz * v, pz = (s: number, v: number) => z0 + uz * s + ux * v, open = (s: number) => { const x = px(s, -.4), z = pz(s, -.4); return x > -1 && z > -1 && x < T + 1 && z < T + 1 && dropAt(rampsAt(x, z), x, z) < .01; };
      if (l > 2.5 && !(c & 128)) while (to < s0 + l - .6) {        
        const s = Math.max(.6, to - s0), a = rnd(to | 0, 2); to += OFTEN.gully[0] + a * (OFTEN.gully[1] - OFTEN.gully[0]); if (!open(s)) continue;
        line(px(s - .22, .24), pz(s - .22, .24), px(s + .22, .24), pz(s + .22, .24), SYM, CELLS.GULLY, .21, 0, 1); const up = t.height(t.x0 + px(s + 4, 0), t.z0 + pz(s + 4, 0)) > t.height(t.x0 + px(s - 4, 0), t.z0 + pz(s - 4, 0)) ? 1 : -1, len = 2 + a * 4;
        line(px(s - up * .5, .2), pz(s - up * .5, .2), px(s + up * len, .2), pz(s + up * len, .2), MAT, 0, .34 + a * .3, 210, 1); if (a > .5) line(px(s - .7, .3), pz(s - .7, .3), px(s + .7, .3), pz(s + .7, .3), PATCH, SMA, .3, 116 | (a > .75 ? 5 : 0) << 8 | 160 << 16, 1);
      }
      if (c & 128 || l < 3 || !paved) continue;
      for (let s = 1.5 + rnd(0, 3) * 6, n = 1; s < l - 1; s += 5 + rnd(n, 4) * 9, n++) {        
        const p = rnd(n, 5), v = -(.55 + rnd(n, 6) * .9); if (!open(s) || p > .62) continue; const [cell, hl, hw] = p < .2 ? [CELLS.WATER, .075, .075] : p < .3 ? [CELLS.GAS, .075, .075] : p < .37 ? [CELLS.HYDRANT, .19, .14] : p < .43 ? [CELLS.SLUICE, .1, .1] : p < .5 ? [CELLS.CHAMBER, .62, .27] : p < .54 ? [CELLS.CABLE, .3, .22] : p < .58 && kind !== 0 ? [CELLS.TRAY, .45, .3] : [CELLS.CHEQUER, .3, .3]; line(px(s - hl, v), pz(s - hl, v), px(s + hl, v), pz(s + hl, v), SYM, cell, hw, 0, 2);
      }
      const h = rnd(0, 7); if (l > 9 && h < (kind === 0 ? OFTEN.trench : .1)) { const v = -(.75 + rnd(0, 8) * .7), a = rnd(0, 9) * l * .3, b = l - rnd(0, 10) * l * .3; line(px(a, v), pz(a, v), px(b, v), pz(b, v), PATCH, FOOTWAY | 128, .2 + rnd(0, 11) * .1, 84 + rnd(0, 12) * 70 | (rnd(0, 13) < .3 ? 4 : 0) << 8 | 40 << 16, 2); }        
      for (let s = rnd(0, 14) * 14, n = 1; s < l - 2.4; s += 9 + rnd(n, 15) * 22, n++) { if (rnd(n, 16) > (kind === 1 ? .04 : .5) || !open(s + .5)) continue; const w = .3 + rnd(n, 17) * .5, v = -(.3 + w + rnd(n, 18) * .8), e = s + .6 + rnd(n, 19) * 1.6; line(px(s, v), pz(s, v), px(e, v), pz(e, v), PATCH, (rnd(n, 20) < .85 ? FOOTWAY : CONCRETE) | 128, w, 80 + rnd(n, 21) * 80 | (rnd(n, 22) < .25 ? 4 : 0) << 8 | 90 << 16, 2); }
    }
    for (const r of ramps) add((enc(r.x) | enc(r.z) << 16) >>> 0, (enc(r.x + r.nx * r.deep) | enc(r.z + r.nz * r.deep) << 16) >>> 0, (PLATE | r.what << 8 | Math.round(r.hw * 1000) << 16) >>> 0, Math.round(r.flare * 100), -r.hw - r.flare, r.hw + r.flare, 0, 0, 7);
  }
   
  if (near) {
    const { low } = feet(t, built); for (const f of low) { if (f.s[f.s.length - 1] < .3) continue; const at = plainer(f, .06); for (let k = 1; k < at.length; k++) { const a = at[k - 1], b = at[k], x0 = f.x[a], z0 = f.z[a], x1 = f.x[b], z1 = f.z[b]; if (Math.min(x0, z0, x1, z1) < -31 || Math.max(x0, z0, x1, z1) > 287) continue; add((enc(x0) | enc(z0) << 16) >>> 0, (enc(x1) | enc(z1) << 16) >>> 0, (FOOT | Math.round(MUCH[f.piece[a].from] * 128) << 8) >>> 0, Math.round(f.s[a] * 100) % 65000, -.05, .5, .3, .3, 7); } }
    const bead = stones ?? { attrs: { position: { array: new Float32Array(0), size: 3 }, normal: { array: new Int8Array(0), size: 4, norm: true }, cls: { array: new Uint8Array(0), size: 4, norm: true } }, index: new Uint32Array(0) }; heaps(low, t.i * 37 + t.j * 1009, floorOf(t), (x, z) => x < 0 || z < 0 || x >= T || z >= T ? WATER : t.surface(t.x0 + x, t.z0 + z), bead); if (bead.index!.length) stones = bead;
  }
   
  const front = (k: number) => { const r = k >> 6, c = k & 63; for (let a = Math.max(0, r - 2); a <= Math.min(63, r + 2); a++) for (let b = Math.max(0, c - 2); b <= Math.min(63, c + 2); b++) if (cell[a * 64 + b] < 2) return 64; return 0; };         
   
  const green = new Uint8Array(4096); { const p = t.a.gp as Uint16Array, ix = t.a.gi as Uint16Array, q = N / 65535 / 3; for (const [cls, from, n] of t.meta.groups) if (cls === GRASS || cls === WOOD) for (let k = from; k < from + n; k += 3) { const a = ix[k] * 2, b = ix[k + 1] * 2, c = ix[k + 2] * 2; green[Math.min((p[a + 1] + p[b + 1] + p[c + 1]) * q | 0, 63) * 64 + Math.min((p[a] + p[b] + p[c]) * q | 0, 63)] = 1; } }
  const sort = (k: number) => { const v = M.variant ? M.variant[k] : 0; return !near && (v & 224) === 32 ? v & ~32 : v; };        
  const kinds = Uint8Array.from({ length: 4096 }, (_, k) => { const v = sort(k); return v | (cell[k] === YARD && !(v & 128) || cell[k] === MIXED && !(v & 223) && !green[k] ? front(k) : 0); }), of = Uint8Array.from(cell, c => FAMILY[c] ?? (c === MIXED ? 7 : 0));
  { const c0 = rc.length, room = ROOM - c0; for (let k = 0; k < 4096 && rc.length - c0 < room; k++) { const g = of[k]; if (!g) continue; const r = k >> 6, c = k & 63, n = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => Math.min(63, Math.max(0, r + (i / 3 | 0) - 1)) * 64 + Math.min(63, Math.max(0, c + i % 3 - 1))); if (n.every(o => kinds[o] === kinds[k] || !of[o] || g !== 7 && of[o] !== 7 && of[o] !== g)) continue;
      const K = n.map(o => kinds[o]), G = n.map(o => of[o]); rc.push(k); rp.push(w0.length); w0.push((K[0] | K[1] << 8 | K[2] << 16 | K[3] << 24) >>> 0); w1.push((K[4] | K[5] << 8 | K[6] << 16 | K[7] << 24) >>> 0); w2.push((NEAR | K[8] << 8 | (G[0] | G[1] << 3 | G[2] << 6 | G[3] << 9 | G[4] << 12) << 16) >>> 0); w3.push(G[5] | G[6] << 3 | G[7] << 6 | G[8] << 9); } rc.unshift(...rc.splice(c0)); rp.unshift(...rp.splice(c0)); }
   
  const data = new Uint32Array(WIDE * HIGH * 4), count = new Uint16Array(4096), start = new Uint32Array(4097), n = rc.length; for (let k = 0; k < n; k++) count[rc[k]]++; const full = Math.max(...count); for (let k = 0; k < 4096; k++) { if (count[k] > MOST) count[k] = MOST; start[k + 1] = start[k] + count[k]; }
  const fill = new Uint16Array(4096); for (let k = 0; k < n; k++) { const c = rc[k], f = fill[c]; if (f >= count[c]) continue; const at = start[c] + f; if (at >= ROOM) continue; fill[c]++; const o = (HEAD + at) * 4, p = rp[k]; data[o] = w0[p]; data[o + 1] = w1[p]; data[o + 2] = w2[p]; data[o + 3] = w3[p]; }
  for (let k = 0; k < 4096; k++) data[k] = (Math.min(start[k], 16383) | (fill[k] && (data[(HEAD + start[k]) * 4 + 2] & 255) === NEAR ? 32768 : 0) | (pave[k] & 1) << 14 | fill[k] << 16 | (pave[k] & 2) << 22 | kinds[k] << 24) >>> 0;
  return { ground: { attrs: { position: { array: P.slice(0, nP * 3), size: 3 }, normal: { array: Q.slice(0, nP * 4), size: 4, norm: true }, cls: { array: C.slice(0, nP * 4), size: 4, norm: true } }, index: I.slice(0, nI), lists: n, full }, stones, data, litter: litter.length ? new Float32Array(litter) : null, kinds: near ? Uint8Array.from({ length: 4096 }, (_, k) => data[k] >>> 24) : null, ramps: ramps.length ? new Float32Array(ramps.flatMap(r => [r.x, r.z, r.nx, r.nz, r.hw, r.deep, r.flare])) : null };
}