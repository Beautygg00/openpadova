import { coneShape, sizeOf, skinAt, type ConeKind } from './cone-shape';
interface Pen { lod: number; paint(p: any): void; vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number; face(a: number, b: number, c: number): void; at(x: number, y: number, z: number, f: () => void, yaw?: number, scale?: any, tip?: number, roll?: number): void }
const mix = (a: number, b: number, q: number) => { const k = Math.max(0, Math.min(1, q)), c = (n: number) => Math.round((a >> n & 255) + ((b >> n & 255) - (a >> n & 255)) * k); return c(16) << 16 | c(8) << 8 | c(0); }, hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
export function trafficCone(s: Pen, seed: number, o: { dirt?: number; fade?: number; under?: number[]; tall?: number } = {}) {
  let up = 0; (o.under ?? []).forEach((d, k) => { const q = seed + 13 * (k + 1); s.at((hash(q) - .5) * .02, up, (hash(q + .3) - .5) * .02, () => one(s, q, .25 + hash(q + .5) * .55, hash(q + .7) * .8, o.tall ?? .75, d + .06), hash(q + .9) * 1.5, 1, (hash(q + 1.1) - .5) * .1, (hash(q + 1.3) - .5) * .1); up += d; });
  s.at(0, up, 0, () => one(s, seed, o.dirt ?? .4, o.fade ?? .3, o.tall ?? .75));
}
function one(s: Pen, seed: number, dirt: number, fade: number, tall: number, cut = 9) {
  const kind: ConeKind = dirt > .7 ? 'filthy' : dirt < .2 && fade < .2 ? 'new' : 'faded', S = sizeOf(tall), ORANGE = mix(0xd63a14, 0xd9703f, fade), GRIME = 0x4f463a, noise = (a: number, h: number) => .5 + .25 * Math.sin(a * 3 + h * 31 + seed) + .15 * Math.sin(a * 7 - h * 53 + seed * 2) + .1 * Math.sin(a * 17 + h * 97 + seed * 5);
  for (const p of coneShape({ kind, seed: Math.abs(seed) % 97, lod: Math.min(1, s.lod)  , tall })) {
    const at = new Map<number, number>(), corner = (i: number) => { let v = at.get(i); if (v !== undefined) return v; const [x, y, z] = [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]], a = Math.atan2(x, z), r = Math.hypot(x, z), m = noise(a, y), ao = p.ao[i], N = p.nor!;
      const inside = p.name === 'body' && r < skinAt(S, y) - .002 && N[i * 3 + 1] <= .02 && N[i * 3] * x + N[i * 3 + 2] * z < 0, low = Math.max(0, .17 - y) * 3;
      if (p.name === 'foot') s.paint({ c: mix(mix(0x1d1d1f, 0x33322f, m), 0x6a6354, dirt * (m * .7 + (y > S.thick * .9 ? .15 : 0))), rough: .85, ao }); else if (p.name === 'sleeve') { const cell = hash(Math.round(a * r / .019) * 7 + Math.round(y / .0165) * 31); s.paint({ c: mix(mix(0xe9eaec, 0xc4c9cd, cell * .5), 0x6d675e, dirt * (m * .8 + low * .3) - .06), rough: .22 + dirt * .35, metal: .12, glow: .2, ao }); }
      else s.paint({ c: mix(inside ? 0xb02c0c : ORANGE, GRIME, dirt * (.2 + m * .45 + low) - .08), rough: .45 + dirt * .3, glow: inside ? 0 : .16, ao }); v = s.vert(x, y, z, N[i * 3], N[i * 3 + 1], N[i * 3 + 2], a / 6.2832, y); at.set(i, v); return v; };
    for (let k = 0; k < p.idx.length; k += 3) { const [a, b, c] = [p.idx[k], p.idx[k + 1], p.idx[k + 2]]; if (cut < 9 && (p.name === 'sleeve' ? p.pos[a * 3 + 1] > cut : Math.max(p.pos[a * 3 + 1], p.pos[b * 3 + 1], p.pos[c * 3 + 1]) > cut)) continue; s.face(corner(a), corner(b), corner(c)); }
  }
}
