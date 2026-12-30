import { stands } from '../../../../places/here.ts'; import type { Ctx } from '../../../core/types'; import { quat } from '../../cars/build'; import type { Emergency } from './fleet'; import { AMBULANCE, CAR, VAN } from './fleet';
const { abs, atan2, cos, hypot, max, sin } = Math;
interface Post { ll: [number, number]; street: string; body: number;   why: string }
export const POSTS: Post[] = stands.POSTS.map(p => ({ ...p, body: { AMBULANCE, CAR, VAN }[p.body] }));
interface Stand { x: number; y: number; z: number; q: Float32Array; body: number; own: number; steer: number; solid: any[] }
export function settle(h: (x: number, z: number) => number, x: number, z: number, yaw: number, zf: number, zr: number, t: number) {
  const s = sin(yaw), c = cos(yaw), H = (f: number, l: number) => h(x + s * f + c * l, z + c * f - s * l), a = H(zf, t), b = H(zf, -t), d = H(zr, t), e = H(zr, -t), base = zf - zr, fy = (a + b - d - e) / 2 / base, ly = (a + d - b - e) / 4 / t, fn = 1 / hypot(1, fy), F = [s * fn, fy * fn, c * fn], L = [c, ly, -s], k = L[0] * F[0] + L[1] * F[1] + L[2] * F[2]; for (let i = 0; i < 3; i++) L[i] -= F[i] * k; const n = 1 / hypot(L[0], L[1], L[2]); for (let i = 0; i < 3; i++) L[i] *= n;
  const q = new Float32Array(4); quat(L, [F[1] * L[2] - F[2] * L[1], F[2] * L[0] - F[0] * L[2], F[0] * L[1] - F[1] * L[0]], F, q, 0); return { q, y: (a + b + d + e) / 4 - F[1] * (zf + zr) / 2 };
}
export class Duty {
  stands: (Stand | null | undefined)[] = POSTS.map(() => undefined);   call: { car: any; left: number; tone: number; hurry: number } | null = null; private next = 45; private last = 0; private sound = { x: 0, z: 0, vx: 0, vz: 0, kind: '' };
  constructor(private ctx: Ctx, private fleet: Emergency, private cars: any, private police: number, private ambulance: number) {}
  body(kind: number, own: number, parked = false) { return kind === this.ambulance ? AMBULANCE : !parked && own < .5 ? VAN : CAR; }
  private stand(p: Post, i: number): Stand | null {
    const { index, graph, world } = this.ctx, B = this.fleet.bodies[p.body], x = (p.ll[1] - index.origin[0]) * index.k[0], z = -(p.ll[0] - index.origin[1]) * index.k[1], lots = [...this.cars.fleet.lots.values()], len = B.len / 2; let best: any = null, near = 60;
    for (const e of graph.edges) {
      if (e.name !== p.street || e.tunnel || e.bridge || !e.ride) continue; for (let s = e.sa + len + 5; s < e.len - e.sb - len - 5; s += .7) for (const way of [1, -1]) {
        const m = graph.along(e, s), dx = m.dx * way, dz = m.dz * way, far = hypot(m.x - x, m.z - z); if (far >= near) continue; let w = graph.near(e, way) - B.wide / 2 + .3, X = 0, Z = 0, free = false;
        for (let k = 0; k < 14 && !free; k++, w -= .15) { X = m.x + dz * w; Z = m.z - dx * w; free = [-1, 0, 1].every(f => [-1, 1].every(g => world.surface(X + dx * f * len + dz * g * (B.wide / 2 + .12), Z + dz * f * len - dx * g * (B.wide / 2 + .12)) === 0)); } if (!free) continue;
        for (const l of lots) { if (!l.p || X < l.x - 9 || X > l.x + 265 || Z < l.z - 9 || Z > l.z + 265) continue; const c = l.p.cars; for (let o = 0; o < l.p.n * 10 && free; o += 10) { const u = l.x + c[o] - X, v = l.z + c[o + 2] - Z; if (abs(u * dx + v * dz) < len + 3 && abs(u * dz - v * dx) < 1.9) free = false; } } if (free) { near = far; best = { X, Z, dx, dz }; }
      }
    } if (!best) return null;
    const { X, Z, dx, dz } = best, yaw = atan2(dx, dz), { q, y } = settle((a, b) => world.height(a, b), X, Z, yaw, B.zf, B.zr, B.track); return { x: X, y, z: Z, q, body: p.body, own: (i * .37 + .11) % 1, steer: .02, solid: [-1, 0, 1].map(f => ({ x: X + dx * f * (len - .9), z: Z + dz * f * (len - .9), r: B.wide / 2, kind: 'car' })) };
  }
  private known(x: number, z: number) { for (const [i, j] of [[-40, -40], [40, -40], [-40, 40], [40, 40]]) { const t = this.ctx.world.slot(x + i, z + j); if (t && t.lod !== 0) return false; } return true; }
  frame(dark: number, lit: number) {
    const { ctx, fleet, cars } = this, r = ctx.cameraman ? ctx.camera.position : ctx.ride, t = ctx.time, dt = Math.min(.1, max(0, t - this.last)); this.last = t;
    for (let i = 0; i < POSTS.length; i++) {
      const p = POSTS[i], x = (p.ll[1] - ctx.index.origin[0]) * ctx.index.k[0], z = -(p.ll[0] - ctx.index.origin[1]) * ctx.index.k[1], d = hypot(x - r.x, z - r.z); let s = this.stands[i];
      if (d > 700) { if (s) for (const o of s.solid) ctx.world.moving.delete(o); this.stands[i] = undefined; continue; } if (s === undefined && d < 260 && this.known(x, z)) { s = this.stands[i] = this.stand(p, i); if (s) for (const o of s.solid) ctx.world.moving.add(o); }
      if (s) fleet.add(s.body, s.x, s.y, s.z, s.q, 0, s.own, s.steer, 0, 0);
    }
    this.run(dt, r, dark);
  }
  private run(dt: number, r: { x: number; z: number }, _dark: number) {
    const { ctx, cars } = this, list: any[] = cars.traffic?.cars ?? []; let c = this.call;
    if (!c) { if ((this.next -= dt) > 0) return; const car = this.pick(list, r); if (!car) { this.next = 6; return; } this.start(car); return; }
    const a = c.car, d = hypot(a.x - r.x, a.z - r.z); c.left -= dt; if (c.left < 0 || a.gone || a.here <= 0 || d > 420 || !list.includes(a)) { a.hurry = c.hurry; this.call = null; this.next = 150 + (t => t - Math.floor(t))(ctx.time * .618) * 210; return; }
    if ((c.tone -= dt) < 0 && d < 330) { c.tone = 12.5; const s = this.sound; s.x = a.x; s.z = a.z; s.vx = sin(a.yaw) * a.speed; s.vz = cos(a.yaw) * a.speed; s.kind = a.kind; ctx.emit('siren', s); }
  }
  start(car: any, seconds = 48) { this.call = { car, left: seconds, tone: 0, hurry: car.hurry }; car.hurry = max(car.hurry, 1.28); }
  private pick(list: any[], r: { x: number; z: number }) {
    let best: any = null, top = 0; const m = this.ctx.camera.matrixWorld.elements, n = hypot(m[8], m[10]) || 1; for (const c of list) {
      if (c.gone || c.here < 1 || c.role || c.stop) continue; const ours = c.k === this.police || c.k === this.ambulance, dx = r.x - c.x, dz = r.z - c.z, d = hypot(dx, dz); if (d < 70 || d > 260) continue; const near = (dx * sin(c.yaw) + dz * cos(c.yaw)) / d, hidden = d > 215 || (dx * m[8] + dz * m[10]) / n < -30; if (!ours && (!hidden || c.len > 4.9 || c.other || !(c.kind === 'hatch' || c.kind === 'cuv' || c.kind === 'fit'))) continue; const v = near + (ours ? .8 : 0) + .2 - d / 900; if (near > .1 && v > top) { top = v; best = c; }
    }
    if (best && best.k !== this.police && best.k !== this.ambulance) { const own = best.look - Math.floor(best.look), k = own < .33 && this.fleet.bodies[AMBULANCE] ? this.ambulance : this.police, B = this.fleet.bodies[this.body(k, own)]; best.k = k; best.kind = k === this.police ? 'police' : 'ambulance'; best.look = own; best.len = B.len; best.wide = B.wide; } return best;
  }
}
