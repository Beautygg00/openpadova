import type { Mesh } from './tile';
export const CELLS = [.03, .11, .32]; const LONG = [4, 12, 12];
export interface Cast { index: Uint32Array | Uint16Array; at: Uint32Array; n: number; has: boolean[] }
  export const WORTH = 9000;
export function simpler(m: Mesh): Cast | undefined {
  const P = m.attrs?.position?.array, I = m.index as Uint32Array | Uint16Array, p = m.parts as { at: Uint32Array } | undefined; if (!p || !(P instanceof Float32Array) || m.attrs.position.size !== 3 || !I || I.length < WORTH) return; const n = p.at.length - 1, V = P.length / 3, out: number[][] = [], at = new Uint32Array(CELLS.length * (n + 1)), has: boolean[] = []; let total = 0, before = I.length;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9; for (let k = 0; k < P.length; k += 3) { if (P[k] < x0) x0 = P[k]; if (P[k + 1] < y0) y0 = P[k + 1]; if (P[k + 2] < z0) z0 = P[k + 2]; }
  let bits = 16; while (1 << bits < V * 2) bits++; const mask = (1 << bits) - 1, head = new Int32Array(1 << bits), next = new Int32Array(V), cx = new Int32Array(V), cy = new Int32Array(V), cz = new Int32Array(V), off = new Float32Array(V), as = new Int32Array(V);
  for (let q = 0; q < CELLS.length; q++) {
    const c = CELLS[q], long = (c * LONG[q]) ** 2; head.fill(-1); as.fill(-1); const L: number[] = [];
    const first = new Int32Array(V); for (let v = 0; v < V; v++) {
      const x = (P[v * 3] - x0) / c, y = (P[v * 3 + 1] - y0) / c, z = (P[v * 3 + 2] - z0) / c, i = cx[v] = Math.floor(x), j = cy[v] = Math.floor(y), k = cz[v] = Math.floor(z), d = (x - i - .5) ** 2 + (y - j - .5) ** 2 + (z - k - .5) ** 2; off[v] = d; const h = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & mask;
      let w = head[h]; while (w >= 0 && (cx[w] !== i || cy[w] !== j || cz[w] !== k)) w = next[w]; if (w < 0) { next[v] = head[h]; head[h] = v; first[v] = v; as[v] = v; } else { first[v] = w; if (d < off[as[w]]) as[w] = v; }
    }
    const from = q * (n + 1); for (let k = 0; k < n; k++) {
      at[from + k] = total + L.length; for (let t = p.at[k]; t < p.at[k + 1]; t += 3) {
        const a = I[t], b = I[t + 1], d = I[t + 2], A = as[first[a]], B = as[first[b]], D = as[first[d]]; if (A !== B && B !== D && A !== D) { L.push(A, B, D); continue; } if (A === B && B === D) continue;
        const e = (u: number, v: number) => (P[u * 3] - P[v * 3]) ** 2 + (P[u * 3 + 1] - P[v * 3 + 1]) ** 2 + (P[u * 3 + 2] - P[v * 3 + 2]) ** 2; if (Math.max(e(a, b), e(b, d), e(a, d)) > long) L.push(a, b, d);
      }
    }
    if (L.length < before * .75) { at[from + n] = total + L.length; total += L.length; before = L.length; out.push(L); has.push(true); } else if (has[q - 1]) { at.copyWithin(from, from - n - 1, from); has.push(true); } else has.push(false);
  }
  if (!total) return; const index = new (V > 65535 ? Uint32Array : Uint16Array)(total); let o = 0; for (const L of out) { index.set(L, o); o += L.length; } return { index, at, n, has };
}
export function castAll(v: any, deep = 0) { if (!v || typeof v !== 'object' || ArrayBuffer.isView(v) || deep > 3) return; if (v.attrs) { if (v.parts && v.index?.length >= WORTH) v.cast = simpler(v); return; } for (const x of Array.isArray(v) ? v.length < 60 ? v : [] : Object.values(v)) castAll(x, deep + 1); }
export function level(c: Cast, dot: number, scale = 1) { let q = CELLS.length - 1; while (q >= 0 && (CELLS[q] * scale > dot * .8 || !c.has[q])) q--; return q; }
