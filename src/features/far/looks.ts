import { rnd } from '../../core/shapes';
type RGB = number[]; const hex = (h: number): RGB => [h >> 16 & 255, h >> 8 & 255, h & 255], pick = <X>(l: X[], q: number) => l[Math.min(l.length - 1, q * l.length | 0)], blend = (a: RGB, b: RGB, k: number) => a.map((v, i) => v + (b[i] - v) * k);
const BLOND = [0xb3a283, 0xa89679, 0x9a8b72, 0x8b7f6b, 0xb8aa8e, 0x7c7264].map(hex), RED = [0x8f5742, 0x84503f, 0x965f49, 0x774a3c, 0x8a5a4a, 0x6b463b].map(hex);
const WALL: Record<number, RGB[]> = { 1: BLOND, 2: RED, 3: [0x86847d, 0x77766f, 0x6b6a65].map(hex), 4: [0x83503f, 0x7a4a3c, 0x8c5b47, 0x6f463a].map(hex), 5: [0xa39d90, 0x968f82, 0xaca798, 0x8c877c, 0xb1a996].map(hex), 6: [0xbdb8ab, 0xc7c2b6, 0xaea793, 0xb7ab95].map(hex), 7: [0x6f7d84, 0x5f6c73, 0x828c90].map(hex), 8: [0x94918a, 0x85837d, 0xa19d94].map(hex), 9: [0xa38c68, 0x967f5f, 0xac9672].map(hex) };
const USUAL = [1, 1, 5, 9, 1, 7, 4, 8, 1, 8, 8, 6];
const CLAD = [0xc3c2bb, 0xb4b0a6, 0xa9a08c, 0x8f9aa0, 0xb9a98e, 0x9c8c86].map(hex);
const SLATE = [0x4b4e53, 0x45484d, 0x53555a, 0x4d4d50, 0x5a5b5d].map(hex), TILE = [0x5c4a42, 0x54484a, 0x4e4b4a, 0x6a5145, 0x565250].map(hex), FELT = [0x55565a, 0x66676a, 0x77777a, 0x4a4b4e, 0x868583].map(hex), SHEET = [0x8b9096, 0x9a9da0, 0x767c82, 0x7f8a86, 0xa5a6a5].map(hex);
const WIN = [[2.6, 3.4], [2.8, 3.6], [3.6, 2.8], [2.8, 2.8], [2.5, 3.9], [1.6, 3.8], [3.4, 3.8], [6, 5], [3.4, 5], [9, 4], [4, 4], [3, 2.7]];
export interface Tone { wall?: RGB; roof?: RGB; glass: number }
export function looks(kind: number, mat: number, form: number, id: number, tone: Tone | null, wall: Uint8Array, roof: Uint8Array, win: Uint8Array, o: number) {
  const R = (k: number) => rnd(id, k), b = (v: number) => v < 0 ? 0 : v > 255 ? 255 : v, stuff = mat || USUAL[kind] || 5, old = stuff < 4;
  let c = tone?.wall ?? (kind === 11 ? pick(CLAD, R(1)) : pick(WALL[stuff], R(1))); if (!tone?.wall) { c = c.map(v => v * (.9 + R(2) * .18)); if (old) c = blend(c, [58, 54, 50], R(3) ** 2 * .4);   }
  const r = tone?.roof ?? (kind === 7 || kind === 9 ? pick(SHEET, R(12)) : form === 0 ? pick(FELT, R(12)) : old || kind < 2 || kind === 8 || kind === 4 ? pick(SLATE, R(12)) : pick(TILE, R(12))), t = tone?.roof ? 1 : .88 + R(13) * .22, share = tone ? tone.glass : [.2, .17, .12, .17, .24, .5, .2, .05, .12, .02, 0, .22][kind] ?? .1;
  const home = kind < 4 || kind === 11, glassy = home ? 0 : .03 + .97 * Math.min(1, Math.max(0, (share - .32) / .3)), a = Math.min(.92, share * 1.35), wide = Math.min(.96, Math.sqrt(a) * (old ? .82 : 1.1));
  for (let k = 0; k < 3; k++) { wall[o + k] = b(c[k]); roof[o + k] = b(r[k] * t); } wall[o + 3] = glassy * 255; roof[o + 3] = R(46) * 255; const v = WIN[kind] ?? WIN[1]; win[o] = v[0] * (.9 + R(47) * .2) / 12 * 255; win[o + 1] = v[1] / 8 * 255; win[o + 2] = wide * 255; win[o + 3] = Math.min(.97, a / Math.max(wide, .01)) * 255;
}
