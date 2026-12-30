/** Makes the simpler shapes of the cars (seen from some way off) anew out of the full one, in public/cars/cars.bin. The ones that came with Open Glasgow joined points of different stuff, so that paint, glass and rubber ran into each other inside one triangle: windows in splinters from a few metres away.
 *  Here every triangle is of one stuff, windows are plain dark glass and the cabin behind them is left out. node tools/cars-lod.mjs */
import { writeFileSync } from 'node:fs'; import { gzipSync } from 'node:zlib'; import { MeshoptSimplifier as S } from 'meshoptimizer'; import { read } from './squeeze.mjs';
const FILE = new URL('../public/cars/cars.bin', import.meta.url).pathname, WANT = [[9500, .01], [3000, .03], [900, .055]] /* triangles, and how far off the shape may be */, ROOM = 11, GLASS = [2, 8, 0], DARK = [33, 33, 33, 0], KIND = { uint8: Uint8Array, int8: Int8Array, uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array }, WIDE = { pos: 3, nrm: 4, mat: 4, col: 4, uv: 2 };
await S.ready; const { meta, a } = read(FILE), was = Object.fromEntries(Object.entries(a).map(([k, [t, b, n]]) => [k, new KIND[t](b.buffer, b.byteOffset, n)])), out = { pos: [], nrm: [], mat: [], col: [], uv: [] }, idx = []; let nv = 0, ni = 0;
const push = (v, i) => { for (const k in WIDE) out[k].push(v[k]); idx.push(i); const at = [nv, v.pos.length / 3, ni]; nv += v.pos.length / 3; ni += i.length; return at; };
/** Only the points that are used, each once. */
function tidy(v, tris) {
  const n = v.pos.length / 3, to = new Map(), map = new Int32Array(n).fill(-1), keep = [], i = new Uint32Array(tris.length);
  for (let k = 0; k < tris.length; k++) { const p = tris[k]; if (map[p] < 0) { let key = ''; for (const w in WIDE) for (let q = 0; q < WIDE[w]; q++) key += v[w][p * WIDE[w] + q] + ','; let m = to.get(key); if (m === undefined) { m = keep.length; keep.push(p); to.set(key, m); } map[p] = m; } i[k] = map[p]; }
  const o = {}; for (const w in WIDE) { const W = WIDE[w], d = o[w] = new v[w].constructor(keep.length * W); keep.forEach((p, m) => { for (let q = 0; q < W; q++) d[m * W + q] = v[w][p * W + q]; }); } return [o, i];
}
const stuff = (v, p) => v.mat[p * 4] + v.col[p * 4 + 3] * 256;
for (const b of meta.bodies) {
  const [v0, n, s, hard, soft] = b.lods[0], cut = {}; for (const k in WIDE) cut[k] = was[k].slice(v0 * WIDE[k], (v0 + n) * WIDE[k]);
  const all = was.idx.slice(s, s + hard + soft), lods = []; { const [v, c, i] = push(cut, all); lods.push([v, c, i, hard, soft]); }
  const v = Object.fromEntries(Object.entries(cut).map(([k, d]) => [k, d.slice()])), tris = []; for (let k = hard; k < hard + soft; k++) { const p = all[k]; v.mat.set(GLASS, p * 4); v.col.set(DARK, p * 4); }
  for (let k = 0; k < hard + soft; k += 3) if (v.mat[all[k] * 4] !== ROOM) tris.push(all[k], all[k + 1], all[k + 2]);
  let [m, i] = tidy(v, tris); const say = [];
  for (const [want, off_] of WANT) {
    const c = m.pos.length / 3, P = Float32Array.from(m.pos, x => x / 4000), W = 5, A = new Float32Array(c * W), lock = new Uint8Array(c), first = new Map();
    for (let p = 0; p < c; p++) { for (let q = 0; q < 3; q++) A[p * W + q] = m.nrm[p * 4 + q] / 127; A[p * W + 3] = m.mat[p * 4 + 3] / 255; A[p * W + 4] = m.mat[p * 4 + 1] / 255; }
    for (let p = 0; p < c; p++) { const key = m.pos.slice(p * 3, p * 3 + 3).join(), k = stuff(m, p), f = first.get(key); if (!f) first.set(key, { k, l: [p] }); else { f.l.push(p); if (f.k !== k) f.mixed = true; } } for (const f of first.values()) if (f.mixed) for (const p of f.l) lock[p] = 2;   // 2: stays on the border between two stuffs
    const [r, e] = S.simplifyWithAttributes(i, P, 3, A, W, [.35, .35, .35, .08, .1], lock, want * 3, off_, ['Prune', 'Permissive']);
    // a triangle never mixes stuffs, whatever the simplifier did
    const T = [], add = Object.fromEntries(Object.keys(WIDE).map(k => [k, []])); let extra = c, mixed = 0; for (let k = 0; k < r.length; k += 3) { const q = [r[k], r[k + 1], r[k + 2]], z = q.map(p => stuff(m, p)); if (z[0] === z[1] && z[1] === z[2]) { T.push(...q); continue; } mixed++; const g = z[0] === z[1] || z[0] === z[2] ? 0 : 1; q.forEach((p, j) => { if (z[j] === z[g]) return T.push(p); for (const w in WIDE) { const src = w === 'mat' || w === 'col' ? q[g] : p; for (let u = 0; u < WIDE[w]; u++) add[w].push(m[w][src * WIDE[w] + u]); } T.push(extra++); }); }
    const full = {}; for (const w in WIDE) { full[w] = new m[w].constructor(extra * WIDE[w]); full[w].set(m[w]); full[w].set(add[w], c * WIDE[w]); }
    [m, i] = tidy(full, T); const [x, y, z] = push(m, i); lods.push([x, y, z, i.length, 0]); say.push(`${i.length / 3} (${(e * 100).toFixed(1)} %, ${mixed} mixed)`);
  }
  b.lods = lods; console.log(b.id, say.join(' | '));
}
const cat = (l, C) => { const o = new C(l.reduce((s, x) => s + x.length, 0)); let k = 0; for (const x of l) { o.set(x, k); k += x.length; } return o; }, arrays = {}, parts = []; let off = 0;
for (const k in a) { const d = k === 'idx' ? cat(idx, Uint32Array) : cat(out[k], KIND[a[k][0]]), b = Buffer.from(d.buffer, d.byteOffset, d.byteLength), pad = -b.length & 3; arrays[k] = [a[k][0], off, d.length]; parts.push(b, Buffer.alloc(pad)); off += b.length + pad; }
let head = JSON.stringify({ meta, arrays }); while (Buffer.byteLength(head) & 3) head += ' '; const len = Buffer.alloc(4); len.writeUInt32LE(Buffer.byteLength(head)); const z = gzipSync(Buffer.concat([len, Buffer.from(head), ...parts]), { level: 9 }); writeFileSync(FILE, z); console.log(`${(z.length / 1e6).toFixed(1)} MB`);
