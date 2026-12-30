import * as THREE from 'three/webgpu';
/** Ground level, water level. */
export const Y = 12.14, W = 10.54;
/** What a face is made of (modo.x): cut stone, brick wall, paving slabs, iron, rendered plinth, earth or plants, dark void. */
export const PIETRA = 0, MURO = 1, LASTRE = 2, FERRO = 3, CEMENTO = 4, VERDE = 5, BUIO = 6, LUCE = 7;
type V = number[]; export type RGB = [number, number, number];
export const caso = (a: number, b = 0) => { let h = Math.imul(Math.round(a * 97) + 1, 374761393) ^ Math.imul(Math.round(b * 89) + 7, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** Collects faces: position, normal, tinta (tint + occlusion), modo (material, distance along the block, half its length, seed). */
export class Fab {
  P: number[] = []; N: number[] = []; C: number[] = []; M: number[] = []; I: number[] = []; tint: RGB = [1, 1, 1]; mode = PIETRA; ao = 1; seed = 0; half = 9;
  get n() { return this.P.length / 3; }
  v(p: V, n: V, u = 0, ao = this.ao) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(this.tint[0] * 127, this.tint[1] * 127, this.tint[2] * 127, ao * 255); this.M.push(this.mode, u, this.half, this.seed); return this.n - 1; }
  /** a b c d anticlockwise seen from outside; u along a-b (and d-c); darkness at the bottom (a b) and top. */
  quad(a: V, b: V, c: V, d: V, o: { u?: [number, number]; n?: V; na?: V; nb?: V; ao?: [number, number] } = {}) {
    let n = o.n; if (!n) { const e = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); }
    const [u0, u1] = o.u ?? [0, 0], [q0, q1] = o.ao ?? [this.ao, this.ao], na = o.na ?? n, nb = o.nb ?? n, k = this.v(a, na, u0, q0); this.v(b, nb, u1, q0); this.v(c, nb, u1, q1); this.v(d, na, u0, q1); this.I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  tri(a: V, b: V, c: V) { this.quad(a, b, c, c); this.I.length -= 3; }
  /** Box: centre, half sizes, turn about y; with a small chamfer round the top. */
  box(c: V, h: V, yaw = 0, bev = 0, down = false) {
    const s = Math.sin(yaw), k = Math.cos(yaw), at = (x: number, y: number, z: number) => [c[0] + x * k + z * s, c[1] + y, c[2] - x * s + z * k], [X, H, Z] = h, y1 = H - bev, r = [[-X, Z], [X, Z], [X, -Z], [-X, -Z]], i = [[-X + bev, Z - bev], [X - bev, Z - bev], [X - bev, -Z + bev], [-X + bev, -Z + bev]];
    for (let q = 0; q < 4; q++) { const a = r[q], b = r[(q + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2; this.quad(at(a[0], -H, a[1]), at(b[0], -H, b[1]), at(b[0], y1, b[1]), at(a[0], y1, a[1]), { u: [-l, l] }); if (bev) { const e = i[q], f = i[(q + 1) % 4]; this.quad(at(a[0], y1, a[1]), at(b[0], y1, b[1]), at(f[0], H, f[1]), at(e[0], H, e[1]), { u: [-l, l] }); } }
    const t = bev ? i : r; this.quad(at(t[0][0], H, t[0][1]), at(t[1][0], H, t[1][1]), at(t[2][0], H, t[2][1]), at(t[3][0], H, t[3][1]), { u: [-X, X] }); if (down) this.quad(at(r[3][0], -H, r[3][1]), at(r[2][0], -H, r[2][1]), at(r[1][0], -H, r[1][1]), at(r[0][0], -H, r[0][1]));
  }
  /** Turned piece about a vertical axis: profile [radius, height, occlusion?] from the bottom up; a repeated point makes a sharp edge. sides < 8 are flat. */
  lathe(x: number, y: number, z: number, prof: number[][], sides = 24, yaw = 0, sx = 1, sz = 1) {
    const flat = sides < 8, n = prof.length, slope = prof.map((_, k) => { const a = prof[Math.max(0, k - 1)], b = prof[Math.min(n - 1, k + 1)], p = prof[k], same = (u: number[], v: number[]) => u[0] === v[0] && u[1] === v[1], A = same(a, p) ? p : a, B = same(b, p) ? p : b; let dr = B[0] - A[0], dy = B[1] - A[1]; const l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
    for (let s = 0; s < sides; s++) { const a0 = yaw + s / sides * Math.PI * 2, a1 = yaw + (s + 1) / sides * Math.PI * 2, m = (a0 + a1) / 2; for (let k = 1; k < n; k++) { const p = prof[k - 1], q = prof[k]; if (p[0] === q[0] && p[1] === q[1]) continue; const at = (a: number, r: number[]) => [x + Math.sin(a) * r[0] * sx, y + r[1], z + Math.cos(a) * r[0] * sz], nr = (a: number, w: number[]) => { const b = flat ? m : a, v = [Math.sin(b) * w[0] / sx, w[1], Math.cos(b) * w[0] / sz], l = Math.hypot(...v) || 1; return v.map(c => c / l); }, w0 = flat ? [(q[1] - p[1]), -(q[0] - p[0])] : slope[k - 1], w1 = flat ? w0 : slope[k], u0 = m * .4;
        const i = this.v(at(a0, p), nr(a0, w0), u0, p[2] ?? this.ao); this.v(at(a1, p), nr(a1, w0), u0, p[2] ?? this.ao); this.v(at(a1, q), nr(a1, w1), u0, q[2] ?? this.ao); this.v(at(a0, q), nr(a0, w1), u0, q[2] ?? this.ao); if (p[0] > 1e-4) this.I.push(i, i + 1, i + 2); if (q[0] > 1e-4) this.I.push(i, i + 2, i + 3); } }
  }
  /** Round bar through points. */
  bar(pts: V[], r: number | number[], sides = 6) {
    const R = (k: number) => Array.isArray(r) ? r[k] : r; let prev: number[] | null = null; const up = new THREE.Vector3();
    for (let k = 0; k < pts.length; k++) { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); up.set(0, 1, 0); if (Math.abs(d.y) > .95) up.set(1, 0, 0); const e = new THREE.Vector3().crossVectors(up, d).normalize(), f = new THREE.Vector3().crossVectors(d, e), ring: number[] = []; for (let s = 0; s < sides; s++) { const t = s / sides * Math.PI * 2, n = [e.x * Math.cos(t) + f.x * Math.sin(t), e.y * Math.cos(t) + f.y * Math.sin(t), e.z * Math.cos(t) + f.z * Math.sin(t)]; ring.push(this.v([pts[k][0] + n[0] * R(k), pts[k][1] + n[1] * R(k), pts[k][2] + n[2] * R(k)], n)); } if (prev) for (let s = 0; s < sides; s++) { const q = (s + 1) % sides; this.I.push(prev[s], prev[q], ring[q], prev[s], ring[q], ring[s]); } prev = ring; }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.N), 3)); g.setAttribute('tinta', new THREE.BufferAttribute(Uint8Array.from(this.C, v => Math.max(0, Math.min(255, v))), 4, true)); g.setAttribute('modo', new THREE.BufferAttribute(new Float32Array(this.M), 4)); g.setIndex(this.I); g.computeBoundingSphere(); g.computeBoundingBox(); return g; }
}
