import { Box3, Group, Object3D, StandardDrawingPipeline, type Camera } from 'three/webgpu'; import type { Parts } from './parts'; import { level, type Cast } from './cast'; import type { Ctx } from './types'; import { taken } from './taken'; import type { TileData } from './tile'; import { tier } from './tiers'; import { hire } from './net'; import { runsGL } from './runsgl';
const RAYS = 2048, TAU = Math.PI * 2, PER = RAYS / TAU, OPEN = -9,   SHELL = [45, 110, 230], N = SHELL.length, FAR = SHELL[N - 1];
 
const BANDS = [300, 600, 1000, 1600, 2500, 4000, 7000], M = BANDS.length, SLACK = 5, MOVE = 4, HR = RAYS / 4;
const NONE = new Float32Array(RAYS).fill(OPEN);
interface Walls { x0: number; z0: number; n: number;   at: Float32Array;   pts: Float32Array }
 
let changes = 0; { const P = Object3D.prototype as any; for (const k of ['add', 'remove', 'attach']) { const was = P[k]; P[k] = function (...a: any[]) { changes++; return was.apply(this, a); }; } }
  let drawn = -1;
  const HOLDER = 0, THING = 1, LAMP = 2,   ODD = 3;
 
interface Flat {
  n: number; o: any[]; kind: Uint8Array;   end: Int32Array;   head: any[]; room: (Box3 | null)[];   sun: Uint8Array;
    round: Uint8Array; ball: Float64Array; g: any[]; at: Float64Array; box: (Box3 | null)[];   stamp: Int32Array; hid: Uint8Array;
}
export class Unseen extends (StandardDrawingPipeline as any) {
  on = true;   version = 0; private tiles = new Map<string, Walls>();   private raw = new Map<string, TileData>(); private low: Float32Array[] = SHELL.map(() => new Float32Array(RAYS).fill(OPEN)); private a: Float32Array[] = SHELL.map(() => new Float32Array(RAYS)); private b: Float32Array[] = SHELL.map(() => new Float32Array(RAYS));
  private hill: Float32Array[] = BANDS.map(() => new Float32Array(HR).fill(OPEN)); private hx = 1e9; private hy = 0; private hz = 1e9;
  private px = 1e9; private py = 0; private pz = 1e9; private qx = 1e9; private qz = 1e9; private lx = 0; private lz = 0; private vx = 0; private vz = 0; private last = 0; private ex = 0; private ey = 0; private ez = 0; active = false; stats = { hidden: 0, drawn: 0, ms: 0 };   private least = 0;
    private one: boolean;
    private whole: { g: any; position: Float32Array; index: any }[] = []; private away = new Map<number, any>(); private sorter: Worker | null = null; private sent = 0; private asked = new WeakSet<object>();
  private flat: Flat | null = null; private made = -1;   private dot = 0; private casts: boolean; private planes = new Float64Array(24);   sunAxes = new Float64Array(9);   squares = [0, 0, 0, 0].map(() => new Float64Array(3));
  constructor(private ctx: Ctx) {
    super(); ctx.on('quality', () => { this.made = -1; }); runs(ctx.renderer); this.one = !(ctx.renderer as any).backend._runs; this.casts = !this.one && ctx.params.get('cast') !== '0'; const gather = (t: { i: number; j: number; lod: number; data: TileData }) => { const k = `${t.i}_${t.j}`; if (!this.tiles.has(k)) { if (t.lod === 0) { this.raw.delete(k); this.tiles.set(k, walls(t.data)); } else this.raw.set(k, t.data); } this.px = this.qx = 1e9; };
    ctx.on('tile', gather); ctx.on('tile-gone', (s: any) => { this.raw.delete(`${s.i}_${s.j}`); if (this.tiles.delete(`${s.i}_${s.j}`)) this.px = this.qx = 1e9; });
  }
   
