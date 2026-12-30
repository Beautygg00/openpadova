import { Shape, type Ring, type V3 } from './shape';
import { Z } from './coats';
const BODY = 0, N1 = 1, N2 = 2, N3 = 3, HEAD = 4, TAIL = 5, LEGL = 6, FOOTL = 7, LEGR = 8, FOOTR = 9, FOLDL = 10, FOLDR = 11, WINGL = 12, HANDL = 13, WINGR = 14, HANDR = 15, JAW = 16;
export interface Form {
    body: Ring[];
    neck: { from: V3; to: V3; r0: number; r1: number;   bend?: number };
    head: Ring[];
    bill: { at: V3; len: number; w: number; h: number; droop: number; hook?: number; flat?: number };
  eye: { x: number; y: number; z: number; r: number };
    fold: { z0: number; z1: number; top: number; low: number; tipY: number };
    wing: { root: V3; span: number; chord: number; point: number; fingers: number; sweep?: number };
  tail: { z0: number; y0: number; z1: number; y1: number; w0: number; w1: number;   point: number };
  leg: { hip: V3; r: number; toe: number;   thigh: number; web?: boolean };
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
function ringAt(f: Form, z: number): Ring {
  const r = f.body; if (z <= r[0].z) return r[0]; const n = r.length - 1; if (z >= r[n].z) return r[n];
  let i = 0; while (r[i + 1].z < z) i++; const a = r[i], b = r[i + 1], t = (z - a.z) / (b.z - a.z);
  return { z, y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), t: lerp(a.t, b.t, t), b: lerp(a.b, b.b, t) };
}
export function birdShape(f: Form, lod: number): Shape {
  const s = new Shape(), near = lod === 0, far = lod === 2, ring = [22, 12, 7][lod];
  s.loft(f.body, [30, 13, 6][lod], ring, () => [BODY, BODY, 1], (t, down) => ({ zone: Z.body, u: t, v: down }));
  const { from, to, r0, r1 } = f.neck, bend = f.neck.bend ?? .2, len = Math.hypot(to[1] - from[1], to[2] - from[2]);
  const neckAt = (t: number) => ({ y: lerp(from[1], to[1], t), z: lerp(from[2], to[2], t) + Math.sin(t * Math.PI) * len * bend });
  const nr: Ring[] = [0, .25, .5, .75, 1].map(t => { const p = neckAt(t), r = lerp(r0, r1, Math.pow(t, .7)); return { z: p.z, y: p.y, w: r, t: r, b: r * 1.04 }; });
  const chain = [BODY, N1, N2, N3, HEAD];
  s.loft(nr, [14, 7, 3][lod], [18, 10, 6][lod], t => { const k = Math.min(3, Math.floor(t * 4)), q = t * 4 - k; return [chain[k + 1], chain[k], q]; }, (t, down) => ({ zone: Z.neck, u: t, v: down }), () => 1);
  const h = to;
  s.loft(f.head.map(r => ({ ...r, z: r.z + h[2], y: r.y + h[1] })), [14, 7, 4][lod], [18, 10, 6][lod], () => [HEAD, HEAD, 1], (t, down) => ({ zone: Z.head, u: t, v: down }), () => 1);
  const b = f.bill, bz = h[2] + b.at[2], by = h[1] + b.at[1], L = b.len, hook = b.hook ?? 0;
  for (const [jaw, sign, height] of [[HEAD, 1, 1], [JAW, -1, .7]] as const) {
    const rings: Ring[] = [0, .35, .7, .92, 1].map((t, i) => ({ z: bz + L * t * (jaw === JAW ? .92 : 1), y: by - b.droop * t * t - (sign > 0 ? hook * Math.max(0, t - .7) / .3 : 0), w: b.w * [1, .72, .46, b.flat ?? .22, b.flat ? b.flat * .7 : .03][i], t: sign > 0 ? b.h * height * [1, .7, .55, .35, .04][i] : b.h * .08, b: sign < 0 ? b.h * height * [1, .68, .45, .25, .03][i] : b.h * .08 }));
    if (!far || jaw === HEAD) s.loft(rings, near ? 8 : 3, near ? 10 : 5, () => [jaw, jaw, 1], t => ({ zone: Z.bill, u: t, v: sign > 0 ? 0 : 1 }), () => 1);
  }
  if (near) for (const x of [-1, 1]) s.ball([x * b.w * .42, by + b.h * .62, bz + L * .12], b.w * .55, b.h * .42, L * .2, 8, [HEAD, HEAD, 1], Z.cere);
  const e = f.eye;
  for (const x of [-1, 1]) {
    if (near) { s.ball([x * (e.x - e.r * .45), h[1] + e.y, h[2] + e.z], e.r, e.r, e.r, 10, [HEAD, HEAD, 1], Z.eye); s.ball([x * (e.x + e.r * .26), h[1] + e.y, h[2] + e.z + e.r * .05], e.r * .42, e.r * .56, e.r * .56, 8, [HEAD, HEAD, 1], Z.pupil); }
    else if (!far) s.ball([x * (e.x - e.r * .3), h[1] + e.y, h[2] + e.z], e.r * .8, e.r * .8, e.r * .8, 4, [HEAD, HEAD, 1], Z.pupil);
  }
  const g = f.leg;
  for (const [x, leg, foot] of [[1, LEGL, FOOTL], [-1, LEGR, FOOTR]] as const) {
    const hip: V3 = [x * g.hip[0], g.hip[1], g.hip[2]], ankle: V3 = [x * g.hip[0], g.r * 1.6, g.hip[2] + g.toe * .15];
    s.tube(hip, ankle, g.r * 1.5, g.r, far ? 3 : 7, [leg, leg, 1], Z.leg);
    if (!far) s.ball([hip[0], hip[1] - g.thigh * .4, hip[2]], g.thigh * .85, g.thigh * 1.3, g.thigh * 1.1, near ? 10 : 6, [leg, BODY, .2], Z.body);
    if (far) continue;
    const toes = [[0, 1], [.55 * x, .8], [-.55 * x, .75], [0, -.55]];
    for (const [a, l] of toes) {
      const end: V3 = [ankle[0] + Math.sin(a) * g.toe * l, g.r * .55, ankle[2] + Math.cos(a) * g.toe * l];
      s.tube(ankle, end, g.r * .85, g.r * .5, near ? 6 : 3, [foot, foot, 1], Z.leg, false);
      if (near) s.tube(end, [end[0] + Math.sin(a) * g.toe * .22 * Math.sign(l), 0, end[2] + Math.cos(a) * g.toe * .22 * Math.sign(l)], g.r * .45, .0002, 4, [foot, foot, 1], Z.claw, false);
    }
    if (g.web) s.sheet(2, 4, (u, v) => { const a = lerp(-.55, .55, v); return [ankle[0] + Math.sin(a) * g.toe * u * .9, g.r * .5, ankle[2] + Math.cos(a) * g.toe * u * .9]; }, () => .001, () => [foot, foot, 1], (u, v) => ({ zone: Z.leg, u, v }));
  }
  const w = f.fold;
  for (const [x, bone] of [[1, FOLDL], [-1, FOLDR]] as const) {
    s.grid([22, 9, 4][lod], [12, 6, 3][lod], (u, v) => {
      const z = lerp(w.z0, w.z1, u), r = ringAt(f, Math.max(z, f.body[0].z + .012)), open = Math.sin(Math.PI * clamp(u * .86 + .1)) ** .55, end = clamp((u - .55) / .45);
      const a0 = lerp(w.top, .12, end), a1 = lerp(w.top, w.low, open * (1 - end * .75)), a = lerp(a0, a1, v), up = Math.cos(a);
      const lift = .0048 + .0050 * Math.sin(Math.PI * v) * (1 - u * .5);
      let px = Math.sin(a) * (r.w + lift), py = r.y + up * ((up > 0 ? r.t : r.b) + lift);
      px = lerp(px, f.body[1].w * .25 * (1 - v), end ** 1.6); py = lerp(py, w.tipY - v * .008, end ** 1.4);
      return { p: [x * px, py, z - (v * .014) * (1 - u)] as V3, s: [bone, bone, 1] as V3, paint: { zone: Z.wing, u, v } };
    }, false, x > 0);
  }
  const W = f.wing, R = W.root, sweep = W.sweep ?? .12;
  for (const [x, inner, hand] of [[1, WINGL, HANDL], [-1, WINGR, HANDR]] as const) {
    const wrist = W.span * .44;
    for (const part of [0, 1]) {
      const bone = part ? hand : inner;
      s.sheet(part ? (near ? 14 : 6) : (near ? 8 : 3), [8, 4, 2][lod], (u, v) => {
        const d = part ? lerp(wrist, W.span, u) : lerp(0, wrist, u), k = d / W.span, tip = clamp((k - .44) / .56);
        const lead = R[2] + W.chord * (.45 + .14 * Math.sin(clamp(k / .5) * Math.PI / 2)) - sweep * W.span * tip ** 1.6;
        let chord = W.chord * (k < .44 ? 1 - k * .1 : .955 * (1 - tip ** (1.3 + W.point) * (.72 + W.point * .2)));
        let trail = lead - chord;
        if (near && v > .5) trail += (part ? (.5 - Math.abs((u * W.fingers) % 1 - .5)) * -W.chord * .3 * tip + W.chord * .1 * tip : -Math.abs(Math.sin(u * 7 * Math.PI)) * W.chord * .045);
        return [x * (R[0] + d), R[1] + Math.sin(Math.PI * v) * .006 * (1 - k) - (part ? tip * .006 : 0), lerp(lead, trail, v)];
      }, (u, v) => (part ? .004 * (1 - u) + .0012 : .006) * (1 - v * .7), (u): V3 => part ? [inner, hand, .5 * clamp(1 - u / .35)] : [hand, inner, .5 * clamp((u - .65) / .35)],
      (u, v, under) => ({ zone: under ? Z.under : part && u > (v > .4 ? .25 : .55) ? Z.tip : v > .46 || part ? Z.flight : Z.wing, u: part ? lerp(.44, 1, u) : u * .44, v }), x < 0);
    }
  }
  const T = f.tail;
  s.sheet(near ? 8 : 2, [10, 4, 2][lod], (u, v) => {
    const q = v * 2 - 1, width = lerp(T.w0, T.w1, u ** .8), shape = T.point >= 0 ? 1 - T.point * Math.abs(q) ** 1.4 : 1 - (-T.point) * (1 - Math.abs(q)) ** 1.4;
    const end = lerp(T.z0, T.z1, shape);
    return [q * width, lerp(T.y0, T.y1, u) + .004 * (1 - q * q) * (1 - u * .5), lerp(T.z0, end, u)];
  }, u => .009 * (1 - u) + .0018, () => [TAIL, TAIL, 1], (u, v, under) => ({ zone: under ? Z.under : Z.tail, u, v }), true);
  return s;
}
export interface Pose {
  x: number; y: number; z: number; yaw: number;   pitch: number; roll: number; scale: number;
    hx: number; hy: number; hz: number; headPitch: number; headYaw: number; headRoll: number;
    lz: number; ly: number; rz: number; ry: number;
    open: number;   flap: number; hand: number; fold: number;
  tail: number; spread: number; jaw: number;   fluff: number;   tuck: number;
}
export const rest = (): Pose => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, scale: 1, hx: 0, hy: 0, hz: 0, headPitch: 0, headYaw: 0, headRoll: 0, lz: 0, ly: 0, rz: 0, ry: 0, open: 0, flap: 0, hand: 0, fold: 0, tail: 0, spread: 1, jaw: 0, fluff: 1, tuck: 0 });
type M = Float64Array;
const mat = (): M => new Float64Array(12);
export function joint(out: M, to: ArrayLike<number>, from: ArrayLike<number>, pitch: number, yaw: number, roll: number, sx: number, sy = sx, sz = sx): M {
  const cy = Math.cos(yaw), Sy = Math.sin(yaw), cx = Math.cos(pitch), Sx = Math.sin(pitch), cz = Math.cos(roll), Sz = Math.sin(roll);
  const a = cy * cz + Sy * Sx * Sz, b = -cy * Sz + Sy * Sx * cz, c = Sy * cx, d = cx * Sz, e = cx * cz, f = -Sx, g = -Sy * cz + cy * Sx * Sz, h = Sy * Sz + cy * Sx * cz, i = cy * cx;
  out[0] = a * sx; out[1] = b * sy; out[2] = c * sz; out[4] = d * sx; out[5] = e * sy; out[6] = f * sz; out[8] = g * sx; out[9] = h * sy; out[10] = i * sz;
  for (let r = 0; r < 3; r++) out[r * 4 + 3] = to[r] - (out[r * 4] * from[0] + out[r * 4 + 1] * from[1] + out[r * 4 + 2] * from[2]);
  return out;
}
export function mul(out: M | Float32Array, o: number, a: M, b: M) {
  for (let r = 0; r < 3; r++) { const x = a[r * 4], y = a[r * 4 + 1], z = a[r * 4 + 2]; for (let c = 0; c < 4; c++) out[o + r * 4 + c] = x * b[c] + y * b[4 + c] + z * b[8 + c] + (c === 3 ? a[r * 4 + 3] : 0); }
}
export const point = (m: M, p: ArrayLike<number>, out: number[]) => { for (let r = 0; r < 3; r++) out[r] = m[r * 4] * p[0] + m[r * 4 + 1] * p[1] + m[r * 4 + 2] * p[2] + m[r * 4 + 3]; return out; };
const R = mat(), B = mat(), L = mat(), J = mat(), H = mat(), H2 = mat(), O = [0, 0, 0], Q = [0, 0, 0], P = [0, 0, 0], pivot = [0, 0, 0], FROM = [0, 0, 0];
export function poseBird(f: Form, p: Pose, out: Float32Array, at: number) {
  const s = p.scale, put = (bone: number, m: M) => mul(out, at + bone * 12, R, m);
  P[0] = p.x; P[1] = p.y; P[2] = p.z; O[0] = O[1] = O[2] = 0; joint(R, P, O, 0, p.yaw, 0, s);
  pivot[0] = 0; pivot[1] = f.leg.hip[1] + (f.body[3].y - f.leg.hip[1]) * .5; pivot[2] = f.leg.hip[2];
  joint(B, pivot, pivot, p.pitch, 0, p.roll, p.fluff, p.fluff, 1); put(BODY, B);
  const from = f.neck.from, to = f.neck.to;
  point(B, from, FROM);
  const hx = to[0] + p.hx, hy = to[1] + p.hy, hz = to[2] + p.hz;
  const bend = f.neck.bend ?? .2, len = Math.hypot(to[1] - from[1], to[2] - from[2]);
  const restY = to[1] - from[1], restZ = to[2] - from[2], rest0 = Math.atan2(restY, restZ);
  const now = Math.atan2(hy - FROM[1], hz - FROM[2]), dist = Math.hypot(hy - FROM[1], hz - FROM[2]);
  const bulge = len * bend * clamp(1 + (len - dist) / len * 2.2, 0, 2.2);
  for (let k = 1; k <= 3; k++) {
    const t = k / 4, rz = from[2] + restZ * t + Math.sin(t * Math.PI) * len * bend, ry = from[1] + restY * t;
    Q[0] = FROM[0] + (hx - FROM[0]) * t; Q[1] = FROM[1] + (hy - FROM[1]) * t - Math.sin(t * Math.PI) * bulge * Math.cos(now) * .5; Q[2] = FROM[2] + (hz - FROM[2]) * t + Math.sin(t * Math.PI) * bulge * Math.abs(Math.sin(now));
    O[0] = 0; O[1] = ry; O[2] = rz; joint(J, Q, O, -(now - rest0) - p.pitch * .0, p.headYaw * t * .4, 0, 1); put(k, J);
  }
  Q[0] = hx; Q[1] = hy; Q[2] = hz; joint(H, Q, to, p.headPitch, p.headYaw, p.headRoll, 1); put(HEAD, H);
  O[0] = 0; O[1] = to[1] + f.bill.at[1]; O[2] = to[2] + f.bill.at[2]; joint(L, O, O, p.jaw, 0, 0, 1); mul(H2, 0, H, L); put(JAW, H2);
  const T = f.tail; O[0] = 0; O[1] = T.y0; O[2] = T.z0 + .01; joint(L, O, O, -p.tail, 0, 0, p.spread, 1, 1); mul(H2, 0, B, L); put(TAIL, H2);
  for (const [x, leg, foot, fz, fy] of [[1, LEGL, FOOTL, p.lz, p.ly], [-1, LEGR, FOOTR, p.rz, p.ry]] as const) {
    const hip = [x * f.leg.hip[0], f.leg.hip[1], f.leg.hip[2]], ay = f.leg.r * 1.6, az = f.leg.hip[2] + f.leg.toe * .15;
    point(B, hip, Q);
    const tx = hip[0], ty = lerp(ay + fy, Q[1] - (hip[1] - ay) * .28, p.tuck), tz = lerp(az + fz, Q[2] - (hip[1] - ay) * .9, p.tuck);
    const dy = ty - Q[1], dz = tz - Q[2], l = Math.hypot(dy, dz), l0 = Math.hypot(ay - hip[1], az - hip[2]);
    const turn = Math.atan2(az - hip[2], -(ay - hip[1])) - Math.atan2(dz, -dy);
    joint(J, Q, hip, turn, 0, 0, 1, l / l0, 1); put(leg, J);
    O[0] = tx; O[1] = ay; O[2] = az; Q[0] = tx; Q[1] = ty; Q[2] = tz; joint(J, Q, O, p.tuck * 1.9, 0, 0, 1 - p.tuck * .35); put(foot, J);
  }
  const folded = p.open < .5 ? 1 : .0001, spread = p.open < .5 ? .0001 : 1, W = f.wing;
  for (const [x, fold, inner, hand] of [[1, FOLDL, WINGL, HANDL], [-1, FOLDR, WINGR, HANDR]] as const) {
    O[0] = x * .02; O[1] = f.body[3].y + .02; O[2] = f.fold.z0 - .02;
    joint(L, O, O, p.fold * .25, x * p.fold * .18, x * p.fold * .9, folded); mul(H2, 0, B, L); put(fold, H2);
    O[0] = x * W.root[0]; O[1] = W.root[1]; O[2] = W.root[2];
    joint(L, O, O, 0, x * p.hand * .25, x * p.flap, spread); mul(H2, 0, B, L); put(inner, H2);
    Q[0] = x * (W.root[0] + W.span * .44); Q[1] = W.root[1]; Q[2] = W.root[2];
    joint(J, Q, Q, p.flap * .15, x * p.hand, x * (p.flap * .75 - p.hand * .2), 1); mul(L, 0, H2, J); put(hand, L);
  }
}
