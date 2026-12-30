import { KERB, ROAD, T, WATER, type Mesh, type TileData } from '../../core/tile'; import { buildings } from '../../core/shapes';
 
export interface Piece { ax: number; az: number; bx: number; bz: number; nx: number; nz: number; top: number; low: number; from: number }
 
export interface Foot { x: number[]; z: number[]; nx: number[]; nz: number[]; s: number[]; piece: Piece[]; closed: boolean }
 
export const floorOf = (t: TileData) => (x: number, z: number) => { const X = t.x0 + x, Z = t.z0 + z, c = x >= 0 && z >= 0 && x < T && z < T ? t.surface(X, Z) : 1; return t.height(X, Z) + (c === ROAD ? 0 : c === WATER ? -9 : KERB - t.drop(X, Z)); };
 
export function cut(t: TileData, m: Mesh | null | undefined, level: number, from: number, out: Piece[]) {
  const P = m?.attrs?.position?.array as Float32Array | undefined; if (!m || !P) return; const I = m.index, n = P.length / 3, count = I ? I.length : n, D = new Float32Array(n), h = t.h;
  for (let k = 0, p = 0; k < n; k++, p += 3) { const u = P[p] / 4 + 1, v = P[p + 2] / 4 + 1; if (u < 0 || v < 0 || u > 65.99 || v > 65.99) { D[k] = t.height(t.x0 + P[p], t.z0 + P[p + 2]); D[k] = P[p + 1] - D[k] - KERB; continue; } const c = u | 0, r = v | 0, f = u - c, g = v - r, q = r * 67 + c; D[k] = P[p + 1] - KERB - ((h[q] * (1 - f) + h[q + 1] * f) * (1 - g) + (h[q + 67] * (1 - f) + h[q + 68] * f) * g); }
  for (let k = 0; k < count; k += 3) {
    const a = I ? I[k] : k, b = I ? I[k + 1] : k + 1, c = I ? I[k + 2] : k + 2, da = D[a] - level, db = D[b] - level, dc = D[c] - level; if (da > 0 === db > 0 && db > 0 === dc > 0) continue;
    const A = a * 3, B = b * 3, C = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, nz), all = Math.hypot(l, ny); if (l < all * .75 || all < 1e-7) continue;
    let x0 = 0, z0 = 0, x1 = 0, z1 = 0, q = 0; const edge = (i: number, j: number, d: number, e: number) => { if (d > 0 === e > 0) return; const f = d / (d - e), x = P[i] + (P[j] - P[i]) * f, z = P[i + 2] + (P[j + 2] - P[i + 2]) * f; if (q++) { x1 = x; z1 = z; } else { x0 = x; z0 = z; } }; edge(A, B, da, db); edge(B, C, db, dc); edge(C, A, dc, da); if (Math.abs(x1 - x0) + Math.abs(z1 - z0) < .004) continue;
    const ox = nx / l, oz = nz / l, low = Math.min(da, db, dc) + level, top = Math.max(da, db, dc) + level;  
    if ((x1 - x0) * oz - (z1 - z0) * ox > 0) out.push({ ax: x0, az: z0, bx: x1, bz: z1, nx: ox, nz: oz, top, low, from }); else out.push({ ax: x1, az: z1, bx: x0, bz: z0, nx: ox, nz: oz, top, low, from });
  }
}
const GRID = 1, W = T + 40, N = W / GRID, cellOf = (x: number, z: number) => Math.min(N - 1, Math.max(0, Math.floor((z + 20) / GRID))) * N + Math.min(N - 1, Math.max(0, Math.floor((x + 20) / GRID)));
 
export function net(all: Piece[]) { const m = new Map<number, number[]>(); all.forEach((p, k) => { const l = Math.hypot(p.bx - p.ax, p.bz - p.az), n = Math.ceil(l / .5); let last = -1; for (let j = 0; j <= n; j++) { const c = cellOf(p.ax + (p.bx - p.ax) * j / n, p.az + (p.bz - p.az) * j / n); if (c === last) continue; last = c; const o = m.get(c); o ? o.push(k) : m.set(c, [k]); } }); return m; }
 
