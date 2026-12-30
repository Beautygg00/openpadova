import * as THREE from 'three/webgpu'; import type { Ctx, Feature } from '../../core/types'; import type { Unseen } from '../../core/unseen'; import { tier } from '../../core/tiers'; import { bytes } from '../../core/net'; import { lean } from '../../core/image'; import { runs } from '../../core/unseen'; import { blocksSkins } from '../blocks/index'; import { material, melting } from './material'; import { NAMES, NUMBER, PIECES } from './pieces'; import { STAIN, STAINS, STRIDE } from './set'; import { MELT, stains } from './stains';
 
export const REACH = { near: 21, mid: 70, far: 210, sky: 340, soft: [3.5, 9], end: 45,   slack: [2, 7],   wide: .24, loose: 3 };
const CELL = 32, OUTLINE = new Set(['run-balusters', 'run-parapet', 'run-pierced', 'run-palmettes', 'run-crest', 'pedestal', 'urn', 'ball', 'obelisk', 'finial', 'dormer', 'can', 'can-crown', 'can-cowl', 'aerial', 'dish'].map(n => NUMBER[n as keyof typeof NUMBER]));
  const SHALLOW = /^(panel|spandrel|wreath|course|win-|vent)/;
interface Lod { v: number; pos: number[]; pull: number[]; nor: number[]; mat: number[]; index: number[]; box: number[] }
 
interface Cells { x: number; z: number; r: number; x0: number; z0: number; x1: number; z1: number; high: number; a: Float32Array; u: Uint32Array; n: number; on: [boolean, boolean] }
let ctx: Ctx, table: { n: string; lod: (Lod | null)[] }[] = [], bin: ArrayBuffer, mat: THREE.Material | null = null, dirt: THREE.Material | null = null, soft: THREE.Material | null = null, soil: Heap | null = null, dirty = true; const root = new THREE.Group(), live = new Map<string, Cells[]>(), heaps = new Map<number, Heap>(); root.name = 'ornament';
export const stats = { ms: 0, count: [0, 0, 0], tris: [0, 0, 0], draws: 0 };
 
function copies(g: THREE.InstancedBufferGeometry, f: Float32Array): THREE.InterleavedBuffer[] {
  const b = new THREE.InstancedInterleavedBuffer(f, 10, 1), c = new THREE.InstancedInterleavedBuffer(new Uint8Array(f.buffer), 40, 1); b.setUsage(THREE.DynamicDrawUsage); c.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', new THREE.InterleavedBufferAttribute(b, 4, 0)); g.setAttribute('iB', new THREE.InterleavedBufferAttribute(b, 4, 4)); g.setAttribute('iC', new THREE.InterleavedBufferAttribute(c, 4, 32, true)); g.setAttribute('iD', new THREE.InterleavedBufferAttribute(c, 4, 36, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); return [b, c];
}
 
interface Stock { base: Record<string, THREE.BufferAttribute>; index: THREE.BufferAttribute; at: Map<Lod, number[]> }
const stocks: Stock[] = [];
function stock(lod: number): Stock {
  if (stocks[lod]) return stocks[lod]; const L = table.map(t => t.lod[lod]).filter(Boolean) as Lod[], V = L.reduce((a, l) => a + l.v, 0), P = new Float32Array(V * 3), Q = new Int16Array(V * 4), N = new Int8Array(V * 4), M = new Uint8Array(V * 4), I = new Uint16Array(L.reduce((a, l) => a + l.index[1], 0)), at = new Map<Lod, number[]>(); let v = 0, i = 0;
  for (const l of L) { P.set(new Float32Array(bin, l.pos[0], l.pos[1]), v * 3); Q.set(new Int16Array(bin, l.pull[0], l.pull[1]), v * 4); N.set(new Int8Array(bin, l.nor[0], l.nor[1]), v * 4); M.set(new Uint8Array(bin, l.mat[0], l.mat[1]), v * 4); I.set(new Uint16Array(bin, l.index[0], l.index[1]), i); at.set(l, [l.index[1], i, v]); v += l.v; i += l.index[1]; }
  return stocks[lod] = { base: { position: new THREE.BufferAttribute(P, 3), pull: new THREE.BufferAttribute(Q, 4, true), nor: new THREE.BufferAttribute(N, 4, true), mat: new THREE.BufferAttribute(M, 4, true) }, index: new THREE.BufferAttribute(I, 1), at };
}
  const EYE = 0, EYE1 = 1, EYE0 = 2, SUN0 = 3, SUN1 = 4, REST = 5, WHO = 6;
  const FINE = .12, ROUGH = .24;
