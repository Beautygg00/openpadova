import * as THREE from 'three';
export type V3 = [number, number, number];
export interface Ring { z: number; y: number; x?: number; w: number; t: number; b: number }
type Skin = [number, number, number];
export interface Paint { zone: number; u: number; v: number }
export class Shape {
  pos: number[] = []; nor: number[] = []; skin: number[] = []; info: number[] = []; idx: number[] = [];
  private vert(p: V3, s: Skin, paint: Paint, ao = 1) { this.pos.push(...p); this.nor.push(0, 0, 0); this.skin.push(...s); this.info.push(paint.zone, paint.u, paint.v, ao); return this.pos.length / 3 - 1; }
  private shade(from: number) {
    const p = this.pos, n = this.nor, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let k = from; k < this.idx.length; k += 3) {
      const i = this.idx[k] * 3, j = this.idx[k + 1] * 3, l = this.idx[k + 2] * 3;
      a.set(p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]); b.set(p[l] - p[i], p[l + 1] - p[i + 1], p[l + 2] - p[i + 2]); c.crossVectors(a, b);
      for (const q of [i, j, l]) { n[q] += c.x; n[q + 1] += c.y; n[q + 2] += c.z; }
    }
  }
  grid(nu: number, nv: number, at: (u: number, v: number) => { p: V3; s: Skin; paint: Paint; ao?: number }, wrap = false, flip = false) {
    const from = this.idx.length, ids: number[][] = [];
    for (let i = 0; i <= nu; i++) { ids.push([]); for (let j = 0; j <= (wrap ? nv - 1 : nv); j++) { const q = at(i / nu, j / nv); ids[i].push(this.vert(q.p, q.s, q.paint, q.ao)); } }
    const id = (i: number, j: number) => ids[i][wrap ? j % nv : j];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
      if (flip) this.idx.push(a, c, b, a, d, c); else this.idx.push(a, b, c, a, c, d);
    }
    this.shade(from);
  }
  loft(rings: Ring[], nu: number, nv: number, skin: (t: number, a: number) => Skin, paint: (t: number, down: number, a: number) => Paint, ao?: (t: number, down: number) => number) {
    const at = (t: number): Ring => {
      const n = rings.length - 1, s = Math.min(t * n, n - 1e-4), i = Math.floor(s), f = s - i, P = (k: number) => rings[Math.max(0, Math.min(n, k))];
      const cr = (key: 'z' | 'y' | 'x' | 'w' | 't' | 'b') => { const a = P(i - 1)[key] ?? 0, b = P(i)[key] ?? 0, c = P(i + 1)[key] ?? 0, d = P(i + 2)[key] ?? 0; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); };
      return { z: cr('z'), y: cr('y'), x: cr('x'), w: Math.max(0, cr('w')), t: Math.max(0, cr('t')), b: Math.max(0, cr('b')) };
    };
    this.grid(nu, nv, (u, v) => {
      const r = at(u), a = v * Math.PI * 2, e = 1e-3, p = at(Math.max(0, u - e)), q = at(Math.min(1, u + e));
      let ty = q.y - p.y, tz = q.z - p.z; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
      const shut = u === 0 || u === 1 ? .04 : 1, up = Math.cos(a), side = Math.sin(a), h = up * (up > 0 ? r.t : r.b) * shut, down = (1 - up) / 2;
      return { p: [(r.x ?? 0) + side * r.w * shut, r.y + h * tz, r.z - h * ty], s: skin(u, a), paint: paint(u, down, a), ao: ao ? ao(u, down) : 1 - .28 * Math.max(0, down - .6) / .4 };
    }, true);
  }
  sheet(nu: number, nv: number, at: (u: number, v: number) => V3, thick: (u: number, v: number) => number, skin: (u: number, v: number) => Skin, paint: (u: number, v: number, under: boolean) => Paint, mirror = false) {
    for (const under of [false, true]) this.grid(nu, nv, (u, v) => {
      const p = at(u, v); p[1] += (under ? -.5 : .5) * thick(u, v);
      return { p, s: skin(u, v), paint: paint(u, v, under) };
    }, false, under !== mirror);
  }
  tube(a: V3, b: V3, ra: number, rb: number, sides: number, skin: Skin, zone: number, ends = true) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), x = new THREE.Vector3(1, 0, 0); if (Math.abs(d.x) > Math.abs(d.y) + Math.abs(d.z)) x.set(0, 1, 0);
    const y = new THREE.Vector3().crossVectors(d, x).normalize(); x.crossVectors(y, d).normalize();
    this.grid(ends ? 3 : 1, sides, (u, v) => {
      const t = ends ? [0, .02, .98, 1][Math.round(u * 3)] : u, r = (ra + (rb - ra) * t) * (ends && (u === 0 || u === 1) ? .1 : 1), w = v * Math.PI * 2;
      return { p: [a[0] + d.x * t + (x.x * Math.cos(w) + y.x * Math.sin(w)) * r, a[1] + d.y * t + (x.y * Math.cos(w) + y.y * Math.sin(w)) * r, a[2] + d.z * t + (x.z * Math.cos(w) + y.z * Math.sin(w)) * r], s: skin, paint: { zone, u: t, v: v } };
    }, true, true);
  }
  ball(c: V3, rx: number, ry: number, rz: number, n: number, skin: Skin, zone: number) {
    this.grid(Math.max(3, n >> 1), n, (u, v) => { const a = u * Math.PI, w = v * Math.PI * 2, s = Math.sin(a); return { p: [c[0] + Math.sin(w) * s * rx, c[1] + Math.cos(a) * ry, c[2] + Math.cos(w) * s * rz], s: skin, paint: { zone, u, v: zone === 0 ? .9 : v } }; }, true);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), n = this.nor;
    for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('skin', new THREE.Float32BufferAttribute(this.skin, 3)); g.setAttribute('info', new THREE.Float32BufferAttribute(this.info, 4)); g.setIndex(this.idx); return g;
  }
}
