export type ConeKind = 'new' | 'faded' | 'filthy' | 'taped' | 'squashed';
export const CONE_KINDS: ConeKind[] = ['new', 'faded', 'filthy', 'taped', 'squashed'];
export const TAU = Math.PI * 2;
export interface Size { tall: number;   half: number;   cut: number; thick: number;   rim: number;   sleeve: number[];   grip: number;   lip: number }
export const SIZES: Size[] = [
  { tall: .46, half: .13, cut: .048, thick: .034, rim: .09, sleeve: [.145, .064, .335, .04], grip: .409, lip: .024 },
  { tall: .5, half: .135, cut: .052, thick: .044, rim: .097, sleeve: [.155, .069, .36, .042], grip: .447, lip: .025 },
  { tall: .75, half: .215, cut: .084, thick: .046, rim: .144, sleeve: [.262, .098, .55, .054], grip: .69, lip: .0285 },
  { tall: 1, half: .285, cut: .112, thick: .05, rim: .183, sleeve: [.38, .117, .74, .062], grip: .936, lip: .0285 }];
export const sizeOf = (tall: number) => SIZES.reduce((a, b) => Math.abs(b.tall - tall) < Math.abs(a.tall - tall) ? b : a);
export const skinAt = (S: Size, h: number) => S.sleeve[1] - (h - S.sleeve[0]) * (S.sleeve[1] - S.sleeve[3]) / (S.sleeve[2] - S.sleeve[0]);
export const coneRadius = (h: number, tall = .75) => { const S = sizeOf(tall); return skinAt(S, Math.min(h, S.grip)) - .0035; };
export const SHEET = { W: 1024, H: 1536, BODY: 960, EDGE: 976, IN: 1008, FOOT: 1024,   S0: .36, S1: .74 };
const { W, H, BODY } = SHEET;
export const rowAt = (t: number) => (1 - t) * (BODY - 8) + 4;
const bodyV = (S: Size, h: number) => { const [a, , b] = S.sleeve, t = h < a ? h / a * SHEET.S0 : h < b ? SHEET.S0 + (h - a) / (b - a) * (SHEET.S1 - SHEET.S0) : SHEET.S1 + (h - b) / (S.tall - b) * (1 - SHEET.S1); return rowAt(Math.max(0, Math.min(1, t))) / H; };
export const rand = (seed: number) => { let s = (Math.imul(seed + 7, 2654435761) >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const turnTo = (a: number, b: number) => { let d = Math.abs(a - b) % TAU; return d > Math.PI ? TAU - d : d; }, bell = (x: number) => Math.exp(-x * x), smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
interface Hurt { lean: number[]; dents: { a: number; h: number; d: number; wa: number; wh: number; sharp?: boolean }[]; kink: number; at: number; curl: number[]; chips: { a: number; d: number; w: number }[]; wave: number[]; amp: number }
function hurts(kind: ConeKind, seed: number): Hurt {
  const r = rand(seed * 5 + CONE_KINDS.indexOf(kind)), sq = kind === 'squashed', old = kind !== 'new', wear = { new: .15, faded: .6, filthy: .8, taped: .7, squashed: 1 }[kind];
  const h: Hurt = { lean: [(r() - .5) * (old ? .022 : .004), (r() - .5) * (old ? .022 : .004)], dents: [], kink: sq ? .4 + r() * .12 : 0, at: r() * TAU, curl: [0, 0, 0, 0].map(() => r() ** 2 * .012 * wear), chips: [], wave: [r() * TAU, r() * TAU, r() * TAU], amp: old ? .0011 : .0004 };
  for (let i = 0; i < (old ? 3 + r() * 4 | 0 : 1); i++) h.dents.push({ a: r() * TAU, h: .1 + r() * .55, d: old ? .003 + r() * .006 : .0015, wa: .2 + r() * .35, wh: .015 + r() * .05 });
  if (sq) { h.curl[(h.at / TAU * 4 | 0) % 4] = .03; h.dents.push({ a: h.at + Math.PI, h: .2, d: .05, wa: .8, wh: .04 }, { a: h.at + Math.PI + .55, h: .265, d: .022, wa: .3, wh: .02, sharp: true }, { a: h.at + Math.PI - .5, h: .14, d: .022, wa: .34, wh: .02, sharp: true }, { a: h.at + 1.2, h: .21, d: .014, wa: .22, wh: .05, sharp: true }); }
  for (let i = 0; i < 5 + wear * 16; i++) { const corner = Math.PI / 4 + (r() * 4 | 0) * Math.PI / 2 + (r() - .5) * .5; h.chips.push({ a: r() < .7 ? corner : r() * TAU, d: (.001 + r() * r() * .009) * wear, w: .012 + r() * .05 }); }
  return h;
}
type P3 = [number, number, number];
function hurt(p: P3, k: Hurt) {
  const r = Math.hypot(p[0], p[2]), a = Math.atan2(p[0], p[2]), y = p[1];
  if (y > .056 && r > .001) { let deep = 0; for (const d of k.dents) { const u = turnTo(a, d.a) / d.wa, v = (y - d.h) / d.wh; deep += d.d * (d.sharp ? Math.exp(-Math.sqrt(u * u + v * v + .02) * 1.6) : bell(Math.hypot(u, v)) - .22 * bell((Math.hypot(u, v) - 1.5) * 1.6)); } const s = Math.max(.25, (r - deep * Math.min(1, (y - .056) * 40)) / r); p[0] *= s; p[2] *= s; }
  const t = y / .75; p[0] += k.lean[0] * t * t; p[2] += k.lean[1] * t * t;
  if (k.kink) { const dx = -Math.sin(k.at), dz = -Math.cos(k.at), flat = bell((y - .2) / .07); let q = p[0] * dx + p[2] * dz; const side = p[0] * dz - p[2] * dx, q1 = q * (1 - .32 * flat), s1 = side * (1 + .2 * flat); p[0] = q1 * dx + s1 * dz; p[2] = q1 * dz - s1 * dx; q = q1;
    const over = y - .2; if (over > -.03) { const m = Math.min(1, (over + .03) / .07), b = k.kink * 1.35 * m * m * (3 - 2 * m), c = Math.cos(b), n = Math.sin(b), q2 = q * c + over * n; p[0] += (q2 - q) * dx; p[2] += (q2 - q) * dz; p[1] = .2 + over * c - q * n; } }
}
export const SPLIT = .55, SPLIT_TOP = .245; const gape = (y: number) => y > .05 && y < SPLIT_TOP ? .3 * (1 - ((y - .05) / (SPLIT_TOP - .05)) ** 1.6) : 0;
export interface Part { name: 'foot' | 'body' | 'sleeve' | 'tape' | 'snow'; pos: number[]; uv: number[]; ao: number[]; nor?: Float32Array; idx: number[] }
const soften = (P: number[][], d: number, n = 2) => { for (let k = 0; k < n; k++) P = P.flatMap((p, i) => { if (!i || i === P.length - 1) return [p]; const near = (q: number[]) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(.3, d / 2 ** k / (l || 1)); return p.map((v, j) => v + ((q[j] ?? 0) - v) * t); }; return [near(P[i - 1]), near(P[i + 1])]; }); return P; };
const fine = (P: number[][], step: number) => P.slice(1).reduce((o: number[][], q, i) => { const p = P[i], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); for (let k = 1; k <= n; k++) o.push(q.map((v, j) => (p[j] ?? 0) + (v - (p[j] ?? 0)) * k / n)); return o; }, [P[0]]);
const bend = (a: number[], b: number[], c: number[], n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return a.map((v, j) => v * (1 - t) ** 2 + b[j] * 2 * t * (1 - t) + c[j] * t * t); });
export function coneShape(o: { kind: ConeKind; seed?: number; lod?: number; tall?: number; piece?: 1 | 2; snow?: number; relief?: (u: number, v: number) => number }): Part[] {
  const S = sizeOf(o.tall ?? .75), T = S.tall, one = o.piece === 1, lod = o.lod ?? 0, kind = o.kind, k = hurts(kind, o.seed ?? 0), t = one ? S.thick * .74 : S.thick, F = S.rim, unit = .75 / T;
  const parts = new Map<string, Part>(), part = (name: Part['name']) => { let p = parts.get(name); if (!p) parts.set(name, p = { name, pos: [], uv: [], ao: [], idx: [] }); return p; };
  const even = (n: number) => Array.from({ length: n + 1 }, (_, j) => j / n * TAU - Math.PI), seg = lod < 0 ? 480 : [64, 24, 8][lod], step = lod < 0 ? .0018 : [.013, .06, 1][lod], round = even(seg), foot8 = lod > 0 ? [-3, -1, 1, 3].flatMap(q => [-1, 1].map(e => q * Math.PI / 4 + e * (Math.PI / 4 - Math.atan2(S.half - S.cut, S.half)))).flatMap((a, i, L) => i === L.length - 1 ? [a, L[0] + TAU] : [a]) : lod < 0 ? round : even(128);
  const sheet = (p: Part, rows: number, A: number[], f: (i: number, a: number, j: number) => number[], skip?: (i: number, j: number) => boolean, closed = true) => {
    const b = p.pos.length / 3, m = A.length; for (let i = 0; i < rows; i++) for (let j = 0; j < m; j++) { const q = f(i, A[j], j); p.pos.push(q[0], q[1], q[2]); p.uv.push(q[3], q[4]); p.ao.push(q[5] ?? 1); }
    const at = p.idx.length; for (let i = 0; i < rows - 1; i++) for (let j = 0; j < m - 1; j++) { if (skip?.(i, j)) continue; const a = b + i * m + j; p.idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
    const n = new Float32Array(rows * m * 3), P = p.pos; for (let q = at; q < p.idx.length; q += 3) { const [i0, i1, i2] = [p.idx[q] * 3, p.idx[q + 1] * 3, p.idx[q + 2] * 3], ax = P[i1] - P[i0], ay = P[i1 + 1] - P[i0 + 1], az = P[i1 + 2] - P[i0 + 2], bx = P[i2] - P[i0], by = P[i2 + 1] - P[i0 + 1], bz = P[i2 + 2] - P[i0 + 2], c = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]; for (const w of [i0, i1, i2]) for (let d = 0; d < 3; d++) n[w - b * 3 + d] += c[d]; }
    if (closed) for (let i = 0; i < rows; i++) for (let d = 0; d < 3; d++) { const a = (i * m) * 3 + d, z = (i * m + m - 1) * 3 + d; n[a] = n[z] = n[a] + n[z]; }
    for (let q = 0; q < n.length; q += 3) { const l = Math.hypot(n[q], n[q + 1], n[q + 2]) || 1; for (let d = 0; d < 3; d++) n[q + d] /= l; if (lod < 0 && o.relief && p.name !== 'snow') { const w = b + q / 3, e = o.relief(p.uv[w * 2], p.uv[w * 2 + 1]); for (let d = 0; d < 3; d++) P[w * 3 + d] += n[q + d] * e; } }
    const was = p.nor ?? new Float32Array(0), all = new Float32Array(was.length + n.length); all.set(was); all.set(n, was.length); p.nor = all;
  };
  const place = (r: number, h: number, a: number): P3 => { const p: P3 = [Math.sin(a) * r * unit, h * unit, Math.cos(a) * r * unit]; hurt(p, k); return p.map(v => v / unit) as P3; };
  const torn = (a: number, h: number): [number, number] => { const y = h * unit, g = kind === 'taped' && lod < 1 && !one ? gape(y) / 2 : 0, d = a - SPLIT; if (!g) return [a, 0]; const jag = g * (.3 * Math.sin(y * 83) + .16 * Math.sin(y * 311)); return [Math.abs(d) < g + .02 ? SPLIT + jag * .5 + (d < 0 ? -g : g) : a, (d > 0 ? .013 : .004) * g / .15 * Math.exp(-Math.abs(d) / .22) / unit]; };
  const cutHere = (rows: number[][], A: number[]) => kind !== 'taped' || lod > 0 || one ? undefined : (i: number, j: number) => A[j] < SPLIT && A[j + 1] >= SPLIT && gape((rows[i][1] + rows[i + 1][1]) / 2 * unit) > 0;
  const thumbs = (a: number, h: number) => 1 - .1 * Math.max(0, Math.cos(a * 3)) ** 2 * bell((h - S.grip + .014) / .03);
  const lathe = (p: Part, rows: number[][], A: number[], uv: (a: number, h: number, under: boolean) => number[], split = false) => sheet(p, rows.length, A, (i, a) => { const [r, h, ao] = rows[i], [b, out] = split ? torn(a, h) : [a, 0], q = place(r * thumbs(a, h) + out, h, b), [u, v] = uv(a, h, rows[i][3] > .5); return [...q, u, v, ao]; }, split ? cutHere(rows, A) : undefined);
  const R = (h: number) => skinAt(S, h), PROUD = .0011, [s0, , s1] = S.sleeve, g = S.grip, L = S.lip, N = L - .0062, body = part('body'), around = (a: number, h: number, under = false) => [a / TAU + .5, under ? rowAt(.76 + (h - s0) / (s1 - s0) * .2) / H : bodyV(S, h)];
  const flare = one ? bend([F + .02, t, .75], [R(t) + .004, t + .001, .8], [R(t + .055) + PROUD, t + .055, 1]) : [[F - .009, t - .006, .3], [F - .003, t - .0005, .35], [F, t + .003, .8], [F, t + .0075, 1], [F - .003, t + .011, 1], ...bend([F - .0085, t + .0125, .8], [R(t + .03) + .002, t + .03, .95], [R(t + .1 * T) + PROUD, t + .1 * T, 1])];
  const   upper = [[R(s0) + PROUD, s0 - .0015, 1], [R(s0), s0, .9, 0], [R(s0), s0 + .0001, .9, 1], [R(s1), s1 - .0001, .9, 1], [R(s1), s1, .9, 0], [R(s1) + PROUD * 1.6, s1 + .002, 1], [R(g) + PROUD, g, 1], [R(g) - .001, g + .008, 1], [N + .0015, g + .021, .85], [N, g + .027, .75], [N + .001, g + .032, .8], [L - .001, g + .036, .95], [L, g + .04, 1], [L, T - .005, 1], [L - .0015, T - .0012, 1], [L - .004, T, 1], [L - .0068, T - .001, .9], [L - .0078, T - .006, .6]];
  if (lod > 1) lathe(body, [[one ? F + .02 : F, t, .7], [R(s0), s0, 1], [L, T, 1], [0, T - .01, .4]], round, around);
  else if (lod === 1) lathe(body, [...(one ? [[F + .02, t, .7], [R(t + .055), t + .055, 1]] : [[F, t, .5], [F, t + .009, 1], [R(t + .03) + .003, t + .025, .9]]), [R(s0), s0, 1], [R(s0) - .014, s0 + .003, 1], [R(s1) - .014, s1 - .003, 1], [R(s1), s1, 1], [R(g), g, 1], [N, g + .027, .8], [L, g + .04, 1], [L, T, 1], [L - .007, T - .004, .5], [0, T - .03, .1]], round, around);
  else {
    if (one) lathe(part('foot'), fine(flare, step), round, (a, h) => [a / TAU + .5, (SHEET.EDGE - 14 + (h - t) / .055 * 10) / H], false);
    lathe(body, fine(soften([...(one ? [[R(t + .055) - .0004, t + .053, .8], [R(t + .055) + PROUD + .0008, t + .0555, 1]] : flare), ...upper], .0025), step), round, around, true);
    const low = one ? .008 : .011, inner = fine(soften([[L - .0078, T - .006, .6], [N - .0035, g + .027, .45], [R(g) - .004, g - .004, .3], [R(t + .08) - .0035, t + .08, .45], [F - .0125, t + .004, .6], [F - .0125, low, .8], [F - .009, low, .8], [F - .009, t - .005, .3]], .002), lod < 0 ? .006 : .05);
    lathe(body, inner, round, (a, h) => [(8 + (a / TAU + .5) * 496) / W, (SHEET.IN + 12 - h / T * 24) / H], true);
  }
  if (lod < 2) {
    const e = lod > 0 ? .002 : .0015, lap = .013 / R((s0 + s1) / 2), A = lod > 0 ? round : [-Math.PI - .16, -Math.PI - .08, ...round, Math.PI + lap * .5, Math.PI + lap], rows = fine([[R(s0) + .0001, s0 + .003, .9], [R(s0) + e, s0 + .0032, 1], [R(s1) + e, s1 - .0032, 1], [R(s1) + .0001, s1 - .003, .9]], step), loose = kind === 'new' ? 0 : .007, la = 1 - CONE_KINDS.indexOf(kind) * .6;
    sheet(part('sleeve'), rows.length, A, (i, a) => { const [r, h, ao] = rows[i], y = h * unit, q = i / (rows.length - 1), [p1, p2, p3] = k.wave, edge = Math.min(1, 6 * Math.min(q, 1 - q)); let w = 0;
      if (lod < 1) { w = -.0008 * Math.min(1, Math.max(0, (-Math.PI - a) / .08)) + k.amp * edge * (.5 + .5 * Math.sin(a * 3 + y * 70 + p1) * .6 + .3 * Math.sin(a * 7 - y * 160 + p2) + .2 * Math.sin(y * 420 + Math.sin(a * 2 + p3) * 3)); w += loose * bell(turnTo(a, la) / .22) * Math.max(0, 1 - q * 9) ** 2; w += .0011 * smooth(Math.PI - .035, Math.PI + .01, a) + (kind === 'new' ? 0 : .0014 * smooth(Math.PI, Math.PI + lap, a) * (.4 + .6 * Math.sin(y * 31 + p2) ** 2)); }
      return [...place(r + w, h, a), a / TAU + .5, bodyV(S, h), ao]; }, undefined, lod > 0);
  }
  const D = (2 * S.half - S.cut) / Math.SQRT2, soft = 44, eight = (a: number) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return lod > 0 ? 1 / Math.max(c / S.half, s / S.half, (c + s) / Math.SQRT2 / D) : ((c / S.half) ** soft + (s / S.half) ** soft + ((c + s) / Math.SQRT2 / D) ** soft) ** (-1 / soft); };
  const chip = (a: number) => { let d = 0; for (const c of k.chips) d = Math.max(d, c.d * Math.max(0, 1 - (turnTo(a, c.a) / c.w) ** 2)); return d; }, curl = (x: number, z: number) => { const q = (z > 0 ? x > 0 ? 0 : 3 : x > 0 ? 1 : 2); return k.curl[q] * smooth(.1, 1.1, Math.min(Math.abs(x), Math.abs(z)) / S.half * 1.2) * 1.1; };
  const hole = one ? F + .02 : F - .0085, foot = part('foot'), LIFT = lod < 1 ? .0025 : 0, plan = (x: number, z: number, under: boolean) => [((under ? 768 : 256) + x / S.half * 250) / W, (SHEET.FOOT + 256 + z / S.half * 250) / H];
  const slab = (a: number, q: number, h: number, bite: number, map: 0 | 1 | 2, ao = 1) => { const c = bite ? chip(a) : 0, r = hole + (eight(a) - hole) * q - c * bite, x = Math.sin(a) * r, z = Math.cos(a) * r, y = h - c * bite * .7 + curl(x, z); return [x, y, z, ...(map === 1 ? [a / TAU * 2 + 1, (SHEET.EDGE - 14 + (1 - h / t) * 28) / H] : plan(x, z, map === 2)), ao]; };
  const side = lod > 1 ? [[1, .0, 0], [1, t, 0]] : lod > 0 ? [[1, .0, 0], [1, t - .008, 0], [.97, t, 0]] : fine([[.985, LIFT, 0], [1, LIFT + .005, .3], [1, t - .009, 1], [.99, t - .003, 1]], lod < 0 ? .0035 : .02);
  sheet(foot, side.length, foot8, (i, a) => slab(a, side[i][0], side[i][1], side[i][2], 1, i ? 1 : .5));
  const top = lod > 0 ? [[lod > 1 ? 1 : .97, t, 0, 1], [0, t, 0, .5]] : fine([[.99, t - .003, 1, 1], [.965, t - .0004, .8, 1], [.9, t, .3, 1], [.12, t, 0, .85], [one ? -.05 : 0, t - .001, 0, .35]], lod < 0 ? .012 : .3);
  sheet(foot, top.length, foot8, (i, a) => slab(a, top[i][0], top[i][1], top[i][2], 0, top[i][3]));
  if (lod > 0) sheet(foot, 2, foot8, (i, a) => slab(a, i, .001, 0, 2, .4));
  else {
    if (!one) sheet(foot, 2, round, (i, a) => slab(a, 0, i ? LIFT + .002 : t - .001, 0, 2, i ? .7 : .4));
    const RIBS = 16, w = .1, cell = TAU / RIBS, A = [...new Set([...Array.from({ length: RIBS }, (_, i) => [w, w + .035, .5, 1 - w - .035, 1 - w].map(q => +((i + q) * cell - Math.PI).toFixed(5))).flat(), ...(lod < 0 ? round : even(64)).map(a => +a.toFixed(5))])].sort((a, b) => a - b), deep = t * .52, U = [[0, 0], [.13, 0], [.16, 1], [.86, 1], [.89, 0], [.985, 0]];
    sheet(foot, U.length, A, (i, a) => { const q = ((a + Math.PI) / cell) % 1, open = U[i][1] && q > w + .02 && q < 1 - w - .02 ? 1 : 0; return slab(a, U[i][0], LIFT + open * deep, 0, 2, open ? .35 : .8); });
    for (let i = 0; i < 32; i++) for (const q of [.94, .065]) { const a = (i + .5) / 32 * TAU, c = slab(a, q, LIFT, 0, 2), m = lod < 0 ? 10 : 5; if (q < .5 && i % 2) continue; sheet(foot, 3, even(m), (j, b) => { const r = [0, .0018, .0032][j]; return [c[0] + Math.sin(b) * r, c[1] - [LIFT, LIFT * .7, 0][j], c[2] + Math.cos(b) * r, c[3], c[4], .9]; }); }
  }
  if (kind === 'taped' && lod < 1 && !one) for (const [n, [h, tilt, da, len, wide, loose]] of [[.225, .12, 0, .15, .048, 0], [.165, -.2, -.02, .17, .048, 0], [.108, .07, .03, .135, .045, 1]].entries()) {
    const H0 = h / unit, m = lod < 0 ? 90 : 26, rows = lod < 0 ? 30 : 7; sheet(part('tape'), rows, Array.from({ length: m + 1 }, (_, j) => j / m), (i, s) => { const x = (s - .5) * len, y = (i / (rows - 1) - .5) * wide, X = x * Math.cos(tilt) - y * Math.sin(tilt), Y = H0 + x * Math.sin(tilt) + y * Math.cos(tilt), base = R(Y) + PROUD + .011 * Math.max(0, (t + .1 * T - Y) / (.083 * T)) ** 2, a = SPLIT + da + X / base, d = a - SPLIT, out = .0008 + n * .0006 + (.004 + .009 * smooth(-.12, .12, d)) * gape(Y * unit) / .3 * Math.exp(-Math.abs(d) / .22) + .0005 * Math.sin(x * 260 + n) * Math.sin(y * 90 + n * 2) + (loose ? .045 * smooth(.66, 1.05, s + y * 2) ** 2 : 0); return [...place(base + out, Y - (loose ? .025 * smooth(.66, 1.05, s) : 0), a), (520 + s * 496) / W, (SHEET.IN - 12 + i / (rows - 1) * 24) / H, 1]; }, undefined, false);
  }
  if (o.snow && lod < 2) { const p = part('snow'), sn = o.snow, [w1, w2, w3] = k.wave, lump = (a: number, q: number) => .75 + .2 * Math.sin(a * 2 + w1 + q * 2) + .14 * Math.sin(a * 5 + w2 - q * 4) + .07 * Math.sin(a * 11 + w3 + q * 9), Z = lod < 0 ? even(240) : lod ? round : even(72), m = lod < 0 ? 40 : lod ? 6 : 14, hug = R(t + .055) - .003;
    sheet(p, m + 1, Z, (i, a) => { const q = 1 - i / m, edge = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, (1 - q) * 7)) ** 2)), r = hug + (eight(a) * .985 - hug) * q - .004 * (1 - edge) * lump(a * 3, 0), x = Math.sin(a) * r, z = Math.cos(a) * r; return [x, t - .001 + curl(x, z) + sn * (.026 * lump(a, q) * edge + .016 * (1 - q) ** 4), z, 0, 0, .85 + .15 * edge]; });
    const cap = [[L - .002, T - .006], [L + .0035, T - .002], [L + .005, T + .006], [L + .001, T + .015], [L * .6, T + .021], [L * .25, T + .0235], [.0002, T + .024]]; sheet(p, cap.length, Z, (i, a) => { const c = place(cap[i][0] * (1 + .09 * (lump(a, i * .2) - .75) * (i < 6 ? 1 : 0)), T + (cap[i][1] - T) * (cap[i][1] > T ? .4 + sn * .6 : 1), a); return [...c, 0, 0, 1]; });
    const B = Array.from({ length: (lod < 0 ? 90 : lod ? 8 : 24) + 1 }, (_, j, ) => (j / (lod < 0 ? 90 : lod ? 8 : 24) - .5) * 2.4), n = lod < 0 ? 150 : lod ? 8 : 34; sheet(p, n + 1, B, (i, b) => { const h = t + .02 + (g - t - .02) * i / n, y = h * unit, f = Math.cos(b * 1.25) * (1.05 - i / n * .35) - .42 + .26 * Math.sin(y * 21 + b * 2 + w1 + Math.sin(b * 5 + w3)) * Math.sin(b * 4 - y * 14 + w2) + .13 * Math.sin(y * 61 + w3 + Math.sin(b * 9) * 2) * Math.sin(b * 17 + y * 23) + .07 * Math.sin(y * 210 + b * 8) * Math.sin(b * 31 - y * 90); return [...place(R(h) + .0011 + (one ? .001 : 0) + Math.max(-.003, Math.min(.0065, f * .009)) * sn, h, b + k.at), 0, 0, 1]; }, undefined, false);
  }
  return [...parts.values()].filter(p => p.idx.length);
}