interface Seen { many: Uint32Array; kinds: number }
 
class Pile {
  heaps: { h: Heap; at: number[] }[] = []; mesh: THREE.Mesh; private cap = 0; f!: Float32Array; u!: Uint32Array; private lists: THREE.InterleavedBuffer[] = []; private eye: Seen = { many: new Uint32Array(table.length * 5), kinds: 0 }; private suns: Seen[] | undefined;
  constructor(public lod: number, name: string, paint: THREE.Material, private cast: boolean) { const m = this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), paint); m.name = name; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.receiveShadow = true; m.castShadow = cast; (m as any).many = this.eye.many; if (cast) (m as any).manySun = this.suns = [0, 1, 2, 3].map(() => ({ many: new Uint32Array(table.length * 5), kinds: 0 })); this.grow(4096); root.add(m); }
  add(h: Heap, l: Lod) { this.heaps.push({ h, at: stock(this.lod).at.get(l)! }); }
  private grow(cap: number) {
    const s = stock(this.lod), g = new THREE.InstancedBufferGeometry(), old = this.mesh.geometry; for (const [k, a] of Object.entries(s.base)) g.setAttribute(k, a); g.setIndex(s.index); this.f = new Float32Array((this.cap = cap) * 10); this.u = new Uint32Array(this.f.buffer); this.lists = copies(g, this.f); g.instanceCount = 1; this.mesh.geometry = g;
    for (const k in s.base) old.deleteAttribute(k); old.setIndex(null); old.dispose();  
  }
   
  room() { let n = 0; for (const { h } of this.heaps) n += h.n; if (n > this.cap) this.grow(Math.ceil(n * 1.5)); let at = 0; for (const { h } of this.heaps) { h.f = this.f; h.u = this.u; at = h.share(at); } return n; }
  done(n: number) {
    const one = (l: Seen, from: number, to: number, ok?: (h: Heap) => boolean) => { let q = 0; for (const { h, at: [count, first, corner] } of this.heaps) { const a = h.first[from], c = h.first[to] - a; if (!c || ok && !ok(h)) continue; const m = l.many; m[q] = count; m[q + 1] = c; m[q + 2] = first; m[q + 3] = corner; m[q + 4] = a; q += 5; } l.kinds = q / 5; };
    this.mesh.visible = n > 0; one(this.eye, EYE, SUN0); (this.mesh as any).kinds = this.eye.kinds; if (this.suns) { one(this.suns[0], EYE0, SUN1); one(this.suns[1], EYE1, REST); const { half, size } = tier(ctx).shade; for (const k of [2, 3]) { const dot = half[k] ? 2 * half[k] / size : 1e9; if (dot > ROUGH) this.suns[k].kinds = 0; else one(this.suns[k], EYE, WHO, dot < FINE ? undefined : h => h.outline); } } if (!n) return;
    this.lists.forEach((b, k) => { b.clearUpdateRanges(); b.addUpdateRange(0, n * (k ? 40 : 10)); b.needsUpdate = true; });
  }
}
const piles = new Map<string, Pile>();   let together = true;
 
