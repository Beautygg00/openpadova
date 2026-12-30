import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Packed } from '../../core/pack'; import { mesh, Near, onlyShadow, rig, skinned, surface, turn, v3, type Maps } from './stuff'; import { Screen } from './screen'; import { Blur } from '../bike/blur';
const { attribute, mix, positionGeometry, uniform, vec3 } = TSL as any;
  export const FRAME = 0, STEER = 1, WF = 2, WR = 3, LL = 4, LR = 5, THUMB = 6, STAND = 7, CRANK = 8, PEDL = 9, PEDR = 10, BELL = 11;   export const WHEEL = .345;
export interface Pose { steer: number; roll: number;   back: number; brake: number; crank: number; tilt: [number, number]; shift: number; bell: number; dy: number; stand: number; leg: number }
export const HINGE = new THREE.Vector3(-.078, .322, .488), OUT = new THREE.Vector3(-.30, -.954, -.02).normalize(), LEG = .322, ASKEW = -13 * Math.PI / 180; const IN = new THREE.Vector3(-.10, .10, .985).normalize(), SWING = new THREE.Quaternion().setFromUnitVectors(IN, OUT);
interface Hinge { at: THREE.Vector3; axis: THREE.Vector3 }
export class Bike {
  private fine: THREE.BufferGeometry; private few?: THREE.BufferGeometry; group = new THREE.Group(); bones = rig(12); body: THREE.SkinnedMesh; chain: THREE.Mesh; screen: Screen; material; tris = 0; private low = false; private out = -1; private long = 0; private swing = new THREE.Matrix4(); private t = new THREE.Matrix4(); private q = new THREE.Quaternion(); private run = uniform(0); private X = new THREE.Vector3(1, 0, 0);
  private steer: Hinge; private L: Hinge; private R: Hinge; private thumb: Hinge; private bell: Hinge; private af; private ar;   bb; pedals: THREE.Vector3[]; private links: number; private blur: Blur; private spokes: THREE.SkinnedMesh; private last = 0; private lastB = 0;   private wf = 0; private wb = 0;
  constructor(p: Packed, maps: Maps, scene: THREE.Scene, hire = false) {
    const M = p.meta, hinge = (q: any): Hinge => ({ at: v3(q.at), axis: v3(q.axis) }); const all = mesh(p, 'ride'), tint: [number, number, number] = hire ? [.30, .30, .31] : [.62, .62, .60]; this.blur = new Blur(all, [[WF, M.axleF, .030], [WR, M.axleR, .034]].map(([part, at, hub]: any) => ({ part, at: v3(at), hub, tint, n: hire ? 10 : 32, wide: hire ? .017 : .0026 }))); this.fine = this.blur.solid; this.material = surface(maps); this.spokes = skinned(this.blur.spokes, this.blur.thin(surface(maps)), this.bones); this.spokes.name = 'spokes'; this.group.add(this.spokes, this.blur.group); this.body = skinned(this.fine, this.material, this.bones); this.body.name = 'bicycle'; this.group.add(this.body); this.tris = M.ride.tris + M.chain.tris;
    this.steer = hinge(M.steer); this.L = hinge(M.levers.L); this.R = hinge(M.levers.R); this.thumb = hinge(M.thumb); this.bell = hinge(M.bell); this.af = v3(M.axleF); this.ar = v3(M.axleR); this.bb = v3(M.crank.at); this.pedals = [-1, 1].map(s => new THREE.Vector3(M.crank.x * s, this.bb.y, this.bb.z - M.crank.long * s)); this.links = M.chain.turn;
    const cast = skinned(mesh(p, 'shade'), this.material, this.bones); cast.name = 'shadow of the bicycle'; this.group.add(onlyShadow(cast, scene)); this.screen = new Screen(M.screen, hire); this.group.add(this.screen.mesh); this.chain = this.links_(p); this.group.add(this.chain);
  }
  private links_(p: Packed) {
    const a = p.a, k = p.meta.chain.scale / 32767, g = new THREE.BufferGeometry(), f = (n: string, s: number) => new THREE.BufferAttribute(Float32Array.from(a[n] as Int16Array, x => x * s), 3); g.setAttribute('position', f('chain_pos', k)); g.setAttribute('next', f('chain_next', k)); g.setAttribute('normal', f('chain_nor', 1 / 32767)); g.setIndex(new THREE.BufferAttribute(a.chain_idx, 1));
    const m = new Near(); m.name = 'chain'; m.metalness = .85; m.roughness = .42; (m as any).positionNode = mix(positionGeometry, attribute('next', 'vec3'), this.run); m.colorNode = vec3(.20, .175, .145); const o = new THREE.Mesh(g, m); o.name = 'chain'; o.receiveShadow = true; o.frustumCulled = false; o.matrixAutoUpdate = false; return o;
  }
  async plain(on: boolean, p: Packed, rest: () => Promise<void>) {
    if (on && !this.few) {
      const g = mesh(p, 'near'), part = p.a.near_part as Uint8Array, b = g.getAttribute('position').array as Float32Array, m = g.getAttribute('normal').array as Float32Array, back = turn(new THREE.Matrix4(), this.steer.at, this.steer.axis, ASKEW), P = new THREE.Vector3(), held = new Set([STEER, WF, LL, LR, THUMB, BELL]);
      for (let v = 0; v < part.length; v++) { if (v % 4096 === 4095) await rest(); if (!held.has(part[v])) continue; P.fromArray(b, v * 3).applyMatrix4(back).toArray(b, v * 3); P.fromArray(m, v * 3).transformDirection(back).toArray(m, v * 3); } this.few = g;
    } this.body.geometry = on ? this.few! : this.fine; this.chain.visible = this.spokes.visible = !on; this.low = on; this.out = -1;
  }
  get bar() { return this.bones.bones[STEER].matrixWorld; }
  pedal(i: number, crank: number, out: THREE.Vector3) { const p = this.pedals[i], y = p.y - this.bb.y, z = p.z - this.bb.z, c = Math.cos(crank), s = Math.sin(crank); return out.set(p.x, this.bb.y + y * c + z * s, this.bb.z + z * c - y * s); }
  feet(q: Pose) {
    const b = this.bones.bones; for (let i = 0; i < 2; i++) { const p = this.pedals[i], m = b[i ? PEDR : PEDL].matrixWorld; this.pedal(i, q.crank, V); m.makeRotationX(q.tilt[i]); const e = m.elements; e[12] = V.x - p.x; e[13] = V.y + q.dy - (e[5] * p.y + e[9] * p.z); e[14] = V.z - (e[6] * p.y + e[10] * p.z); }
  }
  set(q: Pose, dt = 0) {
    const b = this.bones.bones, F = b[FRAME].matrixWorld.makeTranslation(0, q.dy, 0), S = b[STEER].matrixWorld, h = (k: number, o: Hinge, a: number, on: THREE.Matrix4) => turn(b[k].matrixWorld, o.at, o.axis, a).premultiply(on); turn(S, this.steer.at, this.steer.axis, -q.steer).premultiply(F); turn(b[WF].matrixWorld, this.af, this.X, q.roll).premultiply(S); turn(b[WR].matrixWorld, this.ar, this.X, q.back).premultiply(F);
    h(LL, this.L, q.brake * .21, S); h(LR, this.R, -q.brake * .21, S); h(THUMB, this.thumb, q.shift * .3, S); h(BELL, this.bell, -q.bell * .55, S); turn(b[CRANK].matrixWorld, this.bb, this.X, -q.crank).premultiply(F);
    this.feet(q); if (dt > 0) { const w = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) / dt, k = Math.min(1, dt * 12); this.wf += (w(q.roll - this.last) - this.wf) * k; this.wb += (w(q.back - this.lastB) - this.wb) * k; this.last = q.roll; this.lastB = q.back; } this.spokes.visible = this.blur.frame(this.wf, this.wb, b, !this.low) && !this.low;
    this.run.value = ((q.crank / this.links) % 1 + 1) % 1; this.chain.matrix.copy(F); this.chain.matrixWorldNeedsUpdate = true;
    if (this.out !== q.stand || this.long !== q.leg) {
      this.out = q.stand; this.long = q.leg; const m = this.swing, H = HINGE, k = (q.leg / LEG - 1) * q.stand; if (this.low) m.makeScale(q.stand + 1e-4, q.stand + 1e-4, q.stand + 1e-4); else m.set(1 + k * IN.x * IN.x, k * IN.x * IN.y, k * IN.x * IN.z, 0, k * IN.y * IN.x, 1 + k * IN.y * IN.y, k * IN.y * IN.z, 0, k * IN.z * IN.x, k * IN.z * IN.y, 1 + k * IN.z * IN.z, 0, 0, 0, 0, 1).premultiply(this.t.makeRotationFromQuaternion(this.q.identity().slerp(SWING, q.stand)));
      const e = m.elements; e[12] = H.x - (e[0] * H.x + e[4] * H.y + e[8] * H.z); e[13] = H.y - (e[1] * H.x + e[5] * H.y + e[9] * H.z); e[14] = H.z - (e[2] * H.x + e[6] * H.y + e[10] * H.z);
    } b[STAND].matrixWorld.multiplyMatrices(F, this.swing); this.screen.place(S);
  }
}
const V = new THREE.Vector3();
