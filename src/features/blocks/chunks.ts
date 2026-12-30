import { split, type Parts } from '../../core/parts'; import type { Mesh } from '../../core/tile';
const MOST = 65535;
export function chunks(m: Mesh): Mesh[] {
  split(m); const I = m.index!, n = I.length, V = m.attrs.position.array.length / 3, now = new Int32Array(V).fill(-1), from: number[] = [], J = new Uint32Array(n), cuts: { v: number; i: number }[] = [{ v: 0, i: 0 }]; let base = 0;
  for (let i = 0; i < n; i += 3) { if (from.length - base > MOST - 3) { base = from.length; cuts.push({ v: base, i }); } for (let k = i; k < i + 3; k++) { const o = I[k]; let q = now[o]; if (q < base) { q = now[o] = from.length; from.push(o);   } J[k] = q; } }
  for (const a of Object.values(m.attrs) as any[]) { const S = a.size, A = a.array, B = new A.constructor(from.length * S); for (let k = 0, o = 0; k < from.length; k++) for (let q = from[k] * S, e = q + S; q < e; q++) B[o++] = A[q]; a.array = B; } m.index = J; cuts.push({ v: from.length, i: n });
  const all = m.parts as Parts | undefined, P = m.attrs.position.array; return cuts.slice(1).map((end, c) => {
    const { v, i } = cuts[c], attrs: any = {}, index = new Uint16Array(end.i - i); for (const [k, a] of Object.entries(m.attrs) as [string, any][]) attrs[k] = { ...a, array: a.array.subarray(v * a.size, end.v * a.size) }; for (let k = i; k < end.i; k++) index[k - i] = J[k] - v; const out: Mesh = { ...m, attrs, index }; delete out.parts; if (!all) return out;
    const at: number[] = [], cell: number[] = [], box: number[] = []; for (let k = 0; k < all.cell.length; k++) { const a = Math.max(all.at[k], i), b = Math.min(all.at[k + 1], end.i); if (a >= b) continue; at.push(a - i); cell.push(all.cell[k]); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let q = a; q < b; q++) { const o = J[q] * 3, x = P[o], y = P[o + 1], z = P[o + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } box.push(x0, y0, z0, x1, y1, z1); } at.push(end.i - i);
    out.parts = { at: new Uint32Array(at), box: new Float32Array(box), cell: new Uint8Array(cell) } satisfies Parts; return out;
  });
}
