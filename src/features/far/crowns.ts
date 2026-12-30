import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { type Mask, pull } from './shared'; import { Heap, read, table, type Run } from './heap'; import { T } from '../../core/tile'; import * as shared from '../../core/uniform';
const { Fn, varyingProperty, vec2, vec3, vec4, float, positionLocal, normalLocal, cameraPosition, mix, smoothstep, pow, cos, sin, transformNormalToView, normalize, length, positionWorld, dot, texture, abs, clamp } = TSL as any;
 
const LOOK: [number, number, number][] = [  [0x5e554a, .62, 0],   [0x5f4c46, .5, 0],   [0x6a5138, .72, 0],   [0x2c3826, 1, 1],   [0x35442a, .95, 0]];
export function crowns(things: any, mask: Mask, grain: THREE.Texture) {
  const sum = (d: Int16Array, k: number) => { const o = new Float32Array(d.length); for (let i = 0, v = 0; i < o.length; i++) o[i] = (v += d[i]) / k; return o; }, a = { ...things.a, cx: sum(things.a.cx, 1), cz: sum(things.a.cz, 1), cy: sum(things.a.cy, 2) }, lists = new Map<string, number[]>(); for (let k = 0; k < a.cx.length; k++) { const key = `${Math.floor(a.cx[k] / T)}_${Math.floor(a.cz[k] / T)}`; let l = lists.get(key); if (!l) lists.set(key, l = []); l.push(k); }
   
  const p: number[] = [0, 1, 0], ix: number[] = [], n: number[] = [0, 1, 0]; for (const [r, y, ny] of [[.78, .84, .6], [1, .3, -.15]]) for (let s = 0; s < 5; s++) { const t = (s + (r < 1 ? 0 : .5)) / 5 * Math.PI * 2; p.push(Math.cos(t) * r, y, Math.sin(t) * r); const h = Math.sqrt(1 - ny * ny); n.push(Math.cos(t) * h, ny, Math.sin(t) * h); }
  for (let s = 0; s < 5; s++) { const q = (s + 1) % 5; ix.push(0, 1 + q, 1 + s, 1 + s, 1 + q, 6 + s, 1 + q, 6 + q, 6 + s); }
  const mat = new THREE.MeshStandardNodeMaterial({ roughness: 1 }), all = a.cx.length, at = new Float32Array(Math.max(all, 1) * 4), look = new Uint8Array(Math.max(all, 1) * 4), tint = new Uint8Array(Math.max(all, 1) * 4), runs: Run[] = [], vN = varyingProperty('vec3', 'vTreeN'), vC = varyingProperty('vec4', 'vTreeC'), vP = varyingProperty('vec4', 'vTreeP');
  let o = 0; for (const [key, l] of lists) {
     
    const n = l.length, [i, j] = key.split('_').map(Number), run: Run = { from: o, n, i, j, x0: i * T - 8, z0: j * T - 8, x1: i * T + T + 8, z1: j * T + T + 8, lo: 1e9, top: -1e9 }; let g = 7919 % n || 1; { const gcd = (a: number, b: number): number => b ? gcd(b, a % b) : a; while (gcd(g, n) !== 1) g++; }
    for (let q = 0; q < n; q++, o++) { const k = l[q * g % n], x = a.cx[k], z = a.cz[k], y = a.cy[k], r = (k * 2654435761 >>> 0) / 4294967296, r2 = (k * 1597334677 >>> 0) / 4294967296, [h, solid, cone] = LOOK[a.ck[k]] ?? LOOK[0], f = .78 + r2 * .34; at.set([x, y, z, solid + cone * 2], o * 4); look.set([a.cr[k], a.ch[k], r2 * 255, 0], o * 4); tint.set([Math.min(255, (h >> 16) * f + r * 8), Math.min(255, (h >> 8 & 255) * f), (h & 255) * f, r * 255], o * 4); run.lo = Math.min(run.lo, y); run.top = Math.max(run.top, y + a.ch[k] / 6); }
    runs.push(run);
  }
   
  const wide = shared.uniform(1), TA = table(at), TS = table(look), TC = table(tint);
  mat.positionNode = Fn(() => {
    const A = read(TA).toVar(), S = read(TS).toVar(), C = read(TC).toVar(), l = positionLocal, cone = A.w.greaterThan(1.5), r = S.x.mul(25.5 / 2.5), h = S.y.mul(42.5), t = C.w.mul(6.2832), c = cos(t), s = sin(t), sx = S.z.mul(.5).add(.75),   thin = cone.select(l.y.oneMinus().mul(1.25).add(.04).min(1), float(1)), x = l.x.mul(c).sub(l.z.mul(s)).mul(r).mul(sx).mul(thin), z = l.x.mul(s).add(l.z.mul(c)).mul(r).div(sx).mul(thin), far = length(A.xyz.sub(cameraPosition)), big = mix(float(1), float(1.4), smoothstep(2000, 2900, far)).mul(mix(float(1), float(1.4), smoothstep(4400, 5600, far))).mul(mix(float(1), float(1.35), smoothstep(8500, 10500, far))).mul(wide).toVar();
    const n = normalLocal; vN.assign(normalize(vec3(n.x.mul(c).sub(n.z.mul(s)), n.y.add(.25), n.x.mul(s).add(n.z.mul(c))))); vC.assign(vec4(pow(C.xyz, vec3(2.2)), l.y)); vP.assign(vec4(A.x.add(x), l.y.mul(h), A.z.add(z), cone.select(1, A.w)));
    return pull(vec3(A.x.add(x.mul(big)), A.y.add(l.y.mul(h).mul(big.sub(1).mul(.35).add(1))), A.z.add(z.mul(big))));
  })();
  const g1 = texture(grain, vP.xz.add(vP.y.mul(.7)).div(43)).b.sub(.5), g2 = texture(grain, vP.xz.sub(vP.y).div(17)).b.sub(.5), bare = vP.w.oneMinus();
  mat.normalNode = transformNormalToView(normalize(vN.add(vec3(g1, 0, g2).mul(1.1)))); mat.colorNode = vC.xyz.mul(mix(float(.5), 1.06, smoothstep(.15, .95, vC.w))).mul(g1.mul(1.1).add(g2.mul(1.2)).add(1).clamp(.4, 1.6));
   
  const face = abs(dot(normalize(vN), normalize(cameraPosition.sub(positionWorld)))); mat.opacityNode = mix(float(1), clamp(smoothstep(.02, .75, face).mul(.8).add(.12).add(g1.mul(.7)).add(g2.mul(.9)), .05, 1).mul(vP.w.mul(.7).add(.42)), smoothstep(.02, .15, bare)); mat.alphaToCoverage = true;
  const base = new THREE.BufferGeometry(); base.index = new THREE.BufferAttribute(new Uint16Array(ix), 1); base.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); base.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); const heap = new Heap(base, mat, runs, Math.max(all, 1), mask, d => d < 2450 ? 1 : d < 5000 ? .5 : d < 9500 ? .25 : .125, 18000); heap.mesh.name = 'far trees'; return { heap, mat, count: all, thin(k: number) { heap.less = k; wide.value = k ** -.35; } };
}