export function open(all: Piece[], deep = 1.1): Piece[] {
  const seen = new Set<string>(), once: Piece[] = []; for (const p of all) { const k = `${Math.round(p.ax * 100)},${Math.round(p.az * 100)},${Math.round(p.bx * 100)},${Math.round(p.bz * 100)}`; if (seen.has(k)) continue; seen.add(k); once.push(p); }
  const m = net(once); return once.filter(p => {
    const l = Math.hypot(p.bx - p.ax, p.bz - p.az); let bad = 0; const many = l > 1 ? 3 : 1;
    for (let j = 0; j < many; j++) { const f = (j + .5) / many, x = p.ax + (p.bx - p.ax) * f + p.nx * .004, z = p.az + (p.bz - p.az) * f + p.nz * .004, X = x + p.nx * deep, Z = z + p.nz * deep; let near = 9, out = false; const did = new Set<number>();
      for (const s of [0, .25, .5, .75, 1]) for (const k of m.get(cellOf(x + (X - x) * s, z + (Z - z) * s)) ?? []) { if (did.has(k)) continue; did.add(k); const q = once[k]; if (q === p) continue; const dx = q.bx - q.ax, dz = q.bz - q.az, d = p.nx * dz - p.nz * dx; if (Math.abs(d) < 1e-6) continue; const u = ((q.ax - x) * dz - (q.az - z) * dx) / d, v = ((q.ax - x) * p.nz - (q.az - z) * p.nx) / d; if (u < 0 || u > deep || v < -.001 || v > 1.001 || u >= near) continue; near = u; out = q.nx * p.nx + q.nz * p.nz > 0; }
      if (near < 9 && out) bad++; }
    return bad * 2 < many;
  });
}
 
export function chain(all: Piece[], least = .12): Foot[] {
  const key = (x: number, z: number) => Math.round(x * 125) * 65536 + Math.round(z * 125), at = new Map<number, number[]>(); all.forEach((p, k) => { const c = key(p.ax, p.az), l = at.get(c); l ? l.push(k) : at.set(c, [k]); }); const used = new Uint8Array(all.length), out: Foot[] = [];
  const next = (p: Piece) => { let best = -1, much = -9; const K = key(p.bx, p.bz); for (const dx of [0, -65536, 65536]) for (const dz of [0, -1, 1]) for (const k of at.get(K + dx + dz) ?? []) { if (used[k]) continue; const q = all[k], s = q.nx * p.nx + q.nz * p.nz + (q.from === p.from ? .5 : 0); if (s > much) { much = s; best = k; } } return best; };
  const entered = new Set<number>(); for (const p of all) entered.add(key(p.bx, p.bz)); const order = all.map((_, k) => k).sort((a, b) => +entered.has(key(all[a].ax, all[a].az)) - +entered.has(key(all[b].ax, all[b].az)));
  for (const k0 of order) {
    if (used[k0]) continue; const list: Piece[] = []; let k = k0; while (k >= 0) { used[k] = 1; list.push(all[k]); k = next(all[k]); }
     
    const some: Piece[] = []; for (const p of list) { const q = some[some.length - 1]; if (q && q.nx * p.nx + q.nz * p.nz > .9998 && q.from === p.from && Math.abs((p.bx - q.ax) * q.nx + (p.bz - q.az) * q.nz) < .004 && Math.abs(q.top - p.top) < .08) { q.bx = p.bx; q.bz = p.bz; q.top = Math.max(q.top, p.top); q.low = Math.min(q.low, p.low); } else some.push({ ...p }); }
    const n = some.length, closed = n > 2 && Math.hypot(some[n - 1].bx - some[0].ax, some[n - 1].bz - some[0].az) < .02, f: Foot = { x: [], z: [], nx: [], nz: [], s: [], piece: some, closed }; let s = 0;
    for (let j = 0; j <= n; j++) { const a = j ? some[j - 1] : closed ? some[n - 1] : some[0], b = j < n ? some[j] : closed ? some[0] : some[n - 1]; let x = a.nx + b.nx, z = a.nz + b.nz; const d = 1 + a.nx * b.nx + a.nz * b.nz, w = Math.max(d, .5); x /= w; z /= w; f.x.push(j < n ? some[j].ax : some[n - 1].bx); f.z.push(j < n ? some[j].az : some[n - 1].bz); f.nx.push(x); f.nz.push(z); if (j) s += Math.hypot(f.x[j] - f.x[j - 1], f.z[j] - f.z[j - 1]); f.s.push(s); }
    if (s >= least) out.push(f);
  }
  return out;
}
 