  look() {
    this.sort(); const e = this.ctx.camera.position, t = performance.now(), dt = Math.min(.2, (t - this.last) / 1000); this.last = t; const jump = Math.hypot(e.x - this.lx, e.z - this.lz); if (dt > .002) { const k = jump > 5 ? 0 : 1 / dt; this.vx += ((e.x - this.lx) * k - this.vx) * .3; this.vz += ((e.z - this.lz) * k - this.vz) * .3; } this.lx = e.x; this.lz = e.z; this.ex = e.x; this.ey = e.y; this.ez = e.z; this.stats.hidden = this.stats.drawn = 0;
    const c = this.ctx.camera; this.least = tier(this.ctx).speck * 2 * Math.tan(c.fov * Math.PI / 360) / c.zoom / (this.ctx.renderer.domElement.height || 810);
    const h = this.on ? this.ctx.world.hills : undefined; if (h && (Math.hypot(e.x - this.hx, e.z - this.hz) > MOVE || Math.abs(e.y - this.hy) > 1)) { this.hx = e.x; this.hy = e.y; this.hz = e.z; this.ridges(h); this.version++; } else if (!h && this.hx < 1e8) { this.hx = 1e9; for (const o of this.hill) o.fill(OPEN); this.version++; }
    for (const [k, d] of this.raw) if (Math.hypot(Math.max(d.x0 - e.x, 0, e.x - d.x0 - 256), Math.max(d.z0 - e.z, 0, e.z - d.z0 - 256)) < FAR + 40) { this.raw.delete(k); this.tiles.set(k, walls(d)); this.px = this.qx = 1e9; break; }       
    this.active = this.on && this.tiles.size > 0 && e.y - this.ctx.world.height(e.x, e.z) < 45; if (!this.active) { if (this.px < 1e8) { this.px = 1e9; this.version++; } return; }
     
    const far = Math.hypot(this.vx, this.vz) * .4 + .5, ax = this.qx - this.px, az = this.qz - this.pz, l = ax * ax + az * az, u = l > 0 ? Math.max(0, Math.min(1, ((e.x - this.px) * ax + (e.z - this.pz) * az) / l)) : 0; if (Math.hypot(e.x - this.px - ax * u, e.z - this.pz - az * u) < .22 && Math.abs(e.y - this.py) < .5 && (u < .75 || l < .05) && l < far * far) return;
    const near = Math.hypot(e.x - this.qx, e.z - this.qz) < .25 && Math.abs(e.y - this.py) < .3, ahead = .2 * Math.min(1, 14 / (Math.hypot(this.vx, this.vz) || 1)), nx = e.x + this.vx * ahead, nz = e.z + this.vz * ahead; if (near) { const c = this.a; this.a = this.b; this.b = c; } else this.line(e.x, e.y, e.z, this.a); this.px = near ? this.qx : e.x; this.pz = near ? this.qz : e.z; this.py = e.y; this.qx = nx; this.qz = nz;
    if (Math.hypot(nx - this.px, nz - this.pz) > .1) this.line(nx, e.y, nz, this.b); else { this.qx = this.px; this.qz = this.pz; for (let s = 0; s < N; s++) this.b[s].set(this.a[s]); }
    for (let s = 0; s < N; s++) { const o = this.low[s], a = this.a[s], b = this.b[s]; for (let k = 0; k < RAYS; k++) o[k] = a[k] < b[k] ? a[k] : b[k]; } this.version++; this.stats.ms = this.stats.ms * .9 + (performance.now() - t) * .1;
  }
   
