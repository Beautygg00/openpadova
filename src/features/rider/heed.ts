import type { Ctx } from '../../core/types';
const NOSE = .91, TAIL = .85, GAP = .75, LANE = .42, ROOM = .82, SEES = 11, EASES = 2.5, { hypot, max, min, abs, sqrt } = Math;
interface Folk { x: number; z: number; r: number; y?: number; kind: string; vx?: number; vz?: number; pace?: number; seen?: number; mode?: number }
export class Heed {
    held = 0; who: Folk | null = null; private near: Folk[] = []; private since = 9; private free = Infinity;
  constructor(private ctx: Ctx) { ctx.ride.heed = (dt: number) => this.step(dt); }
  step(dt: number) {
    const r = this.ctx.ride, f = r.forward, sx = -f.z, sz = f.x, v = r.speed; if ((this.since += dt) > .1) { this.since = 0; this.near.length = 0; for (const q of this.ctx.world.moving as Set<Folk>) if ((q.kind === 'person' || q.kind === 'dog') && abs(q.x - r.x) < SEES + 3 && abs(q.z - r.z) < SEES + 3 && (q.y === undefined || abs(q.y - r.y) < 2)) this.near.push(q); }
    let free = Infinity; this.who = null; const bend = v > .5 ? r.steer / 1.12 : 0;
    for (const q of this.near) {
      const dx = q.x - r.x, dz = q.z - r.z, a = dx * f.x + dz * f.z, s = dx * sx + dz * sz;
      if (a > NOSE - .2 && a < SEES && v > -.1) { const t = min(2, max(0, a - NOSE) / max(v, 1)), mx = (q.vx ?? 0) * t * .8, mz = (q.vz ?? 0) * t * .8, side = s + mx * sx + mz * sz - bend * a * a / 2, along = a + min(0, mx * f.x + mz * f.z), now = s - bend * a * a / 2; if (min(abs(side), abs(now) + .12) < LANE + q.r) { const gap = along - NOSE - GAP - q.r, m = gap > 0 ? sqrt(2 * EASES * gap) : 0; if (m < free) { free = m; this.who = q; } } }
      if (q.pace === undefined || this.ctx.paused) continue; const on = max(-TAIL, min(NOSE + .25, a)), ex = dx - f.x * on, ez = dz - f.z * on, d = hypot(ex, ez); if (d >= ROOM || a > NOSE + ROOM + .25 || d < 1e-4) continue;
      const out = abs(s) < .06 ? (s < 0 ? -1 : 1) : 0, k = min(1.7 * dt, (ROOM - d) * min(1, dt * 7)), ux = out ? sx * out : ex / d, uz = out ? sz * out : ez / d, nx = q.x + ux * k, nz = q.z + uz * k; if (!this.ctx.world.inside(nx, nz)) { q.x = nx; q.z = nz; } q.seen = max(q.seen ?? 0, 1);
    }
    this.held = free < .3 && abs(v) < .4 ? this.held + dt : 0; if (this.held > .9 && this.who?.pace !== undefined) free = max(free, .5);
    return this.free = free;
  }
}
