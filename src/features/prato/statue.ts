import * as THREE from 'three/webgpu'; import { Fab, Y, caso } from './fab'; import type { looks } from './look';
/** Statues sculpted by strumenti/statue.py; three levels of detail each, always with their pedestal. */
interface Pezzo { p: Int16Array; n: Int8Array; x: Uint16Array }
export type Dato = [number, number, number, number, string, string]; const SC = 1.34, ALTO = 2.02;
// profile of the pedestal: drum, wide flare, band, inscription drum, cornice, block under the figure
const PIED: number[][] = [[.66, -.05, .5], [.66, .30, .9], [.655, .325], [.60, .335, .7], [.60, .36, .7], [.585, .375], [.56, .43], [.51, .55], [.468, .70], [.438, .86], [.425, .98], [.425, .98, .7], [.45, .995], [.462, 1.03], [.45, 1.065], [.425, 1.08, .7], [.425, 1.08, .8], [.42, 1.60, .8], [.42, 1.60, .7], [.44, 1.62], [.455, 1.65], [.50, 1.685], [.545, 1.70, .8], [.545, 1.70], [.545, 1.785], [.53, 1.80], [.44, 1.81, .7], [.44, 1.81, .6], [.435, 2.02], [.0, 2.02, .8]], POCO = [0, 2, 3, 7, 10, 16, 20, 22, 24, 26, 28], MENO = [0, 2, 8, 17, 22, 24, 28];
export function piedistallo(f: Fab, x: number, z: number, livello: number, k = 1) { const l = livello === 0 ? PIED : (livello === 1 ? POCO : MENO).map(i => PIED[i]); f.lathe(x, 0, z, (livello ? [...l, [0, 2.02]] : l).map(r => [r[0], r[1] * k, r[2] ?? 1]), [44, 18, 8][livello], 0); }
export async function carica(): Promise<Pezzo[][]> { const b = await (await fetch(new URL('./statue.bin', import.meta.url))).arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n; return h.map((l: any[]) => l.map(q => ({ p: new Int16Array(b, o + q.p, q.v * 4), n: new Int8Array(b, o + q.n, q.v * 4), x: new Uint16Array(b, o + q.x, q.i) }))); }
class Massa {
  P: number[] = []; N: number[] = []; F: number[] = []; I: number[] = []; from: number[] = [0];
  statua(q: Pezzo, x: number, y: number, z: number, yaw: number, s: number, seed: number) { const k = this.P.length / 3, c = Math.cos(yaw), d = Math.sin(yaw), a = q.p, m = q.n; for (let i = 0; i < a.length; i += 4) { const u = a[i] / 15000 * s, v = a[i + 1] / 15000 * s, w = a[i + 2] / 15000 * s, e = m[i] / 127, g = m[i + 1] / 127, h = m[i + 2] / 127; this.P.push(x + u * c + w * d, y + v, z - u * d + w * c); this.N.push(e * c + h * d, g, -e * d + h * c); this.F.push(a[i + 3] / 32767, m[i + 3] / 127, seed, 0); } for (const i of q.x) this.I.push(k + i); }
  fab(f: Fab, x = 0, y = 0, z = 0) { const k = this.P.length / 3; for (let i = 0; i < f.n; i++) { this.P.push(f.P[i * 3] + x, f.P[i * 3 + 1] + y, f.P[i * 3 + 2] + z); this.F.push(f.C[i * 4 + 3] / 255 * .75 + .25, (1 - f.C[i * 4 + 3] / 255) * .5, 0, 0); } this.N.push(...f.N); for (const i of f.I) this.I.push(k + i); }
  segna() { this.from.push(this.I.length); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('forma', new THREE.BufferAttribute(new Float32Array(this.F), 4)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(this.I), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
const DIST = { high: [17, 62], mid: [13, 48], low: [9, 34] } as const;
/** Everything that stands on pedestals. `posti`: x, z, yaw, variant, name, year; `vuoti`: pedestals without figure. */
export async function statue(posti: Dato[], vuoti: number[][], obelischi: number[][], L: ReturnType<typeof looks>, quality: 'low' | 'mid' | 'high', rest: () => Promise<void>) {
  const pz = await carica(), group = new THREE.Group(); group.name = 'statue'; const near: THREE.BufferGeometry[][] = pz.map(() => []);
  // near and middle: one geometry per figure, shared; far: all of them in one mesh whose index leaves out the near ones
  const ped = [0, 1, 2].map(l => { const f = new Fab(); piedistallo(f, 0, 0, l); return f; });
  for (let v = 0; v < pz.length; v++) { for (const l of [0, 1]) { const m = new Massa(); m.fab(ped[l]); m.statua(pz[v][l], 0, ALTO - .02, 0, 0, SC, 0); near[v].push(m.geo()); } await rest(); }
  const alt = posti.map(p => .965 + caso(p[0], p[1]) * .07), far = new Massa(); posti.forEach((p, k) => { const s = alt[k], one = new Massa(); one.fab(ped[2]); one.statua(pz[p[3]][2], 0, ALTO - .02, 0, 0, SC, 0); const c = Math.cos(p[2]), d = Math.sin(p[2]), b = far.P.length / 3; for (let i = 0; i < one.P.length; i += 3) { const x = one.P[i] * s, z = one.P[i + 2] * s, e = one.N[i], h = one.N[i + 2]; far.P.push(p[0] + x * c + z * d, Y + one.P[i + 1] * s, p[1] - x * d + z * c); far.N.push(e * c + h * d, one.N[i + 1], -e * d + h * c); } far.F.push(...one.F); for (const i of one.I) far.I.push(b + i); far.segna(); });
  await rest(); const fm = new THREE.Mesh(far.geo(), L.statua), full = fm.geometry.index!.array.slice() as Uint32Array; fm.name = 'statue lontane'; fm.castShadow = fm.receiveShadow = true;
  const sg = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'forma']) sg.setAttribute(k, fm.geometry.getAttribute(k)); sg.setIndex(new THREE.BufferAttribute(full, 1)); const sm = new THREE.Mesh(sg, L.sStatua); sm.renderOrder = 6; sm.frustumCulled = false; group.add(fm, sm);
  const own = posti.map((p, k) => [0, 1].map(l => { const m = new THREE.Mesh(near[p[3]][l], L.statua); m.position.set(p[0], Y, p[1]); m.rotation.y = p[2]; m.scale.setScalar(alt[k]); m.castShadow = m.receiveShadow = true; m.visible = false; m.updateMatrix(); group.add(m); return m; }));
  // obelisks with a globe, and the two pedestals left empty in 1797
  const altri = (f: Fab) => { for (const [x, z] of vuoti) { f.seed = x; piedistallo(f, x, z, 0); } for (const [x, z] of obelischi) { f.seed = x; f.tint = [1, 1, 1]; obelisco(f, x, z); } };
  const o = new Fab(); altri(o); for (let k = 1; k < o.P.length; k += 3) o.P[k] += Y; const om = new THREE.Mesh(o.geo(), L.pietra); om.castShadow = om.receiveShadow = true; const os = new THREE.Mesh(om.geometry, L.sPietra); os.renderOrder = 6; group.add(om, os);
  const D = DIST[quality], state = posti.map(() => 2); let last = new THREE.Vector3(1e9, 0, 0);
  function frame(e: THREE.Vector3) {
    if (e.distanceToSquared(last) < .5) return; last.copy(e); let dirty = false;
    posti.forEach((p, k) => { const d = Math.hypot(p[0] - e.x, p[1] - e.z, (e.y - Y - 2) * .8), was = state[k], h = was < 2 ? 3 : 0, s = d < D[0] + (was === 0 ? 1.5 : 0) ? 0 : d < D[1] + h ? 1 : 2; if (s === was) return; state[k] = s; own[k][0].visible = s === 0; own[k][1].visible = s === 1; if (s === 2 || was === 2) dirty = true; });
    if (dirty) { const ix = fm.geometry.index!, a = ix.array as Uint32Array; let n = 0; state.forEach((s, k) => { if (s === 2) { a.set(full.subarray(far.from[k], far.from[k + 1]), n); n += far.from[k + 1] - far.from[k]; } }); ix.needsUpdate = true; fm.geometry.setDrawRange(0, n); fm.visible = n > 0; }
  }
  return { group, frame, alt };
}
function obelisco(f: Fab, x: number, z: number) {
  const q = (h: number, y0: number, y1: number, r0: number, r1 = r0) => f.lathe(x, 0, z, [[r0, y0], [r1, y1]], 4, h); const d = Math.SQRT2, t = .3, lid = (y: number, r: number) => f.lathe(x, 0, z, [[r, y], [0, y]], 4, t);
  q(t, -.05, .32, .62 * d); lid(.32, .62 * d); f.lathe(x, 0, z, [[.55 * d, .32, .7], [.50 * d, .42]], 4, t); q(t, .42, 1.42, .48 * d); f.lathe(x, 0, z, [[.48 * d, 1.42, .7], [.60 * d, 1.52, .8], [.60 * d, 1.62], [.57 * d, 1.65], [0, 1.65]], 4, t);
  for (const [a, b] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const c = Math.cos(t), s = Math.sin(t), u = a * .27, v = b * .27; f.lathe(x + u * c + v * s, 1.65, z - u * s + v * c, [[0, 0], [.07, .02], [.1, .1], [.07, .18], [0, .2]], 10); }
  f.lathe(x, 0, z, [[.40 * d, 1.84, .7], [.40 * d, 1.9], [.21 * d, 4.75], [.0, 4.95]], 4, t); f.lathe(x, 0, z, [[.05, 4.88], [.05, 4.98], [.09, 5.0], [.17, 5.08], [.205, 5.2], [.17, 5.33], [.09, 5.41], [.0, 5.43]], 16); f.bar([[x, 5.4, z], [x, 5.72, z]], [.02, .006], 5);
}
/** Names cut into the drums: one sheet of letters, one mesh. */
export function iscrizioni(posti: Dato[], alt: number[]) {
  const CW = 256, CH = 160, cols = 8, rows = Math.ceil(posti.length / cols), c = document.createElement('canvas'); c.width = CW * cols; c.height = CH * rows; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const roma = (n: number) => { let o = ''; for (const [v, s] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']] as [number, string][]) while (n >= v) { o += s; n -= v; } return o; };
  const P: number[] = [], U: number[] = [], N: number[] = [], I: number[] = []; posti.forEach((p, k) => {
    const x0 = k % cols * CW, y0 = Math.floor(k / cols) * CH, lines: string[] = []; for (const w of p[4].replace(/U/g, 'V').split(' ')) { const l = lines.length - 1; if (l >= 0 && (lines[l] + w).length < 12) lines[l] += ' ' + w; else lines.push(w); } if (Number(p[5])) lines.push(roma(Number(p[5]))); const h = Math.min(34, 140 / lines.length); g.save(); g.beginPath(); g.rect(x0, y0, CW, CH); g.clip(); lines.forEach((t, i) => { g.font = `${i === lines.length - 1 && Number(p[5]) ? h * .62 : h * .78}px Georgia, "Times New Roman", serif`; g.fillText(t, x0 + CW / 2, y0 + CH / 2 + (i - (lines.length - 1) / 2) * h, CW - 14); }); g.restore();
    const r = .4265 * alt[k], b = P.length / 3; for (let s = 0; s <= 8; s++) { const a = p[2] + (s / 8 - .5) * 1.5; for (const v of [0, 1]) { P.push(p[0] + Math.sin(a) * r, Y + (1.13 + v * .40) * alt[k], p[1] + Math.cos(a) * r); N.push(Math.sin(a), 0, Math.cos(a)); U.push((x0 + s / 8 * CW) / c.width, 1 - (y0 + (1 - v) * CH) / c.height); } if (s) I.push(b + s * 2 - 2, b + s * 2, b + s * 2 + 1, b + s * 2 - 2, b + s * 2 + 1, b + s * 2 - 1); }
  });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); q.setIndex(I); return { g: q, t };
}