  private ridges({ a, w, h, s, x0, z0 }: { a: Int16Array; w: number; h: number; s: number; x0: number; z0: number }) {
    const { hx, hy, hz, hill } = this; for (let k = 0; k < HR; k++) {
      const t = k / HR * TAU, sx = Math.sin(t) / s, sz = -Math.cos(t) / s, ox = (hx - x0) / s, oz = (hz - z0) / s; let top = OPEN, d = 90; for (let b = 0; b < M; b++) { const end = BANDS[b]; for (; d < end; d = d * 1.09 + 4) { const u = ox + sx * d, v = oz + sz * d; if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) { d = 1e9; break; } const c = u | 0, r = v | 0, f = u - c, g = v - r, q = r * w + c, y = (a[q] * (1 - f) + a[q + 1] * f) * (1 - g) + (a[q + w] * (1 - f) + a[q + w + 1] * f) * g, up = (y / 10 - SLACK - hy) / d; if (up > top) top = up; } hill[b][k] = top; }
    }
  }
   
  private line(x: number, y: number, z: number, out: Float32Array[]) {
    for (const o of out) o.fill(OPEN);
    for (const w of this.tiles.values()) {
      if (x < w.x0 - FAR || z < w.z0 - FAR || x > w.x0 + 256 + FAR || z > w.z0 + 256 + FAR) continue; const { at, pts } = w;
      for (let h = 0, end = w.n * 6; h < end; h += 6) {
        const mx = at[h + 2] - x, mz = at[h + 3] - z, r = at[h + 4], up = at[h + 5] - y, d2 = mx * mx + mz * mz; if (up < .4 || d2 > (FAR + r) * (FAR + r)) continue;
        for (let p = at[h] * 2, e = p + at[h + 1] * 2; p < e; p += 2) {
          const x0 = pts[p] - x, z0 = pts[p + 1] - z, x1 = pts[p + 2] - x, z1 = pts[p + 3] - z, c = x0 * z1 - z0 * x1; if (c >= 0) continue;  
          const d = Math.sqrt(Math.max(x0 * x0 + z0 * z0, x1 * x1 + z1 * z1)); if (d > FAR) continue; let s = 0; while (d > SHELL[s]) s++; const t = up / d, o = out[s]; let a = Math.atan2(x0, -z0) * PER, b = Math.atan2(x1, -z1) * PER; if (a > b) { const q = a; a = b; b = q; } if (b - a > RAYS / 2) { const q = a + RAYS; a = b; b = q; }
          for (let k = Math.ceil(a), m = Math.floor(b); k <= m; k++) { const q = k & (RAYS - 1); if (o[q] < t) o[q] = t; }
        }
      }
    }
    for (let s = 1; s < N; s++) { const o = out[s], i = out[s - 1]; for (let k = 0; k < RAYS; k++) if (i[k] > o[k]) o[k] = i[k]; }
  }
   
  behind(x0: number, z0: number, x1: number, z1: number, top: number): boolean {
    if (!this.on) return false; const { ex, ey, ez } = this, dx = Math.max(x0 - ex, 0, ex - x1), dz = Math.max(z0 - ez, 0, ez - z1), d = Math.sqrt(dx * dx + dz * dz); if (d <= SHELL[0]) return false; let s = 0; while (s < N - 1 && d > SHELL[s + 1]) s++; let m = -1; while (m < M - 1 && d > BANDS[m + 1] + MOVE) m++; if (!this.active && m < 0) return false;
    const up = top - ey, t = up > 0 ? up / d : up / Math.hypot(Math.max(ex - x0, x1 - ex), Math.max(ez - z0, z1 - ez)), o = this.active ? this.low[s] : NONE, l = m < 0 ? NONE : this.hill[m], cx = (x0 + x1) / 2 - ex, cz = (z0 + z1) / 2 - ez; let a = 0, b = 0;
    for (let k = 0; k < 4; k++) { const x = (k & 1 ? x1 : x0) - ex, z = (k & 2 ? z1 : z0) - ez, v = Math.atan2(cx * z - cz * x, cx * x + cz * z); if (v < a) a = v; if (v > b) b = v; }
    const mid = Math.atan2(cx, -cz) * PER; for (let k = Math.floor(mid + a * PER) - 1, e = Math.ceil(mid + b * PER) + 1; k <= e; k++) if (o[k & (RAYS - 1)] <= t) { const q = k >> 2; if (m < 0 || l[q & (HR - 1)] <= t || l[q + 1 & (HR - 1)] <= t) return false; } return true;
  }
   
  private far(b: Box3, reach: number) { const { min, max } = b, x = Math.max(min.x - this.ex, 0, this.ex - max.x), y = Math.max(min.y - this.ey, 0, this.ey - max.y), z = Math.max(min.z - this.ez, 0, this.ez - max.z), d = Math.sqrt(x * x + y * y + z * z); return d > reach || this.least > 0 && Math.hypot(max.x - min.x, max.y - min.y, max.z - min.z) < d * this.least; }
   
  private place(o: any): Box3 | null {
    const g = o.geometry, b = o.isInstancedMesh ? (o.boundingBox ?? (o.computeBoundingBox(), o.boundingBox)) : g.boundingBox ?? (g.isInstancedBufferGeometry ? null : (g.computeBoundingBox(), g.boundingBox)); if (!b || b.isEmpty()) return null; return new Box3().copy(b).applyMatrix4(o.matrixWorld);
  }
  

  private pick(o: any, p: Parts, eye: boolean): boolean {
    const { at, box, cell } = p, reach = eye ? o.userData.reach : undefined, e = o.matrixWorld.elements, x = e[12], y = e[13], z = e[14], turned = e[0] !== 1 || e[5] !== 1 || e[10] !== 1, more = o.material.positionNode ? 1 : 0  , want: Uint8Array | undefined = eye ? o.userData.want : undefined, F = (this as any)._frustum, n = cell.length, r: number[] = o.runs ??= [], c0: Cast | undefined = !eye && this.dot && this.casts ? o.geometry.userData.cast : undefined, lv = c0 && whole(o.material) ? level(c0, this.dot, Math.hypot(e[0], e[1], e[2])) : -1, A = lv < 0 ? at : c0!.at, A0 = lv < 0 ? 0 : lv * (n + 1), known: Uint8Array | null = eye && this.on ? o.hid?.length === n ? o.hid : o.hid = new Uint8Array(n) : null; o.cast = lv < 0 ? null : c0; let c = 0, last = -1; if (known && o.line !== this.version) { o.line = this.version; known.fill(0); }
    for (let k = 0; k < n; k++) { if (want && !want[cell[k]]) continue; const q = k * 6; BOX.min.set(box[q] - more, box[q + 1] - more, box[q + 2] - more); BOX.max.set(box[q + 3] + more, box[q + 4] + more, box[q + 5] + more); if (turned) BOX.applyMatrix4(o.matrixWorld); else { BOX.min.x += x; BOX.min.y += y; BOX.min.z += z; BOX.max.x += x; BOX.max.y += y; BOX.max.z += z; } if (reach && Math.hypot(Math.max(BOX.min.x - this.ex, 0, this.ex - BOX.max.x), Math.max(BOX.min.z - this.ez, 0, this.ez - BOX.max.z)) > reach) continue; if (this.on && !F.intersectsBox(BOX)) continue; if (known) { if (!known[k]) known[k] = this.behind(BOX.min.x, BOX.min.z, BOX.max.x, BOX.max.z, BOX.max.y) ? 2 : 1; if (known[k] === 2) continue; } const f = A[A0 + k], many = A[A0 + k + 1] - f; if (last === k - 1 && c) r[c * 2] += many; else if (many) { r[c * 2 + 1] = f; r[c * 2 + 2] = many; c++; } else continue; last = k; }
    r[0] = c; if (!c) return false; if (!this.one) return true; const g = o.geometry; g.drawRange.start = r[1]; g.drawRange.count = r[c * 2 - 1] + r[c * 2] - r[1]; return true;
  }
   
  begin(camera: any, rc: any) {
    super.begin(camera, rc); if (camera.isArrayCamera) return; const main = camera === this.ctx.camera, F = (this as any)._frustum.planes, P = this.planes; for (let k = 0; k < 6; k++) { const { normal: n, constant } = F[k]; P[k * 4] = n.x; P[k * 4 + 1] = n.y; P[k * 4 + 2] = n.z; P[k * 4 + 3] = constant; }
    if (main) { drawn = -1; this.dot = 0; if (this.last - this.turn > 1000) { this.turn = this.last; this.rooms(); } return; }
    const k = drawn = camera.name.startsWith('Sun ') ? +camera.name[4] : -1; this.dot = 0; if (k < 0) return; const e = camera.matrixWorld.elements, A = this.sunAxes; for (let q = 0; q < 3; q++) { A[q] = e[8 + q]; A[3 + q] = e[q]; A[6 + q] = e[4 + q]; } const Q = this.squares[k]; Q[0] = e[12] * e[0] + e[13] * e[1] + e[14] * e[2]; Q[1] = e[12] * e[4] + e[13] * e[5] + e[14] * e[6]; Q[2] = camera.right; this.dot = camera.right * 2 / tier(this.ctx).shade.size;
  }
  private turn = 0; private halls: Object3D[] = []; private count = new Map<Object3D, number>();
   
  private rooms() {
    for (const g of this.ctx.scene.children) { const n = g.children.length; if (!(g as any).isGroup || n < 60 || g === this.ctx.world.root) continue; if (this.count.get(g) !== n) { this.count.set(g, n); continue; } const cells = new Map<string, Object3D>();
      for (const o of [...g.children] as any[]) { if (!o.isMesh || !o.frustumCulled || o.isInstancedMesh || o.children.length) continue; const b = this.place(o); if (!b || b.max.x - b.min.x > 1500 || b.max.z - b.min.z > 1500) continue; const k = `${Math.floor((b.min.x + b.max.x) / 800)}_${Math.floor((b.min.z + b.max.z) / 800)}`; let c = cells.get(k); if (!c) { cells.set(k, c = new Group()); c.name = g.name; c.matrixAutoUpdate = false; c.userData.room = new Box3(); g.add(c); this.halls.push(c); } c.userData.room.union(b); c.add(o); }
      this.count.set(g, g.children.length); }
  }
   
  private within(owner: string): number { const t = tier(this.ctx); return owner === 'people' ? t.peopleShade : owner === 'cars' || owner === 'buses' || owner === 'emergency' ? t.carShade : 1e9; }
   
  private flatten(root: Object3D): Flat {
    const was = this.flat, old = new Map<any, number>(); if (was) for (let k = 0; k < was.n; k++) if (was.round[k]) old.set(was.o[k], k);
    const o: any[] = [], kind: number[] = [], end: number[] = [], head: any[] = [], room: (Box3 | null)[] = [], sun: number[] = [], shade = tier(this.ctx).shade, reach = shade.half.map((h, i) => h * (1 + shade.ahead[i]));
    const squares = (q: any, owner: string) => { if (q.userData.sun !== undefined) return q.userData.sun as number; if (owner === 'shops' || /\blights\b/i.test(q.name)) return 3;   const r = this.within(owner) + 6; let m = 1; for (let i = 1; i < 4; i++) if (r > (reach[i - 1] ?? 1e9)) m |= 1 << i;
      const g = q.geometry; if (q.isInstancedMesh && g) { if (!g.boundingSphere) g.computeBoundingSphere(); for (let i = 1; i < shade.half.length; i++) if (g.boundingSphere.radius < 3 * shade.half[i] / shade.size) m &= ~(1 << i);   } return m; };
    const walk = (q: any, above: any, owner: string) => { const k = o.length, odd = q.isLOD || q.isSprite || q.isLineLoop || q.isBundleGroup || q.isClippingGroup || Array.isArray(q.material), thing = q.isMesh || q.isLine || q.isPoints; owner = q.userData.feature ?? owner; o.push(q); kind.push(odd ? ODD : q.isLight ? LAMP : thing ? THING : HOLDER); end.push(0); head.push(above); room.push(q.userData.room ?? null); sun.push(thing ? squares(q, owner) : 255); if (thing && !odd) this.big(q); if (!odd) for (const c of q.children) walk(c, q.isGroup ? q : above, owner); end[k] = o.length; };
    for (const c of root.children as any[]) walk(c, null, c.userData.feature ?? c.name); const n = o.length;
    const f: Flat = { n, o, kind: Uint8Array.from(kind), end: Int32Array.from(end), head, room, sun: Uint8Array.from(sun), round: new Uint8Array(n), ball: new Float64Array(n * 4), g: new Array(n).fill(null), at: new Float64Array(n * 4), box: new Array(n).fill(null), stamp: new Int32Array(n).fill(-1), hid: new Uint8Array(n) };
    if (was) for (let k = 0; k < n; k++) { const j = old.get(o[k]); if (j === undefined || was.g[j] !== o[k].geometry) continue; f.round[k] = 1; f.g[k] = was.g[j]; f.box[k] = was.box[j]; for (let q = 0; q < 4; q++) { f.ball[k * 4 + q] = was.ball[j * 4 + q]; f.at[k * 4 + q] = was.at[j * 4 + q]; } }
    this.made = changes; return this.flat = f;
  }
   
  private big(q: any) { const g = q.geometry, I = g?.index, P = g?.attributes.position; if (this.one || !I || q.static !== true || !q.isMesh || q.isInstancedMesh || q.isSkinnedMesh || g.isInstancedBufferGeometry || g.userData.parts || I.count < 24000 || I.array.length !== I.count || this.asked.has(g) || P.itemSize !== 3 || !(P.array instanceof Float32Array) || P.isInterleavedBufferAttribute || P.array.length !== P.count * 3 || g.groups.length || g.drawRange.count !== Infinity || q.material.transparent || g.morphAttributes.position) return; this.asked.add(g); this.whole.push({ g, position: P.array, index: I.array }); }
   
  private sort() {
    const w = this.whole.shift(); if (!w) return; if (!this.sorter) { this.sorter = hire(() => new Worker(new URL('./unseen.worker.ts', import.meta.url), { type: 'module' })); this.sorter.onmessage = ({ data: { id, index, parts, cast } }) => { const g = this.away.get(id), I = g?.index, b = (this.ctx.renderer as any).backend; this.away.delete(id); if (!I || I.count !== index.length || g.userData.gone) return; const was = I.array; I.array = index; if (b.has(I) && (b.get(I).buffer || b.get(I).bufferGPU)) { b.updateAttribute(I); if (!was.length) I.array = was; } g.userData.parts = parts; g.userData.cast = cast; }; }
    const id = ++this.sent, { g } = w; g.addEventListener('dispose', () => { g.userData.gone = true; }); this.away.set(id, g); this.sorter.postMessage({ id, position: w.position, index: w.index });
  }
   
  private measure(f: Flat, k: number) {
    const q = f.o[k], g = q.geometry, e = q.matrixWorld.elements, b = f.ball, i = k * 4; if (!g.boundingSphere) g.computeBoundingSphere(); const { center: c, radius } = g.boundingSphere; b[i] = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12]; b[i + 1] = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13]; b[i + 2] = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; b[i + 3] = radius * q.matrixWorld.getMaxScaleOnAxis();
    f.g[k] = g; f.box[k] = null; f.stamp[k] = -1; f.at[i] = e[12]; f.at[i + 1] = e[13]; f.at[i + 2] = e[14]; f.at[i + 3] = e[0]; f.round[k] = 1;
  }
   
  project(root: any, camera: any, order: number, list: any, clip: any) {
    if (root !== this.ctx.scene || camera.isArrayCamera) { super.project(root, camera, order, list, clip); return; }
    let f = this.flat; if (!f || this.made !== changes) f = this.flatten(root); const { n, o, kind, end, head, room, round, ball, at, g } = f, P = this.planes, main = camera === this.ctx.camera, S = !main && camera.name.startsWith('Sun ') ? 1 << drawn : 0, layers = camera.layers, M = (this as any)._projScreenMatrix.elements, F = (this as any)._frustum,   least = S ? 3 * camera.right / tier(this.ctx).shade.size : 0; let k = 0; while (k < n) {
      const q = o[k], i = k++; if (!q.visible) { k = end[i]; continue; } const what = kind[i]; if (what === HOLDER) { const r = room[i]; if (r && !F.intersectsBox(r)) k = end[i]; continue; }
      if (what === ODD) { super.project(q, camera, head[i] ? head[i].renderOrder : order, list, clip); k = end[i]; continue; } if (what === LAMP) { if (q.layers.test(layers)) list.pushLight(q); continue; }
      if (S && (!(f.sun[i] & S) || !q.castShadow) || q.many && (S && q.manySun ? q.manySun[drawn].kinds : q.kinds) === 0) continue; const geometry = q.geometry, j = i * 4, one = q.isInstancedMesh; let x = 0, y = 0, z = 0;
      if (q.frustumCulled && !one) {
        if (!round[i] || g[i] !== geometry) this.measure(f, i); else if (q.static !== true) { const e = q.matrixWorld.elements; if (at[j] !== e[12] || at[j + 1] !== e[13] || at[j + 2] !== e[14] || at[j + 3] !== e[0]) this.measure(f, i); }
        const r = -ball[j + 3]; if (-r < least) continue; x = ball[j]; y = ball[j + 1]; z = ball[j + 2]; let out = false; for (let p = 0; p < 24; p += 4) if (P[p] * x + P[p + 1] * y + P[p + 2] * z + P[p + 3] < r) { out = true; break; } if (out) continue;
        if (S && q.static === true && !geometry.userData.parts) { const b = f.box[i] ??= this.place(q); if (b && !F.intersectsBox(b)) continue; }  
      } else { if (super.isCulled(q, camera)) continue; const e = q.matrixWorld.elements; if (!geometry.boundingSphere) geometry.computeBoundingSphere(); const c = geometry.boundingSphere.center; x = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12]; y = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13]; z = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14]; }
      const material = q.material; if (!q.layers.test(layers)   || !material.visible || main && material.userData.shadowOnly) continue; const p = geometry.userData.parts as Parts | undefined;
      if (p) { if (!this.pick(q, p, main)) continue; }
      else if (main && this.on && q.frustumCulled) { if (f.stamp[i] !== this.version || one || q.static !== true) { f.stamp[i] = this.version; const b = one ? this.place(q) : f.box[i] ??= this.place(q); f.hid[i] = b && (this.far(b, q.userData.reach ?? 1e9) || this.behind(b.min.x, b.min.z, b.max.x, b.max.z, b.max.y)) ? 1 : 0; } if (f.hid[i]) { this.stats.hidden++; continue; } this.stats.drawn++; }
      this.pushRenderItem(list, q, geometry, material, head[i] ? head[i].renderOrder : 0, M[2] * x + M[6] * y + M[10] * z + M[14], null, clip);
    }
  }
   
  isCulled(o: any, camera: Camera): boolean { const main = camera === this.ctx.camera; if (main && o.material.userData?.shadowOnly || super.isCulled(o, camera)) return true; const p = o.geometry.userData.parts as Parts | undefined; return p ? !this.pick(o, p, main) : false; }
}
const BOX = new Box3();
  const clean = new WeakMap<object, boolean>(), whole = (m: any): boolean => { let v = clean.get(m); if (v === undefined) clean.set(m, v = !(m.alphaTest > 0 || m.alphaMap || m.alphaTestNode || m.maskNode || m.maskShadowNode || m.castShadowNode || m.displacementMap || m.alphaHash)); return v; };