class Heap {
  n = 0; count = new Int32Array(WHO);   first = new Int32Array(WHO + 1); next = new Int32Array(WHO); private cap = 0; f!: Float32Array; u!: Uint32Array; mesh: THREE.Mesh | null = null; tris: number; cast: boolean; private lists: THREE.InterleavedBuffer[] = []; private base!: Record<string, THREE.BufferAttribute>; private index!: THREE.BufferAttribute;
  constructor(l: Lod, public lod: number, name: string,   public outline = false, paint: THREE.Material = mat!, melt: number[] | null = null, alone = !together) {
    this.tris = l.index[1] / 3; const cast = this.cast = !SHALLOW.test(name) && (melt ? lod === 1   : lod < 2); if (!alone) { const key = `${lod}${cast ? ' cast' : ''}${melt ? ` ${melt}` : ''}`; let p = piles.get(key); if (!p) { piles.set(key, p = new Pile(lod, `pile ${key}`, paint, cast)); if (melt) p.mesh.userData.melt = new THREE.Vector4(...melt); } p.add(this, l); return; }
    const v = (C: any, [o, n]: number[]) => new C(bin, o, n); this.base = { position: new THREE.BufferAttribute(v(Float32Array, l.pos), 3), pull: new THREE.BufferAttribute(v(Int16Array, l.pull), 4, true), nor: new THREE.BufferAttribute(v(Int8Array, l.nor), 4, true), mat: new THREE.BufferAttribute(v(Uint8Array, l.mat), 4, true) }; this.index = new THREE.BufferAttribute(v(Uint16Array, l.index), 1);
    const m = this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), paint); m.name = `${name}.${lod}${melt ? '.soft' : ''}`; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.receiveShadow = true; m.castShadow = cast; if (melt) m.userData.melt = new THREE.Vector4(...melt); this.grow(64); root.add(m);
  }
  private grow(cap: number) { this.f = new Float32Array(cap * 10); this.u = new Uint32Array(this.f.buffer); this.cap = cap; const g = new THREE.InstancedBufferGeometry(); for (const [k, a] of Object.entries(this.base)) g.setAttribute(k, a); g.setIndex(this.index); this.lists = copies(g, this.f); const old = this.mesh!.geometry; this.mesh!.geometry = g; old.dispose(); }
    flat(uv: Float32Array) { this.base = { position: this.base.position, uv: new THREE.BufferAttribute(uv, 2) }; this.grow(this.cap); }
  clear() { this.n = 0; this.count.fill(0); }
  share(at: number) { for (let q = 0; q < WHO; q++) { this.first[q] = this.next[q] = at; at += this.count[q]; } return this.first[WHO] = at; }
  room() { if (this.n > this.cap) this.grow(Math.ceil(this.n * 1.5)); this.share(0); }
  put(c: Cells, k: number, who: number) { const o = this.next[who]++ * 10, i = k * STRIDE, { f, u } = this, a = c.a; f[o] = a[i]; f[o + 1] = a[i + 1]; f[o + 2] = a[i + 2]; f[o + 3] = a[i + 3]; f[o + 4] = a[i + 4]; f[o + 5] = a[i + 5]; f[o + 6] = a[i + 6]; f[o + 7] = a[i + 8]; u[o + 8] = c.u[i + 9]; u[o + 9] = c.u[i + 10]; }
  done() { this.mesh!.visible = this.n > 0; (this.mesh!.geometry as THREE.InstancedBufferGeometry).instanceCount = this.n; if (this.n) this.lists.forEach((b, k) => { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * (k ? 40 : 10)); b.needsUpdate = true; }); }
}
 
function wash(m: THREE.Material): Heap {
  const at = bin, b = new ArrayBuffer(4 * 12 + 4 * 8 + 4 * 4 + 4 * 4 + 12), P = new Float32Array(b, 0, 12); P.set([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]); new Uint16Array(b, 48 + 32 + 16 + 16, 6).set([0, 1, 2, 0, 2, 3]); bin = b; const h = new Heap({ v: 4, pos: [0, 12], pull: [48, 16], nor: [80, 16], mat: [96, 16], index: [112, 6], box: [] }, 2, 'stains', false, m, null, true); bin = at; h.flat(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1])); h.mesh!.renderOrder = 2; h.mesh!.receiveShadow = false; return h;
}
 
function cells(a: Float32Array, x0: number, z0: number): Cells[] {
  const n = a.length / STRIDE, u = new Uint32Array(a.buffer, a.byteOffset, a.length), by = new Map<number, number[]>(); for (let k = 0; k < n; k++) { const q = Math.floor(a[k * STRIDE] / CELL) * 64 + Math.floor(a[k * STRIDE + 2] / CELL); let l = by.get(q); if (!l) by.set(q, l = []); l.push(k); }
  return [...by.values()].map(l => { const f = new Float32Array(l.length * STRIDE), w = new Uint32Array(f.buffer); let ax = 1e9, az = 1e9, bx = -1e9, bz = -1e9, high = -1e9; l.forEach((k, i) => { w.set(u.subarray(k * STRIDE, (k + 1) * STRIDE), i * STRIDE); const o = i * STRIDE; f[o] += x0; f[o + 2] += z0; const W = f[o + 4] / 2 + .3; ax = Math.min(ax, f[o] - W); bx = Math.max(bx, f[o] + W); az = Math.min(az, f[o + 2] - W); bz = Math.max(bz, f[o + 2] + W); high = Math.max(high, f[o + 1] + f[o + 5] + 1); }); return { x: (ax + bx) / 2, z: (az + bz) / 2, r: Math.hypot(bx - ax, bz - az) / 2, x0: ax, z0: az, x1: bx, z1: bz, high, a: f, u: w, n: l.length, on: [false, false] }; });
}
 
