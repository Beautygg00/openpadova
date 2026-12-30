import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { loadPacked, type Packed } from '../../core/pack'; import { bitmap } from '../../core/image';
const { highpModelViewMatrix, highpModelNormalViewMatrix, attribute, positionGeometry, mx_noise_float, vec3, float, uniform, interleavedGradientNoise, screenCoordinate, uv, hash, fract, vec2, smoothstep, step, mix, max, texture, normalMap } = TSL as any;
 
export class Near extends THREE.MeshStandardNodeMaterial { setup(b: any) { b.context.modelViewMatrix = highpModelViewMatrix; b.context.modelNormalViewMatrix = highpModelNormalViewMatrix; return super.setup(b); } }
export class NearGlass extends THREE.MeshPhysicalNodeMaterial { setup(b: any) { b.context.modelViewMatrix = highpModelViewMatrix; b.context.modelNormalViewMatrix = highpModelNormalViewMatrix; return super.setup(b); } }
export const pack = (n: string, from = 'rider') => loadPacked(new URL(`${from}/${n}`, document.baseURI).href);
 
export async function image(name: string, srgb: boolean, aniso = 8, from = 'rider'): Promise<THREE.Texture> {
  const b = await bitmap(new URL(`${from}/${name}.webp`, document.baseURI).href);
  const t = new THREE.Texture(b as any); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.name = name; t.needsUpdate = true; return t;
}
 
export async function maps(n: string, from = 'rider') { const [map, orm, nor] = await Promise.all([image(n + '_col', true, 8, from), image(n + '_orm', false, 8, from), image(n + '_nor', false, 8, from)]); return { map, orm, nor }; }
export type Maps = Awaited<ReturnType<typeof maps>>;
  export const fill = uniform(0); const FILL = vec3(1, .92, .80);
export function surface(m: Maps, bump = 1) { const s = new Near(); s.map = m.map; s.aoMap = s.roughnessMap = s.metalnessMap = m.orm; s.normalMap = m.nor; s.roughness = 1; s.metalness = 1; s.normalScale.set(bump, bump); (s as any).emissiveNode = texture(m.map, uv()).rgb.mul(FILL).mul(fill); return s; }
  export const wet = uniform(0);
 
export function beaded(s: Near, n: number) {
  const layer = (k: number, seed: number) => { const p = uv().mul(k), c = p.floor(), r = hash(c.x.add(c.y.mul(157)).add(seed)), r2 = hash(c.x.mul(3).add(c.y.mul(71)).add(seed + 9)), o = fract(p).sub(.5).sub(vec2(r, r2).sub(.5).mul(.5)).mul(vec2(1, r2.mul(.35).add(.75))), R = r.mul(.16).add(.10); return { o: o.div(R), in: smoothstep(R.mul(.72), R, o.length()).oneMinus().mul(step(r2, wet.mul(.72))) }; };
  const A = layer(n * 2, 3), B = layer(n * 4.3, 40), on = max(A.in, B.in), tilt = A.o.mul(A.in).add(B.o.mul(B.in.mul(A.in.oneMinus()))), base = texture(s.normalMap!, uv()).xyz.mul(2).sub(1); s.normalNode = normalMap(vec3(base.xy.add(tilt.mul(.85)), base.z).mul(.5).add(.5));
  (s as any).roughnessNode = mix(texture(s.roughnessMap!, uv()).y.mul(wet.mul(-.45).add(1)), .06, on); s.colorNode = texture(s.map!, uv()).rgb.mul(wet.mul(-.16).add(1)).mul(on.mul(-.18).add(1)); s.userData.soak = { rough: .30 }; return s;
}
 
export function painted() { const s = new Near(), p = attribute('paint', 'vec4'), a = attribute('shade', 'float'), n = mx_noise_float(positionGeometry.mul(vec3(900, 900, 900))); s.colorNode = p.rgb.mul(p.rgb).mul(a.mul(.4).add(.6)).mul(n.mul(p.a).mul(.10).add(1));   (s as any).roughnessNode = max(p.a, smoothstep(.45, .8, p.g).mul(.46)); (s as any).metalnessNode = float(0); (s as any).aoNode = a; return s; }
 
export function fading() { const s = painted(), there = uniform(1); (s as any).maskNode = interleavedGradientNoise(screenCoordinate.xy).lessThan(there); return { material: s, there }; }
 
export function mesh(p: Packed, name: string, from = 0, to?: number): THREE.BufferGeometry {
  const a = p.a, k = p.meta[name].scale / 32767, q = a[name + '_pos'] as Int16Array, n = q.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), m = a[name + '_nor'], u = a[name + '_uv']; for (let i = 0; i < n * 3; i++) { pos[i] = q[i] * k; nor[i] = m[i] / 32767; } if (u) for (let i = 0; i < n; i++) { uv[i * 2] = u[i * 2] / 65535; uv[i * 2 + 1] = 1 - u[i * 2 + 1] / 65535; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); const idx = a[name + '_idx']; g.setIndex(new THREE.BufferAttribute(from || to ? idx.slice(from, to) : idx, 1));
  const part = a[name + '_part'] as Uint8Array | undefined, bone = a[name + '_bone'] as Uint8Array | undefined; if (part || bone) { const b = new Uint16Array(n * 4), w = new Float32Array(n * 4); if (part) for (let i = 0; i < n; i++) { b[i * 4] = part[i]; w[i * 4] = 1; } else { const r = a[name + '_weight'] as Uint8Array; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < 4; j++) s += r[i * 4 + j]; for (let j = 0; j < 4; j++) { b[i * 4 + j] = bone![i * 4 + j]; w[i * 4 + j] = r[i * 4 + j] / s; } } } g.setAttribute('skinIndex', new THREE.BufferAttribute(b, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4)); }
  if (a[name + '_paint']) { g.setAttribute('paint', new THREE.BufferAttribute(a[name + '_paint'], 4, true)); g.setAttribute('shade', new THREE.BufferAttribute(Float32Array.from(a[name + '_ao'], (x: any) => x / 255), 1)); }
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
 
export function rig(n: number) { const bones = Array.from({ length: n }, () => { const b = new THREE.Bone(); b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; return b; }); return new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())); }
export function skinned(g: THREE.BufferGeometry, m: THREE.Material, s: THREE.Skeleton) { const o = new THREE.SkinnedMesh(g, m); o.bindMode = THREE.DetachedBindMode; o.bind(s, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; return o; }
 
export function onlyShadow(o: THREE.Object3D, scene: THREE.Scene, squares = 2) { o.castShadow = true; o.layers.test = () => { if (!(scene.overrideMaterial as any)?.isShadowPassMaterial) return false; const n = scene.name; return !n.startsWith('Sun ') || +n.slice(4) < squares; }; return o; }
const T = new THREE.Matrix4();
 
export function turn(out: THREE.Matrix4, at: THREE.Vector3, axis: THREE.Vector3, angle: number) { out.makeRotationAxis(axis, angle); const e = out.elements, x = at.x, y = at.y, z = at.z; e[12] = x - (e[0] * x + e[4] * y + e[8] * z); e[13] = y - (e[1] * x + e[5] * y + e[9] * z); e[14] = z - (e[2] * x + e[6] * y + e[10] * z); return out; }
export const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]); export { T as SPARE };
