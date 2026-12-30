import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import type { Edge } from '../../core/graph'; import { uniform } from '../../core/uniform'; import { at, type Way } from './way';
const { attribute, vec3, vec4, float, smoothstep, fract, abs, max, uv, step, mix } = TSL as any;
  const STEP = 1.5, BACK = 12, AHEAD = 232, HALF = .34, ROWS = Math.round((BACK + AHEAD) / STEP) + 1,   LANE = 6;
interface Row { x: number; z: number; nx: number; nz: number; ya: number; yb: number }
export class Line {
  band: THREE.Mesh; pillar: THREE.Mesh; private rows = new Map<number, Row>(); private pts = new Map<number, { x: number; z: number }>(); private lanes = new Map<number, { off: number; level: number | null } | null>(); private pos = new Float32Array(ROWS * 6); private along = new Float32Array(ROWS * 4); private first = -1; private to = uniform(0); private flow = uniform(0); private show = uniform(1); private stale = false; private t = 0; private level = 0;
  constructor(private ctx: Ctx, private w: Way, calm: boolean) {
    const g = new THREE.BufferGeometry(), idx: number[] = [], put = (n: string, a: Float32Array, k: number) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.StreamDrawUsage); g.setAttribute(n, b); }; for (let k = 0; k < ROWS - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } put('position', this.pos, 3); put('way', this.along, 2); g.setIndex(idx);
    const u = ctx.u as any, sun = u.sunColor ?? uniform(new THREE.Vector3(3, 2.8, 2.5)), sky = u.skyColor ?? uniform(new THREE.Vector3(.4, .5, .6)), night = u.night ?? uniform(0), lit = sky.mul(.62).add(sun.mul(max(u.sunDir.y, .12)).mul(.2)).add(vec3(.2).mul(night));
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 }) as any; m.name = 'way ahead'; const way = attribute('way', 'vec2'), d = way.x, s = abs(way.y);
    const end = smoothstep(this.to.sub(BACK - 1), this.to.sub(BACK - 7), d).mul(mix(float(.3), float(1), smoothstep(this.to.add(1), this.to.add(9), d))).mul(smoothstep(this.to.add(AHEAD - 2), this.to.add(AHEAD - 80), d)), f = fract(d.add(s.mul(.62)).sub(this.flow).div(6)), arrow = smoothstep(.015, .05, f).mul(smoothstep(.235, .2, f)).mul(smoothstep(.86, .74, s)), side = smoothstep(1, .9, s);
    m.colorNode = mix(vec3(.86, .22, .02), vec3(1, .94, .8), arrow).mul(lit); m.opacityNode = end.mul(side).mul(mix(float(.66), float(.95), arrow)).mul(this.show); this.band = new THREE.Mesh(g, m); this.band.name = 'way ahead'; this.band.frustumCulled = false; this.band.renderOrder = 2;
    const c = new THREE.CylinderGeometry(1.15, 1.15, 26, 28, 1, true); c.translate(0, 13, 0); const p = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }) as any; p.name = 'end of the way'; const h = uv().y; p.colorNode = vec3(1, .42, .08).mul(lit).mul(1.25); p.opacityNode = float(1).sub(h).pow(1.7).mul(.62).add(step(h, .008).mul(.3)); this.pillar = new THREE.Mesh(c, p); this.pillar.name = 'end of the way'; this.pillar.renderOrder = 3; this.pillar.visible = false; this.calm = calm;
    ctx.on('tile', () => { this.stale = true; }); ctx.scene.add(this.band, this.pillar);
  }
  private calm: boolean;
  private lane(k: number) {
    let l = this.lanes.get(k); if (l !== undefined) return l; const p = at(this.w, Math.min(this.w.len, k * LANE)), G = this.ctx.graph; let e: Edge | null = null, far = 7, s = 0, way: 1 | -1 = 1; for (const q of G.around(p.x, p.z)) { const o = G.edges[q]; if (o.tunnel) continue; const n = G.on(o, p.x, p.z), c = n.dx * p.dx + n.dz * p.dz; if (n.dist < far && Math.abs(c) > .86) { far = n.dist; e = o; s = n.s; way = c > 0 ? 1 : -1; } }
    if (!e) l = null; else { const q = e.ride ? G.lane(e, s, way) : { x: p.x, z: p.z }; l = { off: Math.max(-11, Math.min(12, (q.x - p.x) * -p.dz + (q.z - p.z) * p.dx)), level: e.bridge ? G.level(e, s) : null }; } this.lanes.set(k, l); return l;
  }
  private raw(k: number) {
    let p = this.pts.get(k); if (p) return p; const d = Math.min(this.w.len, Math.max(0, k * STEP)), c = at(this.w, d), a = at(this.w, Math.max(0, d - 2)), b = at(this.w, Math.min(this.w.len, d + 2)); let dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < .5) { dx = c.dx; dz = c.dz; l = 1; } dx /= l; dz /= l;
    let sum = 0, n = 0; const q = d / LANE; for (let j = Math.floor(q) - 4; j <= Math.floor(q) + 5; j++) { if (j < 0 || j * LANE > this.w.len + LANE) continue; const o = this.lane(j), f = Math.max(0, 1 - Math.abs(j - q) / 5); if (o) { sum += o.off * f; n += f; } } const off = n ? sum / n : 0; this.pts.set(k, p = { x: c.x - dz * off, z: c.z + dx * off }); return p;
  }
  private mid(k: number) { let x = 0, z = 0, n = 0; for (let j = -4; j <= 4; j++) { const f = 5 - Math.abs(j), p = this.raw(k + j); x += p.x * f; z += p.z * f; n += f; } return { x: x / n, z: z / n }; }
  private row(k: number, y: number): Row {
    let r = this.rows.get(k); if (r) return r; const W = this.ctx.world, c = this.mid(k), a = this.mid(k - 1), b = this.mid(k + 1); let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz); if (l < .02) { const q = at(this.w, k * STEP); dx = q.dx; dz = q.dz; } else { dx /= l; dz /= l; }
    const o = this.lane(Math.round(k * STEP / LANE)), hint = (o?.level ?? y) + .6, on = (s: number) => { const X = c.x - dz * HALF * s, Z = c.z + dx * HALF * s, h = W.ground(X, Z, hint).y; return (h < hint - 2 ? Math.max(h, W.ground(X, Z, hint + 2).y) : h) + .02; }; let ya = on(-1), yb = on(1); if (Math.abs(ya - yb) > 1) ya = yb = Math.abs(ya - hint) < Math.abs(yb - hint) ? ya : yb; if (ya < y - 3) for (let j = 1; j < 4; j++) if ([k + j, k - j].some(q => { const m = this.mid(q); return W.ground(m.x, m.z, y + 2.6).y > y - 3; })) { ya = yb = y; break; } this.rows.set(k, r = { x: c.x, z: c.z, nx: -dz * HALF, nz: dx * HALF, ya, yb }); return r;
  }
    under(d: number) { const r = this.rows.get(Math.round(d / STEP)); return r && (r.ya + r.yb) / 2; }
  spot(d: number) { return this.mid(Math.round(Math.min(this.w.len, Math.max(0, d)) / STEP)); }
  frame(dt: number, d: number, seen: boolean) {
    this.level += ((seen ? 1 : 0) - this.level) * Math.min(1, dt * 4); this.show.value = this.level; this.band.visible = this.level > .01; if (!this.calm) this.flow.value = (this.flow.value + dt * 2.2) % 6; this.to.value += (d - this.to.value) * (Math.abs(d - this.to.value) > 30 ? 1 : Math.min(1, dt * 6)); this.t -= dt;
    if (this.stale && this.t < 0) { this.stale = false; this.t = .5; this.rows.clear(); this.first = -1; } if (this.band.visible) this.lay(Math.max(0, Math.floor((d - BACK) / STEP / 4) * 4), Math.round(d / STEP)); const e = this.ctx.camera.position, w = this.w, x = w.x[w.n - 1], z = w.z[w.n - 1], far = Math.hypot(e.x - x, e.z - z); this.pillar.visible = seen && far < 900; if (this.pillar.visible) { const r = this.row(Math.floor(w.len / STEP), this.ctx.world.height(x, z)); this.pillar.position.set(r.x, Math.min(r.ya, r.yb) - .05, r.z); }
  }
  private lay(first: number, here: number) {
    if (first === this.first) return; this.first = first; const last = Math.floor(this.w.len / STEP), r = this.ctx.ride, k0 = Math.min(last, Math.max(first, here)), c = this.mid(k0), mean = (r: Row) => (r.ya + r.yb) / 2, near = Math.hypot(c.x - r.x, c.z - r.z) < 25; if (!this.rows.has(k0)) this.rows.clear();
    let y = mean(this.row(k0, near ? r.y : this.ctx.world.height(c.x, c.z))); const y0 = y; for (let k = k0 - 1; k >= first; k--) y = mean(this.row(k, y)); y = y0; for (let k = k0 + 1; k <= Math.min(last, first + ROWS - 1); k++) y = mean(this.row(k, y)); const o = this.rows.get(first)!, ox = Math.round(o.x), oz = Math.round(o.z), p = this.pos, a = this.along; for (const k of this.rows.keys()) if (k < first - 8 || k > first + ROWS + 8 && k !== last) this.rows.delete(k); if (this.pts.size > 4000) this.pts.clear();
    for (let i = 0; i < ROWS; i++) { const k = Math.min(last, first + i), r = this.rows.get(k)!, q = i * 6, w = i * 4; p[q] = r.x - r.nx - ox; p[q + 1] = r.ya; p[q + 2] = r.z - r.nz - oz; p[q + 3] = r.x + r.nx - ox; p[q + 4] = r.yb; p[q + 5] = r.z + r.nz - oz; a[w] = a[w + 2] = k * STEP; a[w + 1] = -1; a[w + 3] = 1; }
    this.band.position.set(ox, 0, oz); const g = this.band.geometry.attributes; g.position.needsUpdate = g.way.needsUpdate = true;
  }
  dispose() { for (const m of [this.band, this.pillar]) { m.removeFromParent(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