function heap(p: number, lod: number, melts: boolean): Heap | null {
  const key = p * 6 + lod + (melts ? 3 : 0); let h = heaps.get(key); if (h !== undefined) return h; const l = table[p].lod[lod]; if (!l) { heaps.set(key, null as any); return null; } const n = REACH.near, m = REACH.mid, [a, b] = REACH.soft, out = OUTLINE.has(p), e = out ? REACH.sky : REACH.far; heaps.set(key, h = new Heap(l, lod, table[p].n, out, melts ? soft! : mat!, melts ? lod === 0 ? [-2, -1, n, n + a] : lod === 1 ? [n, n + a, m, m + b] : [m, m + b, e - REACH.end, e] : null)); return h;
}
 
class Wedge {
  x = 0; z = 0; half = 0; open = true; private lx = 0; private lz = 0; private rx = 0; private rz = 0;
  look(wide: number) { const c = ctx.camera, m = c.matrixWorld.elements, l = Math.hypot(m[8], m[10]) || 1, lean = Math.abs(m[1]), up0 = Math.tan(c.fov * Math.PI / 360) / c.zoom, side = up0 * (c.aspect + lean), up = up0 * (1 + c.aspect * lean), tilt = Math.min(1, l), dip = Math.abs(m[9]), fwd = tilt - up * dip; this.x = -m[8] / l; this.z = -m[10] / l; this.half = fwd > .05 ? Math.atan(side / fwd) : Math.PI; const h = this.half + wide; this.open = h > 1.5; const s = Math.sin(h), k = Math.cos(h); this.lx = this.x * s + this.z * k; this.lz = this.z * s - this.x * k; this.rx = this.x * s - this.z * k; this.rz = this.z * s + this.x * k; return this; }
    out(dx: number, dz: number, r: number) { return !this.open && (dx * this.lx + dz * this.lz < -r || dx * this.rx + dz * this.rz < -r); }
}
  const made = [0, 1].map(() => ({ x: 1e9, z: 1e9, fx: 0, fz: 0, half: 0, due: true })), sunAt = new Float64Array(9), W = new Wedge(), NOW = new Wedge(); let line = -1;
const sight = (c: Cells, w: Wedge, reach: number, loose: number, u: Unseen | undefined) => { const e = ctx.camera.position, dx = c.x - e.x, dz = c.z - e.z, D = Math.hypot(dx, dz); return D - c.r < reach && !(D > c.r + 3 && w.out(dx, dz, c.r)) && !u?.behind(c.x0 - loose, c.z0 - loose, c.x1 + loose, c.z1 + loose, c.high + loose * .4); };
  let pickH: Heap[] = [], pickC: Cells[] = [], pickK = new Int32Array(1 << 14), pickW = new Uint8Array(1 << 14), picks = 0;
function pick(h: Heap, c: Cells, k: number, who: number) { if (picks >= pickK.length) { const a = new Int32Array(picks * 2), b = new Uint8Array(picks * 2); a.set(pickK); b.set(pickW); pickK = a; pickW = b; } pickH[picks] = h; pickC[picks] = c; pickK[picks] = k; pickW[picks++] = who; h.n++; h.count[who]++; }
 
