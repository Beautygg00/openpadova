/** What landmarks are made of: columns, mouldings, tracery, roofs, domes, spires, dials, flags, bushes. Walls and windows are in fronts.ts, paving and steps in grounds.ts, bronze people and horses in figures.ts, lettering in letters.ts, rock in rock.ts; all of it can be imported from here. */
import { ball } from './figures'; export * from './fronts'; export * from './grounds'; export * from './figures'; export * from './letters';
import { add, cross, FLAG, LAMP, LEAF, len, mid, rnd, Shape, sub, TAU, unit, type P2, type Paint, type V } from './kit';
/** The outline moved outwards by d (corners mitred). Ring as in prism(): x = sin, z = cos going round. */
export function offset(p: P2[], d: number, closed = true): P2[] {
  const n = p.length; return p.map((c, k) => { const a = p[(k + n - 1) % n], b = p[(k + 1) % n], first = !closed && k === 0, last = !closed && k === n - 1, e = first ? null : [c[0] - a[0], c[1] - a[1]], f = last ? null : [b[0] - c[0], b[1] - c[1]], N = (v: number[] | null) => { if (!v) return null; const l = Math.hypot(v[0], v[1]) || 1; return [-v[1] / l, v[0] / l]; }, u = N(e) ?? N(f)!, w = N(f) ?? u, m = [u[0] + w[0], u[1] + w[1]], q = m[0] * u[0] + m[1] * u[1]; return [c[0] + m[0] / q * d, c[1] + m[1] / q * d] as P2; });
}
/** A moulding round a building: profile of [out, up] from the bottom, relative to height y. */
export function mould(s: Shape, ring: P2[], y: number, pr: P2[], closed = true) { const r = pr.map(q => offset(ring, q[0], closed)), n = ring.length; for (let k = 0; k < pr.length - 1; k++) for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n, a = r[k], b = r[k + 1]; s.quad([a[i][0], y + pr[k][1], a[i][1]], [a[j][0], y + pr[k][1], a[j][1]], [b[j][0], y + pr[k + 1][1], b[j][1]], [b[i][0], y + pr[k + 1][1], b[i][1]]); } }
/** A cornice h high that stands out by o, simpler from afar. */
export const cornice = (s: Shape, ring: P2[], y: number, h: number, o: number, closed = true) => mould(s, ring, y, s.lod > 1 ? [[0, 0], [o, h * .5], [o, h], [0, h + .01]] : [[0, 0], [o * .16, h * .04], [o * .16, h * .22], [o * .34, h * .3], [o * .42, h * .5], [o * .9, h * .56], [o * .9, h * .76], [o, h * .86], [o, h], [0, h + .02]], closed);
/** Round column on a base, capital on top. */
export function column(s: Shape, x: number, y: number, z: number, r: number, h: number, o: { flat?: boolean; base?: boolean } = {}) {
  if (s.lod > 1) { s.box(x, y, z, r * 1.8, h, r * 1.8, 'tu'); return; } const n = s.lod ? 8 : 24; if (s.lod) { s.at(x, y, z, () => s.lathe([[r, 0], [r * .86, h * .9], [r * 1.25, h]], n, { soft: 60 })); return; }
  s.at(x, y, z, () => { s.lathe([[r * 1.35, 0], [r * 1.35, r * .3], [r * 1.18, r * .42], [r * 1.02, r * .62], [r, h * .33], [r * .85, h - r * 2], [r * .85, h - r * 1.95], [r * 1.0, h - r * 1.9], [r * .9, h - r * 1.75], [r * (o.flat ? 1 : 1.28), h - r * .4]], n, { soft: 40 }); s.box(0, h - r * .4, 0, r * 2.7, r * .4, r * 2.7, ''); });
}
/** Balustrade between two places at height y. */
export function rail(s: Shape, a: P2, b: P2, y: number, h: number, w = .3) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); if (l < .1) return;
  s.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, () => { if (s.lod) { s.box(0, 0, 0, l, h, w * .7); return; } s.box(0, 0, 0, l, h * .16, w); s.box(0, h * .86, 0, l, h * .14, w, ''); const n = Math.max(1, Math.round(l / .42)), posts = Math.max(1, Math.round(l / 4.2)); for (let k = 0; k < n; k++) s.box(-l / 2 + (k + .5) * l / n, h * .16, 0, .17, h * .7, .17, 'tu'); for (let k = 0; k <= posts; k++) s.box(-l / 2 + k * l / posts, 0, 0, .42, h, w * 1.15); }, yaw);
}
export const rails = (s: Shape, ring: P2[], y: number, h: number, w?: number) => ring.forEach((p, k) => rail(s, p, ring[(k + 1) % ring.length], y, h, w));
/** Flag of coloured stripes on a pole at (x, y, z), flying along +x of the present frame, already in waves. */
export function flag(s: Shape, x: number, y: number, z: number, w: number, h: number, stripes: number[], n = 10) {
  const f = (u: number, v: number): V => [x + u * w * .97, y - v * h - u * u * h * .1, z + Math.sin(u * 7 + v * .9) * w * .055 * Math.min(1, u * 3)]; const N = (u: number, v: number): V => unit(cross(sub(f(u + .01, v), f(u - .01, v)), sub(f(u, v - .01), f(u, v + .01)))); stripes.forEach((c, k) => { const v0 = (k + 1) / stripes.length, v1 = k / stripes.length; for (const back of [0, 1]) { s.paint({ c, s: FLAG, win: [Math.min(1, w * .045), 0, back] }); const o = s.n; for (let i = 0; i <= n; i++) for (const v of [v0, v1]) { const q = N(i / n, v), e = back ? -1 : 1; const p = f(i / n, v); s.vert(p[0], p[1], p[2] + e * .004, q[0] * e, q[1] * e, q[2] * e, i / n, 1 - v); } for (let i = 0; i < n; i++) { const a = o + i * 2; if (back) { s.face(a + 2, a, a + 1); s.face(a + 2, a + 1, a + 3); } else { s.face(a, a + 2, a + 3); s.face(a, a + 3, a + 1); } } } });
}
export const pole = (s: Shape, x: number, y: number, z: number, h: number, r: number, c = 0xdad8d0) => { s.paint({ c, rough: .4, metal: .3 }); s.rod([x, y, z], [x, y + h, z], r, s.lod ? 4 : 8, r * .55); if (!s.lod) { s.paint({ c: 0xc79a3a, metal: .8, rough: .3 }); s.at(x, y + h, z, () => s.lathe([[0, 0], [r * 1.5, r * 1.2], [r * 1.5, r * 2.4], [0, r * 3.6]], 8)); } };
/** Clipped bush, a little uneven. Close by its skin is a cloud of small twigs that all look outwards, so that it is no green rock. */
export function bush(s: Shape, x: number, y: number, z: number, r: number, h: number, seed: number) {
  const n = s.lod ? 5 : 8, m = s.lod ? 3 : 5, rows: V[][] = [], was = s.paintNow, leafy = !s.lod && was.s === LEAF && r < 6, k0 = leafy ? .93 : 1; for (let k = 0; k <= m; k++) { const t = k / m, q = Math.sin(Math.min(1, t * 1.04 + .16) * Math.PI) ** .6; rows.push(Array.from({ length: n }, (_, i) => { const a = i / n * TAU, w = r * q * k0 * (.86 + rnd(seed * 31 + i, k) * .28); return [x + Math.sin(a) * w, y + t * h * k0, z + Math.cos(a) * w] as V; })); }
  if (leafy) s.paint({ ...was, c: tone(was.c, .72) }); s.loft(rows, { smooth: true }); if (!leafy) return;
  twigs(s, (a, t) => { const w = Math.sin(Math.min(1, t * 1.04 + .16) * Math.PI) ** .6, i = a / TAU * n, j = Math.floor(i), f = i - j, row = Math.min(m, Math.round(t * m)), fat = .86 + .28 * (rnd(seed * 31 + j % n, row) * (1 - f) + rnd(seed * 31 + (j + 1) % n, row) * f); return [[x + Math.sin(a) * r * w * fat, y + t * h * .97, z + Math.cos(a) * r * w * fat], unit([Math.sin(a) * w, (t - .42) * 1.5 * r / Math.max(h, r) + Math.max(0, t - .9) * 12, Math.cos(a) * w])]; }, TAU * r * (h + r * .5), seed, was.c); s.paint(was);
}
/** Twigs all over a round thing. skin: place and outward way for an angle and a height 0..1; area: square metres; petals: colour of some of them. */
export function twigs(s: Shape, skin: (a: number, t: number) => [V, V], area: number, seed: number, c: number, petals = 0) {
  const n = Math.round(Math.min(400, 64 * area ** .8)), size = Math.min(.13, Math.max(.08, Math.sqrt(area / n) * .5)); for (let k = 0; k < n; k++) {
    const q = (i: number) => rnd(seed * 53 + k * 7, i + 11), t = q(1) ** .85, [o0, o] = skin(q(0) * TAU, t), p = add(o0, o, q(2) * size * .7 + size * .1), d = unit([o[0] + (q(4) - .5) * 1.1, o[1] + (q(5) - .35) * 1.1, o[2] + (q(6) - .5) * 1.1]), u = unit(cross(d, [q(7) - .5, 1, q(8) - .5])), v = cross(d, u), l = size * (.7 + q(9) * .7), g = l * (.42 + q(10) * .25), f = petals && q(14) < .4 ? petals : 0; s.paint({ c: tone(f || c, (f ? .9 : .56) + q(12) * .46, f ? .2 : q(13) * .7), rough: .72, ao: .62 + .38 * t });
    const e = s.n; for (const w of [add(p, v, l * .5), add(p, u, -g * .5), add(p, v, -l * .5), add(p, u, g * .5)]) s.vert(w[0], w[1], w[2], o[0], o[1], o[2], 0, 0); s.face(e, e + 1, e + 2); s.face(e, e + 2, e + 3);
  }
}
/** A colour lighter or darker, and a little warmer (w near 1). */
const tone = (c: number, k: number, w = .3) => { const f = (v: number, m: number) => Math.max(0, Math.min(255, Math.round(v * k * m))); return f(c >> 16 & 255, .94 + w * .24) << 16 | f(c >> 8 & 255, 1) << 8 | f(c & 255, 1.06 - w * .3); };
export const rnd2 = (a: number, b: number) => rnd(a * 13 + 5, b);
/** Corinthian column r wide at the foot, h high: hollow flutes, two rows of leaves. Give the shaft its own paint, the capital another. */
export function corinthian(s: Shape, r: number, h: number, shaft: Paint, cap: Paint, flutes = 20) {
  const lod = s.lod, hb = r * .75, hc = r * 2.3, y0 = hb, y1 = h - hc, R = (t: number) => r * (1 - .14 * t * t); if (lod > 1) { s.paint(shaft); s.lathe([[r, 0], [r * .9, y1], [r * 1.3, h]], 5); return; }
  s.paint(cap); if (lod) s.lathe([[r * 1.35, 0], [r * 1.35, hb * .5], [r * 1.05, hb]], 8); else { s.box(0, 0, 0, r * 2.9, hb * .35, r * 2.9, ''); s.lathe([[r * 1.4, hb * .35], [r * 1.45, hb * .5], [r * 1.36, hb * .66], [r * 1.12, hb * .74], [r * 1.22, hb * .88], [r * 1.05, hb]], 18, { soft: 50 }); }
  s.paint(shaft); if (lod) s.lathe([[r, y0], [r * .86, y1]], 9, { uv: undefined }); else { const n = flutes * 2, ts = [0, .5, 1], f = (i: number, t: number): V => { const a = i / n * TAU, q = R(t) * (i % 2 ? .925 : 1); return [Math.sin(a) * q, y0 + (y1 - y0) * t, Math.cos(a) * q]; }; for (let i = 0; i < n; i++) { s.paint({ ...shaft, ao: i % 2 ? 1 : .74 }); for (let k = 0; k < 2; k++) { const u = i / n * TAU * r, w = (y1 - y0); s.quad(f(i, ts[k]), f(i + 1, ts[k]), f(i + 1, ts[k + 1]), f(i, ts[k + 1]), [u, y0 + w * ts[k], u + TAU * r / n, y0 + w * ts[k + 1]]); } } }
  s.paint({ ...cap, ao: .86 }); s.lathe([[r * .86, y1], [r * .98, y1 + r * .08], [r * .86, y1 + r * .18], [r * .84, y1 + hc * .5], [r * 1.12, h - r * .3]], lod ? 8 : 16, { soft: 60 }); s.paint(cap); const w = r * 1.28; if (lod) { s.box(0, h - r * .3, 0, w * 2, r * .3, w * 2, ''); return; }
  s.flat([[-w, w], [0, w * .86], [w, w], [w * .86, 0], [w, -w], [0, -w * .86], [-w, -w], [-w * .86, 0]], h - r * .32, false); s.prism([[-w, w], [0, w * .86], [w, w], [w * .86, 0], [w, -w], [0, -w * .86], [-w, -w], [-w * .86, 0]], h - r * .32, h);
  // two rows of acanthus that curl over at the tip, volutes at the corners
  for (const [row, m, y, l, q] of [[0, 8, y1 + r * .14, hc * .42, r * .34], [1, 8, y1 + r * .16 + hc * .24, hc * .46, r * .33]]) for (let k = 0; k < m; k++) s.at(0, 0, 0, () => { const a = r * .88, G: [number, number, number][] = [[0, 0, .8], [.4, .03, 1], [.75, .12, .95], [.96, .27, .75], [1, .4, .5], [.88, .48, .2]], P = (g: [number, number, number], e: number): V => [e * q * g[2], y + g[0] * l, a + g[1] * r + (e ? -.05 : .05) * r]; for (let i = 0; i < 5; i++) for (const e of [-1, 0]) s.sheet(P(G[i], e), P(G[i], e + 1), P(G[i + 1], e + 1), P(G[i + 1], e)); }, (k + (row ? .5 : 0)) / m * TAU);
  for (let k = 0; k < 4; k++) s.at(0, 0, 0, () => { s.bar([0, y1 + hc * .5, r * .95], [0, h - r * .55, r * 1.42], r * .16, r * .1, [0, 0, 1]); s.at(-r * .09, h - r * .52, r * 1.5, () => s.lathe([[0, 0], [r * .2, 0], [r * .2, r * .18], [0, r * .18]], 14, { soft: 20 }), 0, 1, 0, -Math.PI / 2); }, (k + .5) / 4 * TAU);
}
/** A robed figure h tall, looking along +z; bent = head bowed. */
export function figure(s: Shape, h: number, bent = 0) {
  if (s.lod) { s.lathe([[h * .13, 0], [h * .12, h * .5], [h * .13, h * .8], [h * .05, h * .85], [h * .06, h * .93], [0, h]], s.lod > 1 ? 5 : 8); return; }
  const limb = (r: number[], ...p: V[]) => p.forEach((a, k) => { const q = a.map(v => v * h) as V; ball(s, ...q, r[k] * h, [1, 1, 1], 12); if (k) s.rod(p[k - 1].map(v => v * h) as V, q, r[k - 1] * h, 14, r[k] * h); }), L = (p: number[][], n: number, y: number, z: number, k: V, pitch = 0) => s.at(0, y * h, z * h, () => s.lathe(p.map(([a, b]): P2 => [a * h, b * h]), n, { soft: 70 }), 0, k, pitch);
  // legs with one foot forward, shoes, the stump or book pile no statue goes without is up to you
  for (const q of [-1, 1]) { const z = q > 0 ? .035 : -.015; limb([.05, .036, .025], [q * .05, .46, 0], [q * .058, .26, z + .008], [q * .064, .04, z]); s.at(q * .068 * h, .018 * h, (z + .03) * h, () => ball(s, 0, 0, 0, .03 * h, [.95, .72, 2.1], 12), q * .2); }
  // frock coat, open below the waist, lapels, buttons, collar
  L([[.118, .28], [.128, .285], [.12, .4], [.112, .5], [.099, .58], [.105, .66], [.12, .74], [.119, .785], [.092, .822], [.05, .838], [.044, .862]], 30, 0, 0, [1.12, 1, .76]); s.at(0, .28 * h, 0, () => s.flat(Array.from({ length: 16 }, (_, k): P2 => [Math.sin(k / 16 * TAU) * .13 * h, Math.cos(k / 16 * TAU) * .088 * h]), 0, false));
  for (const q of [-1, 1]) { s.bar([q * .006 * h, .56 * h, .078 * h], [q * .05 * h, .8 * h, .083 * h], .028 * h, .012 * h, [0, 0, 1], true); s.bar([q * .007 * h, .56 * h, .078 * h], [q * .03 * h, .285 * h, .098 * h], .008 * h, .012 * h, [0, 0, 1], true); s.bar([q * .046 * h, .845 * h, .02 * h], [q * .012 * h, .832 * h, .052 * h], .022 * h, .012 * h, [0, 1, 0], true); } for (let k = 0; k < 4; k++) ball(s, .012 * h, (.58 + k * .032) * h, .082 * h, .006 * h, [1, 1, .6], 6);
  // one hand at the lapel, the other hanging
  limb([.046, .037, .027], [.125, .782, -.004], [.178, .62, -.03], [.075, .655, .1]); ball(s, .055 * h, .665 * h, .108 * h, .025 * h, [1.2, .9, .8], 10); limb([.046, .036, .026], [-.125, .782, -.004], [-.168, .61, -.02], [-.162, .455, .035]); ball(s, -.162 * h, .425 * h, .045 * h, .025 * h, [.7, 1.35, 1], 10);
  s.rod([0, .83 * h, 0], [0, .9 * h, bent * .06 * h], .036 * h, 14, .033 * h);
  // head: skull, jaw, nose, brow, ears, hair and whiskers
  s.at(0, .86 * h, bent * .06 * h, () => { const e = .01 * h; ball(s, 0, 7.6 * e, -.2 * e, 5.7 * e, [.86, 1.05, 1.02], 18); ball(s, 0, 4.4 * e, 1.5 * e, 3.9 * e, [.88, .95, .95], 14); s.rod([0, 8.2 * e, 5.1 * e], [0, 6 * e, 6.5 * e], .55 * e, 8, .85 * e); ball(s, 0, 8.7 * e, 4.4 * e, 1.6 * e, [2.1, .42, .8], 10); s.box(0, 4.1 * e, 5 * e, 2 * e, .35 * e, .5 * e, ''); for (const q of [-1, 1]) { ball(s, q * 4.9 * e, 6.7 * e, -.3 * e, 1.25 * e, [.45, 1, .7], 8); ball(s, q * 3.9 * e, 5 * e, 1.6 * e, 1.7 * e, [.6, 1.5, 1], 9); } ball(s, 0, 9.2 * e, -1.4 * e, 5.6 * e, [.98, .85, 1.02], 14); }, 0, 1, bent * .6);
}
/** Stone vase. */
export const urn = (s: Shape, h: number) => s.lathe([[.22, 0], [.22, .06], [.1, .12], [.1, .18], [.3, .4], [.34, .6], [.24, .74], [.2, .78], [.28, .84], [.28, .88], [.1, .93], [0, 1]].map(p => [p[0] * h, p[1] * h] as P2), s.lod ? 6 : 12, { soft: 45 });
/** Points of an opening from bottom left over the arch to bottom right. pointed: 0 round, 1 equilateral, more = steeper; -1 = straight top. */
export function hole(cx: number, half: number, foot: number, spring: number, pointed = 1, n = 5): P2[] {
  if (pointed < 0) return [[cx - half, foot], [cx - half, spring], [cx + half, spring], [cx + half, foot]]; const r: P2[] = [[cx - half, foot]];
  if (!pointed) for (let k = 0; k <= n * 2; k++) { const a = Math.PI * (1 - k / n / 2); r.push([cx + Math.cos(a) * half, spring + Math.sin(a) * half]); }
  else { const R = half * (1 + pointed), top = Math.acos((R - half) / R); for (let k = 0; k <= n; k++) { const a = top * k / n; r.push([cx - half + R - Math.cos(a) * R, spring + Math.sin(a) * R]); } for (let k = n - 1; k >= 0; k--) { const a = top * k / n; r.push([cx + half - R + Math.cos(a) * R, spring + Math.sin(a) * R]); } }
  r.push([cx + half, foot]); return r;
}
export const disc = (cx: number, cy: number, r: number, n = 24): P2[] => Array.from({ length: n }, (_, k) => [cx + Math.sin(k / n * TAU) * r, cy + Math.cos(k / n * TAU) * r]);
/** A wall of any outline in the x-y plane (looking to +z) with holes `deep` metres deep. pane: what closes them (none: open). From afar the panes are only laid on. */
export function pierced(s: Shape, out: P2[], holes: P2[][], deep: number, pane?: Paint, o: { lit?: (k: number) => Partial<Paint>; ao?: number } = {}) {
  const wall = s.paintNow, flat = (p: P2[], z: number, h: P2[][] = []) => s.at(0, 0, z, () => s.flat(p.map(q => [q[0], -q[1]] as P2), 0, true, h.map(r => r.map(q => [q[0], -q[1]] as P2))), 0, 1, Math.PI / 2), cut = s.lod === 0 || !pane; flat(out, 0, cut ? holes : []);
  holes.forEach((h, k) => { if (pane) { s.paint({ ...pane, ...(o.lit?.(k) ?? {}), win: [pane.win?.[0] ?? .9, pane.win?.[1] ?? .9, pane.win?.[2] ?? 0, rnd(Math.round(h[0][0] * 31) + k * 7, Math.round(h[0][1] * 17))] }); flat(h, cut ? -deep : .12); } if (!cut || deep <= 0) { s.paint(wall); return; } s.paint({ ...wall, ao: (wall.ao ?? 1) * (o.ao ?? .72) }); let a = 0; h.forEach((p, i) => { const q = h[(i + 1) % h.length]; a += p[0] * q[1] - p[1] * q[0]; }); const r = a < 0 ? h : [...h].reverse(); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad([p[0], p[1], 0], [p[0], p[1], -deep], [q[0], q[1], -deep], [q[0], q[1], 0]); }); s.paint(wall); });
}
/** Stepped buttress standing out from a wall at z = 0: [depth, top] from the bottom up, w wide; its weatherings slope. */
export function buttress(s: Shape, x: number, y: number, w: number, st: P2[]) {
  let b = y; st.forEach(([d, t], k) => { const e = st[k + 1]?.[0] ?? 0, r = (d - e) * 1.5; s.quad([x - w / 2, b, d], [x + w / 2, b, d], [x + w / 2, t, d], [x - w / 2, t, d]); s.quad([x + w / 2, b, d], [x + w / 2, b, 0], [x + w / 2, t, 0], [x + w / 2, t, d]); s.quad([x - w / 2, b, 0], [x - w / 2, b, d], [x - w / 2, t, d], [x - w / 2, t, 0]); s.quad([x - w / 2, t, d], [x + w / 2, t, d], [x + w / 2, t + r, e], [x - w / 2, t + r, e]); s.tri([x + w / 2, t, d], [x + w / 2, t, e], [x + w / 2, t + r, e]); s.tri([x - w / 2, t, e], [x - w / 2, t, d], [x - w / 2, t + r, e]); b = t; });
}
/** Gothic pinnacle: a small square shaft and a spirelet. */
export const pinnacle = (s: Shape, x: number, y: number, z: number, w: number, h: number) => { s.box(x, y, z, w, h * .42, w, 'ut'); if (!s.lod) { s.box(x, y + h * .4, z, w * 1.25, h * .05, w * 1.25, ''); } s.at(x, y + h * .44, z, () => { s.lathe([[w * .62, 0], [w * .1, h * .5], [w * .22, h * .52], [0, h * .57]], 4, { a0: Math.PI / 4, a1: Math.PI / 4 + TAU, flat: true }); }); };
/** Hipped or gabled roof over a rectangle: ridge along z. hip = how far the ridge ends stand in. */
export function roof(s: Shape, x0: number, x1: number, z0: number, z1: number, y: number, h: number, hip0 = 0, hip1 = 0) { const m = (x0 + x1) / 2; s.quad([x1, y, z1], [x1, y, z0], [m, y + h, z0 + hip0], [m, y + h, z1 - hip1]); s.quad([x0, y, z0], [x0, y, z1], [m, y + h, z1 - hip1], [m, y + h, z0 + hip0]); if (hip1) s.tri([x0, y, z1], [x1, y, z1], [m, y + h, z1 - hip1]); if (hip0) s.tri([x1, y, z0], [x0, y, z0], [m, y + h, z0 + hip0]); }
/** Four corner posts with braces between p and q (steel mast or truss), w and d across. */
export function lattice(s: Shape, p: V, q: V, w: number, d: number, t = .2, step = Math.max(w, d) * 1.1, side: V = [1, 0, 0]) {
  const f = unit(sub(q, p)), u = unit(cross(f, side)), r = cross(u, f), l = len(sub(q, p)), n = Math.max(1, Math.round(l / step)), at = (k: number, a: number, b: number): V => add(add(mid(p, q, k), r, a * w / 2), u, b * d / 2); if (s.lod > 1) { s.bar(p, q, w * .55, d * .55); return; }
  const C: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [a, b] of C) s.bar(at(0, a, b), at(1, a, b), t * (s.lod ? 1.5 : 1)); C.forEach(([a, b], k) => { const [c, e] = C[(k + 1) % 4]; for (let i = 0; i < n; i++) { const z = (i + k) % 2; s.bar(at(i / n, z ? c : a, z ? e : b), at((i + 1) / n, z ? a : c, z ? b : e), t * (s.lod ? 1 : .6)); if (!s.lod) s.bar(at(i / n, a, b), at(i / n, c, e), t * .6); } });
}
/** Ionic column r wide at the foot, h high, with volutes on the corners. */
export function ionic(s: Shape, r: number, h: number) {
  if (s.lod > 1) { s.box(0, 0, 0, r * 1.9, h, r * 1.9, 'tu'); return; } const n = s.lod ? 8 : 28; s.box(0, 0, 0, r * 2.7, r * .3, r * 2.7); s.lathe([[r * 1.3, r * .3], [r * 1.32, r * .5], [r * 1.12, r * .64], [r * 1.18, r * .8], [r, r * .95], [r * .99, h * .4], [r * .86, h - r], [r * 1.08, h - r * .55]], n, { soft: 45 }); s.box(0, h - r * .2, 0, r * 2.5, r * .2, r * 2.4, ''); s.box(0, h - r * .5, 0, r * 2.1, r * .3, r * 1.9, 't');
  const R = r * .46, L = r * 1.06, face: P2[] = s.lod ? [[R, L], [0, L]] : [[R, L], [R * .86, L * 1.05], [R * .76, L * .99], [R * .58, L * .99], [R * .5, L * 1.05], [R * .4, L * 1.05], [R * .32, L], [R * .2, L * 1.06], [0, L * 1.1]], back = [...face].reverse().map(([a, b]): P2 => [a, -b]);
  for (const q of [-1, 1]) s.at(q * r * 1.06, h - r * .64, 0, () => s.lathe([...back, [R * .74, -L * .45], [R * .66, 0], [R * .74, L * .45], ...face], s.lod ? 8 : 22, { soft: 35 }), 0, 1, Math.PI / 2);
}
/** A saltire on a pole's top, flying along +x: w long, h high. */
export function saltire(s: Shape, x: number, y: number, z: number, w: number, h: number) {
  const n = s.lod ? 6 : 24, arm = .15, f = (u: number, v: number, o: number): V => [x + u * w * .97, y - v * h - u * u * h * .1, z + Math.sin(u * 7 + v * .9) * w * .055 * Math.min(1, u * 3) + o], one = (v: number) => Math.min(1, Math.max(0, v));
  for (const back of [0, 1]) for (const [c, top, foot, o] of [[0x1f5fa8, () => 0, () => 1, .003], [0xe2e2de, (u: number) => one(u - arm), (u: number) => one(u + arm), .02], [0xe2e2de, (u: number) => one(1 - u - arm), (u: number) => one(1 - u + arm), .021]] as [number, (u: number) => number, (u: number) => number, number][]) { s.paint({ c, s: FLAG, win: [Math.min(1, w * .045), 0, back] }); const m = s.lod ? 2 : 4; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i / n, b = (i + 1) / n, v = (u: number, k: number) => top(u) + (foot(u) - top(u)) * k / m, e = back ? -o : o, A = f(a, v(a, j + 1), e), B = f(b, v(b, j + 1), e), C = f(b, v(b, j), e), D = f(a, v(a, j), e); const k0 = s.n; /* round normals, or the wind would tear the cloth at every fold */ for (const [p, u, q] of [[A, a, j + 1], [B, b, j + 1], [C, b, j], [D, a, j]] as [V, number, number][]) { const w0 = v(u, q), g = 1e-3, N = unit(cross(sub(f(u + g, w0, 0), f(u - g, w0, 0)), sub(f(u, w0 - g, 0), f(u, w0 + g, 0)))), m1 = back ? -1 : 1; s.vert(...p, N[0] * m1, N[1] * m1, N[2] * m1, u, 1 - w0); } if (back) { s.face(k0 + 1, k0, k0 + 3); s.face(k0 + 1, k0 + 3, k0 + 2); } else { s.face(k0, k0 + 1, k0 + 2); s.face(k0, k0 + 2, k0 + 3); } } }
}
/** A dome standing at y: radius r, rise h, `ribs` raised ribs or seams; `curve` 1 = a half circle seen from the side, more = steeper shoulders. */
export function dome(s: Shape, y: number, r: number, h: number, ribs = 16, curve = 1, rib = .12) {
  const m = s.lod > 1 ? 3 : s.lod ? 6 : 14, P = (t: number): P2 => { const a = t * Math.PI / 2; return [r * Math.cos(a) ** (1 / curve), y + h * Math.sin(a)]; }, pr = Array.from({ length: m + 1 }, (_, k) => P(k / m)); pr[m][0] = 0; s.lathe(pr, s.lod > 1 ? 8 : s.lod ? 16 : 48, { soft: 60 });
  if (s.lod || !ribs) return; for (let k = 0; k < ribs; k++) { const a = k / ribs * TAU, x = Math.sin(a), z = Math.cos(a); for (let i = 0; i < m - 1; i++) { const [r0, y0] = pr[i], [r1, y1] = pr[i + 1]; s.bar([x * r0, y0, z * r0], [x * r1, y1, z * r1], rib, rib, [x, .3, z]); } }
}
/** An eight-sided (or n-sided) spire from y up: radius r, height h; crockets: how many leaves up each edge. */
export function spire(s: Shape, y: number, r: number, h: number, n = 8, crockets = 0) {
  const o = { a0: TAU / n / 2, a1: TAU / n / 2 + TAU, flat: true }; s.lathe([[r, y], [r * .03, y + h]], n, o); if (s.lod || !crockets) return;
  for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU, x = Math.sin(a), z = Math.cos(a), w = r * .09; for (let i = 1; i <= crockets; i++) { const t = i / (crockets + 1), q = r * (1 - t * .97), g = w * (1 - t * .5); s.at(x * q, y + t * h, z * q, () => { s.box(0, 0, g * .4, g * .7, g * .8, g * 1.4, ''); s.box(0, g * .6, g * 1.1, g, g * .7, g * .7, ''); }, a); } }
}
/** Weather vane, cross or ball on a rod: the end of a spire or a gable, h high. */
export function finial(s: Shape, x: number, y: number, z: number, h: number, kind: 'ball' | 'cross' | 'vane' | 'fleur' = 'ball') {
  s.at(x, y, z, () => { const t = h * (s.lod ? .06 : .035); s.rod([0, 0, 0], [0, h, 0], t, s.lod ? 4 : 8, t * .5); if (s.lod > 1) return; s.at(0, h * .3, 0, () => s.lathe([[0, 0], [h * .09, h * .05], [h * .09, h * .12], [0, h * .17]], 10, { soft: 70 }));
    if (kind === 'cross') { s.box(0, h * .55, 0, h * .07, h * .45, h * .07, ''); s.box(0, h * .74, 0, h * .3, h * .07, h * .07, ''); } if (kind === 'vane') { s.box(0, h * .62, 0, h * .42, h * .03, h * .03, ''); s.box(0, h * .62, 0, h * .03, h * .03, h * .42, ''); s.sheet([-h * .22, h * .82, 0], [h * .05, h * .8, 0], [h * .05, h * .93, 0], [-h * .22, h * .96, 0]); s.tri([h * .05, h * .82, 0], [h * .24, h * .87, 0], [h * .05, h * .92, 0]); s.tri([h * .24, h * .87, 0], [h * .05, h * .82, 0], [h * .05, h * .92, 0]); }
    if (kind === 'fleur') for (let k = 0; k < 4; k++) s.at(0, h * .6, 0, () => { s.box(0, 0, h * .06, h * .09, h * .1, h * .12, ''); s.box(0, h * .07, h * .12, h * .08, h * .1, h * .06, ''); }, k * Math.PI / 2); });
}
/** Stone tracery before the glass of a pointed window (hole() with pointed = 1): `lights` tall panes with pointed heads and circles above them. t: thickness of the bars. */
export function tracery(s: Shape, cx: number, half: number, foot: number, spring: number, z: number, lights: number, t = .14) {
  if (s.lod) return; const w = half * 2 / lights, R = half * 2, head = (x: number) => spring + Math.sqrt(Math.max(0, R * R - (half + Math.abs(x)) ** 2)), low = spring - w * .2, bow = (x: number, r: number, y: number, a0: number, a1: number, n: number) => { for (let k = 0; k < n; k++) { const p = (q: number): V => { const a = a0 + (a1 - a0) * q / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }; s.bar(p(k), p(k + 1), t * .8, t, [0, 0, 1]); } };
  for (let k = 1; k < lights; k++) { const x = -half + k * w; s.bar([cx + x, foot, z], [cx + x, lights % 2 && Math.abs(x) < w ? head(x) - .02 : low + w * .1, z], t, t * 1.2, [0, 0, 1]); }
  for (let k = 0; k < lights; k++) { const x = cx - half + k * w; bow(x + w, w, low, Math.PI, Math.PI * 2 / 3, 5); bow(x, w, low, 0, Math.PI / 3, 5); }
  if (lights === 2) { const r = half * .36; bow(cx, r, low + w * 1.02 + r * .7, 0, TAU, 18); for (let k = 0; k < 4; k++) bow(cx + Math.cos(k * Math.PI / 2 + .785) * r * .5, r * .42, low + w * 1.02 + r * .7 + Math.sin(k * Math.PI / 2 + .785) * r * .5, 0, TAU, 10); }
  if (lights > 2) { const r = half * .34, y = Math.min(low + w * .95 + r, head(0) - r * 1.25); bow(cx, r, y, 0, TAU, 20); for (let k = 0; k < 6; k++) s.bar([cx, y, z], [cx + Math.cos(k / 6 * TAU) * r, y + Math.sin(k / 6 * TAU) * r, z], t * .55, t, [0, 0, 1]); for (const q of [-1, 1]) bow(cx + q * half * .5, r * .5, low + w * .95 + r * .35, 0, TAU, 12); }
}
/** Stone wheel of a rose window before its glass: `n` spokes with round heads. */
export function rose(s: Shape, cx: number, cy: number, r: number, z: number, n = 12, t = .16) {
  if (s.lod) return; const bow = (x: number, y: number, q: number, m: number) => { for (let k = 0; k < m; k++) { const p = (i: number): V => [x + Math.cos(i / m * TAU) * q, y + Math.sin(i / m * TAU) * q, z]; s.bar(p(k), p(k + 1), t, t, [0, 0, 1]); } }; bow(cx, cy, r * .22, 16); bow(cx, cy, r * .97, 40);
  for (let k = 0; k < n; k++) { const a = k / n * TAU, c = Math.cos(a), e = Math.sin(a), g = (k + .5) / n * TAU, q = r * .97 * Math.sin(Math.PI / n) * .82; s.bar([cx + c * r * .22, cy + e * r * .22, z], [cx + c * r * .97, cy + e * r * .97, z], t * .8, t, [0, 0, 1]); bow(cx + Math.cos(g) * (r * .96 - q), cy + Math.sin(g) * (r * .96 - q), q, 12); }
}
/** Clock dial of radius r in the x-y plane at z: face, rim, twelve hour marks. The hands come from the landmark's `clocks`. face: LAMP paint for a dial lit from behind. */
export function dial(s: Shape, x: number, y: number, z: number, r: number, face: Paint = { c: 0xe9e2cc, s: LAMP, glow: .22, rough: .4 }, marks: Paint = { c: 0x1d1c1a, rough: .5 }, rim: Paint = marks) {
  const n = s.lod ? 14 : 40; s.at(x, y, z, () => { s.paint(face); s.lathe([[r, .02], [0, .021]], n); s.paint(rim); s.lathe([[r * 1.1, 0], [r * 1.1, r * .07], [r * 1.02, r * .1], [r * .98, .03]], n, { soft: 50 }); }, 0, 1, Math.PI / 2); if (s.lod) return;
  s.paint(marks); for (let k = 0; k < 60; k++) { const a = k / 60 * TAU, big = k % 5 === 0, l = big ? .2 : .05, w = big ? k % 15 ? .055 : .09 : .02, c = Math.cos(a), e = Math.sin(a), p = (u: number, v: number): V => [x + e * v * r + c * u * r, y + c * v * r - e * u * r, z + .028]; s.quad(p(-w / 2, .94 - l), p(w / 2, .94 - l), p(w / 2, .94), p(-w / 2, .94)); }
}
/** Glasgow chimney stack: a stone block w wide (x) and d deep with a coping and a row of clay cans. */
export function stack(s: Shape, x: number, y: number, z: number, w: number, d: number, h: number, cans: number, clay = 0xa8714a) {
  const stone = s.paintNow; s.box(x, y, z, w, h, d); s.box(x, y + h, z, w + .2, .2, d + .2, ''); if (s.lod > 1) return; for (let k = 0; k < cans; k++) { const u = x - w / 2 + (k + .5) * w / cans, r = rnd(k, Math.round(x * 7 + z)), t = .62 + r * .35; s.paint({ c: r > .8 ? 0xb9a27a : clay, rough: .85 }); s.at(u, y + h + .2, z, () => s.lathe(s.lod ? [[.15, 0], [.12, t], [0, t]] : [[.17, 0], [.15, .08], [.125, t - .12], [.17, t - .1], [.17, t], [.12, t], [.1, t - .3]], s.lod ? 5 : 10, { soft: 40 }), 0, 1, (r - .5) * .06, (rnd(k, 3) - .5) * .05); } s.paint(stone);
}
/** Lamp post of cast iron h high with one or three globes; foot at y. */
export function lampPost(s: Shape, x: number, y: number, z: number, h: number, iron: Paint, globes = 1) {
  s.at(x, y, z, () => { s.paint(iron); if (s.lod) s.rod([0, 0, 0], [0, h - .4, 0], .1, 5); else { s.lathe([[.3, 0], [.3, .12], [.2, .2], [.16, .5], [.22, .6], [.11, .75], [.09, h - .7], [.15, h - .62], [.06, h - .5], [.05, h - .22]], 12, { soft: 50 }); if (globes > 1) s.bar([-.36, h - .52, 0], [.36, h - .52, 0], .06); } s.paint({ c: 0xffe8c4, s: LAMP, glow: .5, rough: .3 }); for (const [a, b] of globes > 1 ? [[-.36, h - .28], [.36, h - .28], [0, h]] : [[0, h]]) s.at(a, b, 0, () => s.lathe([[0, -.21], [.13, -.17], [.2, -.06], [.2, .06], [.13, .17], [0, .21]], s.lod ? 6 : 12, { soft: 80 })); }); if (!s.lod) s.solid(x, z, .3);
}
