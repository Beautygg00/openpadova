import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx, Feature } from '../../core/types';
import { modulo, type Forma } from './carrozza';
/** SIR1: the guide rail of Padua's rubber-tyred tram and the blue Translohrs that follow it. Data: world/tram.json (strumenti/citta.py, from OpenStreetMap). */
type P = [number, number]; interface Via { p: P[]; s: number[]; len: number; stops: number[]; v: Float32Array }
const { attribute, uniform, float, vec3, mix } = TSL as any;
const Y = 12, STEP = 2, L = [9.3, 6.2, 9.3], GAP = .45, LUNGO = L[0] + L[1] + L[2] + 2 * GAP, VMAX = 8.5, ACC = .9, SOSTA = 16;
let vie: Via[] = [], rails: { m: THREE.Mesh; x: number; z: number; r: number }[] = [], root: THREE.Group, turno = 0; const notte = uniform(0);
interface Tram { via: Via; s: number; v: number; ferma: number; ultima: number; attesa: number; cars: THREE.Group[]; discs: { x: number; z: number; r: number; kind: string }[]; vivo: boolean }
const trams: Tram[] = [];

/** Joins the ways end to start: one line for each direction. */
function catene(vv: P[][]): P[][] {
  const out: P[][] = [], rest = vv.map(v => v.slice()); while (rest.length) { let c = rest.shift()!, on = true; while (on) { on = false; for (let k = 0; k < rest.length; k++) { const q = rest[k], a = q[0], b = q[q.length - 1], e = c[c.length - 1], f = c[0]; if (Math.hypot(a[0] - e[0], a[1] - e[1]) < .6) c = c.concat(q.slice(1)); else if (Math.hypot(b[0] - f[0], b[1] - f[1]) < .6) c = q.concat(c.slice(1)); else if (Math.hypot(b[0] - e[0], b[1] - e[1]) < .6) c = c.concat(q.slice().reverse().slice(1)); else if (Math.hypot(a[0] - f[0], a[1] - f[1]) < .6) c = q.slice().reverse().concat(c.slice(1)); else continue; rest.splice(k, 1); on = true; break; } } out.push(c); } return out;
}
/** The surveyed ways do not all run with the traffic: each line must have the other on its left. */
function destra(v: Via[], fermate: [string, number, number][]) {
  for (let k = 0; k < 2; k++) { let l = 0; for (let t = 40; t < v[k].len - 40; t += 25) { const [x, z] = punto(v[k], t), y = verso(v[k], t); let b = 12, q = 0; for (let u = 0; u < v[1 - k].len; u += 2) { const [a, c] = punto(v[1 - k], u), d = Math.hypot(a - x, c - z); if (d < b) { b = d; q = (a - x) * Math.cos(y) - (c - z) * Math.sin(y); } } l += Math.sign(q); } if (l < 0) v[k] = via(v[k].p.slice().reverse(), fermate); }
}
/** Rounds the corners of the surveyed line and samples it every half metre. */
function via(p: P[], fermate: [string, number, number][]): Via {
  for (let k = 0; k < 3; k++) { const q: P[] = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = p[i], [c, d] = p[i + 1]; if (Math.hypot(c - a, d - b) < 1.2) { q.push([(a + c) / 2, (b + d) / 2]); continue; } q.push([a * .75 + c * .25, b * .75 + d * .25], [a * .25 + c * .75, b * .25 + d * .75]); } q.push(p[p.length - 1]); p = q; }
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const o: Via = { p, s, len: s[s.length - 1], stops: [], v: new Float32Array(0) };
  for (const [, x, z] of fermate) { let b = 9, at = 0; for (let t = 0; t < o.len; t += 1) { const [a, c] = punto(o, t), d = Math.hypot(a - x, c - z); if (d < b) { b = d; at = t; } } if (b < 2.2) o.stops.push(at + LUNGO / 2); } o.stops.sort((a, b) => a - b);
  o.v = new Float32Array(Math.ceil(o.len / STEP) + 1).map((_, k) => { const t = k * STEP, a = verso(o, t - 5), b = verso(o, t + 5), d = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) / 10; return Math.min(VMAX, Math.sqrt(.75 / Math.max(d, 1e-3))); }); for (let k = o.v.length - 2; k >= 0; k--) o.v[k] = Math.min(o.v[k], Math.sqrt(o.v[k + 1] ** 2 + 2 * ACC * STEP)); return o;
}
function punto(o: Via, t: number): P { t = Math.max(0, Math.min(o.len, t)); let a = 0, b = o.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (o.s[m] <= t) a = m; else b = m; } const u = (t - o.s[a]) / (o.s[b] - o.s[a] || 1), p = o.p[a], q = o.p[b]; return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }
function verso(o: Via, t: number) { const a = punto(o, t - .5), b = punto(o, t + .5); return Math.atan2(b[0] - a[0], b[1] - a[1]); }

