import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { uniform } from '../../core/uniform'; import { tierOf } from './carto';
const { attribute, vec3, max } = TSL as any;
const HALF = [0, 2, 2.2, 3, 4.2, 4.8], PIXELS = [0, .3, .4, .75, 1.15, 1.25], SOLID = [0, .4, .5, .68, .84, .86];   const FINE = 2600, WIDE = 9000;
export class Ribbons {
  mesh: THREE.Mesh | null = null; private show = uniform(0); private grain = uniform(1); private rise = uniform(1);
  constructor(private ctx: Ctx) {}
  async build(cx: number, cz: number) {
    if (this.mesh) return; const { graph: G, world: W } = this.ctx, pos: number[] = [], side: number[] = [], kind: number[] = [], idx: number[] = []; let t0 = performance.now();
    for (const e of G.edges) {
      const tier = tierOf(e.cls), p = e.pts, n = p.length / 2, far = Math.hypot(p[0] - cx, p[1] - cz); if (e.tunnel || tier < 1 || tier === 1 && !(e.cls === 'pedestrian' && e.name) || far > WIDE || tier < 3 && far > FINE) continue;
      let last = -1; for (let k = 0; k < n; k++) {
        const x = p[k * 2], z = p[k * 2 + 1], a = Math.max(0, k - 1), b = Math.min(n - 1, k + 1), dx = p[b * 2] - p[a * 2], dz = p[b * 2 + 1] - p[a * 2 + 1], l = Math.hypot(dx, dz) || 1, y = e.bridge ? G.level(e, e.at[k]) : W.height(x, z), at = pos.length / 3;
        for (const s of [-1, 1]) { pos.push(x, y, z); side.push(-dz / l * s, dx / l * s); kind.push(HALF[tier], PIXELS[tier], SOLID[tier] * (e.cls === 'pedestrian' ? 1.4 : 1), tier === 5 ? 1 : 0); }
        if (last >= 0) idx.push(last, last + 1, at, last + 1, at + 1, at); last = at;
      }
      if (performance.now() - t0 > 3) { await new Promise(ok => setTimeout(ok, 0)); t0 = performance.now(); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('side', new THREE.Float32BufferAttribute(side, 2)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 4)); g.setIndex(idx);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide } as any) as any, P = attribute('position', 'vec3'), S = attribute('side', 'vec2'), K = attribute('kind', 'vec4'), w = max(K.x, K.y.mul(this.grain)); m.fog = false; m.name = 'streets of the map';
    m.positionNode = vec3(P.x.add(S.x.mul(w)), P.y.add(this.rise), P.z.add(S.y.mul(w))); const night = (this.ctx.u as any).night ?? uniform(0); m.colorNode = TSL.mix(vec3(1.25, 1.12, .86), vec3(1.3, .62, .2), K.w).mul((night as any).mul(-.55).add(1)); m.opacityNode = K.z.mul(this.show);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'streets of the map'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.updateMatrix(); this.mesh.matrixAutoUpdate = false; this.ctx.scene.add(this.mesh); setTimeout(() => { if (this.mesh && !this.show.value) this.mesh.visible = false; }, 1500);
  }
  private blue: THREE.Mesh | null = null;
  water(river: { rings: number[][]; parts: number[] }, level: number) {
    if (this.blue) return; const pos: number[] = [], idx: number[] = [], pairs = (l: number[]) => { const o: THREE.Vector2[] = []; for (let k = 0; k < l.length; k += 2) o.push(new THREE.Vector2(l[k], l[k + 1])); return o; }; let r = 0;
    for (const n of river.parts) { const ring = river.rings.slice(r, r += n).map(pairs), at = pos.length / 3; if (!ring.length || ring[0].length < 3) continue; for (const t of THREE.ShapeUtils.triangulateShape(ring[0], ring.slice(1))) idx.push(at + t[0], at + t[1], at + t[2]); for (const p of ring.flat()) pos.push(p.x, level, p.y); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide } as any) as any; m.fog = false; m.name = 'river of the map'; const night = (this.ctx.u as any).night ?? uniform(0); m.colorNode = vec3(.17, .27, .34).mul((night as any).mul(-.6).add(1)); m.opacityNode = this.show.mul(.74);
    this.blue = new THREE.Mesh(g, m); this.blue.name = 'river of the map'; this.blue.frustumCulled = false; this.blue.renderOrder = 3; this.blue.matrixAutoUpdate = false; this.ctx.scene.add(this.blue); setTimeout(() => { if (this.blue && !this.show.value) this.blue.visible = false; }, 1500);
  }
  look(show: number, grain: number) { if (this.blue) this.blue.visible = show > .004; if (!this.mesh) return; this.show.value = show; this.mesh.visible = show > .004; this.grain.value = grain; this.rise.value = 1.2 + grain * 1.6; }
}
