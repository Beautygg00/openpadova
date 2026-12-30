import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Tile, TileView } from '../../core/types';
const { Fn, atan, attribute, dot, float, max, positionGeometry, smoothstep, sqrt, varying, vec2, vec3, vec4 } = TSL as any;
 
export const SPILL = { power: 10, reach: 10, side: 4, most: 700 };
 
interface Front { x: number; y: number; z: number; nx: number; nz: number; half: number; sill: number; head: number; c: number[] }
 
const TINT = [[1, .8, .55], [1, .86, .66], [1, .72, .42], [.95, .95, .88], [1, .9, .74]];
export class Spill {
  scene = new THREE.Scene(); private tiles = new Map<string, Front[]>(); private a = new THREE.InstancedInterleavedBuffer(new Float32Array(SPILL.most * 12), 12); private g = new THREE.InstancedBufferGeometry(); private stale = true; private x = 1e9; private z = 1e9; n = 0;
   
  tile(t: Tile): TileView | void {
    const m = t.built.shops?.glass, key = `${t.i}_${t.j}`; if (!m) { if (t.lod === 0 && this.tiles.delete(key)) this.stale = true; return; }
    const P = m.attrs.position.array as Float32Array, N = m.attrs.normal.array as Int8Array, C = m.attrs.color.array as Uint8Array, F = m.attrs.info.array as Float32Array, by = new Map<string, Front & { a: number; b: number; low: number }>();
    for (let v = 0; v + 3 < P.length / 3; v += 4) {
      const kind = C[v * 4 + 3]; if (kind === 1 || kind === 2 || kind === 5) continue; const p = v * 3, nx = N[v * 4] / 127, nz = N[v * 4 + 2] / 127, x0 = P[p], z0 = P[p + 2], x1 = P[p + 3], z1 = P[p + 5], y0 = P[p + 1], y1 = P[p + 7], tx = nz, tz = -nx, d = x0 * nx + z0 * nz, a = Math.min(x0 * tx + z0 * tz, x1 * tx + z1 * tz), b = Math.max(x0 * tx + z0 * tz, x1 * tx + z1 * tz), id = `${Math.round(nx * 20)},${Math.round(nz * 20)},${Math.round(d * 2)},${F[v * 4 + 3].toFixed(4)}`, soft = kind > 5 ? .55 : 1, f = by.get(id), foot = kind === 4 ? 1e9 : y0 - F[v * 4 + 2];
      if (f) { f.a = Math.min(f.a, a); f.b = Math.max(f.b, b); f.low = Math.min(f.low, y0); f.head = Math.max(f.head, y1); f.y = Math.min(f.y, foot); } else { const c = TINT[Math.floor(F[v * 4 + 3] * 977 + F[v * 4] * 3) % TINT.length]; by.set(id, { x: d, z: 0, y: foot, nx, nz, half: 0, sill: 0, head: y1, c: c.map(k => k * soft), a, b, low: y0 }); }
    }
    const out: Front[] = []; for (const f of by.values()) { if (f.y > 1e8) f.y = f.low - .6; const s = (f.a + f.b) / 2, d = f.x; if (f.b - f.a < .5 || f.head - f.low < .3 || f.low - f.y > 3) continue; out.push({ x: t.data.x0 + f.nx * d + f.nz * s, z: t.data.z0 + f.nz * d - f.nx * s, y: f.y, nx: f.nx, nz: f.nz, half: (f.b - f.a) / 2, sill: Math.max(0, f.low - f.y), head: f.head - f.y, c: f.c }); }
    this.tiles.set(key, out); this.stale = true; return { dispose: () => { if (this.tiles.get(key) === out) { this.tiles.delete(key); this.stale = true; } } };
  }
   
  begin(mid: any, area: number) {
    const g = this.g; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a.setUsage(THREE.DynamicDrawUsage); ['sa', 'sb', 'sc'].forEach((k, i) => g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.a, 4, i * 4))); g.instanceCount = 0;
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, fog: false, transparent: true } as any); m.blending = THREE.CustomBlending; m.blendSrc = m.blendDst = m.blendSrcAlpha = m.blendDstAlpha = THREE.OneFactor; m.blendEquation = THREE.AddEquation; m.name = 'shop light';
    const A = attribute('sa', 'vec4'), B = attribute('sb', 'vec4'), K = attribute('sc', 'vec4'), q = positionGeometry.xy, u = vec2(q.x.mul(B.y.add(SPILL.side)), q.y.mul(SPILL.reach)), f = vec2(A.w, B.x), at = A.xz.add(f.mul(u.y)).add(vec2(f.y, f.x.negate()).mul(u.x)).sub(mid.xz).div(area).mul(2);
    m.vertexNode = vec4(at.x, at.y.negate(), 0, 1); const U = varying(u, 'vSpill'), S = varying(vec4(B.y, B.z, B.w, A.y.sub(mid.y)), 'vSpillForm'), H = varying(K.xyz, 'vSpillHue');
    m.colorNode = Fn(() => {
      const x0 = U.x.sub(S.x).toVar(), x1 = U.x.add(S.x).toVar(), y = max(U.y, .12).toVar(),   up = (h: any) => { const r = sqrt(y.mul(y).add(h.mul(h))).toVar(); return y.div(r).mul(atan(x1.div(r)).sub(atan(x0.div(r)))); }, e = up(max(S.y, .02)).sub(up(S.z)).max(0).div(Math.PI * 2).toVar();
      e.mulAssign(smoothstep(SPILL.reach, SPILL.reach * .55, U.y).mul(smoothstep(SPILL.side, SPILL.side * .3, U.x.abs().sub(S.x))).mul(SPILL.power * 2)); const c = H.mul(e).toVar(); return vec4(c, dot(c, vec3(1 / 3)).mul(S.w));
    })(); m.opacityNode = float(1); const o = new THREE.Mesh(g, m); o.frustumCulled = false; this.scene.add(o);
  }
   
  gather(x: number, z: number, reach: number) {
    if (!this.stale && Math.max(Math.abs(x - this.x), Math.abs(z - this.z)) < 6) return this.n; this.stale = false; this.x = x; this.z = z; const a = this.a.array as Float32Array; let n = 0; const far = reach + 16;
    for (const l of this.tiles.values()) for (const f of l) { if (n >= SPILL.most) break; if (Math.abs(f.x - x) > far || Math.abs(f.z - z) > far) continue; a.set([f.x, f.y, f.z, f.nx, f.nz, f.half, f.sill, f.head, f.c[0], f.c[1], f.c[2], 0], n++ * 12); }
    this.g.instanceCount = this.n = n; this.a.clearUpdateRanges(); this.a.addUpdateRange(0, n * 12); this.a.needsUpdate = true; return n;
  }
}
