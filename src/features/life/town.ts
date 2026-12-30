import * as THREE from 'three/webgpu';
import type { Ctx } from '../../core/types';
import { buildings, rnd } from '../../core/shapes';
import { PLAZA, WALK, WATER, type TileData } from '../../core/tile';

 
export interface Perch { x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; nx: number; nz: number; high: boolean }
export interface Threat { x: number; z: number; v: number; vx: number; vz: number }

export class Town {
  readonly eye = new THREE.Vector3(); readonly origin = new THREE.Vector3();
  private frustum = new THREE.Frustum(); private m = new THREE.Matrix4(); private ball = new THREE.Sphere();
  rider: Threat = { x: 0, z: 0, v: 0, vx: 0, vz: 0 }; riding = false;
  private tiles = new Map<string, { data: TileData; uses: number; perches: Perch[] | null; fronts?: { x: number; z: number; nx: number; nz: number; trade: string }[] }>();
    fresh = 0;
  constructor(readonly ctx: Ctx) {}

  tile(data: TileData) {
    const k = `${data.x0}_${data.z0}`, e = this.tiles.get(k);
    if (e) e.uses++; else this.tiles.set(k, { data, uses: 1, perches: null });
    return () => { const q = this.tiles.get(k)!; if (!--q.uses) this.tiles.delete(k); };
  }
  data(x: number, z: number) { return this.tiles.get(`${Math.floor(x / 256) * 256}_${Math.floor(z / 256) * 256}`)?.data; }

  look(dt: number) {
    const c = this.ctx.camera, x = c.position.x, z = c.position.z;
    this.fresh = Math.hypot(x - this.eye.x, z - this.eye.z) > 30 ? 0 : this.fresh + dt;
    this.eye.copy(c.position); this.origin.set(Math.round(x / 64) * 64, 0, Math.round(z / 64) * 64);
    c.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), (c as any).coordinateSystem, (c as any).reversedDepth);
    const r = this.ctx.ride, R = this.rider; this.riding = !this.ctx.cameraman;
    const f = r.forward; R.x = r.x; R.z = r.z; R.v = this.riding ? Math.abs(r.speed) : 0; R.vx = f.x * R.v; R.vz = f.z * R.v;
  }
   
  seen(x: number, y: number, z: number, r: number) { this.ball.center.set(x, y, z); this.ball.radius = r; return this.frustum.intersectsSphere(this.ball); }
  dist(x: number, y: number, z: number) { return Math.hypot(x - this.eye.x, y - this.eye.y, z - this.eye.z); }
   
  unnoticed(x: number, y: number, z: number) { return this.fresh < 3 || this.dist(x, y, z) > 55 || !this.seen(x, y, z, 1.5); }

   
  floor(x: number, z: number, y = 1e3) { return this.ctx.world.ground(x, z, y).y; }
   
  water(x: number, z: number) { const h = this.data(x, z)?.height(x, z) ?? 0; return h < 3 ? (this.ctx.index.sea ?? 1.2) as number : h; }
   
  shops(x: number, z: number, r: number) {
    const out: { x: number; z: number; nx: number; nz: number; trade: string }[] = [], names = this.ctx.index.trades as string[];
    for (let i = Math.floor((x - r) / 256); i <= Math.floor((x + r) / 256); i++) for (let j = Math.floor((z - r) / 256); j <= Math.floor((z + r) / 256); j++) {
      const e = this.tiles.get(`${i * 256}_${j * 256}`); if (!e) continue; e.fronts ??= fronts(e.data, names);
      for (const s of e.fronts) if (Math.abs(s.x - x) < r && Math.abs(s.z - z) < r) out.push(s);
    }
    return out;
  }
  surface(x: number, z: number) { return this.data(x, z)?.surface(x, z) ?? WATER; }
   
  open(x: number, z: number, r = .15) { const d = this.data(x, z); if (!d) return false; const s = d.surface(x, z); if (s === WATER) return false; const W = this.ctx.world as any; return W.free ? W.free(x, z, this.floor(x, z), r, true) : true; }
  pavement(x: number, z: number) { const s = this.surface(x, z); return s === WALK || s === PLAZA; }

   
  perches(x: number, z: number, r: number, out: Perch[] = []) {
    out.length = 0;
    const near = (p: Perch) => { if (Math.abs((p.x0 + p.x1) / 2 - x) < r && Math.abs((p.z0 + p.z1) / 2 - z) < r) out.push(p); };
    for (let i = Math.floor((x - r) / 256); i <= Math.floor((x + r) / 256); i++) for (let j = Math.floor((z - r) / 256); j <= Math.floor((z + r) / 256); j++) {
      const e = this.tiles.get(`${i * 256}_${j * 256}`); if (!e) continue; (e.perches ??= ledges(e.data)).forEach(near);
    }
    const more = (this.ctx as any).perches as Set<Float32Array> | undefined;
    if (more) for (const a of more) for (let k = 0; k < a.length; k += 6) near({ x0: a[k], y0: a[k + 1], z0: a[k + 2], x1: a[k + 3], y1: a[k + 4], z1: a[k + 5], nx: 0, nz: 0, high: true });
    return out;
  }
}

 
function ledges(t: TileData): Perch[] {
  const out: Perch[] = [], eave = t.a.b_eave as Uint16Array | undefined;
  for (const b of buildings(t)) {
    if (b.min > 1 || b.h < 3) continue;
    const mid = (b.lo + b.hi) / 2, y = eave ? mid + eave[b.n] / 50 : b.top, ring = b.rings[0], p = ring.pts, n = p.length / 2;
    for (let k = 0; k < n; k++) {
      if (ring.face[k] !== 1) continue;
      const x0 = t.x0 + p[k * 2], z0 = t.z0 + p[k * 2 + 1], x1 = t.x0 + p[(k + 1) % n * 2], z1 = t.z0 + p[(k + 1) % n * 2 + 1], dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
      if (l < 2.5 || rnd(b.id, k) > .5) continue;
      const nx = dz / l, nz = -dx / l;
      out.push({ x0: x0 + nx * .06, y0: y, z0: z0 + nz * .06, x1: x1 + nx * .06, y1: y, z1: z1 + nz * .06, nx, nz, high: true });
    }
  }
  return out;
}

function fronts(t: TileData, names: string[]) {
  const out: { x: number; z: number; nx: number; nz: number; trade: string }[] = [];
  for (const b of buildings(t)) {
    if (!b.trade || !/cafe|restaurant|bakery|bar|grocery/.test(names[b.trade] ?? '')) continue;
    const ring = b.rings[0], p = ring.pts, n = p.length / 2;
    let best = -1, len = 0;
    for (let k = 0; k < n; k++) { const l = Math.hypot(p[(k + 1) % n * 2] - p[k * 2], p[(k + 1) % n * 2 + 1] - p[k * 2 + 1]); if (ring.face[k] === 1 && l > len) { len = l; best = k; } }
    if (best < 0) continue;
    const k = best, dx = p[(k + 1) % n * 2] - p[k * 2], dz = p[(k + 1) % n * 2 + 1] - p[k * 2 + 1];
    out.push({ x: t.x0 + p[k * 2] + dx / 2, z: t.z0 + p[k * 2 + 1] + dz / 2, nx: dz / len, nz: -dx / len, trade: names[b.trade] });
  }
  return out;
}
