import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { W } from '../weather/state';
const { attribute, cameraProjectionMatrix, cameraViewMatrix, modelWorldMatrix, exp, float, fract, length, positionGeometry, positionLocal, sin, smoothstep, step, varying, vec3, vec4 } = TSL as any;
export type Glow = [x: number, y: number, z: number, r: number, c: number, k: number, phase: number];
const BLOOM = .32, DRY = .5, WET = 1.6;
export function neon(list: Glow[], night: any, time: any, ground: (x: number, z: number) => number): THREE.Object3D {
  const n = list.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 4), more = new Float32Array(n * 2), c = new THREE.Color();
  list.forEach(([x, y, z, r, hex, k, ph], i) => { pos.set([x, y, z], i * 3); c.setHex(hex); col.set([c.r * k, c.g * k, c.b * k, r], i * 4); more[i * 2] = ph; });
  const dark = smoothstep(.25, .9, night), beat = (p: any) => p.greaterThan(.003).select(step(fract(time.mul(.45).sub(p)), .42).mul(.95).add(.3), float(1));
  const material = () => { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } as any); m.fog = false; return m; };
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('np', new THREE.InstancedBufferAttribute(pos, 3)); g.setAttribute('nc', new THREE.InstancedBufferAttribute(col, 4)); g.setAttribute('nk', new THREE.InstancedBufferAttribute(more, 2)); g.instanceCount = n;
  const m = material(), at = attribute('np', 'vec3'), nc = attribute('nc', 'vec4'), eye = cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(at, 1)));
  m.vertexNode = cameraProjectionMatrix.mul(vec4(eye.xy.add(positionGeometry.xy.mul(nc.w)), eye.z.add(.7), 1));
  const light = varying(nc.rgb.mul(beat(attribute('nk', 'vec2').x))), q = length(varying(positionGeometry.xy)); m.colorNode = light.mul(exp(q.mul(q).mul(-4)).sub(.018).max(0)).mul(dark).mul(BLOOM);
  const bloom = new THREE.Mesh(g, m); bloom.frustumCulled = false; bloom.renderOrder = 8;
  let x0 = 1e9, x1 = -1e9, front = -1e9; for (const [x, , z] of list) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); front = Math.max(front, z); }
  const NX = 48, NZ = 20, P = new Float32Array((NX + 1) * (NZ + 1) * 3), C = new Float32Array((NX + 1) * (NZ + 1) * 3), I: number[] = [];
  for (let j = 0, v = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++, v++) {
    const x = x0 - 8 + (x1 - x0 + 16) * i / NX, z = front - .2 + 17 * j / NZ, y = ground(x, z) + .05, rim = Math.min(1, i / 8, (NX - i) / 8, (NZ - j) / 8); let r = 0, gr = 0, b = 0;
    for (let k = 0; k < n; k++) { const d2 = (pos[k * 3] - x) ** 2 + (pos[k * 3 + 1] - y) ** 2 + (pos[k * 3 + 2] - z) ** 2, f = col[k * 4 + 3] / (d2 + 9); r += col[k * 4] * f; gr += col[k * 4 + 1] * f; b += col[k * 4 + 2] * f; }
    P.set([x, y, z], v * 3); C.set([r * rim, gr * rim, b * rim], v * 3); if (i && j) { const a = v - NX - 2; I.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, v); }
  }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(P, 3)); s.setAttribute('nw', new THREE.BufferAttribute(C, 3)); s.setIndex(I);
  const wm = material(), p = positionLocal, broken = sin(p.x.mul(5.3).add(sin(p.z.mul(1.7)).mul(2))).mul(sin(p.x.mul(1.9).add(p.z.mul(.6)))).mul(.5).add(1);
  wm.colorNode = vec3(attribute('nw', 'vec3')).mul(dark).mul(float(DRY).add(W.wet.mul(WET).mul(broken))); (wm as any).polygonOffset = true; (wm as any).polygonOffsetFactor = -2; (wm as any).polygonOffsetUnits = -4;
  const wash = new THREE.Mesh(s, wm); wash.renderOrder = 7;
  const o = new THREE.Group(); o.name = 'neon'; o.add(wash, bloom); for (const q of [wash, bloom]) { q.castShadow = q.receiveShadow = false; } return o;
}
