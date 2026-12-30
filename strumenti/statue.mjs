// node strumenti/statue.mjs: semplifica le statue scolpite da statue.py in tre livelli e scrive src/features/prato/statue.bin
import { MeshoptSimplifier as S } from '../node_modules/meshoptimizer/index.js'; import { readFileSync, writeFileSync } from 'node:fs';
await S.ready; const IN = '/tmp/prato/st', N = 12, GOAL = [9500, 2300, 520], parts = [], head = []; let at = 0;
const add = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4, o = at; parts.push(b, Buffer.alloc(pad)); at += b.length + pad; return o; }, rd = (n, C) => { const b = readFileSync(`${IN}/${n}`); return new C(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
for (let k = 0; k < N; k++) {
  const P = rd(`${k}.p`, Float32Array), M = rd(`${k}.n`, Float32Array), A = rd(`${k}.a`, Float32Array), T = rd(`${k}.t`, Uint32Array), out = []; let from = T;
  for (const [l, g] of GOAL.entries()) {
    const at = new Float32Array(M.length); at.set(M); let [t, e] = S.simplifyWithAttributes(from, P, 3, at, 3, l ? [.25, .25, .25].map(v => v / l) : [.5, .5, .5], null, g * 3, l === 2 ? .2 : .05, l === 2 ? ['Prune'] : []);
    if (l === 2 && t.length > g * 4.5) [t, e] = S.simplifySloppy(from, P, 3, null, g * 3, .2); from = l === 2 ? from : t;
    const map = new Map(), ix = new Uint16Array(t.length), keep = []; for (let q = 0; q < t.length; q++) { let i = map.get(t[q]); if (i === undefined) { map.set(t[q], i = keep.length); keep.push(t[q]); } ix[q] = i; }
    const p = new Int16Array(keep.length * 4), n = new Int8Array(keep.length * 4); keep.forEach((v, i) => { for (let c = 0; c < 3; c++) { p[i * 4 + c] = Math.round(P[v * 3 + c] * 15000); n[i * 4 + c] = Math.round(M[v * 3 + c] * 127); }
      const ao = Math.max(0, Math.min(1, 1.5 - A[v * 2 + 1] * 1.0 - A[v * 2] * .55)); p[i * 4 + 3] = Math.round(ao * 32767); n[i * 4 + 3] = Math.max(-127, Math.min(127, Math.round((A[v * 2] - .42) * 400))); });
    out.push({ v: keep.length, i: ix.length, p: add(p), n: add(n), x: add(ix) }); console.log(k, l, t.length / 3, keep.length, e.toFixed(4));
  }
  head.push(out);
}
const h = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (h.length + 4) % 4) % 4, 32), len = Buffer.alloc(4); len.writeUInt32LE(h.length + pad.length); const all = Buffer.concat([len, h, pad, ...parts]); writeFileSync(new URL('../src/features/prato/statue.bin', import.meta.url), all); console.log(all.length);