function fill(far: 0 | 1) {
  const t = performance.now(), e = ctx.camera.position, px = e.x, py = e.y, pz = e.z, M = made[far], u: Unseen | undefined = (ctx as any).unseen, S = REACH.slack[far], near1 = REACH.near + REACH.soft[0] + S, mid0 = REACH.mid - S, mid1 = REACH.mid + REACH.soft[1] + S, w = W.look(REACH.wide); M.x = px; M.z = pz; M.fx = w.x; M.fz = w.z; M.half = w.half; M.due = false; picks = 0; for (const h of heaps.values()) if (h && +(h.lod === 2) === far) h.clear(); if (far) soil?.clear();
   
  const A = u?.sunAxes, { half, ahead } = tier(ctx).shade, sq = (i: number, wide: number) => { const h = half[i] ?? 0, a = h * ahead[i], x = px + w.x * a, y = py - 1.6, z = pz + w.z * a; return A && h ? [x * A[3] + y * A[4] + z * A[5], x * A[6] + y * A[7] + z * A[8], Math.max(h, u!.squares[i][2]) + wide] : [0, 0, h ? 1e9 : -1e9]; }, s0 = sq(0, 4), s1 = sq(1, 9), reach = far ? REACH.sky + S : mid1;
  for (const list of live.values()) for (const c of list) {
    const D = Math.hypot(c.x - px, c.z - pz); if (D - c.r > reach || far && D + c.r < mid0) { c.on[far] = false; if (!far || D - c.r > reach || !soil) continue; } const see = c.on[far] = sight(c, w, reach, REACH.loose, u), { a, n } = c; if (far && !see) continue; const whole = D > 60 + c.r;
    for (let k = 0; k < n; k++) {
      const o = k * STRIDE, p = a[o + 7], dx = a[o] - px, dz = a[o + 2] - pz, d = Math.sqrt(dx * dx + dz * dz);
      if (p >= STAINS) { if (far && soil) { const kind = Math.floor(a[o + 6] / 8); if (d < (BROAD.has(kind) ? MELT.broad[1] : MELT.small[1]) + S && !w.out(dx, dz, a[o + 4])) pick(soil, c, k, EYE); } continue; }
      const L = table[p].lod.length; if (far) { if (L > 2 && d > mid0 && d < (OUTLINE.has(p) ? REACH.sky : REACH.far) + S) { const h = heap(p, 2, true)  ; if (h) pick(h, c, k, EYE); } continue; }
      if (d > mid1) continue; const R = a[o + 4] + a[o + 5], eye = see && (whole || !w.out(dx, dz, R + .5)); let who = -1;
      const x = a[o], y = a[o + 1], z = a[o + 2], sun = (s: number[]) => { if (s[2] > 1e8 || !A) return s[2] > 0; return Math.abs(x * A[3] + y * A[4] + z * A[5] - s[0]) < s[2] + R && Math.abs(x * A[6] + y * A[7] + z * A[8] - s[1]) < s[2] + R; };
      for (let q = 0; q < 2; q++) { if (q ? d < REACH.near - S : d > near1) continue; const melts = q ? d < near1 || d > mid0 : d > REACH.near - S, h = heap(p, q, melts); if (!h) continue; if (!h.cast) { if (eye) pick(h, c, k, EYE); continue; } if (who < 0) who = sun(s1) || sun(s0) ? sun(s0) ? eye ? EYE0 : SUN0 : eye ? EYE1 : SUN1 : eye ? EYE : h.outline ? REST : WHO; if (who < WHO) pick(h, c, k, who); }
    }
  }
  const rooms = new Map<Pile, number>(); for (const p of piles.values()) if (+(p.lod === 2) === far) rooms.set(p, p.room()); if (far) soil?.room(); if (!together) for (const h of heaps.values()) if (h && +(h.lod === 2) === far) h.room();
  for (let i = 0; i < picks; i++) pickH[i].put(pickC[i], pickK[i], pickW[i]); pickH.length = pickC.length = 0;
  for (const [p, n] of rooms) p.done(n); if (far) soil?.done(); if (!together) for (const h of heaps.values()) if (h && +(h.lod === 2) === far) h.done();
  stats.count = [0, 0, 0]; stats.tris = [0, 0, 0]; stats.draws = soil?.n ? 1 : 0; for (const h of heaps.values()) if (h?.n) { const c = h.n - h.count[SUN0] - h.count[SUN1] - h.count[REST]; stats.count[h.lod] += c; stats.tris[h.lod] += c * h.tris; if (h.mesh) stats.draws++; } for (const p of piles.values()) if (p.mesh.visible) stats.draws++; stats.ms = performance.now() - t;
}
  const BROAD = new Set<number>([STAIN.ledge, STAIN.veil, STAIN.damp, STAIN.pipe, STAIN.wash]);
 
