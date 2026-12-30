import type { Ctx } from './types'; import { T } from './tile';
  const SLOW = 75, TURN = 24, BACK = 48,   LAST = 8,   CREEP = 3,   SOON = 16, WALKS = 1.5,   OUT = .45, IN = .9;
export class CityEnd {
  private veil: HTMLElement | null = null; private t = 0;   private way = 0; private back: { x: number; z: number; yaw: number } | null = null; private told = false; private n = 0;
  constructor(private ctx: Ctx) {}
   
  far(x: number, z: number): { d: number; x: number; z: number } {
    const have = this.ctx.world.have, a = Math.floor(x / T), b = Math.floor(z / T), r = { d: T, x: 0, z: 0 }; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { if (have.has(`${a + i}_${b + j}`)) continue; const dx = i < 0 ? a * T - x : i > 0 ? (a + 1) * T - x : 0, dz = j < 0 ? b * T - z : j > 0 ? (b + 1) * T - z : 0, d = Math.hypot(dx, dz); if (d < r.d) { r.d = d; r.x = d ? dx / d : 0; r.z = d ? dz / d : 0; } } return r;
  }
  step(dt: number) {
    const c = this.ctx, r = c.ride; if (this.way) { this.fade(dt); return; } if (c.foot?.on || c.cameraman) return; if (r.speed < .5 && this.back) return;
    const g = r.forward, ax = r.x + g.x * SOON, az = r.z + g.z * SOON; if (r.speed > WALKS && !c.world.slot(ax, az)?.data && c.world.have.has(`${Math.floor(ax / T)}_${Math.floor(az / T)}`)) r.speed += (WALKS - r.speed) * Math.min(1, dt * 3);       
    const e = this.far(r.x, r.z), f = r.forward, out = f.x * e.x + f.z * e.z; if (e.d > SLOW) { this.told = false; if (this.n++ % 60 === 0 || !this.back) this.back = { x: r.x, z: r.z, yaw: r.yaw + Math.PI }; return; }
    if (!this.back || Math.hypot(this.back.x - r.x, this.back.z - r.z) > 400) this.back = { x: r.x, z: r.z, yaw: r.yaw + Math.PI };  
    if (out < .25 && e.d > LAST) return; if (!this.told) { this.told = true; c.emit('edge', e.d); } const most = CREEP + Math.max(0, e.d - TURN) * .16; if (r.speed > most) r.speed += (most - r.speed) * Math.min(1, dt * 2.5); if (e.d < TURN) { this.way = -1; this.t = 0; }
  }
   
  private fade(dt: number) {
    const c = this.ctx; this.t += dt; if (!this.veil) { this.veil = document.createElement('div'); this.veil.style.cssText = 'position:fixed;inset:0;pointer-events:none;opacity:0;z-index:1'; c.ui.prepend(this.veil); }
    if (this.way < 0) { c.ride.speed *= 1 - Math.min(1, dt * 2); if (this.t === dt) { const n = (c as any).night ?? 0, q = (v: number, w: number) => Math.round(v + (w - v) * n); this.veil.style.background = `rgb(${q(198, 24)},${q(204, 28)},${q(209, 36)})`; } if (this.t >= OUT) { const b = this.back!, g = c.graph, s = g.street(b.x, b.z); let p = b; if (s && s.dist < 25) { const way = Math.sin(b.yaw) * s.dx - Math.cos(b.yaw) * s.dz >= 0 ? 1 : -1, l = g.lane(s.edge, s.s, way); if (this.far(l.x, l.z).d > BACK) p = l; } c.ride.put(p.x, p.z, p.yaw); this.way = 1; this.t = 0; } }
    this.veil.style.opacity = String(this.way < 0 ? Math.min(1, this.t / OUT) : Math.max(0, 1 - this.t / IN)); if (this.way > 0 && this.t > IN) { this.way = 0; this.told = false; }
  }
}
