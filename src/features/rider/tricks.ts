import type { Ctx } from '../../core/types';
const dead = (v = 0) => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, LT = 6, RT = 7, BACK = 8, START = 9, L3 = 10, R3 = 11, UP = 12;
  const KEYS: [number, string][] = [[B, 'KeyB'], [Y, 'KeyE'], [R3, 'KeyC'], [START, 'Escape'], [BACK, 'KeyM'], [UP, 'KeyR']];
  const LOOK = [620, 430];
export class Tricks {
  private was: boolean[] = []; private held = false; private used = false;
  constructor(private ctx: Ctx) { const I = ctx.input, r = ctx.ride; I.press('KeyH', () => { r.hop(); }); I.press('KeyN', () => this.hands()); }
  private hands() { const r = this.ctx.ride; if (!this.ctx.foot?.on) r.lets = !r.lets; }
  frame(dt: number) {
    const { input: I, ride: r } = this.ctx, able = I.enabled, k = I.keys, eyes = (this.ctx as any).eyes; let back = able && k.has('KeyV'), skid = able && k.has('KeyX');
    const p = navigator.getGamepads?.().find(q => q?.connected && q.mapping === 'standard') ?? null;
    if (p) {
      const on = (b: number) => !!p.buttons[b]?.pressed, v = (b: number) => p.buttons[b]?.value ?? 0, x = dead(p.axes[0]), y = dead(p.axes[1]), foot = !!this.ctx.foot?.on, t = I.touch, busy = x || y || v(RT) > .05 || v(LT) > .05 || on(LB) || on(A);
      if (busy || this.used) { const go = Math.max(v(RT), Math.max(0, -y) * .9); t.gas = foot ? 0 : go; t.brake = foot ? 0 : Math.max(v(LT), Math.max(0, y - .4)); t.steer = foot ? 0 : x * Math.abs(x) ** .4; t.kick = !foot && (on(L3) || on(LB)); const s = I.stick; s.x = foot ? x : 0; s.z = foot ? -y : 0; s.run = foot && (on(L3) || on(LB)); s.jump = foot && on(A); } this.used = !!busy;
      const lx = dead(p.axes[2]), ly = dead(p.axes[3]); if (able && (lx || ly)) I.glance(lx * Math.abs(lx) * LOOK[0] * dt, ly * Math.abs(ly) * LOOK[1] * dt);
      const down = (b: number) => on(b) && !this.was[b]; if (able && !foot && down(A)) r.hop(); if (able && !foot && down(X)) this.hands(); if (!foot) { skid ||= on(RB); back ||= on(13); }
      for (const [b, code] of KEYS) { if (down(b)) dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'Escape' ? 'Escape' : '' })); else if (!on(b) && this.was[b]) dispatchEvent(new KeyboardEvent('keyup', { code })); }
      for (let b = 0; b < p.buttons.length; b++) this.was[b] = on(b);
    }
    if (skid || this.held) r.locks = skid; this.held = skid; if (eyes) eyes.astern = back && !this.ctx.foot?.on ? 1 : 0;
  }
}
