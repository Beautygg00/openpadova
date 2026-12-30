export interface Packed { meta: any; a: Record<string, any> }
export interface Verts { n: number; pos: Float32Array; nor: Int8Array; uv: Float32Array; misc: Uint8Array; index: Uint16Array | Uint32Array }
export const LAYERS = 36, SIZE = 512, COLS = 6, TWIG = 13, LEAF = 25, IVY = 31, UNDER = 32, LITTER = 33, SUMMER = 34;
export const PINE = 11, BIRCH = 4;
const oct = (x: number, y: number, o: Float64Array) => { let z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), b = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = b; } const l = Math.hypot(x, y, z) || 1; o[0] = x / l; o[1] = y / l; o[2] = z / l; };
export function mesh(p: Packed, m: number, lod: 0 | 1, quads = false): Verts {
  const M = p.meta.models[m], L = M.lods[lod], a = p.a, S = M.ext / 32767, [c0, chains, n0] = L.w as number[], [l0, cards] = L.l as number[]; let nv = cards * 4, ni = cards * 6;
  for (let k = 0; k < chains; k++) { const n = a.w_len[c0 + k], s = a.w_side[c0 + k]; nv += s ? quads ? (n - 1) * s * 4 : n * (s + 1) : quads ? (n - 1) * 4 : n * 2; ni += (n - 1) * Math.max(s, 1) * 6; }
  const pos = new Float32Array(nv * 3), nor = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), misc = new Uint8Array(nv * 4), index = quads ? new Uint16Array(0) : nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, i = 0;
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, w: number, u: number, t: number, ao: number, fl: number, id: number, layer: number) => { pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; nor[v * 4] = nx * 127; nor[v * 4 + 1] = ny * 127; nor[v * 4 + 2] = nz * 127; nor[v * 4 + 3] = Math.round(w * 127); uv[v * 2] = u; uv[v * 2 + 1] = t; misc[v * 4] = ao; misc[v * 4 + 1] = fl; misc[v * 4 + 2] = id; misc[v * 4 + 3] = layer; return v++; };
  const quad = (q: number, r: number, s: number, t: number) => { index[i++] = r; index[i++] = q; index[i++] = t; index[i++] = q; index[i++] = s; index[i++] = t; };
  const P = a.w_node as Int16Array, [many, deep, tall] = M.lobes as number[]; let o = n0;
  for (let k = 0; k < chains; k++) {
    const n = a.w_len[c0 + k], s = a.w_side[c0 + k], id = k * 37 & 255; let sx = 1, sy = 0, sz = 0, len = 0, rm = 0; for (let q = 0; q < n; q++) rm = Math.max(rm, P[(o + q) * 4 + 3] / 32000); const round = Math.max(1, Math.round(6.283 * rm * .8 / M.tile)); const R: number[][] = [];
    for (let q = 0; q < n; q++) {
      const c = (o + q) * 4, b = (o + Math.max(q - 1, 0)) * 4, d = (o + Math.min(q + 1, n - 1)) * 4; let tx = P[d] - P[b], ty = P[d + 1] - P[b + 1], tz = P[d + 2] - P[b + 2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l; const r = P[c + 3] / 32000, x0 = P[c] * S, y0 = P[c + 1] * S, z0 = P[c + 2] * S, ao = a.w_ao[o + q], fl = Math.max(0, Math.min(1, (.022 - r) / .02)) * 40 * (q ? 1 : .6);
      if (q) len += Math.hypot(P[c] - P[c - 4], P[c + 1] - P[c - 3], P[c + 2] - P[c - 2]) * S;
      if (!s) { R.push([x0, y0, z0, tx, ty, tz, Math.sqrt(Math.min(r, 1)), 3.1416 * r / M.tile, len / M.tile, ao, fl]); continue; }
      let e = sx * tx + sy * ty + sz * tz; if (Math.abs(e) > .95 && q === 0) { sx = 0; sz = 1; e = tz; } sx -= tx * e; sy -= ty * e; sz -= tz * e; const f = Math.hypot(sx, sy, sz) || 1; sx /= f; sy /= f; sz /= f; const bx = ty * sz - tz * sy, by = tz * sx - tx * sz, bz = tx * sy - ty * sx, ring: number[] = [];
      for (let j = 0; j <= s; j++) {
        const t = j / s * 6.28318, x = Math.cos(t), y = Math.sin(t), nx = sx * x + bx * y, ny = sy * x + by * y, nz = sz * x + bz * y; let g = r;
        if (k === 0) { const h = Math.exp(-Math.max(y0, 0) / tall); g *= 1 + deep * h * (Math.cos(t * many + 1.3) * .8 + Math.cos(t * (many - 2) + 4) * .5); if (M.burr && y0 < 2.6) g += M.burr * Math.max(0, Math.sin(t * 2 + y0 * 3.1 + 1) * Math.sin(y0 * 4.3 + t)) * (y0 > .1 ? 1 : .4); }
        ring.push(x0 + nx * g, y0 + ny * g, z0 + nz * g, nx, ny, nz, j / s * round, len / M.tile, ao);
      } R.push(ring);
    }
    if (!s) {
      const one = (r: number[], e: number) => put(r[0], r[1], r[2], r[3], r[4], r[5], r[6] * e, e > 0 ? r[7] : 0, r[8], r[9], r[10], id, M.bark);
      if (quads) for (let q = 0; q < n - 1; q++) { one(R[q], 1); one(R[q], -1); one(R[q + 1], 1); one(R[q + 1], -1); }
      else { const v0 = v; for (const r of R) { one(r, -1); one(r, 1); } for (let q = 0; q < n - 1; q++) quad(v0 + q * 2, v0 + q * 2 + 1, v0 + q * 2 + 2, v0 + q * 2 + 3); }
    } else {
      const one = (r: number[], j: number) => put(r[j * 9], r[j * 9 + 1], r[j * 9 + 2], r[j * 9 + 3], r[j * 9 + 4], r[j * 9 + 5], 0, r[j * 9 + 6], r[j * 9 + 7], r[j * 9 + 8], 0, id, M.bark);
      if (quads) { for (let q = 0; q < n - 1; q++) for (let j = 0; j < s; j++) { one(R[q], j + 1); one(R[q], j); one(R[q + 1], j + 1); one(R[q + 1], j); } }
      else { const v0 = v; for (const r of R) for (let j = 0; j <= s; j++) one(r, j); for (let q = 0; q < n - 1; q++) for (let j = 0; j < s; j++) { const b = v0 + q * (s + 1) + j; quad(b, b + 1, b + s + 1, b + s + 2); } }
    }
    o += n;
  }
  const U = new Float64Array(3), F = new Float64Array(3), N = new Float64Array(3), D = a.l_dir as Int8Array, Q = a.l_misc as Uint8Array, C = a.l_pos as Int16Array;
  for (let k = l0; k < l0 + cards; k++) {
    oct(D[k * 6] / 127, D[k * 6 + 1] / 127, U); oct(D[k * 6 + 2] / 127, D[k * 6 + 3] / 127, F); oct(D[k * 6 + 4] / 127, D[k * 6 + 5] / 127, N); const z = Q[k * 4] / 255 * M.zmax, q = Q[k * 4 + 1] & 3, still = Q[k * 4 + 1] >> 2, ao = Q[k * 4 + 2], layer = Q[k * 4 + 3], x = C[k * 3] * S, y = C[k * 3 + 1] * S, w = C[k * 3 + 2] * S;
    let rx = U[1] * F[2] - U[2] * F[1], ry = U[2] * F[0] - U[0] * F[2], rz = U[0] * F[1] - U[1] * F[0]; const l = Math.hypot(rx, ry, rz) || 1; rx /= l; ry /= l; rz /= l; const id = (k * 97 + (k >> 3)) & 255, u0 = (q & 1) * .5 + .003, v0 = (q >> 1) * .5 + .003, b = v, bare = layer < LEAF, top = still ? 50 : bare ? 150 : 255;
    for (let c = 0; c < 4; c++) { const s = (c & 1) - .5, t = c >> 1; let nx = F[0], ny = F[1], nz = F[2]; if (!bare) { nx = N[0] + rx * s * .7 + U[0] * (t - .5) * .5; ny = N[1] + ry * s * .7 + U[1] * (t - .5) * .5; nz = N[2] + rz * s * .7 + U[2] * (t - .5) * .5; } const e = Math.hypot(nx, ny, nz) || 1; put(x + rx * s * z + U[0] * t * z, y + ry * s * z + U[1] * t * z, w + rz * s * z + U[2] * t * z, nx / e, ny / e, nz / e, 0, u0 + (c & 1) * .494, v0 + (1 - t) * .494, ao * (t || bare ? 1 : .8), t ? top : 30, id, layer); }
    if (!quads) { index[i++] = b; index[i++] = b + 1; index[i++] = b + 2; index[i++] = b + 1; index[i++] = b + 3; index[i++] = b + 2; }
  }
  return { n: v, pos, nor, uv, misc, index };
}
