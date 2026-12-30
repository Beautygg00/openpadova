import { Euler, Quaternion, Vector3 } from 'three';
import type { Ctx } from '../../core/types';
import { half } from '../../core/where';
export interface Pose { x: number; y: number; z: number; yaw: number; pitch: number }
export interface Key extends Pose {   t: number }
const PARTS = ['x', 'y', 'z', 'yaw', 'pitch'] as const, TAU = Math.PI * 2;
export const near = (a: number, to: number) => a + Math.round((to - a) / TAU) * TAU;
class Curve {
  private m: Float64Array;
  constructor(private t: number[], private v: number[], v0: number, v1: number) {
    const n = t.length, d = new Float64Array(n), c = new Float64Array(n), r = this.m = new Float64Array(n), h = (k: number) => t[k + 1] - t[k], s = (k: number) => (v[k + 1] - v[k]) / h(k);
    for (let k = 0; k < n; k++) {
      const lo = k ? h(k - 1) : 0, hi = k < n - 1 ? h(k) : 0, e = 6 * ((k < n - 1 ? s(k) : v1) - (k ? s(k - 1) : v0)), w = 2 * (lo + hi) - lo * (k ? c[k - 1] : 0);
      c[k] = hi / w; d[k] = (e - lo * (k ? d[k - 1] : 0)) / w;
    }
    r[n - 1] = d[n - 1]; for (let k = n - 2; k >= 0; k--) r[k] = d[k] - c[k] * r[k + 1];
  }
  at(x: number) {
    const { t, v, m } = this; let k = 0; while (k < t.length - 2 && t[k + 1] < x) k++;
    const h = t[k + 1] - t[k], a = (t[k + 1] - x) / h, b = 1 - a;
    return a * v[k] + b * v[k + 1] + ((a * a * a - a) * m[k] + (b * b * b - b) * m[k + 1]) * h * h / 6;
  }
}
const F = new Vector3(), Q = new Quaternion(), R = new Quaternion(), E = new Euler(0, 0, 0, 'YXZ');
export function poseOf(ctx: Ctx): Pose { const c = ctx.camera; F.set(0, 0, -1).applyQuaternion(c.quaternion); return { x: c.position.x, y: c.position.y, z: c.position.z, yaw: Math.atan2(F.x, -F.z), pitch: Math.asin(Math.min(1, Math.max(-1, F.y))) }; }
export function setPose(ctx: Ctx, p: Pose, roll = 0) { const c = ctx.camera; c.position.set(p.x, p.y, p.z); c.up.set(0, 1, 0); c.quaternion.setFromEuler(E.set(p.pitch, -p.yaw, roll)); }
export function eyes(ctx: Ctx) { (ctx as any).eyes.frame(0, ctx); return poseOf(ctx); }
export class Round {
  t = 0; private curves: Curve[]; private total: number; private lean = 0; private turned = 0;
  constructor(keys: Pose[], private round: number) {
    const n = keys.length, line = [...keys, ...keys, ...keys, keys[0]].map(k => ({ ...k })), t = [0];
    for (let k = 1; k < line.length; k++) { line[k].yaw = near(line[k].yaw, line[k - 1].yaw); t.push(t[k - 1] + Math.hypot(line[k].x - line[k - 1].x, line[k].z - line[k - 1].z)); }
    this.total = t[n]; this.turned = line[n].yaw - line[0].yaw; this.curves = PARTS.map(p => new Curve(t, line.map(k => k[p]), 0, 0));
  }
  at(t: number): Pose { const s = this.total * (1 + (t / this.round) % 1), p = {} as Pose; PARTS.forEach((n, k) => { p[n] = this.curves[k].at(s); }); return p; }
  frame(dt: number, ctx: Ctx) {
    const a = this.at(this.t); this.t += dt; const b = this.at(this.t), turn = dt > 0 ? (near(b.yaw, a.yaw) - a.yaw) / dt : 0;
    this.lean += (Math.max(-.07, Math.min(.07, -turn * .3)) - this.lean) * (1 - Math.exp(-dt * .8)); setPose(ctx, b, this.lean);
  }
  speed(): [number, number, number] { const a = this.at(this.t), b = this.at(this.t + .05); return [(b.x - a.x) / .05, (b.y - a.y) / .05, (b.z - a.z) / .05]; }
}
export interface Stop { t: number; zoom: number }
export const HOLD = { for: 1.45, creep: .01, push: .04, in: .17, out: .28, brake: 12, leap: 7, get adds() { return (1 - this.creep) * (this.for + 1 / this.leap) + (Math.log(1 / this.creep) - 1 + this.creep) / this.brake; } };
export interface Plan {
    stops?: Stop[];
    keys: (end: Pose, start: Pose) => Key[];
  total: number;   v0?: [number, number, number];
    gate: number; ready: () => boolean;
    ease?: number;   rise?: number;   humps?: [number, number][]; done: () => void;
}
export function along(plan: Pick<Plan, 'keys' | 'total' | 'v0' | 'rise' | 'humps'>, start: Pose, end: Pose): (t: number) => Pose {
  const keys = [{ t: 0, ...start }, ...plan.keys(end, start), { t: plan.total, ...end }]; for (let k = 1; k < keys.length; k++) keys[k].yaw = near(keys[k].yaw, keys[k - 1].yaw);
  const ts = keys.map(k => k.t), v = plan.v0 ?? [0, 0, 0], c = PARTS.map((n, k) => new Curve(ts, keys.map(q => q[n]), v[k] ?? 0, 0)); return t => { const o = {} as Pose; PARTS.forEach((n, k) => { o[n] = c[k].at(t); }); if (plan.rise && t < plan.rise) { const k = Math.max(0, (t / plan.rise - .35) / .65), w = k * k * k * (10 - 15 * k + 6 * k * k); o.x = start.x + (o.x - start.x) * w; o.z = start.z + (o.z - start.z) * w; } if (plan.humps) { let up = 0; for (const [at, by] of plan.humps) up += by * Math.exp(-(((t - at) / .55) ** 2)); const q = Math.min(1, t / .5, (plan.total - t) / 1.2); o.y += up * q * q * (3 - 2 * q); } return o; };
}
export class Flight {
  t = 0; over = false;   clock = 0;   shot: { k: number; s: number; on: number } | null = null; private next = 0; private leap = 1; private rate = 1; private held = false; private lens = 1; private push = 0;   tempo = 1; private end: Pose | null = null; private start: Pose; private roll = 0; private yaw = 0; private pace: number; private real = new Quaternion(); private ok = 0;
  constructor(private ctx: Ctx, private plan: Plan) { this.start = poseOf(ctx); this.pace = plan.ease ? 0 : 1; }
  frame(dt: number) {
    if (this.over) return; const { ctx, plan } = this, T = plan.total, cam = ctx.camera; dt = Math.min(dt, .1); const long = cam.zoom / this.lens; if (Math.abs(long - 1) > 1e-6) {   cam.zoom = this.lens * (Math.abs(long - 1) < .002 ? 1 : 1 + (long - 1) * Math.exp(-dt * 2.2)); cam.updateProjectionMatrix(); }
    const e = eyes(ctx); this.real.copy(ctx.camera.quaternion);
    if (!this.end) this.end = { ...e }; else { const k = this.t > T - .8 ? 1 : 1 - Math.exp(-dt * 3.2); e.yaw = near(e.yaw, this.end.yaw); for (const n of PARTS) this.end[n] += (e[n] - this.end[n]) * k; }
    this.ok = plan.ready() ? this.ok + dt : 0; const left = plan.gate - this.t, want = this.ok > .12 || left < 0 ? this.held ? 1.3 : 1 : Math.min(1, Math.max(.03, left / 1.8)); if (want < .3) this.held = true;
    this.rate += (want - this.rate) * (1 - Math.exp(-dt * (want < this.rate ? 6 : 3)));
    if (this.pace < 1) this.pace = Math.min(1, this.pace + dt / (plan.ease ?? 1)); const p = this.pace;
    const stop = plan.stops?.[this.next], full = dt * this.rate * p * p * (3 - 2 * p); let go = full, slow = false;
    if (this.shot) { const h = this.shot; h.s += dt; go *= HOLD.creep; if (h.s >= HOLD.for) { this.shot = null; this.next++; this.leap = HOLD.creep; } else h.on = Math.min(1, h.s / HOLD.in, (HOLD.for - h.s) / HOLD.out); }
    else { if (this.leap < .999) { this.leap = 1 - (1 - this.leap) * Math.exp(-dt * HOLD.leap); go *= this.leap; slow = true; } if (stop) {   const rest = Math.max(0, stop.t - this.t), most = full * HOLD.creep + rest * (1 - Math.exp(-dt * HOLD.brake)); if (go > most) { go = most; slow = true; } if (rest <= this.rate * HOLD.creep / HOLD.brake) this.shot = { k: this.next, s: 0, on: Math.min(1, dt / HOLD.in) }; } }
    this.tempo = full > 0 ? go / full : 1; this.clock += this.shot || slow ? dt : go; this.t = Math.min(T, this.t + go);
    if (plan.stops) { let z = 1; for (const q of plan.stops) { const near = Math.max(0, 1 - Math.abs(this.t - q.t) / 1.7); z *= 1 + (q.zoom - 1) * near * near * (3 - 2 * near); } this.push = this.shot ? HOLD.push * this.shot.s / HOLD.for : this.push * Math.exp(-dt * 3); z *= 1 + this.push; if (Math.abs(z - this.lens) > 1e-4) { cam.zoom *= z / this.lens; this.lens = z; cam.updateProjectionMatrix(); } }
    if (this.t >= T - 1e-4) { this.over = true; eyes(ctx); plan.done(); return; }
    const o = along(plan, this.start, this.end)(this.t);
    const turn = dt > 0 ? (o.yaw - (this.yaw || o.yaw)) / dt : 0; this.yaw = o.yaw; const fade = Math.min(1, Math.max(0, (T - 1.6 - this.t) / 3));
    this.roll += (Math.max(-.2, Math.min(.2, -turn * .34)) * fade - this.roll) * (1 - Math.exp(-dt * 2.4)); setPose(ctx, o, this.roll);
    const s = (this.t - (T - .5)) / .5; if (s > 0) { R.copy(ctx.camera.quaternion); ctx.camera.quaternion.copy(Q.copy(R).slerp(this.real, s * s * (3 - 2 * s))); }
  }
}
export class Roofs {
  private n: number; private side: number; private g: Float32Array;
  constructor(ctx: Ctx) {
    this.side = half(ctx.index); const n = this.n = this.side / 8, g = this.g = new Float32Array(n * n), a = ctx.far.a;
    for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) { const k = j * n + i; g[k] = g[k + 1] = g[k + n] = g[k + n + 1] = ctx.world.height((i + 1) * 16 - this.side, (j + 1) * 16 - this.side); }
    for (let b = 0; b < a.x.length; b++) {
      const top = (a.y[b] + a.h[b]) / 10, r = Math.min(40, Math.max(a.w[b], a.d[b]) / 20), [i0, i1, j0, j1] = [a.x[b] - r, a.x[b] + r, a.z[b] - r, a.z[b] + r].map(v => Math.min(n - 1, Math.max(0, this.cell(v))));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (g[j * n + i] < top) g[j * n + i] = top;
    }
  }
  private cell(v: number) { return Math.floor((v + this.side) / 16); }
  at(x: number, z: number) { const i = this.cell(x), j = this.cell(z); return i < 0 || j < 0 || i >= this.n || j >= this.n ? 0 : this.g[j * this.n + i]; }
  over(ax: number, az: number, bx: number, bz: number) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 14) + 1; let top = 0;
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; top = Math.max(top, this.at(x, z), this.at(x + 14, z), this.at(x - 14, z), this.at(x, z + 14), this.at(x, z - 14)); }
    return top;
  }
}