const nothing = () => {};
 
const sent = new WeakMap<Cast, { buffer: GPUBuffer; kind: GPUIndexFormat }>(); function simple(b: any, g: any, c: Cast) {
  let s = sent.get(c); if (s) return s; const a = c.index, buffer: GPUBuffer = b.device.createBuffer({ label: 'cast', size: a.byteLength + 3 & ~3, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST, mappedAtCreation: true }); new (a.constructor as any)(buffer.getMappedRange(), 0, a.length).set(a); buffer.unmap();
  sent.set(c, s = { buffer, kind: a instanceof Uint16Array ? 'uint16' : 'uint32' }); c.index = new Uint16Array(0); const gone = () => { g.removeEventListener('dispose', gone); sent.delete(c); g.userData.cast = undefined; buffer.destroy(); }; g.addEventListener('dispose', gone); return s;
}
export function runs(renderer: any) {
  const b = renderer.backend; if (!b.isWebGPUBackend) return runsGL(renderer, () => drawn); if (b._runs) return; b._runs = true; const draw = b._draw; b._draw = function (o: any, info: any, rc: any, pipe: any, bind: any, vb: any, dp: any, pass: any, sets: any, slot: any) {
    const q = drawn < 0 ? null : o.object.manySun?.[drawn], l: ArrayLike<number> | undefined = q ? q.many : o.object.many; if (l && dp) { const n = ((q ? q.kinds : o.object.kinds) ?? l.length / 5) * 5; if (!n) return; const go = pass.drawIndexed; pass.drawIndexed = nothing;   draw.call(this, o, info, rc, pipe, bind, vb, dp, pass, sets, slot); pass.drawIndexed = go; for (let k = 0; k < n; k += 5) if (l[k + 1]) { pass.drawIndexed(l[k], l[k + 1], l[k + 2], l[k + 3], l[k + 4]); info.update(o.object, l[k], l[k + 1]); } return; }
    if (dp && !dp.vertexCount) return;   const r: number[] | null = o.object.runs; if (!r || r[0] < 1 || !dp) return draw.call(this, o, info, rc, pipe, bind, vb, dp, pass, sets, slot); const c = drawn < 0 ? null : o.object.cast as Cast | null; if (c) { const list = simple(b, o.object.geometry, c); const go = pass.drawIndexed; pass.drawIndexed = nothing; draw.call(this, o, info, rc, pipe, bind, vb, dp, pass, sets, slot); pass.drawIndexed = go; pass.setIndexBuffer(list.buffer, list.kind); sets.index = c; for (let k = 0; k < r[0]; k++) { pass.drawIndexed(r[k * 2 + 2], dp.instanceCount, r[k * 2 + 1], 0, 0); info.update(o.object, r[k * 2 + 2], dp.instanceCount); } return; }
    dp.firstVertex = r[1]; dp.vertexCount = r[2]; draw.call(this, o, info, rc, pipe, bind, vb, dp, pass, sets, slot); for (let k = 1; k < r[0]; k++) { pass.drawIndexed(r[k * 2 + 2], dp.instanceCount, r[k * 2 + 1], 0, 0); info.update(o.object, r[k * 2 + 2], dp.instanceCount); }
  };
}
 
