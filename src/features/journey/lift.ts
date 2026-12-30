import { Matrix4, Quaternion, Vector3 } from 'three'; import type { Ctx } from '../../core/types';
import { eyes, near, poseOf, setPose } from './flight';
export interface Look { x: number; z: number; d: number; yaw: number; tilt: number }
const { min, max, exp, log, sin, cos, tan, PI } = Math, RAD = PI / 180, clamp = (v: number, a = 0, b = 1) => min(b, max(a, v)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const soft = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
export const LEAST = 170, MOST = 3600, UP = 2.7, DOWN = 2.1, LENS = 1.55;
export const tiltAt = (d: number) => (50 + 22 * smooth(log(300), log(3600), log(d))) * RAD;
const FIRST = 3, A = new Vector3(), Q = new Quaternion(), P = new Vector3(), M = new Matrix4();
export class Lift {
  u = 0; private rate = 0; private way: 1 | -1 | 0 = 0; v: Look = { x: 0, z: 0, d: 1500, yaw: 0, tilt: 1.1 }; private zoom = 1; private y = 0;
    landed = () => {};
  constructor(private ctx: Ctx) {}
  get up() { return this.way > 0; } get flat() { return this.u >= 1; }
  rise() { this.way = 1; } drop() { this.way = -1; }
    let() { this.u = this.rate = this.way = 0; }
  private floor(dt: number) { const h = max(this.ctx.index.sea ?? 0, this.ctx.world.height(this.v.x, this.v.z)); this.y = dt ? this.y + (h - this.y) * (1 - exp(-dt * 4)) : h; return this.y; }
  frame(dt: number) {
    const { ctx, v } = this, c = ctx.camera; dt = min(dt, .05); if (this.u <= 0) this.y = max(0, ctx.world.height(v.x, v.z));
    this.rate += (this.way - this.rate) * (1 - exp(-dt * 7)); this.u = clamp(this.u + this.rate * dt / (this.way > 0 ? UP : DOWN)); const floor = this.floor(dt);
    if (this.u >= 1) { this.lens(LENS); setPose(ctx, this.pose(v.x, floor, v.z, v.d, v.yaw, v.tilt)); return; }
    this.lens(1); eyes(ctx); const p0 = P.copy(c.position), q0 = Q.copy(c.quaternion), from = poseOf(ctx), r = ctx.ride; if (this.u <= 0 && this.way < 0) { this.way = 0; this.landed(); return; }
    const s = soft(this.u), d = exp(mix(log(FIRST), log(v.d), s)), g = (d - FIRST) / (v.d - FIRST), tilt = mix(mix(.12, 82 * RAD, smooth(0, .3, s)), v.tilt, smooth(.42, 1, s)), yaw = mix(from.yaw, near(v.yaw, from.yaw), smooth(.3, .88, s)), x = mix(r.x, v.x, g), z = mix(r.z, v.z, g), y = mix(r.y + 1.2, floor, g), w = smooth(0, .16, s);
    this.lens(mix(1, LENS, smooth(.35, 1, s))); setPose(ctx, this.pose(x, y, z, d, yaw, tilt)); if (w < 1) { c.position.lerpVectors(p0, c.position.clone(), w); c.quaternion.copy(q0.clone().slerp(c.quaternion, w)); }
  }
  private pose(x: number, y: number, z: number, d: number, yaw: number, tilt: number) { const b = cos(tilt) * d; return { x: x - sin(yaw) * b, y: y + sin(tilt) * d, z: z + cos(yaw) * b, yaw, pitch: -tilt }; }
  lens(z: number) { const c = this.ctx.camera; if (Math.abs(c.zoom - z) > 1e-4) { c.zoom = z; c.updateProjectionMatrix(); } this.zoom = z; }
  grain(h = innerHeight, d = this.v.d) { return 2 * d * tan(this.ctx.camera.fov * RAD / 2) / this.zoom / h; }
  private all = new Matrix4(); private back = new Matrix4(); private w = 1; private h = 1;
  aim() { const c = this.ctx.camera; c.updateMatrixWorld(); this.w = innerWidth; this.h = innerHeight; this.all.multiplyMatrices(c.projectionMatrix, M.copy(c.matrixWorld).invert()); this.back.copy(this.all).invert(); }
  to(x: number, y: number, z: number): [number, number] { const e = this.all.elements, q = e[3] * x + e[7] * y + e[11] * z + e[15]; if (q <= .01) return [NaN, NaN]; return [((e[0] * x + e[4] * y + e[8] * z + e[12]) / q + 1) / 2 * this.w, (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / q) / 2 * this.h]; }
  shift(x: number, z: number) { const p = this.ctx.camera.position; p.x += x; p.z += z; this.aim(); }
  under(px: number, py: number): { x: number; z: number } {
    const c = this.ctx.camera.position; A.set(px / this.w * 2 - 1, 1 - py / this.h * 2, .5).applyMatrix4(this.back).sub(c).normalize(); const t = min(40000, (c.y - this.y) / max(1e-3, -A.y)); return { x: c.x + A.x * t, z: c.z + A.z * t };
  }
}