/** The rail: a steel head between two dark flange slots, as the V-shaped guide wheels need them. [offset, height, colour] from left to right. */
function rotaia(ctx: Ctx) {
  const STR: [number, number, number, number][] = [[-.105, .006, .3, 0], [-.066, .006, .3, 0], [-.064, .003, .02, 1], [-.034, .003, .02, 1], [-.032, .013, .46, 0], [.032, .013, .46, 0], [.034, .003, .02, 1], [.064, .003, .02, 1], [.066, .006, .3, 0], [.105, .006, .3, 0]];
  const mat = new THREE.MeshStandardNodeMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), t = attribute('tinta', 'vec2'); mat.name = 'tram rail'; mat.colorNode = vec3(t.x, t.x.mul(.97), t.x.mul(.92)); mat.metalnessNode = t.x.greaterThan(.1).select(float(.85), float(0)); mat.roughnessNode = t.x.greaterThan(.4).select(float(.28), float(.6));
  for (const o of vie) for (let a = 0; a < o.len; a += 64) {
    const b = Math.min(o.len, a + 64), n = Math.ceil((b - a) / .8), [cx, cz] = punto(o, (a + b) / 2), pos: number[] = [], nor: number[] = [], tin: number[] = [], idx: number[] = [], W = STR.length;
    for (let k = 0; k <= n; k++) { const s = a + (b - a) * k / n, [x, z] = punto(o, s), y = verso(o, s), rx = -Math.cos(y), rz = Math.sin(y); for (const [d, h, c] of STR) { pos.push(x + rx * d - cx, h, z + rz * d - cz); nor.push(0, 1, 0); tin.push(c, 0); } if (k < n) for (let i = 0; i + 1 < W; i++) { const p = k * W + i; idx.push(p, p + 1, p + W, p + 1, p + W + 1, p + W); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tinta', new THREE.Float32BufferAttribute(tin, 2)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.position.set(cx, Y, cz); m.receiveShadow = true; m.updateMatrix(); m.matrixAutoUpdate = false; m.name = 'tram rail'; root.add(m); rails.push({ m, x: cx, z: cz, r: g.boundingSphere!.radius });
  }
}
function geo(f: Forma) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(f.N, 3)); g.setAttribute('tinta', new THREE.Float32BufferAttribute(f.C, 3)); g.setAttribute('cosa', new THREE.Float32BufferAttribute(f.M, 2)); g.setIndex(f.I); g.computeBoundingSphere(); return g; }
function cartello(testo: string) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const g = c.getContext('2d')!; g.fillStyle = '#070707'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#ffae2a'; g.font = '700 40px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(testo, 256, 34, 490); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .8, roughness: .5 }); return m;
}
/** Puts the three bodies on the line, the middle of each on the chord between its ends. */
function posa(t: Tram) {
  let s = t.s; for (let k = 0; k < 3; k++) { const f = punto(t.via, s), b = punto(t.via, s - L[k]), g = t.cars[k]; g.position.set((f[0] + b[0]) / 2, Y, (f[1] + b[1]) / 2); g.rotation.y = Math.atan2(f[0] - b[0], f[1] - b[1]); g.updateMatrixWorld(true); s -= L[k] + GAP; }
  for (let k = 0; k < t.discs.length; k++) { const p = punto(t.via, t.s - 1 - k * (LUNGO - 2) / (t.discs.length - 1)); t.discs[k].x = p[0]; t.discs[k].z = p[1]; }
}
/** Something on the rail in front: the rider, a car, somebody walking. */
function davanti(t: Tram, ctx: Ctx, far: number) {
  const own = new Set<any>(t.discs), a = punto(t.via, t.s), R = ctx.ride as any; let d = 1e9; const guarda = (x: number, z: number, r: number) => { if (Math.hypot(x - a[0], z - a[1]) > far + 3) return; for (let s = .5; s < far; s += 1.2) { const p = punto(t.via, t.s + s); if (Math.hypot(p[0] - x, p[1] - z) < 1.25 + r) { d = Math.min(d, s); return; } } };
  guarda(R.x, R.z, .4); const io = d; if (t.attesa < 9) for (const o of ctx.world.moving as Set<any>) if (!own.has(o)) guarda(o.x, o.z, o.r); return Math.min(d, io);
}
export const feature: Feature = {
  name: 'tram',
  async init(ctx: Ctx) {
    root = new THREE.Group(); root.name = 'tram'; const j = await fetch(new URL('world/tram.json', document.baseURI)).then(r => r.ok ? r.json() : null).catch(() => null); if (!j) return;
    vie = catene(j.vie).filter(p => p.length > 60).map(p => via(p, j.fermate)); if (vie.length === 2) destra(vie, j.fermate); rotaia(ctx); await ctx.rest();
    const mat = new THREE.MeshStandardNodeMaterial({}), t = attribute('tinta', 'vec3'), q = attribute('cosa', 'vec2'); mat.name = 'tram'; mat.colorNode = t; mat.roughnessNode = q.x; mat.metalnessNode = float(.05); mat.emissiveNode = mix(vec3(0), t.greaterThan(.3).select(t, vec3(1, .82, .55).mul(.4)), q.y).mul(mix(float(.35), float(2.2), notte)).mul(q.y.greaterThan(.6).select(float(1), notte));
    const forme = [geo(modulo(L[0], 1)), geo(modulo(L[1], 0)), geo(modulo(L[2], -1))], lamina = new THREE.PlaneGeometry(1.5, .19);
    for (const o of vie) { const nord = o.p[0][1] > o.p[o.p.length - 1][1], tavola = cartello(nord ? 'SIR1  PONTEVIGODARZERE' : 'SIR1  CAPOLINEA SUD'); for (const u of [.3, .8]) { const cars = forme.map((g, k) => { const m = new THREE.Mesh(g, mat), h = new THREE.Group(); m.castShadow = m.receiveShadow = true; h.add(m); if (!k) { const c = new THREE.Mesh(lamina, tavola); c.position.set(0, 2.43, L[0] / 2 - .42); c.rotation.x = -.42; h.add(c); } root.add(h); return h; }); trams.push({ via: o, s: o.len * u, v: 0, ferma: 0, ultima: -1, attesa: 0, cars, discs: Array.from({ length: 13 }, () => ({ x: 0, z: 0, r: 1.12, kind: 'tram' })), vivo: false }); } }
    for (const t of trams) posa(t); ctx.scene.add(root); Object.assign(feature, { trams, vie });
  },
  frame(dt, ctx) {
    if (!vie.length) return; notte.value = ctx.night ?? 0; const e = ctx.camera.position; if (ctx.paused) dt = 0; dt = Math.min(dt, .1);
    if (!(turno++ % 10)) for (const r of rails) r.m.visible = Math.hypot(e.x - r.x, e.z - r.z) - r.r < 160;
    for (const t of trams) {
      const o = t.via, near = Math.hypot(t.cars[1].position.x - e.x, t.cars[1].position.z - e.z), vivo = near < 160; if (vivo !== t.vivo) { t.vivo = vivo; for (const d of t.discs) vivo ? ctx.world.moving.add(d as any) : ctx.world.moving.delete(d as any); }
      for (const c of t.cars) c.visible = near < 700; if (!dt) continue; if (t.ferma > 0) { t.ferma -= dt; continue; }
      let v = o.v[Math.min(o.v.length - 1, Math.floor(t.s / STEP))]; const next = o.stops.find(s => s > t.s - .4 && s !== t.ultima); if (next !== undefined) { const d = next - t.s; if (d < .35) { t.v = 0; t.ferma = SOSTA; t.ultima = next; continue; } v = Math.min(v, Math.max(.35, Math.sqrt(2 * ACC * d))); }
      if (vivo) { const d = davanti(t, ctx, 5 + t.v * t.v / 2.4); if (d < 1e8) v = Math.min(v, Math.sqrt(Math.max(0, d - 2.5) * 2.4)); } for (const u of trams) if (u !== t && u.via === o && u.s > t.s && u.s - LUNGO - t.s < 30) v = 0;
      t.attesa = t.v < .1 && v < .1 ? t.attesa + dt : t.v > 3 ? 0 : t.attesa; t.v = t.v < v ? Math.min(v, t.v + ACC * dt) : Math.max(v, t.v - (ACC + 1.4) * dt); if (!t.v) continue; t.s += t.v * dt;
      if (t.s >= o.len - 1) { t.s = o.len - 1; const a = punto(o, 0); if (near < 220 || Math.hypot(a[0] - e.x, a[1] - e.z) < 220) { t.v = 0; continue; } t.s = LUNGO + 1; t.ultima = -1; } if (near < 700 || t.s < LUNGO + 3) posa(t); else { const p = punto(o, t.s); t.cars[1].position.set(p[0], Y, p[1]); }
    }
  }
};
