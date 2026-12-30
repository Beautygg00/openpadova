import earcut from 'earcut'; import { CONC, FELT, METAL, Out, PAINT, SLATE } from './emit'; import { dim, paint } from './paint'; import { inside, inset, shrink, type Corner } from './outline'; import { APARTMENT, INFILL, TOWER, type Home } from './home';
export interface Wing { axis: number; a0: number; a1: number; c0: number; c1: number; hip0: boolean; hip1: boolean; ext0: number; ext1: number; gable0: boolean; gable1: boolean }
interface Rect { u0: number; u1: number; v0: number; v1: number }
const EAVE = .34, VERGE = .12;
function merge(v: number[], gap: number) { v.sort((a, b) => a - b); const o: number[] = []; for (const x of v) if (!o.length || x - o[o.length - 1] > gap) o.push(x); return o; }
function rects(p: Corner[]): Rect[] {
  const U = merge(p.map(c => c.u), .5), Vs = merge(p.map(c => c.v), .5), nu = U.length - 1, nv = Vs.length - 1; if (nu < 1 || nv < 1 || nu * nv > 160) return []; const on: boolean[] = [], left: boolean[] = []; let all = 0;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = inside(p, (U[i] + U[i + 1]) / 2, (Vs[j] + Vs[j + 1]) / 2); on.push(q); left.push(q); if (q) all += (U[i + 1] - U[i]) * (Vs[j + 1] - Vs[j]); } let rest = all; const out: Rect[] = [];
  const sum = new Float64Array((nu + 1) * (nv + 1));
  while (rest > all * .05 && out.length < 7) {
    for (let j = 0; j < nv; j++) for (let i = 0, row = 0; i < nu; i++) { if (left[j * nu + i]) row += (U[i + 1] - U[i]) * (Vs[j + 1] - Vs[j]); sum[(j + 1) * (nu + 1) + i + 1] = sum[j * (nu + 1) + i + 1] + row; }
    let best = 0, r = [0, 0, 0, 0], gain = 0; for (let j0 = 0; j0 < nv; j0++) for (let i0 = 0; i0 < nu; i0++) { let far = nu; for (let j1 = j0; j1 < nv; j1++) { let i = i0; while (i < far && on[j1 * nu + i]) i++; far = i; if (far <= i0) break; for (let i1 = i0; i1 < far; i1++) { const a = (j1 + 1) * (nu + 1), c = j0 * (nu + 1), fresh = sum[a + i1 + 1] - sum[a + i0] - sum[c + i1 + 1] + sum[c + i0], size = (U[i1 + 1] - U[i0]) * (Vs[j1 + 1] - Vs[j0]), s = out.length ? fresh + size * .02 : size; if (fresh > .01 && s > best) { best = s; gain = fresh; r = [i0, i1, j0, j1]; } } } }
    if (!best) break; for (let j = r[2]; j <= r[3]; j++) for (let i = r[0]; i <= r[1]; i++) left[j * nu + i] = false; rest -= gain; if (out.length && gain < 1.4) continue; out.push({ u0: U[r[0]], u1: U[r[1] + 1], v0: Vs[r[2]], v1: Vs[r[3] + 1] });
  }
  return out;
}
function out(h: Home, u: number, v: number) { const ring = h.whole.find((r, i) => i ? inside(r, u, v) : !inside(r, u, v)); return ring ? near(ring, u, v) : 0; }
function near(p: { u: number; v: number }[], u: number, v: number) { let best = 1e9; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], x = b.u - a.u, y = b.v - a.v, t = Math.max(0, Math.min(1, ((u - a.u) * x + (v - a.v) * y) / (x * x + y * y || 1))); best = Math.min(best, Math.hypot(u - a.u - x * t, v - a.v - y * t)); } return best; }
function fits(h: Home, R: Rect[]) {
  for (const r of R) for (let i = 0, n = Math.ceil((r.u1 - r.u0) / 1.5); i <= n; i++) for (let j = 0, m = Math.ceil((r.v1 - r.v0) / 1.5); j <= m; j++) if (out(h, r.u0 + (r.u1 - r.u0) * i / n, r.v0 + (r.v1 - r.v0) * j / m) > .28) return false;
  for (let k = 0, n = h.pts.length; k < n; k++) { const a = h.pts[k], b = h.pts[(k + 1) % n]; for (const t of [.02, .25, .5, .75, .98]) { const u = a.u + (b.u - a.u) * t, v = a.v + (b.v - a.v) * t; if (!R.some(r => u > r.u0 - .7 && u < r.u1 + .7 && v > r.v0 - .7 && v < r.v1 + .7)) return false; } }
  return true;
}
interface Follow { d: number; k: number; inner: number[][] }
const followed = new WeakMap<Home, Follow>();
function crosses(rings: number[][]) {
  const e: number[][] = []; rings.forEach((r, q) => { for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n; e.push([r[i * 2], r[i * 2 + 1], r[j * 2], r[j * 2 + 1], q, i, n]); } });
  const side = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
  for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) { const a = e[i], b = e[j]; if (a[4] === b[4] && (Math.abs(a[5] - b[5]) < 2 || Math.abs(a[5] - b[5]) === a[6] - 1)) continue; if (side(a[0], a[1], a[2], a[3], b[0], b[1]) * side(a[0], a[1], a[2], a[3], b[2], b[3]) < 0 && side(b[0], b[1], b[2], b[3], a[0], a[1]) * side(b[0], b[1], b[2], b[3], a[2], a[3]) < 0) return true; }
  return false;
}
function follow(h: Home): Follow {
  let f = followed.get(h); if (f) return f; let area = 0, round = 0; h.whole.forEach((r, q) => { let a = 0; for (let k = 0; k < r.length; k++) { const c = r[k], d = r[(k + 1) % r.length]; a += c.u * d.v - d.u * c.v; round += Math.hypot(d.u - c.u, d.v - c.v); } area += q ? -Math.abs(a) / 2 : Math.abs(a) / 2; });
  f = { d: 0, k: 0, inner: [] };
  for (let d = Math.min(5.5, Math.max(1, area / round * .95)); d > .5; d *= .8) {
    const q = h.whole.map(r => shrink(r, d)); if (q.some(r => !r)) continue; const inner = q.map(r => r!.flatMap(c => [c.u, c.v]));
    if (crosses(inner) || q.some(r => r!.some(c => out(h, c.u, c.v) > .02))) continue; f = { d, k: Math.max(.12, Math.min(h.ridge - h.eave, d * .8) / d), inner }; break;
  }
  followed.set(h, f); return f;
}
export function wings(h: Home): Wing[] {
  let R = rects(h.pts), slack = 0; for (let k = 0, n = h.pts.length; k < n; k++) { const a = h.pts[k], b = h.pts[(k + 1) % n], du = Math.abs(a.u - b.u), dv = Math.abs(a.v - b.v); if (Math.min(du, dv) > .14 * Math.max(du, dv)) slack += Math.hypot(du, dv); }
  if (!R.length || slack > (h.W + h.D) * .55) R = [{ u0: 0, u1: h.W, v0: -h.D, v1: 0 }];
  const M = R[0], wide = M.u1 - M.u0, deep = M.v1 - M.v0, hipped = h.roof === 2, ax0 = R.length > 1 || h.axis === 1 && wide > deep * 1.5 || h.axis === 0 && deep > wide * 1.7 && h.first && h.last ? (wide >= deep ? 0 : 1) : h.axis, out: Wing[] = [];
  R.forEach((r, i) => {
    let { u0, u1, v0, v1 } = r, axis = ax0, open0 = false, open1 = false;
    if (i) {
      const over = [M.u0 - u0, u1 - M.u1, M.v0 - v0, v1 - M.v1], k = over.indexOf(Math.max(...over)); axis = k > 1 ? 1 : 0; const mu = (M.u0 + M.u1) / 2, mv = (M.v0 + M.v1) / 2, goesOn = axis === ax0;
      if (k === 0) { u1 = Math.max(goesOn ? M.u0 + .5 : mu, u0 + 1); open1 = true; } else if (k === 1) { u0 = Math.min(goesOn ? M.u1 - .5 : mu, u1 - 1); open0 = true; } else if (k === 2) { v1 = Math.max(goesOn ? M.v0 + .5 : mv, v0 + 1); open1 = true; } else { v0 = Math.min(goesOn ? M.v1 - .5 : mv, v1 - 1); open0 = true; }
    }
    const party = (at: number) => axis === 0 && h.pts.some((c, q) => { const d = h.pts[(q + 1) % h.pts.length]; return c.face === 2 && Math.abs(c.u - at) < .4 && Math.abs(d.u - at) < .4 && Math.abs(c.v - d.v) > 2; }), a0 = axis ? v0 : u0, a1 = axis ? v1 : u1, p0 = party(a0), p1 = party(a1);
    out.push({ axis, a0, a1, c0: axis ? u0 : v0, c1: axis ? u1 : v1, hip0: hipped && !open0 && !p0, hip1: hipped && !open1 && !p1, ext0: open0 || p0 ? 0 : hipped ? EAVE : VERGE, ext1: open1 || p1 ? 0 : hipped ? EAVE : VERGE, gable0: !open0 && !p0 && !hipped, gable1: !open1 && !p1 && !hipped });
  });
  return fits(h, out.map(w => w.axis ? { u0: w.c0, u1: w.c1, v0: w.a0, v1: w.a1 } : { u0: w.a0, u1: w.a1, v0: w.c0, v1: w.c1 })) ? out : [];
}
export const pitch = (h: Home, w: Wing[]) => w.length ? (h.ridge - h.eave) / Math.max(1, (w[0].c1 - w[0].c0) / 2) : follow(h).k;
export function roofAt(h: Home, W: Wing[], k: number, u: number, v: number) { if (!W.length) return h.eave + Math.min(follow(h).d, Math.min(...h.whole.map(r => near(r, u, v)))) * k; let y = h.eave; for (const w of W) { const a = w.axis ? v : u, c = w.axis ? u : v; if (a < w.a0 - w.ext0 || a > w.a1 + w.ext1 || c < w.c0 - EAVE || c > w.c1 + EAVE) continue; let d = Math.min(c - w.c0, w.c1 - c); if (w.hip0) d = Math.min(d, a - w.a0); if (w.hip1) d = Math.min(d, w.a1 - a); y = Math.max(y, h.eave + d * k); } return y; }
export function seats(h: Home): { u: number; v: number; along: boolean }[] {
  const r = follow(h).inner[0]; if (!r) return []; const e: { l: number; u: number; v: number; along: boolean }[] = []; for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n, du = r[j * 2] - r[i * 2], dv = r[j * 2 + 1] - r[i * 2 + 1]; e.push({ l: Math.hypot(du, dv), u: r[i * 2] + du / 2, v: r[i * 2 + 1] + dv / 2, along: Math.abs(du) > Math.abs(dv) }); }
  return e.sort((a, b) => b.l - a.l).filter(x => x.l > 3).slice(0, Math.max(1, Math.min(4, Math.round(h.W / 14))));
}
const seed = (h: Home, k: number) => (h.seedOf(k) * 255 | 0) << 24;
export function pitched(o: Out, h: Home, W: Wing[], full: boolean) {
  const k = pitch(h, W), sd = seed(h, 3), tile = (h.tile.mat | sd) >>> 0, trim = (PAINT | sd) >>> 0, cap = h.tile.mat === SLATE ? paint([104, 100, 96]) : dim(h.tile.col, .86), e = EAVE;
  const eaves = (u0: number, v0: number, u1: number, v1: number, nu: number, nv: number) => {
    const yb = h.eave - e * k, l = Math.hypot(u1 - u0, v1 - v0); if (l < .3) return; let x0 = u0, z0 = v0, du = (u1 - u0) / l, dv = (v1 - v0) / l; if (-dv * nu + du * nv < 0) { x0 = u1; z0 = v1; du = -du; dv = -dv; }
    h.seat(o, x0, z0, du, dv); o.paint(h.trim, trim); o.rect(0, l, yb - .16, yb + .02, 0); if (full) { o.light(.5); o.flat(-1, yb - .15, 0, l, -e - .02, 0); o.light(1); o.paint(h.gutter, (METAL | sd) >>> 0); o.box(-.03, l + .03, yb - .06, yb + .045, .003, .115, 61); o.light(.35); o.flat(1, yb + .046, 0, l, .02, .1); o.light(1); }
  };
  const tiles = (u: number, y: number, v: number, p: number, y2: number, q: number) => { const l = Math.hypot(p - u, q - v); if (l < .2) return; const x = -(q - v) / l * .13, z = (p - u) / l * .13, d = .13 * k * (y === y2 ? 1 : .7); o.quad(u + x, y + .055 - d, v + z, p + x, y2 + .055 - d, q + z, p, y2 + .055, q, u, y + .055, v); o.quad(u, y + .055, v, p, y2 + .055, q, p - x, y2 + .055 - d, q - z, u - x, y + .055 - d, v - z); };
  if (!W.length) return following(o, h, full, eaves, tiles, tile, cap, sd);
  for (const w of W) {
    const P = (a: number, c: number): [number, number] => w.axis ? [c, a] : [a, c], hw = (w.c1 - w.c0) / 2, A0 = w.a0 - w.ext0, A1 = w.a1 + w.ext1, C0 = w.c0 - e, C1 = w.c1 + e, yb = h.eave - e * k, mid = (w.c0 + w.c1) / 2, yt = h.eave + hw * k; let r0 = w.hip0 ? A0 + hw + e : A0, r1 = w.hip1 ? A1 - hw - e : A1; if (r0 > r1) r0 = r1 = w.hip0 && w.hip1 ? (A0 + A1) / 2 : w.hip0 ? A1 : A0;
    const up = (...q: number[]) => { const p = [0, 1, 2, 3].map(i => { const [u, v] = P(q[i * 3], q[i * 3 + 2]); return [u, q[i * 3 + 1], v]; }), ny = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]), z = ny > 0 ? p : [p[0], p[3], p[2], p[1]]; o.quad(z[0][0], z[0][1], z[0][2], z[1][0], z[1][1], z[1][2], z[2][0], z[2][1], z[2][2], z[3][0], z[3][1], z[3][2]); };
    o.room(400); h.seat(o, 0, 0, 1, 0); o.paint(h.tile.col, tile); o.light(1); up(A0, yb, C0, A1, yb, C0, r1, yt, mid, r0, yt, mid); up(A0, yb, C1, A1, yb, C1, r1, yt, mid, r0, yt, mid); if (w.hip0) up(A0, yb, C0, A0, yb, C1, r0, yt, mid, r0, yt, mid); if (w.hip1) up(A1, yb, C0, A1, yb, C1, r1, yt, mid, r1, yt, mid);
    const line = (a: number, c: number, a2: number, c2: number, oa: number, oc: number) => eaves(...P(a, c), ...P(a2, c2), ...P(oa, oc));
    line(A0, C0, A1, C0, 0, -1); line(A0, C1, A1, C1, 0, 1); if (w.hip0) line(A0, C0, A0, C1, -1, 0); if (w.hip1) line(A1, C0, A1, C1, 1, 0);
    for (const s of [0, 1]) if (s ? w.gable1 : w.gable0) {
      const a = s ? w.a1 : w.a0, [u0, v0] = P(a, w.c0), [u1, v1] = P(a, w.c1), [nu, nv] = P(s ? 1 : -1, 0), l = Math.hypot(u1 - u0, v1 - v0), g = VERGE, d = .17; let x = u0, z = v0, du = (u1 - u0) / l, dv = (v1 - v0) / l; if (-dv * nu + du * nv < 0) { x = u1; z = v1; du = -du; dv = -dv; }
      h.seat(o, x, z, du, dv); o.paint(h.wall.col, (h.wall.mat | sd) >>> 0); o.tri(0, h.eave, 0, l, h.eave, 0, l / 2, yt, 0); o.paint(h.trim, trim); o.poly4(-e, yb - d, l / 2, yt - d, l / 2, yt + .01, -e, yb + .01, g); o.poly4(l / 2, yt - d, l + e, yb - d, l + e, yb + .01, l / 2, yt + .01, g);
      if (full) { o.light(.5); o.quad(-e, yb - d, 0, l / 2, yt - d, 0, l / 2, yt - d, g, -e, yb - d, g); o.quad(l / 2, yt - d, 0, l + e, yb - d, 0, l + e, yb - d, g, l / 2, yt - d, g); o.light(1); }
    }
    if (!full) continue; h.seat(o, 0, 0, 1, 0); o.paint(cap, (CONC | sd) >>> 0);
    const ridge = (a: number, y: number, c: number, a2: number, y2: number, c2: number) => { const [u, v] = P(a, c), [p, q] = P(a2, c2); tiles(u, y, v, p, y2, q); };
    if (r1 - r0 > .3) ridge(r0, yt, mid, r1, yt, mid); if (w.hip0) { ridge(A0, yb, C0, r0, yt, mid); ridge(A0, yb, C1, r0, yt, mid); } if (w.hip1) { ridge(A1, yb, C0, r1, yt, mid); ridge(A1, yb, C1, r1, yt, mid); }
  }
}
function following(o: Out, h: Home, full: boolean, eaves: (u0: number, v0: number, u1: number, v1: number, nu: number, nv: number) => void, tiles: (u: number, y: number, v: number, p: number, y2: number, q: number) => void, tile: number, cap: number, sd: number) {
  const f = follow(h); if (!f.d) return flat(o, h, h.eave, full, h.whole); const yb = h.eave - EAVE * f.k, yt = h.eave + f.d * f.k, xz: number[] = [], holes: number[] = [];
  h.whole.forEach((ring, q) => {
    const O = inset(ring, -EAVE), I = f.inner[q], n = ring.length; if (q) holes.push(xz.length / 2);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = [O[i * 2], yb, O[i * 2 + 1]], b = [O[j * 2], yb, O[j * 2 + 1]], c = [I[j * 2], yt, I[j * 2 + 1]], d = [I[i * 2], yt, I[i * 2 + 1]], up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, p = up ? [a, b, c, d] : [a, d, c, b];
      o.room(400); h.seat(o, 0, 0, 1, 0); o.paint(h.tile.col, tile); o.light(1); o.quad(p[0][0], p[0][1], p[0][2], p[1][0], p[1][1], p[1][2], p[2][0], p[2][1], p[2][2], p[3][0], p[3][1], p[3][2]);
      if (full) { o.paint(cap, (CONC | sd) >>> 0); tiles(a[0], yb, a[2], d[0], yt, d[2]); tiles(d[0], yt, d[2], c[0], yt, c[2]); }
      const du = b[0] - a[0], dv = b[2] - a[2], l = Math.hypot(du, dv) || 1; let nu = -dv / l, nv = du / l; if (out(h, (a[0] + b[0]) / 2 + nu * .2, (a[2] + b[2]) / 2 + nv * .2) === 0) { nu = -nu; nv = -nv; } eaves(a[0], a[2], b[0], b[2], nu, nv);
      xz.push(I[i * 2], I[i * 2 + 1]);
    }
  });
  const tri = earcut(xz, holes), w: number[] = []; for (let k = 0; k < xz.length; k += 2) w.push(...h.at(xz[k], xz[k + 1])); h.seat(o, 0, 0, 1, 0); o.room(xz.length); o.light(1); o.paint(paint([96, 95, 93]), (FELT | sd) >>> 0); o.plate(w, tri, yt);
}
export function flat(o: Out, h: Home, y: number, full: boolean, rings: Corner[][], rim = h.style === TOWER ? 1.05 : h.style >= INFILL ? .55 : .25) {
  const sd = seed(h, 3), T = .24, xz: number[] = [], hole: number[] = [], w: number[] = [], modern = h.style === APARTMENT || h.style > APARTMENT; h.seat(o, 0, 0, 1, 0);
  rings.forEach((r, i) => { if (i) hole.push(xz.length / 2); const q = inset(r, T); xz.push(...q); const n = r.length; o.room(n * 12 + 8);
    for (let k = 0; k < n; k++) { const j = (k + 1) % n, a = r[k], b = r[j], i0 = q[k * 2], j0 = q[k * 2 + 1], i1 = q[j * 2], j1 = q[j * 2 + 1]; o.paint(modern && h.style !== TOWER ? h.metal : paint([148, 145, 138]), ((modern && h.style !== TOWER ? METAL : CONC) | sd) >>> 0); o.quad(a.u, y, a.v, i0, y, j0, i1, y, j1, b.u, y, b.v); if (full) { o.paint(dim(h.wall.col, .85), (h.wall.mat | sd) >>> 0); o.light(.75); o.quad(i0, y - rim, j0, i1, y - rim, j1, i1, y, j1, i0, y, j0); o.light(1); } } });
  const tri = earcut(xz, hole); for (let k = 0; k < xz.length; k += 2) w.push(...h.at(xz[k], xz[k + 1])); o.paint(modern ? paint([122, 121, 117]) : paint([96, 95, 93]), (FELT | sd) >>> 0); o.plate(w, tri, y - rim);
}
