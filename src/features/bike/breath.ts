import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { W } from '../weather/state';
const { attribute, cameraProjectionMatrix, cameraViewMatrix, exp, float, mix, mx_noise_float, positionGeometry, smoothstep, varying, vec2, vec3, vec4, Fn } = TSL as any;
  const MOST = 36, EACH = 7, LAST = 1.5, REST = .24, WORK = .52, THICK = .05;
export class Breath {
  mesh: THREE.Mesh; private at: THREE.InstancedBufferAttribute; private way: THREE.InstancedBufferAttribute; private g = new THREE.InstancedBufferGeometry(); private k = 0; private t = .3; private out = 0; private age = new Float32Array(MOST).fill(9);
  constructor(ctx: Ctx) {
    const g = this.g; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const list = (n: string) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); b.setUsage(THREE.StreamDrawUsage); g.setAttribute(n, b); return b; }; this.at = list('at'); this.way = list('way'); g.instanceCount = MOST;
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), A = attribute('at', 'vec4'), V = attribute('way', 'vec4'), u = ctx.u as any, size = A.w.sqrt().mul(.17).add(.022), q = varying(positionGeometry.xy, 'vPuff'), old = varying(A.w, 'vOld'), own = varying(V.w, 'vOwn');
    m.vertexNode = Fn(() => cameraProjectionMatrix.mul(cameraViewMatrix.mul(vec4(A.xyz, 1)).add(vec4(positionGeometry.xy.mul(size), 0, 0))))(); m.colorNode = u.skyColor.mul(.62).add(u.sunColor.mul(.05)).add(vec3(.004));
    const r = q.dot(q), wisp = mx_noise_float(vec3(q.mul(1.5).add(vec2(own.mul(7), own.mul(3))), old.mul(1.4).add(own))).mul(.9).add(.62); m.opacityNode = exp(r.mul(-3.2)).sub(.041).max(0).mul(wisp.clamp(0, 1)).mul(smoothstep(0, .10, old)).mul(mix(float(THICK), float(.012), old)).mul(old.oneMinus()); m.name = 'breath'; this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'breath'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 890; this.mesh.visible = false;
  }
  frame(dt: number, x: number, y: number, z: number, dx: number, dz: number, v: number, work: number, off: boolean) {
    if (dt <= 0) return; const a = this.at.array as Float32Array, b = this.way.array as Float32Array; let live = false; this.t += dt * (REST + (WORK - REST) * work);
    if (this.t >= 1) { this.t %= 1; this.out = off ? 0 : EACH; } const say = this.out > 0 && this.t > (EACH - this.out) * .045; if (say) { this.out--; const o = this.k * 4, f = 1 - this.out / EACH; this.age[this.k] = 0; this.k = (this.k + 1) % MOST; a[o] = x; a[o + 1] = y; a[o + 2] = z; const s = (.95 - .35 * f) * (.9 + .3 * work), j = () => (Math.random() - .5) * .16; b[o] = dx * (v * .55 + s) + j(); b[o + 1] = -.10 + j() * .6; b[o + 2] = dz * (v * .55 + s) + j(); b[o + 3] = Math.random() * 9; }
    const wx = W.gust.value?.x ?? 0, wz = W.gust.value?.y ?? 0; for (let k = 0; k < MOST; k++) { const o = k * 4; if (this.age[k] >= LAST) { a[o + 3] = 1; continue; } live = true; this.age[k] += dt; const c = 1 - Math.exp(-dt * 3.4); b[o] += (wx * .12 - b[o]) * c; b[o + 1] += (.09 - b[o + 1]) * c; b[o + 2] += (wz * .12 - b[o + 2]) * c; a[o] += b[o] * dt; a[o + 1] += b[o + 1] * dt; a[o + 2] += b[o + 2] * dt; a[o + 3] = Math.min(1, this.age[k] / LAST); }
    this.mesh.visible = live; if (live) this.at.needsUpdate = this.way.needsUpdate = true;
  }
}
