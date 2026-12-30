import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx, Tile } from '../../core/types'; import { Shape, PAINT, type P3, type Part } from '../bridges/shape';
import { sections, surface, guardrail, wall, at, levelOf, type Way, type Sect } from './strip'; import * as faces from './faces'; import type { Mats } from './mat';
export interface Signs { gantries: { x: number; z: number; yaw: number; panels: faces.Panel[] }[]; signs: (faces.Panel & { x: number; z: number; yaw: number; kind: 'ahead' | 'c3' | 'c2' | 'c1' | 'exit' })[]; ends: { x: number; z: number; yaw: number; w: number; kind: 'start' | 'end'; ref: string[] }[]; walls: number[][]; phones: [number, number][] }
 
export const BAR = 5;
export function geometry(p: Part) { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(p.attrs)) g.setAttribute(k, new THREE.BufferAttribute(a.array, a.size, !!a.norm)); g.setIndex(new THREE.BufferAttribute(p.index, 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
export function mesh(p: Part | null, m: THREE.Material, shade: boolean) { if (!p) return null; const o = new THREE.Mesh(geometry(p), m); o.position.set(...p.at as [number, number, number]); o.castShadow = shade; o.receiveShadow = true; o.name = `motorway ${p.name}`; o.matrixAutoUpdate = false; o.updateMatrix(); return o; }
 
interface Seg { w: Way; a: Sect; b: Sect }
const G = 32, key = (x: number, z: number) => `${Math.floor(x / G)}_${Math.floor(z / G)}`;
export interface Roads { near(x: number, z: number): Seg[]; all: Seg[];   joined(w: Way, end: 0 | 1): boolean }
export function roadsOf(ways: Way[]): Roads {
  const grid = new Map<string, Seg[]>(), all: Seg[] = [], ends = new Map<string, number>(), k = (w: Way, e: 0 | 1) => { const i = e ? w.pts.length - 2 : 0; return `${Math.round(w.pts[i])}_${Math.round(w.pts[i + 1])}`; };
  for (const w of ways) { for (const e of [0, 1] as const) ends.set(k(w, e), (ends.get(k(w, e)) ?? 0) + 1); const S = sections(w, s => w.deck && w.ys ? levelOf(w, s) : NaN, 6); for (let i = 0; i + 1 < S.length; i++) { const q = { w, a: S[i], b: S[i + 1] }; all.push(q); const r = Math.max(w.wl, w.wr) + 12; for (let x = Math.floor((Math.min(q.a.x, q.b.x) - r) / G); x <= Math.floor((Math.max(q.a.x, q.b.x) + r) / G); x++) for (let z = Math.floor((Math.min(q.a.z, q.b.z) - r) / G); z <= Math.floor((Math.max(q.a.z, q.b.z) + r) / G); z++) { const c = `${x}_${z}`, l = grid.get(c); l ? l.push(q) : grid.set(c, [q]); } } }
  return { all, near: (x, z) => grid.get(key(x, z)) ?? [], joined: (w, e) => (ends.get(k(w, e)) ?? 0) > 1 };
}
 
function from(q: Seg, x: number, z: number) { const ux = q.b.x - q.a.x, uz = q.b.z - q.a.z, L = Math.hypot(ux, uz) || 1; return { t: ((x - q.a.x) * ux + (z - q.a.z) * uz) / (L * L), v: ((z - q.a.z) * ux - (x - q.a.x) * uz) / L, fx: ux / L, fz: uz / L }; }
 
export function find(R: Roads, x: number, z: number, yaw?: number, max = 14) {
  let best: { q: Seg; t: number; v: number; fx: number; fz: number } | null = null, d = max;
  for (const q of R.near(x, z)) { const p = from(q, x, z), t = Math.min(1, Math.max(0, p.t)); if (yaw !== undefined && p.fx * Math.sin(yaw) - p.fz * Math.cos(yaw) < .7) continue; const e = Math.hypot(x - q.a.x - (q.b.x - q.a.x) * t, z - q.a.z - (q.b.z - q.a.z) * t); if (e < d) { d = e; best = { q, ...p, t }; } }
  return best;
}
 
const boards = new Map<string, { m: THREE.MeshStandardNodeMaterial; t: THREE.Texture; n: number }>();
function face(id: string, make: () => THREE.CanvasTexture, night: any, used: string[]) {
  let b = boards.get(id); if (!b) { const t = make(), m = new THREE.MeshStandardNodeMaterial({ roughness: .5, metalness: 0 }), c = (TSL as any).texture(t); m.colorNode = c.rgb; m.emissiveNode = c.rgb.mul(night).mul(.42); boards.set(id, b = { m, t, n: 0 }); } b.n++; used.push(id); return b.m;
}
export function release(used: string[]) { for (const id of used) { const b = boards.get(id); if (b && !--b.n) { b.t.dispose(); b.m.dispose(); boards.delete(id); } } }
 
function cutting(sh: Shape, w: Way, a: Sect, b: Sect, v: number, g: number, ha: number, hb: number) {
  const A = at(w, a, v, -.3), B = at(w, b, v, -.3), C: P3 = [B[0], b.y + hb, B[2]], D: P3 = [A[0], a.y + ha, A[2]], A2 = at(w, a, v + g * .5, -.3), B2 = at(w, b, v + g * .5, -.3);
  sh.tint(PAINT.concrete, .9); g > 0 ? sh.quad(B, A, D, C) : sh.quad(A, B, C, D); sh.tint(PAINT.pale, 1); const D2: P3 = [A2[0], D[1], A2[2]], C2: P3 = [B2[0], C[1], B2[2]]; g > 0 ? sh.quad(C, D, D2, C2) : sh.quad(D, C, C2, D2);
  sh.tint(PAINT.pale, .85).beam([D[0], D[1] - .15, D[2]], [C[0], C[1] - .15, C[2]], .24, .3);
  sh.tint(PAINT.old, .8).beam([A[0] - a.rx * g * .08, A[1], A[2] - a.rz * g * .08], [D[0] - a.rx * g * .08, D[1] - .3, D[2] - a.rz * g * .08], .5, .14, [a.rx, 0, a.rz]);       
  sh.tint(PAINT.silver2, .9).beam([D[0], D[1] + .95, D[2]], [C[0], C[1] + .95, C[2]], .07, .07); const n = Math.max(1, Math.round((b.s - a.s) / 2)); for (let j = 0; j < n; j++) { const f = j / n, p: P3 = [D[0] + (C[0] - D[0]) * f, D[1] + (C[1] - D[1]) * f, D[2] + (C[2] - D[2]) * f]; sh.beam(p, [p[0], p[1] + .95, p[2]], .05, .05); }
}
 
export function furnish(t: Tile, ctx: Ctx, R: Roads, S: Signs | null, M: Mats) {
  const d = t.data as any, x0 = d.x0, z0 = d.z0, inside = (x: number, z: number) => x >= x0 && x < x0 + 256 && z >= z0 && z < z0 + 256;
  const origin: P3 = [x0 + 128, 0, z0 + 128], road = new Shape(origin, 4), con = new Shape(origin), steel = new Shape(origin), group = new THREE.Group(), used: string[] = [], near = t.lod === 0, H = (x: number, z: number) => d.height(x, z) as number;
  const height = (q: Seg, f: number) => q.w.deck ? q.a.y + (q.b.y - q.a.y) * f : H(q.a.x + (q.b.x - q.a.x) * f, q.a.z + (q.b.z - q.a.z) * f);
  const onRoad = (x: number, z: number, not: Way, pad = .25) => R.near(x, z).some(q => { if (q.w === not) return false; const p = from(q, x, z); return p.t > -.02 && p.t < 1.02 && p.v < q.w.wr + pad && -p.v < q.w.wl + pad; });
   
  for (const q of R.all) {
    const { w } = q; if (w.deck && !w.theirs) continue; const mx = (q.a.x + q.b.x) / 2, mz = (q.a.z + q.b.z) / 2; if (!inside(mx, mz)) continue;
    const lift = (c: Sect): Sect => { const y = w.deck ? c.y : H(c.x, c.z), e = (v: number) => w.deck ? 0 : Math.max(-.6, Math.min(.6, H(c.x + c.rx * v, c.z + c.rz * v) - y)); return { ...c, y, dl: e(-w.wl), dr: e(w.wr) }; }, a = lift(q.a), b = lift(q.b), street = !R.joined(w, 0) && q.a.s < 9 || !R.joined(w, 1) && q.b.s > w.len - 9;
     
    const reach = (c: Sect, k: number): Sect => ({ ...c, x: c.x - c.rz * k, z: c.z + c.rx * k }), over = .7;
    if (!w.theirs && !street) { road.tint([255, 255, 255]); surface(road, w, q.a.s < .01 ? reach(a, -over) : a, q.b.s > w.len - .01 ? reach(b, over) : b, .03); }
    if (!near || street) continue;
    for (const g of [-1, 1]) {
      const E = g > 0 ? w.wr : w.wl, v = g * (E + .55), pa = at(w, a, v), pb = at(w, b, v); if (onRoad(pa[0], pa[2], w) || onRoad(pb[0], pb[2], w)) continue;
      const median = g > 0 && !w.link && R.near(mx, mz).some(o => { if (o.w === w) return false; const p = from(o, mx + q.a.rx * (E + 5), mz + q.a.rz * (E + 5)), f = from(q, q.a.x + p.fx, q.a.z + p.fz); return p.t > -.1 && p.t < 1.1 && Math.abs(p.v) < 8 && f.t < 0; });
       
      const rise = (c: Sect) => w.deck || median ? 0 : Math.min(14, Math.max(...[2.6, 5, 8, 11].map(k => H(c.x + c.rx * g * (E + k), c.z + c.rz * g * (E + k)) - c.y))), ra = rise(a), rb = rise(b), o = g * (E + 1.5);
      if (!median && Math.max(ra, rb) > 1.6 && !onRoad(...[at(w, a, o + g)[0], at(w, a, o + g)[2]] as [number, number], w)) cutting(con, w, a, b, o, g, Math.max(ra, 1) + 1.05, Math.max(rb, 1) + 1.05);
      if (median) wall(con, w, a, b, v); else if (!w.theirs && (!w.link || g < 0)) guardrail(steel, w, a, b, v, -g);
    }
  }
  if (S) {
    const sign = (id: string, make: () => THREE.CanvasTexture, wide: number, high: number, x: number, y: number, z: number, yaw: number) => {
      const o = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), face(id, make, M.night, used)); o.position.set(x, y, z); o.rotation.y = -yaw; o.castShadow = false; o.receiveShadow = true; o.name = 'motorway sign'; o.matrixAutoUpdate = false; o.updateMatrix(); group.add(o);
      const rx = Math.cos(yaw), rz = Math.sin(yaw), fx = Math.sin(yaw), fz = -Math.cos(yaw); steel.tint(PAINT.silver2, .75).box([x + fx * .05, y, z + fz * .05], [rx * (wide / 2 - .03), 0, rz * (wide / 2 - .03)], [0, high / 2 - .03, 0], [-fx * .035, 0, -fz * .035]);
    };
    const post = (x: number, y0: number, y1: number, z: number, r = .06) => steel.tint(PAINT.silver2, .85).block(x - r, y0, z - r, x + r, y1, z + r, 'v');
     
    const verge = (x: number, z: number, yaw: number, out: number) => { const f = find(R, x, z, yaw); if (!f) return null; const { q } = f, v = -(q.w.wl + out), px = q.a.x + (q.b.x - q.a.x) * f.t + q.a.rx * v, pz = q.a.z + (q.b.z - q.a.z) * f.t + q.a.rz * v; const y = height(q, f.t), rise = q.w.deck ? 0 : Math.min(14, Math.max(...[2.6, 5, 8].map(k => H(px - q.a.rx * (k - out), pz - q.a.rz * (k - out)) - y))); return { x: px, z: pz, y,   rise: rise > 1.6 ? rise + 1.1 : 0, rx: -f.fz, rz: f.fx, fx: f.fx, fz: f.fz, w: q.w }; };
    for (const s of S.gantries) {
      if (!inside(s.x, s.z)) continue; const f = find(R, s.x, s.z, s.yaw); if (!f) continue; const { q } = f, w = q.w, y = height(q, f.t), cx = q.a.x + (q.b.x - q.a.x) * f.t, cz = q.a.z + (q.b.z - q.a.z) * f.t, rx = -f.fz, rz = f.fx, p = (v: number, dy: number, back = 0): P3 => [cx + rx * v + f.fx * back, y + dy, cz + rz * v + f.fz * back], L = -(w.wl + 1.15), Rr = w.wr + 1.15, yaw = Math.atan2(f.fx, -f.fz);
      for (const v of [L, Rr]) { const b = p(v, 0, .35), foot = w.deck ? y - .3 : H(b[0], b[2]) - .2; steel.tint(PAINT.silver2, .8).block(b[0] - .2, foot, b[2] - .2, b[0] + .2, y + 7.5, b[2] + .2, 'v'); }
      for (const h of [6.35, 7.25]) steel.tint(PAINT.silver, .85).beam(p(L, h, .35), p(Rr, h, .35), .16, .16, [0, 1, 0], true);
      for (let v = L, k = 0; v < Rr - .5; v += 1.1, k++) steel.tint(PAINT.silver2, .8).beam(p(v, k % 2 ? 6.35 : 7.25, .35), p(Math.min(v + 1.1, Rr), k % 2 ? 7.25 : 6.35, .35), .07, .07);
      const two = s.panels.length > 1, W = w.wl + w.wr, high = 2.5, list = two ? [s.panels[1], s.panels[0]] : [s.panels[0]], lanes = Math.max(1, Math.min(4, w.lanes || 2));
      list.forEach((pl, i) => { const exit = two && i === 0 || !two && !!pl.j, wide = two ? Math.min(5.2, (W + 1.4) / 2) : Math.max(3.6, Math.min(7.2, W * .72)), v = two ? (i ? 1 : -1) * (wide / 2 + .12) : 0, at_ = p(v, 6.55, -.08), arrows = exit ? 'left' : 'down', n = two ? Math.max(1, lanes - 1) : lanes; sign(`g|${pl.to}|${pl.ref}|${pl.j}|${arrows}|${n}|${wide.toFixed(1)}`, () => faces.direction(pl, wide, high, arrows, n), wide, high, at_[0], at_[1], at_[2], yaw); });
    }
    for (const s of S.signs) {
      if (!inside(s.x, s.z)) continue; const count = s.kind[0] === 'c' ? +s.kind[1] : 0, wide = count ? .9 : 4.4, high = count ? 1.5 : 2.6, o = verge(s.x, s.z, s.yaw, count ? 1.2 : wide / 2 + 1); if (!o || onRoad(o.x, o.z, o.w, 0)) continue; const low = Math.max(count ? .9 : 1.7, o.rise), yaw = Math.atan2(o.fx, -o.fz), foot = o.w.deck ? o.y : Math.min(o.y, H(o.x, o.z)) - .1;
      if (count) sign(`c${count}`, () => faces.countdown(count), wide, high, o.x, o.y + low + high / 2, o.z, yaw); else sign(`v|${s.to}|${s.ref}|${s.j}|${s.kind}`, () => faces.direction(s, wide, high, 'left', 1, s.kind === 'ahead' ? '⅓ m' : ''), wide, high, o.x, o.y + low + high / 2, o.z, yaw);
      for (const k of count ? [0] : [-1.5, 1.5]) post(o.x + o.rx * k + o.fx * .14, foot, o.y + low + high * .7, o.z + o.rz * k + o.fz * .14, count ? .05 : .09);
    }
    for (const s of S.ends) {
      const fx = Math.sin(s.yaw), fz = -Math.cos(s.yaw), rx = -fz, rz = fx, along = s.kind === 'start' ? 1 : -1, P = (s0: number, v: number): [number, number] => [s.x + fx * s0 * along + rx * v, s.z + fz * s0 * along + rz * v]; if (!inside(...P(BAR, 0))) continue; const half = s.w / 2;
      const board = (s0: number, v: number, id: string, make: () => THREE.CanvasTexture, wide: number, high: number, low: number) => { const [x, z] = P(s0, v); const f = find(R, x, z, undefined, 1.5); if (f && Math.abs(f.v) < f.q.w.wl - .3) return; const y = H(x, z); sign(id, make, wide, high, x, y + low + high / 2, z, s.yaw); post(x + fx * .1, y - .1, y + low + high * .6, z + fz * .1, .055); };
      if (s.kind === 'start') {
        for (const g of [-1, 1]) { board(BAR + 4, g * (half + 1), `start|${s.ref}`, () => faces.start(s.ref[0] ?? ''), 1.5, 1.8, 1.5); board(BAR - 1.5, g * (half + .7), 'nocycles', () => faces.noCycles(), .9, 1.25, 1.35); }
        const n = Math.max(3, Math.round(s.w / 1.1)); for (let i = 0; i <= n; i++) { const [x, z] = P(BAR, -half + s.w * i / n), y = H(x, z); con.tint([205, 175, 30]).block(x - .075, y, z - .075, x + .075, y + .42, z + .075, 'v'); con.tint([30, 30, 32]).block(x - .076, y + .42, z - .076, x + .076, y + .56, z + .076, 'vV'); con.tint([205, 175, 30]).block(x - .075, y + .56, z - .075, x + .075, y + .9, z + .075, 'v'); }
      } else board(BAR + 3, -(half + 1), 'end', () => faces.end(), 1.5, 1.8, 1.5);
    }
    if (near) for (const [x, z] of S.phones) {       
      if (!inside(x, z)) continue; const f = find(R, x, z, undefined, 30); const y = f && f.q.w.deck ? height(f.q, f.t) : H(x, z); con.tint([214, 106, 22]).block(x - .06, y, z - .06, x + .06, y + 1.05, z + .06, 'v'); con.block(x - .19, y + 1.05, z - .16, x + .19, y + 1.55, z + .16); con.tint([235, 235, 228]).block(x - .1, y + 1.56, z - .02, x + .1, y + 1.8, z + .02);
    }
    for (const p of S.walls) for (let i = 0; i + 3 < p.length; i += 2) {       
      const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3]; if (!inside((ax + bx) / 2, (az + bz) / 2)) continue; const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 4)), nx = -(bz - az) / L, nz = (bx - ax) / L;
      const lv = (f: number) => { const x = ax + (bx - ax) * f, z = az + (bz - az) * f, h = [-5, -2, 2, 5].map(k => H(x + nx * k, z + nz * k)), lo = Math.min(...h), hi = Math.max(...h); return { x, z, lo, hi: Math.max(hi + .9, lo + 1.4) }; };
      for (let k = 0; k < n; k++) { const a = lv(k / n), b = lv((k + 1) / n); for (const g of [-1, 1]) { const o = g * .22, A: P3 = [a.x + nx * o, a.lo - .6, a.z + nz * o], B: P3 = [b.x + nx * o, b.lo - .6, b.z + nz * o], C: P3 = [B[0], b.hi, B[2]], D: P3 = [A[0], a.hi, A[2]]; con.tint(PAINT.old, .92); g > 0 ? con.quad(A, B, C, D) : con.quad(B, A, D, C); } con.tint(PAINT.pale, .95).beam([a.x, a.hi + .06, a.z], [b.x, b.hi + .06, b.z], .56, .14); if (k % 2 === 0) con.tint(PAINT.old, .7).block(a.x - .27, a.lo - .6, a.z - .27, a.x + .27, a.hi, a.z + .27, 'v'); }
    }
  }
  for (const [s, m, shade, name] of [[road, M.road, false, 'road'], [con, M.concrete, near, 'concrete'], [steel, M.steel, near, 'steel']] as const) { const o = mesh(s.done(name), m, shade); if (o) group.add(o); }
  return { group, dispose() { group.traverse((o: any) => o.geometry?.dispose()); release(used); } };
}