function inner(t: TileData) {
  const S = 2, M = T * S, a = new Uint8Array(M * M); for (const b of buildings(t)) { if (b.min > 1) continue; let z0 = 1e9, z1 = -1e9; const E: number[] = []; for (const r of b.rings) { const p = r.pts, n = p.length; for (let k = 0; k < n; k += 2) { const j = (k + 2) % n; E.push(p[k] * S, p[k + 1] * S, p[j] * S, p[j + 1] * S); z0 = Math.min(z0, p[k + 1] * S); z1 = Math.max(z1, p[k + 1] * S); } }
    for (let j = Math.max(0, Math.floor(z0)); j <= Math.min(M - 1, Math.ceil(z1)); j++) { const v = j + .5, cut: number[] = []; for (let k = 0; k < E.length; k += 4) if (E[k + 1] > v !== E[k + 3] > v) cut.push(E[k] + (E[k + 2] - E[k]) * (v - E[k + 1]) / (E[k + 3] - E[k + 1])); cut.sort((x, y) => x - y); for (let k = 0; k + 1 < cut.length; k += 2) a.fill(1, j * M + Math.max(0, Math.round(cut[k])), j * M + Math.max(0, Math.min(M, Math.round(cut[k + 1])))); } }
   
  let q = a; for (const d of [1, M]) { const o = new Uint8Array(M * M); for (let k = 2 * d; k < M * M - 2 * d; k++) o[k] = q[k] & q[k - d] & q[k + d] & q[k - 2 * d] & q[k + 2 * d]; q = o; } return (x: number, z: number) => x >= 0 && z >= 0 && x < T && z < T && q[(z * S | 0) * M + (x * S | 0)] === 1;
}
  export const MAKER = { blocks: 0, tenements: 1, shops: 2, homes: 3, yards: 4, buildings: 5 } as const;
export interface Feet {   low: Foot[];   high: Foot[] }
const kept = new WeakMap<object, Feet>();
 
export function feet(t: TileData, built: any): Feet {
  const was = kept.get(built); if (was) return was; const low: Piece[] = [], high: Piece[] = [], b = built.buildings;
  for (const [m, who] of [[built.blocks?.walls, 0], [built.tenements?.detail, 1], [built.shops?.joinery, 2], [built.homes?.detail, 3], [built.yards?.solid, 4], [b?.attrs ? b : b?.walls, 5]] as [Mesh, number][]) { cut(t, m, .045, who, low); cut(t, m, .34, who, high); }
  const deep = inner(t), out = (p: Piece) => !deep((p.ax + p.bx) / 2 + p.nx * .1, (p.az + p.bz) / 2 + p.nz * .1), f: Feet = { low: chain(open(low.filter(out))), high: chain(open(high.filter(p => p.low > .05 && out(p)))) }; kept.set(built, f); return f;
}
 
export function plainer(f: Foot, off: number): number[] {
  const keep = new Uint8Array(f.x.length), n = f.x.length - 1; keep[0] = keep[n] = 1; const todo: [number, number][] = [[0, n]]; while (todo.length) { const [a, b] = todo.pop()!; if (b - a < 2) continue; const dx = f.x[b] - f.x[a], dz = f.z[b] - f.z[a], L = Math.hypot(dx, dz); let most = 0, at = -1; for (let k = a + 1; k < b; k++) { const u = f.x[k] - f.x[a], v = f.z[k] - f.z[a], s = L < 1e-3 ? 0 : Math.min(1, Math.max(0, (u * dx + v * dz) / L / L)), d = Math.hypot(u - dx * s, v - dz * s); if (d > most) { most = d; at = k; } } if (most > off) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  return [...keep.keys()].filter(k => keep[k]);
}
