import * as THREE from 'three/webgpu'; import { loadPacked } from '../../core/pack'; import { tier } from '../../core/tiers'; import type { Ctx } from '../../core/types'; import type { TileData } from '../../core/tile'; import { KINDS } from './kinds'; import { STRIDE, SIDE, type Parked } from './build'; import { caster, gloss, materials, under, wet } from './paint'; import { picture } from '../../core/picture'; import type { Body as Made } from './paint'; import marks from './make/marks.json'; import relief from './make/relief.json'; import { lean } from '../../core/image'; import { HEAD, put, TAIL } from '../../core/beams';
const N = 16;
class Group {
  n = 0; cap = 0; data!: Float32Array; private buf!: THREE.InstancedInterleavedBuffer; private range = { start: 0, count: 0 }; mesh: THREE.Mesh; private g: THREE.InstancedBufferGeometry;
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, start: number, count: number, cap: number, order = 0) { const g = this.g = new THREE.InstancedBufferGeometry(); g.index = geo.index; for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setDrawRange(start, count); this.room(cap); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = order; this.mesh.matrixAutoUpdate = false; }
  private room(cap: number) { const old = this.data; this.cap = cap; this.data = new Float32Array(cap * N); if (old) this.data.set(old); this.buf = new THREE.InstancedInterleavedBuffer(this.data, N, 1); ['at', 'turn', 'look', 'who'].forEach((k, i) => this.g.setAttribute(k, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4))); }
  next() { if (this.n === this.cap) this.room(this.cap * 2); return this.n++ * N; }
  done(o: THREE.Vector3) { const m = this.mesh; m.visible = this.n > 0; if (!this.n) return; this.g.instanceCount = this.n; this.range.count = this.n * N; const r = this.buf.updateRanges as any[]; r.length = 0; r.push(this.range); this.buf.needsUpdate = true; if (!m.matrix.elements || m.position.x !== o.x || m.position.z !== o.z) { m.position.copy(o); m.updateMatrix(); m.matrixWorldNeedsUpdate = true; } }
}
interface Body { sets: Group[]; pane: Group; shade: Group; big: number; row: number }
export interface Lot { x: number; z: number; p: Parked | null; data?: TileData }
const M = new THREE.Matrix4(), F = new THREE.Frustum(), S = new THREE.Sphere();
export class Fleet {
  root = new THREE.Group(); lots = new Map<any, Lot>(); private bodies: (Body | undefined)[] = []; private row = 0; private blob!: Group; private o = new THREE.Vector3(); private eye = new THREE.Vector3(); ready = false;   far = [21, 78, 250, 900]; shadows = 105; count = { near: 0, all: 0 }; scale = 1;
  private band = .09; private ctx?: Ctx; private tune(ctx: Ctx) { const q = tier(ctx); this.far = q.cars; this.shadows = q.carShade; this.band = ctx.quality === 'low' ? .012 : .09; gloss.value = ctx.quality === 'low' ? 0 : 1; }
  async load(ctx: Ctx) {
    const base = new URL('cars/', document.baseURI).href, [pack, lettering, plates, shapes] = await Promise.all([loadPacked(base + 'cars.bin'), picture(base + 'marks.webp'), picture(base + 'plates.png'),   lean.on ? null : picture(base + 'relief.avif')]); lettering.colorSpace = THREE.SRGBColorSpace; for (const t of [lettering, plates, shapes]) if (t) { t.flipY = false; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
    const a = pack.a, made = pack.meta.bodies as (Made & { lods: number[][] })[], mats = materials({ marks: lettering, plates, rows: marks.plates, cells: marks.names.map(n => (marks.cells as any)[n]), relief: shapes, views: made.map(b => (relief as any)[b.id]) }, made, ctx.u as any), sh = caster(ctx.u.sunDir); this.tune(ctx); ctx.on('quality', () => this.tune(ctx)); this.ctx = ctx;
    made.forEach((car, i) => {
      const big = car.len > 6 ? 1.35 : 1, geo = car.lods.map(([v, n, s, hard, soft]) => { const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3); for (let q = 0; q < n * 3; q++) pos[q] = a.pos[v * 3 + q] / 4000; const put = (k: string, d: any, w: number) => g.setAttribute(k, new THREE.BufferAttribute(d.slice(v * w, (v + n) * w), w, true)); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); put('normal', a.nrm, 4); put('mat', a.mat, 4); put('col', a.col, 4); put('uv', a.uv, 2); g.setIndex(new THREE.BufferAttribute(a.idx.slice(s, s + hard + soft), 1)); return { g, hard, soft }; });
      const sets = [new Group(geo[0].g, mats.near, 0, geo[0].hard, 16), new Group(geo[1].g, mats.middle, 0, geo[1].hard, 48), new Group(geo[2].g, mats.middle, 0, geo[2].hard, 128), new Group(geo[3].g, mats.middle, 0, geo[3].hard, 256)], pane = new Group(geo[0].g, mats.pane, geo[0].hard, geo[0].soft, 16, 3), shade = new Group(geo[2].g, sh, 0, geo[2].hard, 48);
      for (const q of sets) q.mesh.receiveShadow = true; sets[3].mesh.receiveShadow = false; pane.mesh.receiveShadow = true; shade.mesh.castShadow = true; this.root.add(...sets.map(q => q.mesh), pane.mesh, shade.mesh); this.bodies[KINDS.findIndex(k => k.id === car.id)] = { sets, pane, shade, big, row: i };
    });
    const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]); this.blob = new Group(quad, under(), 0, 6, 256, 1); this.root.add(this.blob.mesh); this.root.name = 'cars'; ctx.scene.add(this.root); this.ready = true;
  }
  begin(cam: THREE.PerspectiveCamera) {
    this.eye.copy(cam.position); this.o.set(Math.round(cam.position.x / 128) * 128, 0, Math.round(cam.position.z / 128) * 128); cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); F.setFromProjectionMatrix(M, (cam as any).coordinateSystem, (cam as any).reversedDepth); this.scale = Math.min(1.6, Math.tan(.593) / Math.tan(cam.fov * Math.PI / 360)); this.count.all = this.count.near = 0; const rain = (this.ctx?.u as any)?.wet?.value; if (rain !== undefined) wet.value = rain;
    for (const b of this.bodies) if (b) { for (const s of b.sets) s.n = 0; b.pane.n = b.shade.n = 0; } this.blob.n = 0;
  }
  private write(g: Group, x: number, y: number, z: number, fade: number, d: ArrayLike<number>, q: number, look: number, steer: number, spin: number, lamps: number) { const o = g.next(), a = g.data; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = fade; a[o + 4] = d[q]; a[o + 5] = d[q + 1]; a[o + 6] = d[q + 2]; a[o + 7] = d[q + 3]; a[o + 8] = look; a[o + 9] = steer; a[o + 10] = spin % (Math.PI * 2); a[o + 11] = lamps; const own = look - Math.floor(look); a[o + 8] = Math.floor(look); a[o + 12] = Math.floor((own * 977.3) % 1 * marks.plates); a[o + 13] = this.row; a[o + 14] = own; }
  add(kind: number, x: number, y: number, z: number, d: ArrayLike<number>, q: number, look: number, steer = 0, spin = 0, lamps = 0, here = 1, sure = false, doors = 0) {
    const b = this.bodies[kind], K = KINDS[kind]; if (!b) return; this.row = b.row; const dx = x - this.eye.x, dy = y - this.eye.y, dz = z - this.eye.z, r = Math.sqrt(dx * dx + dy * dy + dz * dz) / (this.scale * b.big), T = this.far; if (r > T[3] || here <= 0) return; x -= this.o.x; z -= this.o.z;
    if (r < this.shadows && here > .5) this.write(b.shade, x, y, z, 1, d, q, look, 0, 0, 0);
    if (!sure && r < 200) { S.center.set(dx + this.eye.x, y + K.high * .5, dz + this.eye.z); S.radius = K.len * .56; if (!F.intersectsSphere(S)) return; }
    this.count.all++; if (r < T[2] * 1.1) { const o = this.blob.next(), a = this.blob.data; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = here * Math.min(1, (T[2] * 1.1 - r) / 60); a[o + 4] = d[q]; a[o + 5] = d[q + 1]; a[o + 6] = d[q + 2]; a[o + 7] = d[q + 3]; a[o + 8] = K.wide / 2 + .22; a[o + 9] = K.len / 2 + .2; }
    let l = 0; while (l < 3 && r > T[l]) l++; const s = b.sets, edge = T[l], w = edge * this.band, k = Math.min(1, (edge - r) / w), out = Math.min(here, l === 3 ? Math.min(1, (edge - r) / 90) : 1);
    if (l < 3 && k < 1 && here >= 1) { this.write(s[l], x, y, z, k, d, q, look, steer, spin, lamps); if (!l) { this.count.near++; this.write(b.pane, x, y, z, k, d, q, look, steer, spin, lamps); } this.write(s[l + 1], x, y, z, k - 1 || -1e-3, d, q, look, steer, spin, lamps); }
    else { this.write(s[l], x, y, z, out, d, q, look, steer, spin, lamps); if (!l) { this.count.near++; this.write(b.pane, x, y, z, out, d, q, look, steer, spin, lamps); } }
  }
  beam(kind: number, x: number, y: number, z: number, d: ArrayLike<number>, much: number, brake: boolean) { const r = Math.hypot(x - this.eye.x, z - this.eye.z); if (r > 170) return; const s = much * Math.min(1, (170 - r) / 40), h = KINDS[kind].len / 2, fx = 2 * (d[0] * d[2] + d[3] * d[1]), fz = 1 - 2 * (d[0] * d[0] + d[1] * d[1]), l = Math.hypot(fx, fz) || 1, X = fx / l, Z = fz / l; put(HEAD, x + X * h, y, z + Z * h, X, Z, s); if (r < 90) put(TAIL, x - X * h, y, z - Z * h, -X, -Z, s * (brake ? 1 : .3)); }
  parked() {
    const R = this.far[3] * this.scale, e = this.eye; for (const lot of this.lots.values()) {
      const px = lot.x, pz = lot.z, p = lot.p!, dx = Math.max(px - e.x, 0, e.x - px - 256), dz = Math.max(pz - e.z, 0, e.z - pz - 256); if (dx * dx + dz * dz > R * R) continue;
      for (let c = 0; c < SIDE * SIDE; c++) {
        const n = p.runs[c * 2 + 1]; if (!n) continue; const b = p.balls, x = px + b[c * 4], y = b[c * 4 + 1], z = pz + b[c * 4 + 2], r = b[c * 4 + 3], d = Math.hypot(x - e.x, y - e.y, z - e.z) - r; if (d > R) continue; S.center.set(x, y, z); S.radius = r; const seen = F.intersectsSphere(S); if (!seen && d > this.shadows * this.scale) continue;
        const a = p.cars; for (let i = p.runs[c * 2], q = i * STRIDE, end = i + n; i < end; i++, q += STRIDE) this.add(a[q + 9], px + a[q], a[q + 1], pz + a[q + 2], a, q + 3, a[q + 7], a[q + 8], a[q + 7] * 50, 0, 1, false);
      }
    }
  }
  end() { for (const b of this.bodies) if (b) { for (const s of b.sets) s.done(this.o); b.pane.done(this.o); b.shade.done(this.o); } this.blob.done(this.o); }
}
