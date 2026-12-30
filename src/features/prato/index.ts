import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx, Feature } from '../../core/types'; import { T } from '../../core/tile'; import { picture } from '../far/shared'; import dati from './dati.json';
import { altro, pelo, ponte, sponda, type Ponte, type Sponda } from './canale'; import { Fab, W, Y } from './fab'; import { looks } from './look'; import { carica, iscrizioni, statue, type Dato } from './statue'; import { dissuasore, fontana, getti, lampione, panchina, vaso } from './arredi';
/** Prato della Valle (canal, 78 statues, bridges, fountain) and the open canals of the city. Data: strumenti/prato.py and strumenti/statue.py. */
const D = dati as any, muri: number[] = []; let figure: Awaited<ReturnType<typeof statue>> | undefined, group: THREE.Group, pezzi: { o: THREE.Object3D; x: number; z: number; r: number; far: number }[] = [], turno = 0;
const barriera = (x0: number, z0: number, x1: number, z1: number, w: number) => muri.push(x0, z0, x1, z1, w);
function solidi() {
  for (const s of D.sponde as Sponda[]) for (let k = 0; k + 2 < s.p.length; k += 4) { const e = Math.min(s.p.length - 2, k + 4); if (e > k) barriera(s.p[k], s.p[k + 1], s.p[e], s.p[e + 1], -s.l * .99); }
  for (const b of D.ponti as Ponte[]) { const [ux, uz] = b.u, s0 = Math.min(b.s[0], b.s[2], b.s[4]) - 1.75, s1 = Math.max(b.s[1], b.s[3], b.s[5]) + 1.75; for (const w of [b.w[0] + .21, b.w[1] - .21]) { const x = b.c[0] - uz * (w - .24), z = b.c[1] + ux * (w - .24); barriera(x + ux * s0, z + uz * s0, x + ux * s1, z + uz * s1, .48); } }
  const quad = (x: number, z: number, r: number) => { barriera(x - r, z - r, x + r, z - r, r * 2); barriera(x + r, z + r, x - r, z + r, r * 2); }; for (const p of [...D.statue, ...D.vuoti, ...D.obelischi]) quad(p[0], p[1], .56); for (const [x, z] of D.lampioni) quad(x, z, .3); for (const [x, z] of D.dissuasori) quad(x, z, .16); for (const [x, z] of D.vasi) quad(x, z, .5);
  for (const [x, z, y] of D.panchine) { const c = Math.cos(y) * .95, s = Math.sin(y) * .95; barriera(x - c, z + s, x + c, z - s, .2); barriera(x + c, z - s, x - c, z + s, .2); } const [x, z, R] = D.fontana; for (let k = 0; k < 20; k++) { const a = k / 20 * 6.2832, b = (k + 1) / 20 * 6.2832; barriera(x + Math.sin(a) * (R - .4), z + Math.cos(a) * (R - .4), x + Math.sin(b) * (R - .4), z + Math.cos(b) * (R - .4), .5); }
}
/** Height of the slabs beside the canal, where the square's asphalt lies lower. */
function lastricato() {
  const P: number[] = []; for (const s of D.sponde as Sponda[]) if (s.e) for (let k = 0; k < s.t.length; k++) { const a = Math.max(0, k - 1) * 2, b = Math.min(s.t.length - 1, k + 1) * 2, dx = s.p[b] - s.p[a], dz = s.p[b + 1] - s.p[a + 1], l = Math.hypot(dx, dz) || 1; P.push(s.p[k * 2], s.p[k * 2 + 1], dz / l * s.l, -dx / l * s.l, s.t[k]); }
  const C = 8, cell = new Map<number, number[]>(), key = (x: number, z: number) => (Math.floor(x / C) + 512) * 1024 + Math.floor(z / C) + 512; for (let k = 0; k < P.length; k += 5) for (let t = 0; t <= 6; t += 3) for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = key(P[k] + P[k + 2] * t + i * .8, P[k + 1] + P[k + 3] * t + j * .8), l = cell.get(q); if (!l) cell.set(q, [k]); else if (!l.includes(k)) l.push(k); }
  return (x: number, z: number) => { const l = cell.get(key(x, z)); if (l) for (const k of l) { const ex = x - P[k], ez = z - P[k + 1], t = ex * P[k + 2] + ez * P[k + 3], u = Math.abs(ex * P[k + 3] - ez * P[k + 2]); if (u < .62 && t > 0 && t < P[k + 4]) return Y + .024; } return null; };
}
export const feature: Feature = {
  name: 'prato',
  async init(ctx: Ctx) {
    group = new THREE.Group(); group.name = 'prato'; solidi(); ctx.world.floors.push(lastricato());
    const lavoro = (async () => {
      const pezzi_ = carica(); pezzi_.catch(() => {}); const onde = await picture('far/waves.webp', { aniso: 8 }), L = looks(ctx, onde);
      const aggiungi = (f: Fab, far: number, mirror: boolean, shadow = true) => { if (!f.I.length) return; const g = f.geo(), m = new THREE.Mesh(g, L.pietra), b = g.boundingSphere!; m.castShadow = shadow; m.receiveShadow = true; const o = new THREE.Group(); o.add(m); if (mirror) { const s = new THREE.Mesh(g, L.sPietra); s.renderOrder = 6; s.frustumCulled = false; o.add(s); } group.add(o); pezzi.push({ o, x: b.center.x, z: b.center.z, r: b.radius, far }); };
      const acqua = (q: ReturnType<typeof pelo>, far: number) => { const g = new THREE.BufferGeometry(), n = new Float32Array(q.P.length); for (let k = 1; k < n.length; k += 3) n[k] = 1; g.setAttribute('position', new THREE.BufferAttribute(q.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(q.I); g.computeBoundingSphere(); const o = new THREE.Group(), a = new THREE.Mesh(g, L.acqua), b = new THREE.Mesh(g, L.velo); a.renderOrder = 5; b.renderOrder = 7; o.add(a, b); group.add(o); const s = g.boundingSphere!; pezzi.push({ o, x: s.center.x, z: s.center.z, r: s.radius, far }); };
      for (const s of D.sponde as Sponda[]) { const f = new Fab(); sponda(f, s); aggiungi(f, 700, true); await ctx.rest(); }
      { const f = new Fab(); for (const b of D.ponti as Ponte[]) ponte(f, b); aggiungi(f, 700, true); } acqua(pelo(D.anelli), 1200); await ctx.rest();
      for (const a of D.acque) { const f = new Fab(), w = altro(f, a); for (let k = 0; k < w.length; k += 5) barriera(w[k], w[k + 1], w[k + 2], w[k + 3], -w[k + 4]); aggiungi(f, 380, !a.v, !a.v); acqua(pelo(a.r.map((r: number[]) => r.filter((_, k) => k % 3 < 2)), a.v ? Y - .2 : W), 500); await ctx.rest(); }
      { const f = new Fab(), g = new Fab(), h = new Fab(); for (const [x, z, y] of D.lampioni) lampione(f, x, z, y); for (const [x, z] of D.dissuasori) dissuasore(g, x, z); for (const [x, z, y] of D.panchine) panchina(g, x, z, y); for (const [x, z] of D.vasi) vaso(g, x, z); const [x, z, R] = D.fontana, { livello } = fontana(h, x, z, R); aggiungi(f, 420, false); await ctx.rest(); aggiungi(g, 320, false); aggiungi(h, 400, false);
        const ring = Array.from({ length: 48 }, (_, k) => [x + Math.sin(k / 48 * 6.2832) * (R - .34), z + Math.cos(k / 48 * 6.2832) * (R - .34)]).flat(); acqua(pelo([ring], livello), 300);
        const q = getti(x, z, R, livello, ctx.quality === 'low' ? .6 : 1.4), b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(new Float32Array(q.P), 3)); b.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.U), 2)); b.setAttribute('getto', new THREE.BufferAttribute(new Float32Array(q.A), 4)); b.setAttribute('origine', new THREE.BufferAttribute(new Float32Array(q.B), 4)); b.setIndex(q.I); b.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, Y + 2.5, z), 7); const m = new THREE.Mesh(b, L.spruzzo); m.renderOrder = 20; group.add(m); pezzi.push({ o: m, x, z, r: 6, far: 260 }); }
      figure = await statue(await pezzi_, D.statue as Dato[], D.vuoti, D.obelischi, L, ctx.quality, ctx.rest); group.add(figure.group);
      { const { g, t } = iscrizioni(D.statue as Dato[], figure.alt), m = new THREE.MeshStandardNodeMaterial({ roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { texture, vec3, positionWorld, cameraPosition, smoothstep, length } = TSL as any; m.colorNode = vec3(.10, .095, .085); m.opacityNode = texture(t).a.mul(smoothstep(30, 14, length(positionWorld.sub(cameraPosition)))).mul(.8); const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 3; group.add(o); pezzi.push({ o, x: 40, z: 8, r: 120, far: 30 }); }
      group.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); ctx.scene.add(group); group.updateMatrixWorld(true);
      Object.assign(feature, { L, group, dati: D });
    })(); ctx.wait(lavoro); await lavoro;
  },
  tile(t, ctx) {
    if (t.lod) return; const x0 = t.i * T, z0 = t.j * T, l: number[] = []; for (let k = 0; k < muri.length; k += 5) { const x = (muri[k] + muri[k + 2]) / 2 - x0, z = (muri[k + 1] + muri[k + 3]) / 2 - z0; if (x >= 0 && x < T && z >= 0 && z < T) l.push(muri[k] - x0, muri[k + 1] - z0, muri[k + 2] - x0, muri[k + 3] - z0, muri[k + 4]); }
    if (l.length) ctx.world.solid(t, 'prato', new Float32Array(l));
  },
  frame(_, ctx) {
    if (!figure) return; const e = ctx.camera.position; figure.frame(e); if (turno++ % 10) return; for (const p of pezzi) p.o.visible = Math.hypot(e.x - p.x, e.z - p.z) - p.r < p.far;
  }
};