function look() {
  if (!table.length || !mat) return; const e = ctx.camera.position, u: Unseen | undefined = (ctx as any).unseen, w = NOW.look(.03); if (dirty) { dirty = false; made[0].due = made[1].due = true; } const A = u?.sunAxes; if (A) { let d = 0; for (let k = 0; k < 9; k++) d += Math.abs(A[k] - sunAt[k]); if (d > .03) { sunAt.set(A); made[0].due = true; } }
  const need = made.map((M, i) => { const m = Math.hypot(e.x - M.x, e.z - M.z), turn = Math.acos(Math.min(1, w.x * M.fx + w.z * M.fz)); return M.due || m > REACH.slack[i] - .5 || w.half + turn > M.half + REACH.wide - .03 && !(w.open && M.half + REACH.wide > 1.5 && turn < .2); });
  if (u && u.version !== line) { line = u.version; for (const list of live.values()) for (const c of list) for (const i of [0, 1] as const) if (!need[i] && !c.on[i] && sight(c, w, i ? REACH.sky : REACH.mid + REACH.soft[1], .3, u)) need[i] = true; }
  if (need[0]) fill(0); if (need[1]) fill(1);
}
 
function bench(): void {
  const r = ctx.ride, yaw = Number(ctx.params.get('pieces')) || 0, a: number[] = [], u: [number, number][] = []; let x = -14, y = 0, high = 0; const g = ctx.world.height(r.x, r.z) + .3; for (const n of NAMES) { const [W, H] = PIECES[n].size, w = W + 1.1, h = H + (n.startsWith('case') || n.startsWith('door') ? 1.3 : .6); if (x + w > 14) { x = -14; y += high; high = 0; } a.push(r.x + x + w / 2, g + y + (n.startsWith('apron') || n.startsWith('sill') ? .75 : .1), r.z - 14, yaw, W, H, PIECES[n].size[2], NUMBER[n], g + 20, 0, 0, .5); u.push([0xb0a79a98 & 0xffffff | (x > 0 ? 200 : 90) << 24, 0x30424a | 60 << 24]); x += w; high = Math.max(high, h); }
  const f = Float32Array.from(a), w = new Uint32Array(f.buffer); u.forEach(([p, q], k) => { w[k * STRIDE + 9] = p; w[k * STRIDE + 10] = q; }); live.set('bench', cells(f, 0, 0)); const wall = new THREE.Mesh(new THREE.PlaneGeometry(34, y + high + 2), new THREE.MeshStandardMaterial({ color: 0x9a9080, roughness: .95 })); wall.position.set(r.x, g + (y + high) / 2 - .5, r.z - 14.01); wall.receiveShadow = true; root.add(wall); dirty = true;
}
export const feature: Feature = {
  name: 'ornament',
  init(c) { ctx = c; if (lean.on) Object.assign(REACH, { near: 12, mid: 45, far: 130, sky: 240, end: 35 });   together = !!(c.renderer as any).backend.isWebGPUBackend && c.params.get('many') !== '0'; if (together) runs(c.renderer); c.scene.add(root); c.on('look', look); c.on('quality', () => { dirty = true; }); c.wait((async () => { const at = (f: string) => new URL(`ornament/${f}`, document.baseURI).href, [j, b] = await Promise.all([bytes(at('pieces.json')), bytes(at('pieces.bin'))]); bin = b; table = JSON.parse(new TextDecoder().decode(j)); dirty = true; })()); (globalThis as any).ornament = { stats, REACH, live, heaps, piles, refill: () => { dirty = true; } }; },
  tile(t) { const id = `${t.i}_${t.j}`, list: Cells[] = []; for (const b of Object.values(t.built)) if (b?.dress?.length) list.push(...cells(b.dress, t.data.x0, t.data.z0)); if (!list.length) { return; } live.set(id, list); dirty = true; return { dispose() { if (live.get(id) === list) { live.delete(id); dirty = true; } } }; },
  frame() { if (!table.length) return; if (!mat) { const s = blocksSkins(); if (!s) return; mat = material(s); soft = melting(s); dirt = stains(s); soil = wash(dirt); if (ctx.params.has('pieces')) bench(); } if (!(ctx as any).unseen) look(); }
};
