import { Grow, type Mesh } from '../../core/tile';
export type V3 = [number, number, number]; export type RGB = [number, number, number];
/** Materie, come le conosce material.ts. */
export const M = { intonaco: 0, mattone: 1, pietra: 2, bugne: 3, coppi: 4, scuro: 5, vetro: 6, porta: 7, ferro: 8, lastre: 9, vetrina: 10, tinta: 11, disegno: 12, tela: 13, insegna: 14, grata: 15, fasce: 16, archi: 17, ghiaia: 18, legno: 19, cancello: 20, striscia: 21 } as const;
/** Triangoli raccolti: una sola mesh per tessera. La tinta e i quattro numeri di `i` valgono finché non cambiano. */
export class Zuppa {
  P = new Grow<Float32Array>(Float32Array, 1 << 16); N = new Grow<Int8Array>(Int8Array, 1 << 16); C = new Grow<Uint8Array>(Uint8Array, 1 << 16); X = new Grow<Uint8Array>(Uint8Array, 1 << 16); U = new Grow<Float32Array>(Float32Array, 1 << 15); I = new Grow<Uint32Array>(Uint32Array, 1 << 16);
  v = 0; c: RGB = [255, 255, 255]; id = 0; i: [number, number, number, number] = [0, 0, 0, 0]; ao = 1; seme = 0;
  tinta(id: number, c: RGB, a = 0, b = 0, d = 0) { this.id = id; this.c = c; this.i[0] = a; this.i[1] = this.seme; this.i[2] = b; this.i[3] = d; return this; }
  vert(p: V3, n: V3, u = 0, w = 0, sotto = this.i[0], ao = this.ao) {
    this.P.need(3); this.N.need(4); this.C.need(4); this.X.need(4); this.U.need(2); const { P, N, C, X, U, c, i } = this;
    P.a[P.n++] = p[0]; P.a[P.n++] = p[1]; P.a[P.n++] = p[2]; N.a[N.n++] = n[0] * 127; N.a[N.n++] = n[1] * 127; N.a[N.n++] = n[2] * 127; N.a[N.n++] = ao * 127;
    C.a[C.n++] = c[0]; C.a[C.n++] = c[1]; C.a[C.n++] = c[2]; C.a[C.n++] = this.id; X.a[X.n++] = sotto; X.a[X.n++] = i[1]; X.a[X.n++] = i[2]; X.a[X.n++] = i[3]; U.a[U.n++] = u; U.a[U.n++] = w; return this.v++;
  }
  /** Giro a,b,c orientato dalla parte di n. */
  giro(a: number, b: number, c: number, n: V3) {
    const P = this.P.a, i = a * 3, j = b * 3, k = c * 3, ux = P[j] - P[i], uy = P[j + 1] - P[i + 1], uz = P[j + 2] - P[i + 2], vx = P[k] - P[i], vy = P[k + 1] - P[i + 1], vz = P[k + 2] - P[i + 2];
    const s = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2]; this.I.need(3); const I = this.I; I.a[I.n++] = a; if (s >= 0) { I.a[I.n++] = b; I.a[I.n++] = c; } else { I.a[I.n++] = c; I.a[I.n++] = b; }
  }
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, uv: number[] = Q01, nb = n, nc = n, nd = n, sotto?: number[], ao?: number[]) {
    const s = this.i[0], g = this.ao, A = this.vert(a, n, uv[0], uv[1], sotto ? sotto[0] : s, ao ? ao[0] : g), B = this.vert(b, nb, uv[2], uv[3], sotto ? sotto[1] : s, ao ? ao[1] : g), C = this.vert(c, nc, uv[4], uv[5], sotto ? sotto[2] : s, ao ? ao[2] : g), D = this.vert(d, nd, uv[6], uv[7], sotto ? sotto[3] : s, ao ? ao[3] : g); this.giro(A, B, C, n); this.giro(A, C, D, n);
  }
  ventaglio(p: V3[], n: V3) { const o = p.map(q => this.vert(q, n)); for (let k = 2; k < o.length; k++) this.giro(o[0], o[k - 1], o[k], n); }
  mesh(): Mesh | null { return this.v ? { attrs: { position: { array: this.P.done(), size: 3 }, normal: { array: this.N.done(), size: 4, norm: true }, color: { array: this.C.done(), size: 4, norm: true }, info: { array: this.X.done(), size: 4, norm: true }, uv: { array: this.U.done(), size: 2 } }, index: this.I.done() } : null; }
}
const Q01 = [0, 0, 1, 0, 1, 1, 0, 1];
export const [FRONTE, SOPRA, SOTTO, DA, A] = [1, 2, 4, 8, 16], TUTTE = 31;
/** Un piano verticale su cui disegnare: t metri lungo il muro (visto da fuori cresce verso sinistra), y quota, o sporgenza. */
export class Muro {
  nx: number; nz: number; n: V3; m: V3; tn: V3; tm: V3;
  constructor(public Z: Zuppa, public x: number, public z: number, public tx: number, public tz: number, public L: number) { this.nx = tz; this.nz = -tx; this.n = [this.nx, 0, this.nz]; this.m = [-this.nx, 0, -this.nz]; this.tn = [tx, 0, tz]; this.tm = [-tx, 0, -tz]; }
  dentro(d: number) { return new Muro(this.Z, this.x - this.nx * d, this.z - this.nz * d, this.tx, this.tz, this.L); }
  su(Z: Zuppa) { return new Muro(Z, this.x, this.z, this.tx, this.tz, this.L); }
  p(t: number, y: number, o = 0): V3 { return [this.x + this.tx * t + this.nx * o, y, this.z + this.tz * t + this.nz * o]; }
  dir(t: number, y: number, o: number): V3 { return [this.tx * t + this.nx * o, y, this.tz * t + this.nz * o]; }
  /** sb, sa: quanto cola lo sporco in basso e in alto. */
  rett(t0: number, t1: number, y0: number, y1: number, o = 0, uv?: number[], sb = 0, sa = 0) { if (t1 - t0 < .004 || y1 - y0 < .004) return; this.Z.quad(this.p(t0, y0, o), this.p(t1, y0, o), this.p(t1, y1, o), this.p(t0, y1, o), this.n, uv ?? [1, 0, 0, 0, 0, 1, 1, 1], this.n, this.n, this.n, sb || sa ? [sb, sb, sa, sa] : undefined); }
  cassa(t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, f = FRONTE | SOPRA | SOTTO | DA | A) {
    const { Z } = this, p = (t: number, y: number, o: number) => this.p(t, y, o); if (f & FRONTE) this.rett(t0, t1, y0, y1, o1); if (f & SOPRA) Z.quad(p(t0, y1, o0), p(t1, y1, o0), p(t1, y1, o1), p(t0, y1, o1), [0, 1, 0]); if (f & SOTTO) { const g = Z.ao; Z.ao = g * .7; Z.quad(p(t0, y0, o0), p(t1, y0, o0), p(t1, y0, o1), p(t0, y0, o1), [0, -1, 0]); Z.ao = g; }
    if (f & DA) Z.quad(p(t0, y0, o0), p(t0, y0, o1), p(t0, y1, o1), p(t0, y1, o0), this.tm); if (f & A) Z.quad(p(t1, y0, o0), p(t1, y0, o1), p(t1, y1, o1), p(t1, y1, o0), this.tn);
  }
  /** Cella di muro T0..T1, Y0..Y1 con un'apertura a..b, da y0 all'imposta ys, arco alto ry; `spes` lo spessore della spalletta. */
  cella(T0: number, T1: number, Y0: number, Y1: number, a: number, b: number, y0: number, ys: number, ry: number, spes: number, k: { N?: number; acuto?: boolean; spalla?: () => void; muro?: () => void; soglia?: boolean; /** in alto: il davanzale non si vede da sotto */ senza?: boolean; cola?: number } = {}) {
    const { Z } = this, base = Y0 >= y0 - .002; this.rett(T0, a, Y0, Y1); this.rett(b, T1, Y0, Y1); if (!base) this.rett(a - 0, b, Y0, y0, 0, undefined, 0, k.cola ?? 150);
    const Q = curva(a, b, ys, ry, k.acuto ? 1 : 0, k.N ?? 8); for (let i = 1; i < Q.length; i++) { const [t0, h0] = Q[i - 1], [t1, h1] = Q[i]; Z.quad(this.p(t0, h0), this.p(t1, h1), this.p(t1, Y1), this.p(t0, Y1), this.n); }
    if (!spes) return; k.spalla?.(); const g = Z.ao; Z.ao = g * .78; Z.quad(this.p(a, y0), this.p(a, y0, -spes), this.p(a, ys, -spes), this.p(a, ys), this.tn); Z.quad(this.p(b, y0), this.p(b, y0, -spes), this.p(b, ys, -spes), this.p(b, ys), this.tm);
    const cx = (a + b) / 2, rx = (b - a) / 2, nor = (t: number, h: number): V3 => { if (ry < .01) return [0, -1, 0]; const u = -(t - cx) / (rx * rx), w = -(h - ys) / (ry * ry), l = Math.hypot(u, w) || 1; return this.dir(u / l, w / l, 0); };
    for (let i = 1; i < Q.length; i++) { const [t0, h0] = Q[i - 1], [t1, h1] = Q[i], n0 = nor(t0, h0), n1 = nor(t1, h1); Z.quad(this.p(t0, h0), this.p(t0, h0, -spes), this.p(t1, h1, -spes), this.p(t1, h1), n0, undefined, n0, n1, n1); } if ((!base || k.soglia) && !k.senza) Z.quad(this.p(a, y0), this.p(b, y0), this.p(b, y0, -spes), this.p(a, y0, -spes), [0, 1, 0]); Z.ao = g; k.muro?.();
  }
  /** Fascia che gira attorno all'apertura (anche ad arco), larga s, sporgente o. */
  cornice(a: number, b: number, y0: number, ys: number, ry: number, s: number, o: number, acuto = false, N = 8, gambe = true, piatta = false) {
    const { Z } = this, f = piatta ? 0 : DA | A; if (gambe) { this.cassa(a - s, a, y0, ys, 0, o, FRONTE | f & DA); this.cassa(b, b + s, y0, ys, 0, o, FRONTE | f & A); } if (ry < .01) { this.cassa(a - s, b + s, ys, ys + s, 0, o, FRONTE | f); return; }
    const Q = curva(a, b, ys, ry, acuto ? 1 : 0, N), E = curva(a - s, b + s, ys, ry + s, acuto ? 1 : 0, N), cx = (a + b) / 2; for (let i = 1; i < Q.length; i++) { const p = (q: number[], z: number) => this.p(q[0], q[1], z), m = (q: number[]) => { const l = Math.hypot(q[0] - cx, q[1] - ys) || 1; return this.dir((q[0] - cx) / l, (q[1] - ys) / l, 0); }; Z.quad(p(Q[i - 1], o), p(E[i - 1], o), p(E[i], o), p(Q[i], o), this.n); if (!piatta) Z.quad(p(E[i - 1], 0), p(E[i - 1], o), p(E[i], o), p(E[i], 0), m(E[i - 1]), undefined, m(E[i - 1]), m(E[i]), m(E[i])); }
  }
  /** Lastra piena della forma dell'apertura, con uv 0..1. */
  pieno(a: number, b: number, y0: number, ys: number, ry: number, o: number, acuto = false, N = 8) {
    if (ry < .01) { this.rett(a, b, y0, ys, o); return; } const { Z } = this, Q = curva(a, b, ys, ry, acuto ? 1 : 0, N), H = ys + ry - y0, W = b - a; for (let i = 1; i < Q.length; i++) { const [t0, h0] = Q[i - 1], [t1, h1] = Q[i], u = (t: number) => (b - t) / W, w = (h: number) => (h - y0) / H; Z.quad(this.p(t0, y0, o), this.p(t1, y0, o), this.p(t1, h1, o), this.p(t0, h0, o), this.n, [u(t0), 0, u(t1), 0, u(t1), w(h1), u(t0), w(h0)]); }
  }
  /** Fusto tondo verticale. */
  fusto(t: number, o: number, y0: number, y1: number, r0: number, r1 = r0, N = 10, coperchio = false) {
    const { Z } = this; for (let i = 0; i < N; i++) { const a = 2 * Math.PI * i / N, b = 2 * Math.PI * (i + 1) / N, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), n0 = this.dir(ca, (r0 - r1) / Math.max(y1 - y0, .01) * .7, sa), n1 = this.dir(cb, (r0 - r1) / Math.max(y1 - y0, .01) * .7, sb); for (const n of [n0, n1]) { const l = Math.hypot(...n); n[0] /= l; n[1] /= l; n[2] /= l; } Z.quad(this.p(t + ca * r0, y0, o + sa * r0), this.p(t + cb * r0, y0, o + sb * r0), this.p(t + cb * r1, y1, o + sb * r1), this.p(t + ca * r1, y1, o + sa * r1), n0, undefined, n1, n1, n0); }
    if (coperchio) Z.ventaglio(Array.from({ length: N }, (_, i) => this.p(t + Math.cos(2 * Math.PI * i / N) * r1, y1, o + Math.sin(2 * Math.PI * i / N) * r1)), [0, 1, 0]);
  }
}
/** Punti dell'arco da a a b: mezzo tondo (o ribassato) oppure acuto. */
export function curva(a: number, b: number, ys: number, ry: number, acuto: number, N: number): [number, number][] {
  if (ry < .01) return [[a, ys], [b, ys]]; const c = (a + b) / 2, r = (b - a) / 2, o: [number, number][] = []; for (let i = 0; i <= N; i++) { const u = -Math.cos(Math.PI * i / N), h = acuto ? Math.sqrt(Math.max(0, 4 - (1 + Math.abs(u)) ** 2)) / 1.7320508 : Math.sqrt(Math.max(0, 1 - u * u)); o.push([c + u * r, ys + h * ry]); } return o;
}
/** Numeri a caso, sempre gli stessi per la stessa casa. */
export const dado = (id: number) => { let s = (Math.imul(id ^ 0x5bd1e995, 0x2545f491) >>> 0) || 1; const f = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; f(); f(); f(); return f; };
