import * as THREE from 'three/webgpu'; import type { Ctx, Tile, TileView } from '../../core/types'; import type { Solid } from '../../core/world'; import type { Packed } from '../../core/pack'; import { rnd } from '../../core/shapes'; import { tier } from '../../core/tiers'; import { mesh, onlyShadow, type Maps } from './stuff'; import { stands } from '../bike/stands'; import { bays } from '../bike/bay'; import { Touch } from '../bike/touch'; import * as TSL from 'three/tsl';
const { texture, vec3, smoothstep, positionView, uniform } = TSL as any;
const FINE = 17, SHADE = 48, NF = 12, NM = 320, NS = 64, LEFT = 24, FIRM = 40;
 
export interface Spot { x: number; y: number; z: number; m: THREE.Matrix4; id: number; fell: number; lean: number; px: number; py: number; pz: number; rx: number; ry: number; rz: number;   solid: Solid | null;   gone: boolean;   sort: number }
  export const OWN = 0, HIRE = 1;
  export interface Make { p: Packed; near: THREE.Material; far: THREE.Material }
interface Fleet { fine: THREE.InstancedMesh; mid: THREE.InstancedMesh; shade: THREE.InstancedMesh; n: number; m: number; k: number }
  interface How { x: number; z: number; yaw: number; fell: number; lean: number; row: boolean }
  const POLES: Record<number, number> = { 0: .1, 1: .035, 2: .09, 7: .04, 8: .05, 12: .035 };
  export const beam = uniform(1);
 
export function plain(m: Maps, ctx: Ctx, fine: boolean) {
  const s = new THREE.MeshStandardNodeMaterial(); s.map = m.map; s.roughnessMap = s.metalnessMap = m.orm; s.metalness = s.roughness = 1; if (fine) { s.aoMap = m.orm; s.normalMap = m.nor; } const c = texture(m.map).rgb,   red = smoothstep(.10, .28, c.r.sub(c.g)).mul(smoothstep(.05, .09, c.b.div(c.r.max(.01))).oneMinus()), d = positionView.length(), cone = smoothstep(.86, .985, positionView.z.negate().div(d)), night = (ctx.u as any).night ?? uniform(0);
  s.emissiveNode = vec3(c.r, c.g, c.b).mul(red).mul(night.mul(beam).mul(cone).mul(30).div(d.mul(d).mul(.01).add(1)).add(.22)); s.name = fine ? 'bicycle, parked' : 'bicycle, far'; return s;
}
export class Parked {
  spots = new Map<string, Spot[]>(); private fleets: Fleet[]; private touch_ = new Touch(NS * 2, 'under the parked');   rides = HIRE; group = new THREE.Group(); private at = new THREE.Vector3(1e9, 0, 0); private wait = 0; private dirty = true; shown = 0;   stamp = 0;
    private taken = new Set<string>();   private wish: { x: number; z: number } | null = null;   left: Spot[] = [];   own: Spot | null = null;
    private firm: Solid[] = Array.from({ length: FIRM }, () => ({ x: 0, z: 0, r: -9, y: 0, kind: 'bicycle' })); private has: (Spot | null)[] = Array.from({ length: FIRM }, () => null);
  constructor(private ctx: Ctx, makes: Make[], scene: THREE.Scene) { this.fleets = makes.map(({ p, near, far }) => { const make = (n: string, m: THREE.Material, k: number) => { const o = new THREE.InstancedMesh(mesh(p, n), m, k); o.instanceMatrix.setUsage(THREE.StreamDrawUsage); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.name = 'parked ' + n; this.group.add(o); return o; }; const f: Fleet = { fine: make('near', near, NF), mid: make('mid', far, NM), shade: make('mid', far, NS), n: 0, m: 0, k: 0 }; f.shade.name = 'shadows of the parked'; onlyShadow(f.shade, scene); return f; }); this.group.name = 'parked bicycles'; this.group.add(this.touch_.mesh); }
  tile(t: Tile, ctx: Ctx): TileView | void {
    const key = `${t.i}_${t.j}`, list: Spot[] = [], all = stands(t, ctx), flat = all.flatMap(q => [q.x, q.z, 0]);
    for (const q of all) {
      const how: How = q.stray ? this.how(t, ctx, q.x, q.z, Math.PI - q.yaw, q.id, flat) : { x: q.x, z: q.z, yaw: Math.PI - q.yaw, fell: q.fell, lean: 0, row: !q.fell }, w = how.yaw, fx = Math.sin(w) * .56, fz = Math.cos(w) * .56, W = ctx.world, y = t.data.height(how.x, how.z) + .3, up = W.ground(how.x + fx, how.z + fz, y).y, dn = W.ground(how.x - fx, how.z - fz, y).y;
      const s = this.stand(how.x, (up + dn) / 2, how.z, w, Math.atan((up - dn) / 1.12), q.id, how); s.x = q.x; s.z = q.z; list.push(s); if (this.taken.has(`${q.x},${q.z}`)) this.vanish(s);
    }
    const ground = bays(t, ctx); if (ground) this.group.parent?.add(ground); if (!list.length) return ground ? { dispose: () => ground.removeFromParent() } : undefined; this.spots.set(key, list); this.touch(); if (this.wish) this.take(this.wish.x, this.wish.z); return { dispose: () => { if (ground) { ground.removeFromParent(); ground.traverse((o: any) => o.geometry?.dispose()); } if (this.spots.get(key) === list) { this.spots.delete(key); this.touch(); } } };
  }
   
