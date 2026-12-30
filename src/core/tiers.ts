import { settings, STORE } from './settings';
 
export type Quality = 'low' | 'mid' | 'high';
 
export const picked = { q: '' };
export interface Tier {
    sharp: number;   least: number;
    pixels: number;
    radius: { near: number; mid: number };
    houses: number;   trees: { near: number; nearBand: number; light: number; lightBand: number; shadow: number };
    under: boolean;   cars: number[]; carShade: number; traffic: number;
    people: number; near: number; middling: number;   things: number;   shops: number;
    shade: { size: number; half: number[]; ahead: number[]; each: number[]; taps: number };
    fog: number;   ao: boolean; bloom: boolean;   parked: number;   far: number;   hills: [number, 1 | 2];   marks: number;   twice: boolean;   peopleShade: number; piers: number;   plain: boolean;   speck: number;   masts: number;
}
export const TIERS: Record<Quality, Tier> = {
  high: { sharp: 1, least: .7, pixels: 1, radius: { near: 330, mid: 1150 }, houses: 150, trees: { near: 27, nearBand: 5, light: 88, lightBand: 12, shadow: 48 }, under: true, cars: [19, 62, 190, 900], carShade: 105, traffic: 64, people: 120, near: 13, middling: 46, things: 1, shops: 120,
    shade: { size: 2048, half: [11, 42, 145, 430], ahead: [.62, .6, .5, .1], each: [1, 2, 6, 24], taps: 9 }, fog: 7, ao: true, bloom: true, parked: 240  , far: 1, hills: [5, 1], marks: 1, twice: true, peopleShade: 60, piers: 1e9, plain: false, speck: 0, masts: 1e9 },
  mid: { sharp: .77, least: .58, pixels: .75e6, radius: { near: 260, mid: 900 }, houses: 85, trees: { near: 15, nearBand: 4, light: 40, lightBand: 8, shadow: 26 }, under: true, cars: [15, 48, 170, 600], carShade: 70, traffic: 50, people: 90, near: 8, middling: 28, things: .8, shops: 50,
    shade: { size: 1536, half: [15, 75, 330], ahead: [.62, .55, .1], each: [1, 3, 14], taps: 4 }, fog: 6, ao: false, bloom: true, parked: 280, far: .6, hills: [5, 2], marks: .7, twice: true, peopleShade: 40, piers: 2600, plain: false, speck: 0, masts: 1e9 },
  low: { sharp: .62, least: .45, pixels: .5e6, radius: { near: 60, mid: 600 }, houses: 42, trees: { near: 9, nearBand: 3, light: 21, lightBand: 5, shadow: 12 }, under: false, cars: [24, 70, 180, 480], carShade: 40, traffic: 36, people: 60, near: 5, middling: 20, things: .55, shops: 0,
    shade: { size: 1024, half: [20, 150], ahead: [.6, .3], each: [1, 10], taps: 4 }, fog: 4, ao: false, bloom: false, parked: 130, far: .3, hills: [4, 2], marks: .4, twice: false, peopleShade: 18, piers: 1300, plain: true, speck: 5, masts: 1000 }
};
 
const NOTE = `${STORE}-spare`, KEEP = 14 * 864e5; export const spare = { on: false };
export function weak() { try { localStorage.setItem(NOTE, String(Date.now())); } catch {   } }
export function sparing(params: URLSearchParams) {
  let at = 0; try { at = Number(localStorage.getItem(NOTE)) || 0; } catch {   } if (!params.has('spare') && !(Date.now() - at < KEEP)) return; const l = TIERS.low; spare.on = true;
  const tour = params.has('cityOnly') && params.has('mobile');
  Object.assign(l, { pixels: .36e6, sharp: .55, radius: { near: 50, mid: params.has('streetStart') ? 305 : 400 }, houses: 30, carShade: 25, traffic: 20, people: tour ? 44 : 28, near: tour ? 5 : 3, middling: tour ? 20 : 13, things: .4, shade: { ...l.shade, size: 768 }, fog: 3, parked: 80, far: .2, marks: .3, peopleShade: 10, piers: 900, speck: 7, masts: 600 } satisfies Partial<Tier>);
}
  export const BARE = {} as Record<Quality, Tier>;
export function suit() { const all = Object.keys(TIERS) as Quality[], s = settings; for (const q of all) BARE[q] ??= { ...TIERS[q] }; for (const q of all) { const b = BARE[q]; Object.assign(TIERS[q], { people: Math.round(b.people * s.people), traffic: Math.round(b.traffic * s.traffic), shade: s.shadows ? BARE[s.shadows].shade : b.shade }); } }
export const tier = (c: { quality: Quality }) => TIERS[c.quality];
