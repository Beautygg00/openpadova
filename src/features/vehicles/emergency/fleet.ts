import * as THREE from 'three/webgpu'; import { loadPacked } from '../../../core/pack'; import { picture } from '../../../core/picture'; import type { Ctx } from '../../../core/types'; import { caster, under } from '../../cars/paint'; import { materials } from './paint';
const N = 16, M = new THREE.Matrix4(), F = new THREE.Frustum(), S = new THREE.Sphere();
export const VAN = 0, CAR = 1, AMBULANCE = 2;
class Group {
  n = 0; mesh: THREE.Mesh; private data!: Float32Array; private cap = 0; private buf!: THREE.InstancedInterleavedBuffer; private g = new THREE.InstancedBufferGeometry(); private range = { start: 0, count: 0 };
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, start: number, count: number, order = 0) { const g = this.g; g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setDrawRange(start, count); this.room(4); const m = this.mesh = new THREE.Mesh(g, mat); m.frustumCulled = m.visible = m.matrixAutoUpdate = false; m.renderOrder = order; }
  private room(cap: number) { const old = this.data; this.cap = cap; this.data = new Float32Array(cap * N); if (old) this.data.set(old); this.buf = new THREE.InstancedInterleavedBuffer(this.data, N, 1); ['at', 'turn', 'look', 'who'].forEach((k, i) => this.g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); }
  put(row: Float32Array, fade: number) { if (this.n === this.cap) this.room(this.cap * 2); this.data.set(row, this.n * N); this.data[this.n++ * N + 3] = fade; }
  done(o: THREE.Vector3) { const m = this.mesh; m.visible = this.n > 0; if (!this.n) return; this.g.instanceCount = this.n; this.range.count = this.n * N; const r = this.buf.updateRanges as any[]; r.length = 0; r.push(this.range); this.buf.needsUpdate = true; m.position.copy(o); m.updateMatrix(); m.matrixWorldNeedsUpdate = true; }
}
export interface Body { id: string; len: number; wide: number; high: number; zf: number; zr: number; r: number; track: number; hubs: number[][]; lods: number[][]; plates: string[] }
export class Emergency {
  ready = false; root = new THREE.Group(); bodies: Body[] = []; count = { near: 0, all: 0 };   far = [22, 70, 200, 800]; shadows = 110;
  private sets: { sets: Group[]; pane: Group; shade: Group }[] = []; private first: number[] = []; private blob!: Group; private o = new THREE.Vector3(); private eye = new THREE.Vector3(); private scale = 1; private row = new Float32Array(N); private band = .09;
  private tune(ctx: Ctx) { const q = ctx.quality; this.far = q === 'low' ? [7, 35, 110, 400] : q === 'mid' ? [14, 50, 150, 600] : [22, 70, 200, 800]; this.shadows = q === 'low' ? 0 : q === 'mid' ? 70 : 110; this.band = q === 'low' ? .012 : .09; }
  async load(ctx: Ctx) {
    const base = new URL('vehicles/emergency/', document.baseURI).href, [pack, livery, plates] = await Promise.all([loadPacked(base + 'emergency.bin'), picture(base + 'livery.webp'), picture(base + 'plates.png')]);
    livery.colorSpace = THREE.SRGBColorSpace; for (const t of [livery, plates]) { t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; }
    const a = pack.a, l = this.bodies = pack.meta.bodies as Body[]; let rows = 0; for (const b of l) { this.first.push(rows); rows += b.plates.length; } this.tune(ctx); ctx.on('quality', () => this.tune(ctx));
    const mats = materials({ livery, plates, rows }, l.flatMap(b => b.hubs), l.map(b => [b.zf, b.zr, -b.len / 2, 0]), ctx.u as any), sh = caster(ctx.u.sunDir);
    for (const b of l) {
      const geo = b.lods.map(([v, n, i, hard, soft]) => { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let q = 0; q < n * 3; q++) pos[q] = a.pos[v * 3 + q] / 4000; const put = (k: string, d: any, s: number) => g.setAttribute(k, new THREE.BufferAttribute(d.slice(v * s, (v + n) * s), s, true)); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); put('normal', a.nrm, 4); put('mat', a.mat, 4); put('col', a.col, 4); put('uv', a.uv, 2); g.setIndex(new THREE.BufferAttribute(a.idx.slice(i, i + hard + soft), 1)); return { g, hard, soft }; });
      const sets = geo.map((q, k) => new Group(q.g, k ? mats.middle : mats.near, 0, q.hard)), pane = new Group(geo[0].g, mats.pane, geo[0].hard, geo[0].soft, 3), shade = new Group(geo[2].g, sh, 0, geo[2].hard); for (const q of sets) q.mesh.receiveShadow = true; shade.mesh.castShadow = true; this.root.add(...sets.map(q => q.mesh), pane.mesh, shade.mesh); this.sets.push({ sets, pane, shade });
    }
    const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); this.blob = new Group(quad, under(), 0, 6, 1); this.root.add(this.blob.mesh); this.root.name = 'emergency'; ctx.scene.add(this.root); this.ready = true;
  }
  begin(cam: THREE.PerspectiveCamera) { this.eye.copy(cam.position); this.o.set(Math.round(cam.position.x / 128) * 128, 0, Math.round(cam.position.z / 128) * 128); cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M, (cam as any).coordinateSystem, (cam as any).reversedDepth); this.scale = Math.min(1.6, Math.tan(.593) / Math.tan(cam.fov * Math.PI / 360)); this.count.near = this.count.all = 0; for (const b of this.sets) { for (const s of b.sets) s.n = 0; b.pane.n = b.shade.n = 0; } this.blob.n = 0; }
  add(body: number, x: number, y: number, z: number, d: ArrayLike<number>, q: number, own: number, steer = 0, spin = 0, lamps = 0, here = 1, blue = false) {
    const b = this.sets[body], B = this.bodies[body]; if (!b || here <= 0) return; const dx = x - this.eye.x, dy = y - this.eye.y, dz = z - this.eye.z, r = Math.max(0, Math.sqrt(dx * dx + dy * dy + dz * dz) - 2.5) / this.scale, T = this.far; if (r > T[3]) return; const w = this.row;
    w[0] = x - this.o.x; w[1] = y; w[2] = z - this.o.z; w[4] = d[q]; w[5] = d[q + 1]; w[6] = d[q + 2]; w[7] = d[q + 3]; w[8] = .55 + .6 * ((own * 7.31) % 1); w[9] = steer; w[10] = spin % (Math.PI * 2); w[11] = Math.floor(lamps) + (blue ? .5 : 0); w[12] = this.first[body] + Math.min(B.plates.length - 1, Math.floor(own * B.plates.length)); w[13] = body; w[14] = own; w[15] = 0;
    if (r < this.shadows && here > .5) b.shade.put(w, 1); S.center.set(x, y + B.high * .5, z); S.radius = B.len * .6; if (r < 150 && !F.intersectsSphere(S)) return; this.count.all++;
    if (r < T[2]) { const g = this.blob, f = here * Math.min(1, (T[2] - r) / 50), e = w[8], s = w[9]; w[8] = B.wide / 2 + .16; w[9] = B.len / 2 + .14; g.put(w, f); w[8] = e; w[9] = s; }
    let l = 0; while (l < 3 && r > T[l]) l++; const edge = T[l], k = Math.min(1, (edge - r) / (edge * this.band)), out = Math.min(here, l === 3 ? Math.min(1, (edge - r) / 80) : 1), s = b.sets, both = l < 3 && k < 1 && here >= 1; s[l].put(w, both ? k : out); if (!l) { this.count.near++; b.pane.put(w, both ? k : out); } if (both) s[l + 1].put(w, k - 1 || -1e-3);
  }
  end() { for (const b of this.sets) { for (const s of b.sets) s.done(this.o); b.pane.done(this.o); b.shade.done(this.o); } this.blob.done(this.o); }
}