  private how(t: Tile, ctx: Ctx, x: number, z: number, yaw: number, id: number, all: number[]): How {
    const r = (k: number) => rnd(id, k + 40), sy = Math.sin(yaw), cy = Math.cos(yaw), o: How = { x, z, yaw, fell: 0, lean: 0, row: false }, a = t.data.a as any; let left = false, right = false;
    for (let q = 0; q < all.length; q += 3) { const dx = all[q] - x, dz = all[q + 1] - z, d = dx * dx + dz * dz; if (d < 1e-4 || d > 2.6) continue; const l = dx * cy - dz * sy; if (d < 1.7) o.row = true; if (l > 0) left = true; else right = true; }
    const g = ctx.graph.nearest(x, z, 18, e => e.ride && !e.tunnel && !e.bridge); if (!g) return o; const sign = g.side > 0 ? 1 : -1, wide = g.edge.walk, kerb = sign > 0 ? g.edge.wr : g.edge.wl, off = (px: number, pz: number) => ((pz - g.z) * g.dx - (px - g.x) * g.dz) * sign - kerb;
    const fits = (px: number, pz: number, s: number, c: number, l: number) => { let lo = 9, hi = -9; for (const [u, v] of [[.6, 0], [-.6, 0], [.5, l], [.1, l]]) { const d = off(px + s * u + c * v, pz + c * u - s * v); lo = Math.min(lo, d); hi = Math.max(hi, d); } return lo > -.05 && hi < wide + .1 && (wide - hi >= 1.35 || lo >= 1.35); };
    const alone = (px: number, pz: number) => { for (let q = 0; q < all.length; q += 3) { const d = Math.hypot(all[q] - px, all[q + 1] - pz); if (d < .75 && !(all[q] === x && all[q + 1] === z)) return false; } return true; };
    if (r(1) < .165) { const first = r(2) < .5 ? 1 : -1; for (const s of [first, -first]) if (!(s > 0 ? left : right) && fits(x, z, sy, cy, 1.12 * s)) { o.fell = s; return o; } }
    if (r(3) < .3 && !(left && right)) {
       
      let bx = 0, bz = 0, br = 0, bd = 2.1; const look = (px: number, pz: number, R: number) => { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; bx = px; bz = pz; br = R; } }; for (let k = 0; k < a.p_kind.length; k++) if (POLES[a.p_kind[k]]) look(t.data.x0 + a.p_pos[k * 2] / 50, t.data.z0 + a.p_pos[k * 2 + 1] / 50, POLES[a.p_kind[k]]); if (a.t_kind) for (let k = 0; k < a.t_kind.length; k++) look(t.data.x0 + a.t_pos[k * 2] / 50, t.data.z0 + a.t_pos[k * 2 + 1] / 50, .06 + a.t_size[k] * .008);
      if (br) { const s = (bx - x) * cy - (bz - z) * sy > 0 ? 1 : -1, d = br + .27, px = bx - cy * d * s - sy * .32, pz = bz + sy * d * s - cy * .32; if (alone(px, pz) && fits(px, pz, sy, cy, .3 * s)) { o.x = px; o.z = pz; o.lean = s; return o; } }
      const n = (ctx.world.slot(x, z) as any)?.near; let wd = 1.9; if (n) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of n.cells.get((Math.floor(x / 8) + i + 4096) * 8192 + Math.floor(z / 8) + j + 4096) ?? []) { if (n.who[k] !== -1 || n.fat[k] !== 0) continue; const ax = n.seg[k * 4], az = n.seg[k * 4 + 1], ex = n.seg[k * 4 + 2] - ax, ez = n.seg[k * 4 + 3] - az, l = Math.hypot(ex, ez); if (l < 2.4) continue; const u = ((x - ax) * ex + (z - az) * ez) / l; if (u < .8 || u > l - .8) continue; const v = ((x - ax) * ez - (z - az) * ex) / l, d = Math.abs(v); if (d < .1 || d > wd) continue; wd = d; const s = Math.sign(v), m = (d - .33) * s; o.x = x - ez / l * m; o.z = z + ex / l * m; o.yaw = Math.atan2(ex, ez) + (r(4) < .5 ? Math.PI : 0); o.lean = ((ax - x) * Math.cos(o.yaw) - (az - z) * Math.sin(o.yaw)) > 0 ? 1 : -1; }
      if (o.lean && !(alone(o.x, o.z) && fits(o.x, o.z, Math.sin(o.yaw), Math.cos(o.yaw), 0))) { o.x = x; o.z = z; o.yaw = yaw; o.lean = 0; }
    } return o;
  }
  private touch() { this.dirty = true; this.stamp++; }
   
  private stand(x: number, y: number, z: number, yaw: number, slope: number, id: number, how?: How): Spot {
    const r = (k: number) => rnd(id, k), fell = how?.fell ?? 0, lean = how?.lean ?? 0, skew = lean ? 0 : (r(2) - .5) * (r(3) < .25 && !how?.row ? 1.1 : how?.row ? .12 : .16), m = new THREE.Matrix4();
    E.set(slope, yaw + Math.PI + skew, fell ? fell * 1.08 : lean ? lean * .19 : .085 + (r(5) - .5) * .02, 'YXZ'); Q.setFromEuler(E); m.compose(P.set(x, y + (fell ? .012 : -.004), z), Q, ONE); return { x, y, z, m, id, fell, lean, px: P.x, py: P.y, pz: P.z, rx: E.x, ry: E.y, rz: E.z, solid: null, gone: false, sort: HIRE };
  }
   
  put(x: number, y: number, z: number, rx: number, ry: number, rz: number, id: number): Spot { E.set(rx, ry, rz, 'YXZ'); return { x, y, z, m: new THREE.Matrix4().compose(P.set(x, y, z), Q.setFromEuler(E), ONE), id, fell: 0, lean: 0, px: x, py: y, pz: z, rx, ry, rz, solid: null, gone: false, sort: this.rides }; }
   
  take(x: number, z: number) { let d = 2.2, best: Spot | null = null; const near = (s: Spot) => { const q = (s.x - x) ** 2 + (s.z - z) ** 2; if (q < d && !s.gone) { d = q; best = s; } }; for (const l of this.spots.values()) for (const s of l) near(s); for (const s of this.left) near(s); this.wish = best ? null : { x, z }; if (best) { this.rides = (best as Spot).sort; this.remove(best); } }
  private vanish(s: Spot) { s.gone = true; if (s.solid) s.solid.r = -9; }
   
  remove(s: Spot) { const k = this.left.indexOf(s); if (k >= 0) { this.left.splice(k, 1); if (s.solid) this.ctx.world.moving.delete(s.solid); } else { this.taken.add(`${s.x},${s.z}`); } this.vanish(s); this.touch(); }
   
  leave(s: Spot) { s.solid = { x: s.px, z: s.pz, r: .2, y: s.py, kind: 'thing' }; this.left.push(s); if (this.left.length > LEFT) this.remove(this.left[0]); this.touch(); }
   
  show(s: Spot | null) { if (this.own !== s) { this.own = s; this.dirty = true; } }
   
  around(x: number, z: number, r: number, out: Spot[]) { out.length = 0; for (const l of this.spots.values()) { if (Math.abs(l[0].x - x) > 270 || Math.abs(l[0].z - z) > 270) continue; for (const s of l) if (!s.gone && (s.px - x) ** 2 + (s.pz - z) ** 2 < r * r) out.push(s); } for (const s of this.left) if ((s.px - x) ** 2 + (s.pz - z) ** 2 < r * r) out.push(s); }
  frame(dt: number, ctx: Ctx) {
    this.wait -= dt; const c = ctx.camera.position; if (!this.dirty && (this.wait > 0 || (c.x - this.at.x) ** 2 + (c.z - this.at.z) ** 2 < 9)) return; if (this.wait > 0 && !this.dirty) return; this.wait = .35; this.dirty = false; this.at.copy(c); const g = this.group; g.position.set(Math.round(c.x), 0, Math.round(c.z)); g.updateMatrixWorld();
    const FAR = tier(ctx).parked, F = this.fleets; for (const f of F) f.n = f.m = f.k = 0; this.touch_.begin(); let solid = 0; const r = ctx.ride, own = this.own;
    const put = (s: Spot) => { if (s.gone) return; const d = (s.x - c.x) ** 2 + (s.z - c.z) ** 2 + (s.y - c.y) ** 2; if (d > FAR * FAR) return; const f = F[s.sort]; M.copy(s.m); M.elements[12] -= g.position.x; M.elements[14] -= g.position.z; if (d < SHADE * SHADE) { if (f.k < NS) f.shade.setMatrixAt(f.k++, M); this.touch_.add(M.elements[12], s.py - (s.fell ? .012 : -.004), M.elements[14], s.rx, s.ry, Math.min(1, (SHADE - Math.sqrt(d)) / 12), s.fell); } if (d < FINE * FINE && f.n < NF) f.fine.setMatrixAt(f.n++, M); else if (f.m < NM) f.mid.setMatrixAt(f.m++, M); if (s !== own && !this.left.includes(s) && solid < FIRM && (s.px - r.x) ** 2 + (s.pz - r.z) ** 2 < 200) this.hold(solid++, s); };
    for (const l of this.spots.values()) { const f = l[0]; if ((f.x - c.x) ** 2 + (f.z - c.z) ** 2 > (FAR + 370) ** 2) continue; for (const s of l) put(s); } for (const s of this.left) { put(s); const near = (s.px - c.x) ** 2 + (s.pz - c.z) ** 2 < 3600; if (near !== ctx.world.moving.has(s.solid!)) near ? ctx.world.moving.add(s.solid!) : ctx.world.moving.delete(s.solid!); } if (own) put(own); for (; solid < FIRM; solid++) this.hold(solid, null);
    this.touch_.end(); this.shown = 0; for (const f of F) { f.fine.count = f.n; f.mid.count = f.m; f.shade.count = f.k; f.shade.visible = f.k > 0; f.fine.visible = f.n > 0; f.mid.visible = f.m > 0; f.shade.instanceMatrix.needsUpdate = f.fine.instanceMatrix.needsUpdate = f.mid.instanceMatrix.needsUpdate = true; this.shown += f.n + f.m; }
  }
   
  private hold(k: number, s: Spot | null) { const was = this.has[k], o = this.firm[k]; if (was === s) return; if (was && was.solid === o) was.solid = null; this.has[k] = s; if (!s) { this.ctx.world.moving.delete(o); return; } o.x = s.px + Math.cos(s.ry) * -.42 * s.fell; o.z = s.pz + Math.sin(s.ry) * .42 * s.fell; o.y = s.py; o.r = s.fell ? .34 : .2; s.solid = o; this.ctx.world.moving.add(o); }
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4();
