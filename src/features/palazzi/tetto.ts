import earcut from 'earcut'; import { M, type RGB, type V3, type Zuppa } from './pen';
/** Falde come nello scheletro dritto: quota = pendenza × distanza dalla gronda più vicina, ogni gronda valida nella sua striscia.
 *  Si ritagliano solo poligoni convessi (triangoli della pianta), così non si rompe su nessuna forma. */
type P2 = [number, number]; type Semi = [number, number, number];
interface Gronda { k: number; a: P2; b: P2; ux: number; uz: number; nx: number; nz: number; c: number; L: number; lim: Semi[] }
export interface Lato { a: P2; b: P2; gronda: boolean; sporto: number }
const val = (h: Semi, p: P2) => h[0] * p[0] + h[1] * p[1] + h[2];
const area = (p: P2[]) => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; s += p[i][0] * q[1] - q[0] * p[i][1]; } return s / 2; };
function taglia(p: P2[], h: Semi): [P2[], P2[]] {
  const si: P2[] = [], no: P2[] = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = val(h, a), w = val(h, b); if (u >= 0) si.push(a); if (u <= 0) no.push(a); if (u > 0 && w < 0 || u < 0 && w > 0) { const t = u / (u - w), q: P2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; si.push(q); no.push(q); } }
  const ok = (q: P2[]) => q.length > 2 && Math.abs(area(q)) > 1e-4 ? q : []; return [ok(si), ok(no)];
}
function togli(p: P2[], R: Semi[]): P2[][] { const out: P2[][] = []; let c = p; for (const h of R) { const [si, no] = taglia(c, h); if (no.length) out.push(no); c = si; if (!c.length) return [p]; } return out; }
export class Tetto {
  G: Gronda[] = []; lati: Lato[][] = []; tri: P2[][] = []; piatto: P2[] = []; giri: P2[][];
  constructor(giri: P2[][], tipi: boolean[][], sporti: number[][], public y: number, public pend: number, public tetto: number) {
    // giri: fuori con l'interno a sinistra di (−dz,dx); i cortili al contrario
    this.giri = []; giri.forEach((r, g) => {
      let q = r.map((p, i) => ({ p, e: tipi[g][i], s: sporti[g][i] })); for (let pass = 0; pass < 2; pass++) q = q.filter((c, i) => { const a = q[(i + q.length - 1) % q.length], b = q[(i + 1) % q.length]; if (q.length < 4 || a.e !== c.e || i % 2 !== pass % 2) return true; const dx = b.p[0] - a.p[0], dz = b.p[1] - a.p[1], l = Math.hypot(dx, dz) || 1; return Math.abs((c.p[0] - a.p[0]) * dz - (c.p[1] - a.p[1]) * dx) / l > .1; });
      this.giri.push(q.map(c => c.p)); this.lati.push(q.map((c, i) => ({ a: c.p, b: q[(i + 1) % q.length].p, gronda: c.e, sporto: c.s })));
    });
    if (!this.lati.some(r => r.some(l => l.gronda))) for (const l of this.lati[0]) l.gronda = true;
    let k = 0; for (const r of this.lati) r.forEach((l, i) => {
      const L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]); if (!l.gronda || L < .05) return; const ux = (l.b[0] - l.a[0]) / L, uz = (l.b[1] - l.a[1]) / L, nx = -uz, nz = ux, g: Gronda = { k: k++, a: l.a, b: l.b, ux, uz, nx, nz, c: -(nx * l.a[0] + nz * l.a[1]), L, lim: [[nx, nz, -(nx * l.a[0] + nz * l.a[1]) + 1e-6]] };
      for (const s of [0, 1]) {
        const o = r[(i + (s ? 1 : r.length - 1)) % r.length], v = s ? l.b : l.a, ol = Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) || 1, wx = (o.b[0] - o.a[0]) / ol, wz = (o.b[1] - o.a[1]) / ol, giro = s ? ux * wz - uz * wx : wx * uz - wz * ux, reflex = giro < -.02, sg = s ? -1 : 1;
        if (!o.gronda) { const e = 14; g.lim.push([ux * sg, uz * sg, -(ux * v[0] + uz * v[1]) * sg + e]); continue; }
        if (!reflex) { g.lim.push([ux * sg, uz * sg, -(ux * v[0] + uz * v[1]) * sg]); continue; }
        // rientranza: fino alla bisettrice
        const bx = nx - wz, bz = nz + wx, m: P2 = [bx, bz]; let h: Semi = [-m[1], m[0], 0]; if (h[0] * ux * sg + h[1] * uz * sg < 0) h = [-h[0], -h[1], 0]; h[2] = -(h[0] * v[0] + h[1] * v[1]); g.lim.push(h);
      } this.G.push(g);
    });
    const flat: number[] = [], buchi: number[] = []; this.giri.forEach((r, i) => { if (i) buchi.push(flat.length / 2); for (const p of r) flat.push(p[0], p[1]); }); const t = earcut(flat, buchi); for (let i = 0; i < t.length; i += 3) { const q = [0, 1, 2].map(j => [flat[t[i + j] * 2], flat[t[i + j] * 2 + 1]] as P2); if (Math.abs(area(q)) > .003) this.tri.push(q); }
  }
  d(g: Gronda, p: P2) { return g.nx * p[0] + g.nz * p[1] + g.c; }
  dist(p: P2): number { let m = 1e9; for (const g of this.G) { const d = this.d(g, p); if (d < m && d > -.01 && g.lim.every(h => val(h, p) >= -1e-3)) m = d; } if (m > 1e8) { for (const g of this.G) m = Math.min(m, Math.max(0, this.d(g, p))); } return Math.min(m, this.tetto); }
  quota(p: P2) { return this.y + Math.max(0, this.dist(p)) * this.pend; }
  dentro(p: P2): boolean { let o = false; for (const r of this.giri) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > p[1] !== r[j][1] > p[1] && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) o = !o; return o; }
  falde(Z: Zuppa, col: RGB) {
    const s = this.pend, m = Math.hypot(1, s), up = (g: Gronda): V3 => [-g.nx * s / m, 1 / m, -g.nz * s / m], C: RGB = [col[0] * .5, col[1] * .5, col[2] * .5];
    for (const T of this.tri) {
      const lung = Math.max(...T.map((p, i) => Math.hypot(p[0] - T[(i + 1) % 3][0], p[1] - T[(i + 1) % 3][1]))), U = Math.min(this.tetto, Math.min(...T.map(p => this.dist(p))) + lung) + .01, near = this.G.filter(g => Math.min(...T.map(p => this.d(g, p))) <= U && g.lim.every(h => T.some(p => val(h, p) > 0)));
      Z.tinta(M.tinta, C); { const o = T.map(p => Z.vert([p[0], this.y - .03, p[1]], [0, 1, 0])); Z.giro(o[0], o[1], o[2], [0, 1, 0]); }
      Z.tinta(M.coppi, col); let pezzi: P2[][];
      for (const g of near) {
        let q = T; for (const h of g.lim) { q = taglia(q, h)[0]; if (!q.length) break; } if (!q.length) continue; pezzi = [q];
        if (this.tetto < 1e8) pezzi = pezzi.map(p => taglia(p, [-g.nx, -g.nz, this.tetto - g.c])[0]).filter(p => p.length);
        for (const j of near) { if (j === g || !pezzi.length) continue; const R: Semi[] = [[g.nx - j.nx, g.nz - j.nz, g.c - j.c + (j.k < g.k ? 1e-7 : -1e-7)], ...j.lim]; pezzi = pezzi.flatMap(p => togli(p, R)); }
        const n = up(g); for (const p of pezzi) { Z.ventaglio(p.map(q => [q[0], this.y + s * this.d(g, q), q[1]] as V3), n); this.colmi(Z, p, g, col); }
      }
      if (this.tetto < 1e8) { let r: P2[][] = [T]; for (const g of near) r = r.flatMap(p => togli(p, [[-g.nx, -g.nz, this.tetto - g.c], ...g.lim])); Z.tinta(M.ghiaia, [150, 142, 130]); for (const p of r) if (p.length > 2 && this.dist(mezzo(p)) > this.tetto - .02) Z.ventaglio(p.map(q => [q[0], this.y + s * this.tetto, q[1]] as V3), [0, 1, 0]); }
    }
  }
  /** Tegole di colmo dove due falde si incontrano in cima. */
  private colmi(Z: Zuppa, p: P2[], g: Gronda, col: RGB) {
    const e = .07; for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .35) continue; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, w = area(p) > 0 ? 1 : -1, ox = (b[1] - a[1]) / l * w, oz = -(b[0] - a[0]) / l * w, q: P2 = [mx + ox * e, mz + oz * e], dq = this.d(g, q), v = this.dist(q); if (!(v < dq - .004) || !this.dentro(q) || v > this.tetto - .1) continue;
      if (Math.abs(this.d(g, [mx, mz]) - this.dist([mx, mz])) > .05) continue; const j = this.G.find(h => Math.abs(this.d(h, q) - v) < 1e-4); if (!j || j.k < g.k || (j.nx * ox + j.nz * oz) > .5 && g.nx * ox + g.nz * oz > .5) continue;
      const h = (r: P2) => this.y + this.pend * this.d(g, r) + .09, r = .13, c: RGB = [col[0] * .93, col[1] * .93, col[2] * .93], A: V3 = [a[0], h(a), a[1]], B: V3 = [b[0], h(b), b[1]]; Z.tinta(M.tinta, c);
      for (const s of [1, -1]) { const n: V3 = [ox * s * .6, .8, oz * s * .6]; Z.quad(A, B, [B[0] + ox * r * s, B[1] - .11, B[2] + oz * r * s], [A[0] + ox * r * s, A[1] - .11, A[2] + oz * r * s], n); } Z.tinta(M.coppi, col);
    }
  }
  /** Lo sporto: falda che esce dal muro, sotto le tavole, davanti il canale di gronda. */
  sporti(Z: Zuppa, col: RGB, sotto: RGB, canale: RGB) {
    const s = this.pend, m = Math.hypot(1, s);
    for (const r of this.lati) r.forEach((l, i) => {
      const L = Math.hypot(l.b[0] - l.a[0], l.b[1] - l.a[1]); if (!l.gronda || L < .05 || !l.sporto) return; const ux = (l.b[0] - l.a[0]) / L, uz = (l.b[1] - l.a[1]) / L, ox = uz, oz = -ux, o = l.sporto;
      const fuori = (f: number): P2 => { const w = r[(i + (f ? 1 : r.length - 1)) % r.length], v = f ? l.b : l.a, p: P2 = [v[0] + ox * o, v[1] + oz * o]; if (!w.gronda || !w.sporto) return p; const wl = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1, wx = (w.b[0] - w.a[0]) / wl, wz = (w.b[1] - w.a[1]) / wl, den = ux * wz - uz * wx; if (Math.abs(den) < .15) return p; const qx = v[0] + wz * w.sporto - p[0], qz = v[1] - wx * w.sporto - p[1], t = (qx * wz - qz * wx) / den; return Math.abs(t) > 2.5 * o ? p : [p[0] + ux * t, p[1] + uz * t]; };
      const A = fuori(0), B = fuori(1), y0 = this.y, y1 = this.y - s * o, P = (p: P2, y: number): V3 => [p[0], y, p[1]], n: V3 = [ox * s / m, 1 / m, oz * s / m]; Z.tinta(M.coppi, col); Z.quad(P(l.a, y0), P(l.b, y0), P(B, y1), P(A, y1), n);
      const g = Z.ao; Z.ao = .5; Z.tinta(M.legno, sotto); Z.quad(P(l.a, y0 - .1), P(l.b, y0 - .1), P(B, y1 - .07), P(A, y1 - .07), [0, -1, 0], [0, 0, L, 0, L, o, 0, o]); Z.ao = g;
      Z.tinta(M.ferro, canale); const G: P2[] = [[-.02, .03], [-.01, -.09], [.06, -.13], [.13, -.09], [.145, .03]]; for (let k = 1; k < G.length; k++) { const q = (p: P2, w: P2): V3 => [p[0] + ox * w[0], y1 - .02 + w[1], p[1] + oz * w[0]], dn = G[k][0] - G[k - 1][0], dy = G[k][1] - G[k - 1][1], e = Math.hypot(dn, dy), nn: V3 = [ox * -dy / e * (k > 1 ? -1 : 1), -dn / e, oz * -dy / e * (k > 1 ? -1 : 1)]; if (k > 2) { nn[0] = ox * .8; nn[2] = oz * .8; nn[1] = -.5; } Z.quad(q(A, G[k - 1]), q(B, G[k - 1]), q(B, G[k]), q(A, G[k]), nn); }
    });
  }
  /** Profilo della cima di un muro senza gronda, da a a b: [t, quota]. */
  cima(a: P2, b: P2): [number, number][] {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], T = [0, 1], N = Math.min(14, this.G.length), f = this.G.map(g => [this.d(g, a), this.d(g, b)] as const); if (N < 15) for (let i = 0; i < f.length && i < 40; i++) { for (let j = 0; j < i; j++) { const u = f[i][0] - f[j][0], w = f[i][1] - f[j][1]; if (u * w < 0) T.push(u / (u - w)); } if (this.tetto < 1e8) { const u = f[i][0] - this.tetto, w = f[i][1] - this.tetto; if (u * w < 0) T.push(u / (u - w)); } }
    T.sort((x, y) => x - y); const o: [number, number][] = []; for (const t of T) { const e = Math.min(Math.max(t, .001), .999), h = this.quota(at(e)); if (o.length && t * L - o[o.length - 1][0] < .03) continue; o.push([t * L, h]); if (o.length > 2) { const [p, q, r] = o.slice(-3), w = p[1] + (r[1] - p[1]) * (q[0] - p[0]) / (r[0] - p[0]); if (Math.abs(w - q[1]) < .012) o.splice(-2, 1); } } if (o[o.length - 1][0] < L - .001) o.push([L, this.quota(at(.999))]); return o;
  }
}
export const mezzo = (p: P2[]): P2 => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
