import { Box3, Group, Vector3, type Object3D } from 'three'; import type { Ctx, Feature, Tile, TileView } from './types'; import { TileData, T, lift, WATER } from './tile'; import { blocks, taken } from './taken'; import { lean } from './image'; import { hire } from './net'; import { ofWorld, WORLD } from './where'; import { known } from './zones';
export interface Solid { x: number; z: number; r: number; kind: string; ref?: any;   y?: number }
  interface Job { (): void; s?: Slot }
interface Slot { i: number; j: number; data?: TileData; lod: number; want: number; busy: boolean; views: TileView[]; group?: Group; near?: Near;   tile?: Tile;   hung?: Tile;   tries?: number }

interface Near { cells: Map<number, number[]>; seg: Float32Array; fat: Float32Array; who: Int32Array; box: Float32Array; run: Int32Array;   hcell: Map<number, number[]>; round: Solid[]; rcell: Map<number, number[]>; more?: Set<string>;   tie: Float32Array; pair: Int32Array; tcell: Map<number, number[]> }
const NEAR = 330, MID = 1150, B = 8, HOUSE = 16;   const CAR = .88, HALF = 1.38, GAP = 1.2;   const FIRM: Record<string, number | [number, number, number]> = { signal: .08, sign: .04, lamp: .11, bollard: .07, bench: [.65, .25, 0], postbox: .25, bin: .27, bus_stop: .06, belisha: .06, hire_dock: [.8, .25, 0], bike_rack: [.3, .06, 0], cabinet: [.42, .2, 0], phonebox: .46, wheelie: .36, bigbin: [.25, .45, 0], estate_board: 0, crossing_button: .08, shelter: [1.45, .06, .6], guardrail: [.98, .04, 0] };
export class World {
  root = new Group(); slots = new Map<string, Slot>(); have: Set<string>; radius = { near: NEAR, mid: MID }; private workers: Worker[] = []; private load: number[] = []; private wait = new Map<number, (m: any) => void>(); private id = 0; stats: any = { ms: {}, built: 0 };
    moving = new Set<Solid>();   sea = .65;
  constructor(private ctx: Ctx, private features: Feature[], index: any, names: string[] | null) {
    this.root.updateMatrixWorld = force => { if (force) Group.prototype.updateMatrixWorld.call(this.root, true); };
    this.sea = (index.sea ?? .6) + .05; if (WORLD === 'world') for (const z of known()) index.tiles.push(...z.tiles);   this.have = new Set(index.tiles.map((t: number[]) => t.join('_')));
    for (let k = 0; k < (ctx.params.has('mobile') ? (navigator.hardwareConcurrency >= 4 && !ctx.params.has('streetStart') ? 2 : 1) : lean.on ? 2 : Math.min(6, Math.max(2, (navigator.hardwareConcurrency || 4) - 2))); k++) { const w = hire(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })); w.postMessage({ names, keep: lean.on ? 2 : 8  , things: ctx.params.has('built') }); w.onmessage = e => { this.load[k]--; const f = this.wait.get(e.data.id); this.wait.delete(e.data.id); f?.(e.data); }; this.workers.push(w); this.load.push(0); }
    ctx.on('ready', () => { if (this.few) return; this.few = Math.min(3, this.workers.length); for (const w of this.workers) w.postMessage({ keep: lean.on ? 2 : 3 }); });
  }
    private few = 0;
  private ask(m: any, k: number) { return new Promise<any>(ok => { m.id = ++this.id; this.wait.set(m.id, ok); this.load[k]++; this.workers[k].postMessage(m); }); }
  slot(x: number, z: number) { return this.slots.get(`${Math.floor(x / T)}_${Math.floor(z / T)}`); }

  private off(x: number, z: number, i: number, j: number) { return Math.hypot(Math.max(i * T - x, 0, x - (i + 1) * T), Math.max(j * T - z, 0, z - (j + 1) * T)); }
    private lane = new Set<string>();

  private detail = new Set<string>();

  along(line: readonly (readonly [number, number])[] = [], r = 210, detailRadius = 0) {
    this.detail.clear();
    this.lane.clear(); line.forEach(([x1, z1], k) => { const [x0, z0] = line[Math.max(0, k - 1)], n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 60) || 1; for (let q = 1; q <= n; q++) { const x = x0 + (x1 - x0) * q / n, z = z0 + (z1 - z0) * q / n; for (let i = Math.floor((x - r) / T); i <= Math.floor((x + r) / T); i++) for (let j = Math.floor((z - r) / T); j <= Math.floor((z + r) / T); j++) if (this.have.has(`${i}_${j}`) && this.off(x, z, i, j) < r) {
          const key = `${i}_${j}`;
          this.lane.add(key);
          if (detailRadius && this.off(x, z, i, j) < detailRadius) this.detail.add(key);
        } } });
  }

  // The landing stays loaded for skip. Spend the remaining close-range
  // geometry budget on the camera path, even while focus is at George Square.
  ahead(path: readonly { x: number; z: number }[]) {
    this.detail.clear();
    for (const p of path) {
      const a = Math.floor(p.x / T), b = Math.floor(p.z / T);
      for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) {
        const key = `${i}_${j}`;
        if (this.lane.has(key) && this.off(p.x, p.z, i, j) < 100) this.detail.add(key);
      }
    }
  }

  keepMap(keys: string[]) {
    this.detail.clear();
    this.lane.clear();
    for (const key of keys) if (this.have.has(key)) this.lane.add(key);
  }
  get detailedFlight() { return this.detail.size > 0; }
  get laid() { if (!this.open) return 0; let n = 0; for (const k of this.lane) { const l = this.slots.get(k)?.lod; if (l === 0 || l === 1 && lean.on && !this.detail.has(k)) n++; } return this.lane.size ? n / this.lane.size : 1; }

  update(x: number, z: number, high = 0) {
    const near = this.radius.near, mid = this.wide ? lean.on ? Math.min(480, this.radius.mid) : this.radius.mid : Math.max(near + 60, 330)  , r = Math.ceil(mid / T), ci = Math.floor(x / T), cj = Math.floor(z / T), todo: [number, Slot, number][] = [];
    const all = new Set(this.lane); for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) all.add(`${i}_${j}`);
    for (const k of all) {
      if (!this.have.has(k)) continue; const [i, j] = k.split('_').map(Number), lane = this.lane.has(k), d = Math.hypot(this.off(x, z, i, j), high * .8); if (d > mid && !lane) continue; let s = this.slots.get(k); if (!s) this.slots.set(k, s = { i, j, lod: -1, want: -1, busy: false, views: [] });
      const want = d < near || lane && (!lean.on || this.detail.has(k))   ? 0 : d > near + (lean.on ? 40 : 70) || s.lod < 0 ? 1 : s.lod; s.want = want; if (s.lod !== want && !s.busy) todo.push([d + (want ? 1e4 : 0), s, want]);
    }
    for (const [k, s] of this.slots) if (!this.lane.has(k) && Math.hypot(this.off(x, z, s.i, s.j), high * .8) > mid + 160 && !s.busy) { this.drop(s); this.slots.delete(k); }
    while (this.few && this.workers.length > this.few && !this.load.at(-1)) { this.workers.pop()!.terminate(); this.load.pop(); } const hands = this.few || this.workers.length;
    todo.sort((a, b) => a[0] - b[0]); for (const [, s, lod] of todo) { const k = Math.abs(s.i * 7 + s.j * 13) % hands; if (this.load[k] < 2) this.fetch(s, lod as 0 | 1, k); }
  }
  private queue: Job[] = [];
  private async fetch(s: Slot, lod: 0 | 1, k: number) {
    s.busy = true; const m = await this.ask({ i: s.i, j: s.j, lod, want: !s.data, url: ofWorld(`tiles/${s.i}_${s.j}.bin`) }, k); if (m.error) { console.error('tile', s.i, s.j, m.error); if ((s.tries = (s.tries ?? 0) + 1) > 3) { s.busy = false; s.lod = lod; } else setTimeout(() => { s.busy = false; }, 3000 * s.tries);   return; }
    for (const [n, t] of Object.entries<number>(m.ms)) { const q = this.stats.ms[n] ??= [0, 0, 0]; q[0]++; q[1] += t; q[2] = Math.max(q[2], t); }
    this.queue.push(() => this.place(s, lod, m));
  }
    wide = false;
    open = false;   whole = false;

  settle(budget = 4) {
    if (!this.open) return; const t = performance.now(); if (this.held.length) this.held = this.held.filter(h => { if (h.gone) { h.box.removeFromParent(); h.was(); return false; } if (h.s.group && (this.ctx as any).warm.holds(h.o)) return true; h.box.removeFromParent(); h.s.group?.add(h.o); h.was(); return false; }); if (this.ends.length) this.ends = this.ends.filter(([s, f]) => !this.whole || this.held.some(h => h.s === s) || this.queue.some(q => q.s === s) || f());
    do { const f = this.queue.shift(); if (!f) return; f(); } while (performance.now() - t < budget);
  }
    private held: { s: Slot; o: Object3D; box: Group; was: () => void;   gone?: boolean }[] = []; private ends: [Slot, () => void][] = [];
    private live: Feature[] = [];   late = new Set<string>();

  join(f: Feature) {
    this.late.delete(f.name); if (!f.tile) return; this.live.push(f); this.live.sort((a, b) => this.features.indexOf(a) - this.features.indexOf(b)); for (const s of this.slots.values()) if (s.tile) this.queue.push(Object.assign(() => { if (s.tile && !s.views.some(v => (v as any).of === f)) this.hang(s, s.tile, f); }, { s }));
    if (!this.late.size) this.queue.push(() => { for (const s of this.slots.values()) { s.tile = undefined; if (s.hung && !s.busy) s.hung.open = false; } });
  }

  private hang(s: Slot, t: Tile, f: Feature, was?: TileView) {
    const gone = () => { if (was?.object) for (const h of this.held) if (h.o === was.object) h.gone = true; was?.object?.removeFromParent(); was?.dispose?.(); }; try {
      const v = f.tile!(t, this.ctx), o = v?.object; if (v) { s.views.push(v); (v as any).of = f; }
      if (o) { o.userData.feature = f.name; s.group!.add(o); o.traverse(q => { q.static = true; }); o.updateMatrixWorld(true); const w = (this.ctx as any).warm; w.scan(o); if (w.holds(o)) { const box = new Group(); box.visible = false; s.group!.add(box); box.add(o); this.held.push({ s, o, box, was: gone }); return; } }
    } catch (e) { console.error(`feature ${f.name}, tile ${s.i}_${s.j}:`, e); } gone();
  }
  private place(s: Slot, lod: 0 | 1, m: any) {
    if (m.data) s.data = new TileData(s.i, s.j, m.data); if (lod === 0 && !s.near) s.near = this.obstacles(s.data!); const t: Tile = { i: s.i, j: s.j, lod, data: s.data!, built: m.built, open: true }, old = s.views; if (s.hung) s.hung.open = false; s.hung = t; s.views = []; if (!s.group) { s.group = new Group(); s.group.name = `${s.i}_${s.j}`; s.group.userData.room = new Box3(new Vector3(s.i * T - 70, -100, s.j * T - 70), new Vector3((s.i + 1) * T + 70, 400, (s.j + 1) * T + 70));   s.group.visible = this.whole; this.root.add(s.group); }
    if (this.late.size) { const built: any = {}; for (const n of this.late) built[n] = m.built[n]; s.tile = { ...t, built }; }
    this.queue.unshift(...this.live.map(f => Object.assign(() => this.hang(s, t, f, old.find(v => (v as any).of === f)), { s })), () => { this.ends.push([s, () => { s.busy = false; s.group!.visible = true; s.lod = lod; this.stats.built++; this.ctx.emit('tile', t); for (const k in t.built) delete t.built[k]; if (!s.tile) t.open = false; }]); });
  }
  private drop(s: Slot) { if (s.hung) s.hung.open = false; for (const v of s.views) v.dispose?.(); if (s.group) this.root.remove(s.group); this.ctx.emit('tile-gone', s); }
  get busy() { return this.queue.length + this.ends.length + this.load.reduce((a, b) => a + b, 0); }

  settled(x: number, z: number, r = 300) { if (!this.open) return false; for (let i = Math.floor((x - r) / T); i <= Math.floor((x + r) / T); i++) for (let j = Math.floor((z - r) / T); j <= Math.floor((z + r) / T); j++) if (this.have.has(`${i}_${j}`) && this.off(x, z, i, j) < r) { const s = this.slots.get(`${i}_${j}`); if (!s || s.lod < 0 || s.lod !== s.want) return false; } return true; }
  hills?: { a: Int16Array; w: number; h: number; s: number; x0: number; z0: number };

  height(x: number, z: number): number {
    const d = this.slot(x, z)?.data; if (d) return d.height(x, z); const q = this.hills; if (!q) return 0;
    const u = Math.min(Math.max((x - q.x0) / q.s, 0), q.w - 1.001), v = Math.min(Math.max((z - q.z0) / q.s, 0), q.h - 1.001), c = u | 0, r = v | 0, f = u - c, g = v - r, k = r * q.w + c, a = q.a; return ((a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + q.w] * (1 - f) + a[k + q.w + 1] * f) * g) / 10;
  }
  surface(x: number, z: number): number { return this.slot(x, z)?.data?.surface(x, z) ?? WATER; }
    floors: ((x: number, z: number, y: number) => number | null)[] = [];
    unders: ((x: number, z: number, y: number) => number | null)[] = [];
    under(x: number, z: number, y: number): number | null { for (const f of this.unders) { const v = f(x, z, y); if (v !== null) return v; } return null; }
    squares: ((x: number, z: number) => number | null)[] = [];
  square(x: number, z: number): number | null { for (const f of this.squares) { const h = f(x, z); if (h !== null) return h; } return null; }

  ground(x: number, z: number, y = 1e3): { y: number; cls: number; deck: boolean } { if (this.unders.length) { const u = this.under(x, z, y); if (u !== null) return { y: u, cls: 0, deck: true }; } const t = this.slot(x, z)?.data, land = this.height(x, z), c = !t ? this.have.has(`${Math.floor(x / T)}_${Math.floor(z / T)}`) ? 0 : WATER : land < this.sea && t.surface(x, z) ? WATER : t.surface(x, z), h = land + lift(c) - (t && c !== 0 ? t.drop(x, z) : 0), q = this.ctx.graph.deck(x, z, y); let d: { y: number } | null = q; for (const f of this.floors) { const v = f(x, z, y); if (v !== null && v > (d?.y ?? -1e9)) d = { y: v }; } return d && (d.y > h - .3 || c === WATER) ? { y: d === q && q!.past && c !== WATER ? Math.max(d.y, h) : d.y, cls: 0, deck: true } : { y: h, cls: c, deck: false }; }
  private obstacles(t: TileData): Near {
    const seg: number[] = [], fat: number[] = [], who: number[] = [], box: number[] = [], run: number[] = [], cells = new Map<number, number[]>(), round: Solid[] = [], rcell = new Map<number, number[]>(), hcell = new Map<number, number[]>(), tie: number[] = [], pair: number[] = [], own: number[] = [], tcell = new Map<number, number[]>(), ends: number[] = [], ecell = new Map<number, number[]>(), a = t.a, put = (m: Map<number, number[]>, x: number, z: number, v: number) => { const k = (Math.floor(x / B) + 4096) * 8192 + Math.floor(z / B) + 4096, l = m.get(k); if (l) { if (l[l.length - 1] !== v) l.push(v); } else m.set(k, [v]); };
    const line = (x0: number, z0: number, x1: number, z1: number, f: number, w: number) => { const id = fat.length, l = Math.hypot(x1 - x0, z1 - z0), m = Math.ceil(l / 4) + 1; seg.push(x0, z0, x1, z1); fat.push(f); who.push(w); for (let s = 0; s <= m; s++) put(cells, x0 + (x1 - x0) * s / m, z0 + (z1 - z0) * s / m, id); };
    if (a.b_h) { let p = 0, r = 0, gone = false; for (let b = 0; b < a.b_h.length; b++) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; const from = fat.length; for (let q = 0; q < a.b_rings[b]; q++) { const n = a.b_ring[r++]; if (!q) { let x = 0, z = 0; for (let k = 0; k < n; k++) { const u = a.b_pts[(p + k) * 2], v = a.b_pts[(p + k) * 2 + 1]; x += u; z += v; if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < z0) z0 = v; if (v > z1) z1 = v; } x = t.x0 + x / n / 50; z = t.z0 + z / n / 50; gone = taken(x, z) && !blocks(x, z); } if (!gone && a.b_min[b] < 125 && a.b_kind[b] !== 10) for (let k = 0; k < n; k++) { const u = (p + k) * 2, v = (p + (k + 1) % n) * 2; line(t.x0 + a.b_pts[u] / 50, t.z0 + a.b_pts[u + 1] / 50, t.x0 + a.b_pts[v] / 50, t.z0 + a.b_pts[v + 1] / 50, 0, -1); } p += n; } if (fat.length > from) { const X0 = t.x0 + x0 / 50, Z0 = t.z0 + z0 / 50, X1 = t.x0 + x1 / 50, Z1 = t.z0 + z1 / 50; for (let i = Math.floor(X0 / HOUSE); i <= Math.floor(X1 / HOUSE); i++) for (let j = Math.floor(Z0 / HOUSE); j <= Math.floor(Z1 / HOUSE); j++) { const k = (i + 4096) * 8192 + j + 4096, l = hcell.get(k); l ? l.push(run.length >> 1) : hcell.set(k, [run.length >> 1]); } box.push(X0, Z0, X1, Z1); run.push(from, fat.length); } } }
    const add = (x: number, z: number, r: number, kind: string, ref: any) => { put(rcell, x, z, round.length); round.push({ x, z, r, kind, ref }); };
    if (a.t_kind) for (let k = 0; k < a.t_kind.length; k++) add(t.x0 + a.t_pos[k * 2] / 50, t.z0 + a.t_pos[k * 2 + 1] / 50, .12 + a.t_size[k] * .011, 'tree', k);
    if (a.p_kind) for (let k = 0; k < a.p_kind.length; k++) { const name = this.ctx.index.props[a.p_kind[k]], f = FIRM[name] ?? .2, x = t.x0 + a.p_pos[k * 2] / 50, z = t.z0 + a.p_pos[k * 2 + 1] / 50; if (typeof f === 'number') { if (f) add(x, z, f, name, k); continue; } const y = a.p_yaw[k] / 65536 * Math.PI * 2, s = Math.sin(y), c = Math.cos(y), [l, d, back] = f, u = x - s * back, v = z - c * back; line(u - c * l, v + s * l, u + c * l, v - s * l, d, -1); }

    if (a.c_seed) for (let k = 0; k < a.c_seed.length; k++) { const y = a.c_yaw[k] / 65536 * Math.PI * 2, x = t.x0 + a.c_pos[k * 2] / 50, z = t.z0 + a.c_pos[k * 2 + 1] / 50, u = Math.sin(y) * HALF, v = Math.cos(y) * HALF; line(x - u, z - v, x + u, z + v, CAR, k); own.push(fat.length - 1); ends.push(x - u, z - v, x + u, z + v); }
    for (let k = 0; k < ends.length; k += 2) put(ecell, ends[k], ends[k + 1], k); const far = 2 * CAR + GAP; for (let k = 0; k < ends.length; k += 2) { const x = ends[k], z = ends[k + 1]; for (let i = Math.floor((x - far) / B); i <= Math.floor((x + far) / B); i++) for (let j = Math.floor((z - far) / B); j <= Math.floor((z + far) / B); j++) for (const q of ecell.get((i + 4096) * 8192 + j + 4096) ?? []) { if (q <= k || q >> 2 === k >> 2) continue; const u = ends[q], v = ends[q + 1]; if (Math.hypot(u - x, v - z) > far) continue; const id = tie.length / 4; tie.push(x, z, u, v); pair.push(own[k >> 2], own[q >> 2]); put(tcell, x, z, id); put(tcell, (x + u) / 2, (z + v) / 2, id); put(tcell, u, v, id); } }
    return { tie: new Float32Array(tie), pair: new Int32Array(pair), tcell, cells, seg: new Float32Array(seg), fat: new Float32Array(fat), who: new Int32Array(who), box: new Float32Array(box), run: new Int32Array(run), round, rcell, hcell };
  }

  solid(t: { i: number; j: number }, name: string, list: Float32Array | null | undefined) {
    const n = this.slots.get(`${t.i}_${t.j}`)?.near; if (!n || !list?.length || (n.more ??= new Set()).has(name)) return; n.more.add(name); const was = n.fat.length, m = list.length / 5 * 3, seg = new Float32Array((was + m) * 4), fat = new Float32Array(was + m), who = new Int32Array(was + m).fill(-1); seg.set(n.seg); fat.set(n.fat); who.set(n.who); let id = was;
    const line = (x0: number, z0: number, x1: number, z1: number) => { seg.set([x0, z0, x1, z1], id * 4); const s = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 2) + 1; for (let q = 0; q <= s; q++) { const k = (Math.floor((x0 + (x1 - x0) * q / s) / B) + 4096) * 8192 + Math.floor((z0 + (z1 - z0) * q / s) / B) + 4096, l = n.cells.get(k); if (!l) n.cells.set(k, [id]); else if (l[l.length - 1] !== id) l.push(id); } id++; };
    for (let k = 0; k < list.length; k += 5) { const ax = t.i * T + list[k], az = t.j * T + list[k + 1], bx = t.i * T + list[k + 2], bz = t.j * T + list[k + 3], l = Math.hypot(bx - ax, bz - az) || 1, ox = -(bz - az) / l * list[k + 4], oz = (bx - ax) / l * list[k + 4]; line(ax, az, ax + ox, az + oz); line(ax + ox, az + oz, bx + ox, bz + oz); line(bx + ox, bz + oz, bx, bz); }
    n.seg = seg; n.fat = fat; n.who = who;
  }

  collide(x: number, z: number, r: number, y?: number, wheels = false): { x: number; z: number; nx: number; nz: number; hit: Solid | null } {
    let nx = 0, nz = 0, hit: Solid | null = null; const high = y !== undefined && (y > this.height(x, z) + 2.2 && this.ground(x, z, y).deck || this.unders.length > 0 && y < this.height(x, z) - 2.2 && this.under(x, z, y) !== null);
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      if (!high) for (let i = Math.floor((x - r - 1) / B); i <= Math.floor((x + r + 1) / B); i++) for (let j = Math.floor((z - r - 1) / B); j <= Math.floor((z + r + 1) / B); j++) {
        const key = (i + 4096) * 8192 + j + 4096;
        for (const s of this.nearSlots(i, j)) {
          const l = s.cells.get(key); if (l) for (const k of l) { const g = s.seg, w = s.fat[k], R = r + w, ax = g[k * 4], az = g[k * 4 + 1], dx = g[k * 4 + 2] - ax, dz = g[k * 4 + 3] - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1); let ox = x - ax - dx * t, oz = z - az - dz * t, d = Math.hypot(ox, oz); if (d < 1e-4) {   d = 1e-4; const l = Math.hypot(dx, dz) || 1; ox = -dz / l * d; oz = dx / l * d; } if (d < R) { x += ox / d * (R - d); z += oz / d * (R - d); nx += ox / d; nz += oz / d; moved = true; hit ??= { x: ax + dx * t, z: az + dz * t, r: w, kind: s.who[k] < 0 ? 'wall' : 'car', ref: s.who[k] < 0 ? undefined : s.who[k] }; } }
          const e = wheels && s.tcell.get(key); if (e) for (const k of e) { if (s.fat[s.pair[k * 2]] < .8 || s.fat[s.pair[k * 2 + 1]] < .8) continue; const g = s.tie, R = r + CAR, ax = g[k * 4], az = g[k * 4 + 1], dx = g[k * 4 + 2] - ax, dz = g[k * 4 + 3] - az, t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0), 1); let ox = x - ax - dx * t, oz = z - az - dz * t, d = Math.hypot(ox, oz); if (d < 1e-4) {   d = 1e-4; const l = Math.hypot(dx, dz) || 1; ox = -dz / l * d; oz = dx / l * d; } if (d < R) { x += ox / d * (R - d); z += oz / d * (R - d); nx += ox / d; nz += oz / d; moved = true; hit ??= { x: ax + dx * t, z: az + dz * t, r: CAR, kind: 'car' }; } }
          const c = s.rcell.get(key); if (c) for (const k of c) { const o = s.round[k], ox = x - o.x, oz = z - o.z, d = Math.hypot(ox, oz), R = r + o.r; if (d < R && d > 1e-6) { x += ox / d * (R - d); z += oz / d * (R - d); nx += ox / d; nz += oz / d; moved = true; hit ??= o; } }
        }
      }
      for (const o of this.moving) { if (o.y !== undefined && y !== undefined && Math.abs(o.y - y) > 3) continue; const ox = x - o.x, oz = z - o.z, R = r + o.r; if (Math.abs(ox) > R || Math.abs(oz) > R) continue; const d = Math.hypot(ox, oz); if (d < R && d > 1e-6) { x += ox / d * (R - d); z += oz / d * (R - d); nx += ox / d; nz += oz / d; moved = true; hit = o; } }
      if (!moved) break;
    }
    const l = Math.hypot(nx, nz) || 1; return { x, z, nx: nx / l, nz: nz / l, hit };
  }
  private hood: { i: number; j: number; of: number; list: Near[] } = { i: 1e9, j: 0, of: 0, list: [] };

  private nearSlots(i: number, j: number): Near[] { const a = Math.floor(i * B / T), b = Math.floor(j * B / T), h = this.hood, of = this.stats.built * 4096 + this.slots.size; if (h.i !== a || h.j !== b || h.of !== of) { h.i = a; h.j = b; h.of = of; h.list = []; for (const [u, v] of ROUND) { const n = this.slots.get(`${a + u}_${b + v}`)?.near; if (n) h.list.push(n); } } return h.list; }

  inside(x: number, z: number): boolean { const q = (Math.floor(x / HOUSE) + 4096) * 8192 + Math.floor(z / HOUSE) + 4096; for (const n of this.nearSlots(Math.floor(x / B), Math.floor(z / B))) { const l = n.hcell.get(q); if (!l) continue; const b = n.box, g = n.seg; for (const h of l) { const k = h * 4; if (x < b[k] || z < b[k + 1] || x > b[k + 2] || z > b[k + 3]) continue; let odd = false; for (let q = n.run[k >> 1], e = n.run[(k >> 1) + 1]; q < e; q++) { const z0 = g[q * 4 + 1], z1 = g[q * 4 + 3]; if (z0 > z !== z1 > z && x < g[q * 4] + (g[q * 4 + 2] - g[q * 4]) * (z - z0) / (z1 - z0)) odd = !odd; } if (odd) return true; } } return false; }

  within(x: number, z: number, y: number): boolean { return this.inside(x, z) && !this.ground(x, z, y).deck; }

  free(x: number, z: number, y?: number, r = .45, wheels = false): boolean { const g = this.ground(x, z, y ?? this.height(x, z) + .3); return (g.cls !== WATER || g.deck) && !this.collide(x, z, r, g.y, wheels).hit && (g.deck && g.y > this.height(x, z) + 2.2 || !this.inside(x, z)); }
}
const ROUND = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