function walls(t: TileData): Walls {
  const a = t.a, at: number[] = [], pts: number[] = []; let p = 0, r = 0, n = 0; if (a.b_h) for (let b = 0; b < a.b_h.length; b++) {
    const c = a.b_ring[r], first = p; for (let q = 0; q < a.b_rings[b]; q++) p += a.b_ring[r++]; if (a.b_min[b] > 25 || a.b_kind[b] > 8 || a.b_h[b] < 175 || c < 3) continue;
    let x = 0, z = 0, R = 0; for (let k = 0; k < c; k++) { x += a.b_pts[(first + k) * 2]; z += a.b_pts[(first + k) * 2 + 1]; } x = t.x0 + x / c / 50; z = t.z0 + z / c / 50; if (taken(x, z)) continue; const s = pts.length / 2;
    for (let k = 0; k <= c; k++) { const q = (first + k % c) * 2, X = t.x0 + a.b_pts[q] / 50, Z = t.z0 + a.b_pts[q + 1] / 50; pts.push(X, Z); R = Math.max(R, Math.hypot(X - x, Z - z)); } at.push(s, c, x, z, R, (a.b_lo[b] + a.b_hi[b]) / 100 + Math.min(11, a.b_h[b] / 50 * .6)); n++;
  }
  return { x0: t.x0, z0: t.z0, n, at: new Float32Array(at), pts: new Float32Array(pts) };
}
