/** One body of the Translohr STE3, built round the origin: z forward, y up from the road. */
export interface Forma { P: number[]; N: number[]; C: number[]; M: number[]; I: number[] }
type V = [number, number, number]; type Tinta = [number, number, number];
const BLU: Tinta = [.008, .021, .095], SCURO: Tinta = [.012, .014, .02], VETRO: Tinta = [.034, .042, .05], GRIGIO: Tinta = [.11, .115, .12], TETTO: Tinta = [.022, .028, .05], CHIARO: Tinta = [.55, .57, .6], GOMMA: Tinta = [.014, .014, .015], BIANCO: Tinta = [1, .95, .85], ROSSO: Tinta = [.8, .02, .015], AMBRA: Tinta = [.7, .25, .02];
/** Half width and height of the outline, from the skirt to the middle of the roof, with what each strip is made of. */
const PROFILO: [number, number][] = [[1.0, .2], [1.08, .3], [1.1, .5], [1.1, .98], [1.1, 1.04], [1.085, 1.7], [1.06, 2.28], [1.03, 2.5], [.97, 2.65], [.82, 2.76], [.5, 2.81], [0, 2.82]];
export function modulo(len: number, muso: -1 | 0 | 1): Forma {
  const f: Forma = { P: [], N: [], C: [], M: [], I: [] }, h = len / 2;
  const quad = (a: V, b: V, c: V, d: V, t: Tinta, rough = .3, luce = 0) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1e-7) n = [w[1] * v[2] - w[2] * v[1], w[2] * v[0] - w[0] * v[2], w[0] * v[1] - w[1] * v[0]]; const l = Math.hypot(...n) || 1, k = f.P.length / 3;
    for (const p of [a, b, c, d]) { f.P.push(...p); f.N.push(n[0] / l, n[1] / l, n[2] / l); f.C.push(...t); f.M.push(rough, luce); } f.I.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, t: Tinta, r = .6) => { quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t, r); quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], t, r); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], t, r); quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], t, r); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], t, r); };
  /* the nose: u 0..1 over its last 1.5 m; the glass leans back, the plan rounds in */
  const NASO = 1.5, avanti = (y: number) => y < 1.0 ? (y < .5 ? -.12 * (1 - (y - .2) / .3) : 0) : -.62 * Math.pow((y - 1) / 1.8, 1.35), punto = (i: number, side: number, z: number, u: number): V => { const [x, y] = PROFILO[i], s = muso || 1; return [side * x * (1 - .3 * u * u), y, s * (z + avanti(y) * u)]; };
  const zs = [-h, h - (muso ? NASO : 0)], tint = (i: number): [Tinta, number, number] => i < 3 ? [BLU, .28, 0] : i === 3 ? [CHIARO, .4, 0] : i < 6 ? [VETRO, .07, .5] : i < 8 ? [BLU, .28, 0] : [TETTO, .5, 0];
  const lato = (z0: number, z1: number, u0: number, u1: number) => { for (let i = 0; i + 1 < PROFILO.length; i++) for (const side of [1, -1]) { const a = punto(i, side, z0, u0), b = punto(i, side, z1, u1), c = punto(i + 1, side, z1, u1), d = punto(i + 1, side, z0, u0), [t, r, l] = tint(i); side * (muso || 1) > 0 ? quad(b, a, d, c, t, r, l) : quad(a, b, c, d, t, r, l); } };
  lato(zs[0], zs[1], 0, 0);
  if (muso) {
    const N = 6; for (let k = 0; k < N; k++) { const g = (q: number) => Math.sin(q / N * Math.PI / 2); lato(zs[1] + NASO * g(k), zs[1] + NASO * g(k + 1), Math.pow(k / N, 1.3), Math.pow((k + 1) / N, 1.3)); }
    for (let i = 0; i + 1 < PROFILO.length; i++) { const a = punto(i, -1, h, 1), b = punto(i, 1, h, 1), c = punto(i + 1, 1, h, 1), d = punto(i + 1, -1, h, 1), vetro = i >= 3 && i < 8, t = vetro ? VETRO : i < 3 ? BLU : TETTO; muso > 0 ? quad(a, b, c, d, t, vetro ? .06 : .3, vetro ? .25 : 0) : quad(b, a, d, c, t, vetro ? .06 : .3, vetro ? .25 : 0); }
    for (const x of [-.55, .55]) { const z = muso * (h + .012), w = .13, m = muso; const L = (y0: number, y1: number, t: Tinta, l: number) => m > 0 ? quad([x - w, y0, z], [x + w, y0, z], [x + w, y1, z], [x - w, y1, z], t, .2, l) : quad([x + w, y0, z], [x - w, y0, z], [x - w, y1, z], [x + w, y1, z], t, .2, l); L(.6, .74, m > 0 ? BIANCO : ROSSO, 1); L(.77, .84, AMBRA, 0); }
    /* wiper and the black mask under the glass */
    const z = muso * (h - .02); box(-.02, 1.05, Math.min(z, z + muso * .03), .02, 1.7, Math.max(z, z + muso * .03), GOMMA);
  }
  const chiudi = (z: number, d: number) => { for (let i = 0; i + 1 < PROFILO.length; i++) { const [x0, y0] = PROFILO[i], [x1, y1] = PROFILO[i + 1]; d > 0 ? quad([-x0, y0, z], [x0, y0, z], [x1, y1, z], [-x1, y1, z], SCURO, .8) : quad([x0, y0, z], [-x0, y0, z], [-x1, y1, z], [x1, y1, z], SCURO, .8); } };
  chiudi(-h * (muso || 1), -(muso || 1)); if (!muso) chiudi(h, 1);
  /* bellows towards the next body */
  const soffietto = (d: number) => { for (let k = 0; k < 4; k++) { const z = d * (h + .02 + k * .06), a = Math.min(z, z + d * .04), b = Math.max(z, z + d * .04); box(-.98, .42, a, .98, 2.6, b, k & 1 ? GOMMA : SCURO, .9); } }; if (muso) soffietto(-muso); else { soffietto(1); soffietto(-1); }
  /* doors and window posts, a little proud of the side */
  const s0 = muso ? -h + .5 : -h + .5, s1 = muso ? h - 2.0 : h - .5, foglia = (z0: number, z1: number, y0: number, y1: number, t: Tinta, r: number, l: number, off: number) => { for (const side of [1, -1]) { const at = (y: number) => { for (let i = 1; i < PROFILO.length; i++) if (PROFILO[i][1] >= y) { const [a, b] = PROFILO[i - 1], [c, d] = PROFILO[i]; return a + (c - a) * (y - b) / (d - b) + off; } return 1; }, ym = 1.2, m = muso || 1; for (const [a, b] of [[y0, Math.min(ym, y1)], [Math.max(ym, y0), y1]]) { if (b - a < .01) continue; const p: V = [side * at(a), a, m * z0], q: V = [side * at(a), a, m * z1], c: V = [side * at(b), b, m * z1], d: V = [side * at(b), b, m * z0]; side * m > 0 ? quad(q, p, d, c, t, r, l) : quad(p, q, c, d, t, r, l); } } };
  const porte = muso ? [h - 2.75, -h + 2.6] : [0]; for (const z of porte) { foglia(z - .72, z + .72, .34, 2.36, SCURO, .4, 0, .008); for (const d of [-.34, .34]) foglia(z + d - .3, z + d + .3, .46, 2.26, VETRO, .06, .5, .014); foglia(z - .7, z + .7, .3, .335, CHIARO, .5, 0, .016); }
  for (let z = s0; z < s1; z += 1.42) if (porte.every(p => Math.abs(p - z) > .85)) foglia(z - .035, z + .035, 1.04, 2.28, SCURO, .35, 0, .006);
  /* roof boxes, floor, wheels */
  box(-.72, 2.78, -h + .7, .72, 2.95, h - (muso ? 3.4 : .7), GRIGIO, .7); if (muso >= 0) box(-.5, 2.95, -h + 1.4, .5, 3.02, -h + 3, TETTO, .7); box(-.95, .16, -h + .2, .95, .3, h - 1, GOMMA, .95);
  const ruote = muso ? [-h + .3, h - 2.6] : [0]; for (const z0 of ruote) for (const side of [1, -1]) { const z = z0 * (muso || 1), R = .3, x = side * .97, K = 12; for (let k = 0; k < K; k++) { const a = k / K * 6.2832, b = (k + 1) / K * 6.2832, p: V = [x, R + Math.cos(a) * R, z + Math.sin(a) * R], q: V = [x, R + Math.cos(b) * R, z + Math.sin(b) * R], c: V = [x, R, z], i: V = [x - side * .25, q[1], q[2]], j: V = [x - side * .25, p[1], p[2]]; side > 0 ? quad(p, q, c, c, GOMMA, .9) : quad(q, p, c, c, GOMMA, .9); side > 0 ? quad(q, p, j, i, GOMMA, .9) : quad(p, q, i, j, GOMMA, .9); } }
  return f;
}
