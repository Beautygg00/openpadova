import sizes from './sizes.json'; import cab from './cabs/cab.json';
export interface Kind { id: string; len: number; wide: number; high: number; front: number; rear: number; track: number; r: number;   kerb: number; road: number;   coat: 'mixed' | 'work' | 'cab' | 'own';
    doors: number[];   floor: number }
const SHARE: Record<string, [number, number, Kind['coat']]> = { swift: [15, 12, 'mixed'], aygo: [10, 7, 'mixed'], mazda: [16, 14, 'mixed'], tucson: [15, 13, 'mixed'], suv: [11, 10, 'mixed'], evoque: [6, 6, 'mixed'], octavia: [9, 13, 'mixed'], saloon: [5, 6, 'mixed'], esaloon: [4, 5, 'mixed'], nv: [6, 6, 'work'], mid: [7, 8, 'work'], ducato: [6, 9, 'work'],
  taxi: [0, 0, 'cab'], tx4: [0, 0, 'cab'], lorry: [0, .8, 'own'], police: [0, 0, 'own'], ambulance: [0, 0, 'own'], bus: [0, 0, 'own'], single: [0, 0, 'own'] };
const DOORS: Record<string, [number[], number]> = { bus: [[4.23], .38], single: [[4.23], .38] };
export const KINDS: Kind[] = sizes.map(s => [s, SHARE[s.id] ?? [0, 0, 'own']] as const).map(([s, share]) => ({ ...s, kerb: share[0], road: share[1], coat: share[2], doors: DOORS[s.id]?.[0] ?? [], floor: DOORS[s.id]?.[1] ?? 0 }));
const which = (id: string) => KINDS.findIndex(k => k.id === id);
  export const BUS = which('bus'), SINGLE = which('single'), TAXI = which('taxi'), TX4 = which('tx4'), LORRY = which('lorry');
  export const COACH: number = -1, ROBO: number = -1, CYBER: number = -1, ZOOX: number = -1;
  export const alone = (_kind: number) => false;
  export const HAIL = 128, EMPTY = 256;
export const CAB = cab;
export const cabin = (_kind: number): { seat: number[]; door: number[]; berth: any; solid: number[][]; rim: number[][] } => cab;
const ease = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
export function doorAt<P extends { x: number; y: number; z: number }>(_kind: number, p: P, open: number): P { const [hx, hz] = cab.hinge, g = -ease(open) * cab.swing, c = Math.cos(g), s = Math.sin(g), x = p.x - hx, z = p.z - hz; p.x = hx + x * c + z * s; p.z = hz + z * c - x * s; return p; }
export const roboShare = (_x: number, _z: number) => 0, roboKerb = roboShare, robot = (_x: number, _z: number, _u: number) => ROBO;
export interface Coat { hex: number; flake: number; car: number; van: number; cab: number; mark: number }
const own = (hex: number, flake: number, car: number, van: number, cab = 0): Coat => ({ hex, flake, car, van, cab, mark: -1 }), firm = (hex: number, mark: number): Coat => ({ hex, flake: 0, car: 0, van: 0, cab: 0, mark }), plain = (hex: number, van: number, mark: number): Coat => ({ hex, flake: 0, car: 0, van, cab: 0, mark });
export const COATS: Coat[] = [  own(0xdadbd9, 0, 15, 20, 3), own(0xd3d4d1, .3, 3, 5), own(0x0b0c0e, .1, 11, 3, 70), own(0x17191c, .7, 9, 2, 8), own(0x54585d, .8, 13, 4, 2), own(0x34383d, .8, 13, 4, 1), own(0x6f767d, .8, 7, 3), own(0xa6abaf, 1, 5, 6, 2), own(0xc2c5c6, 1, 3, 3),
  own(0x1c3a66, .7, 6, 3, 1), own(0x2859a0, .6, 6, 2), own(0x121f33, .6, 4, 1, 4), own(0x8f1519, .5, 5, 2), own(0xb01c1a, .1, 4, 1, 1), own(0x43101a, .5, .8, 0, 1), own(0x23443a, .5, 1.2, 0), own(0xb9571c, .5, 1, 0), own(0x8e9484, .2, 1.2, .5), own(0x7fa3b4, .4, .9, 0),
  firm(0xc4121f, 0), firm(0xdddcd9, 1), firm(0xffcc00, 2), firm(0xd0dbe3, 3), firm(0xdddddb, 4), firm(0xdcdee0, 5), firm(0xdbdbd9, 6), firm(0xd4006f, 7), firm(0xf2c200, 8), firm(0xdbdbd9, 9),
  firm(0x1a4232, 10), firm(0xdadbd9, 11), firm(0x6a1a20, 12), firm(0xd8dad9, 13), firm(0x1b1d22, 14), plain(0xdadbd9, 16, 15), plain(0xdadbd9, 8, 16), plain(0xd8d9d6, 14, 17), plain(0xd6d6d2, 6, 18), firm(0xdadbd9, 19)];
  export const FINGERED = 37;
const FIRMS: Record<string, [number, number][]> = { nv: [[20, .10], [25, .10], [28, .06], [30, .08], [33, .07], [38, .10], [31, .06]], mid: [[19, .14], [23, .06], [24, .05], [29, .10], [30, .08], [33, .09], [32, .07]], ducato: [[19, .06], [21, .07], [22, .06], [20, .05], [29, .09], [31, .08], [32, .09]], taxi: [[26, .05]], lorry: [[27, 1]] };
  export const COLOURS: (readonly [number, number])[] = COATS.map(c => [c.hex, c.flake] as const);
const run = (w: number[]) => { let s = 0; const t = w.reduce((a, b) => a + b, 0); return Float32Array.from(w, v => (s += v) / t); }, choose = (r: Float32Array, u: number) => { let k = 0; while (k < r.length - 1 && u > r[k]) k++; return k; };
const KERB = run(KINDS.map(k => k.kerb)), ROADS = run(KINDS.map(k => k.road)), LIST = { mixed: run(COATS.map(c => c.car)), work: run(COATS.map(c => c.van)), cab: run(COATS.map(c => c.cab)) };
export const atKerb = (u: number) => choose(KERB, u), onRoad = (u: number) => choose(ROADS, u);
export const colour = (kind: number, u: number) => { const k = KINDS[kind]; for (const [c, w] of FIRMS[k.id] ?? []) { if (u < w) return c; u -= w; } if (k.coat === 'own') return 0; const rest = 1 - (FIRMS[k.id] ?? []).reduce((s, f) => s + f[1], 0); return choose(LIST[k.coat], u / rest); };
