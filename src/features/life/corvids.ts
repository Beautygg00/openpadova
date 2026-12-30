import type { Form } from './bird';
import { coat, P } from './coats';
import { PIGEON } from './pigeon';
const sized = (f: Form, k: number): Form => {
  const v = (a: [number, number, number]): [number, number, number] => [a[0] * k, a[1] * k, a[2] * k];
  const ring = (r: Form['body'][0]) => ({ z: r.z * k, y: r.y * k, w: r.w * k, t: r.t * k, b: r.b * k });
  return {
    body: f.body.map(ring), head: f.head.map(ring), neck: { ...f.neck, from: v(f.neck.from), to: v(f.neck.to), r0: f.neck.r0 * k, r1: f.neck.r1 * k },
    bill: { at: v(f.bill.at), len: f.bill.len * k, w: f.bill.w * k, h: f.bill.h * k, droop: f.bill.droop * k, hook: (f.bill.hook ?? 0) * k, flat: f.bill.flat },
    eye: { x: f.eye.x * k, y: f.eye.y * k, z: f.eye.z * k, r: f.eye.r * k }, fold: { z0: f.fold.z0 * k, z1: f.fold.z1 * k, top: f.fold.top, low: f.fold.low, tipY: f.fold.tipY * k },
    wing: { ...f.wing, root: v(f.wing.root), span: f.wing.span * k, chord: f.wing.chord * k }, tail: { z0: f.tail.z0 * k, y0: f.tail.y0 * k, z1: f.tail.z1 * k, y1: f.tail.y1 * k, w0: f.tail.w0 * k, w1: f.tail.w1 * k, point: f.tail.point },
    leg: { hip: v(f.leg.hip), r: f.leg.r * k, toe: f.leg.toe * k, thigh: f.leg.thigh * k, web: f.leg.web },
  };
};
export const CROW: Form = (() => {
  const f = sized(PIGEON, 1.38);
  return { ...f, bill: { at: [0, -.003, .034], len: .056, w: .0095, h: .0125, droop: .009, hook: .003 }, neck: { ...f.neck, r0: .042, r1: .026 },
    head: f.head.map(r => ({ ...r, w: r.w * 1.06, t: r.t * 1.05, b: r.b * 1.1 })), eye: { x: .0232, y: .006, z: .013, r: .0052 },
    wing: { ...f.wing, span: .47, chord: .155, point: .2, fingers: 6, sweep: .08 }, tail: { z0: -.11, y0: .127, z1: -.285, y1: .108, w0: .028, w1: .056, point: .28 },
    fold: { ...f.fold, z1: -.255 }, leg: { hip: [.030, .098, .000], r: .0062, toe: .045, thigh: .022 } };
})();
export const MAGPIE: Form = (() => {
  const f = sized(PIGEON, .98);
  return { ...f, bill: { at: [0, -.003, .026], len: .034, w: .007, h: .0085, droop: .004, hook: .002 }, eye: { ...f.eye, r: .0042 },
    wing: { ...f.wing, span: .28, chord: .11, point: .05, fingers: 6, sweep: .05 }, fold: { ...f.fold, z1: -.115 },
    tail: { z0: -.08, y0: .097, z1: -.335, y1: .135, w0: .015, w1: .030, point: .55 }, leg: { hip: [.022, .072, -.004], r: .0042, toe: .032, thigh: .014 } };
})();
export const STARLING: Form = (() => {
  const f = sized(PIGEON, .62);
  return { ...f, bill: { at: [0, -.002, .017], len: .027, w: .0038, h: .0042, droop: .001, hook: 0 }, neck: { ...f.neck, to: [0, .108, .062], r0: .020 },
    eye: { x: .0100, y: .0025, z: .006, r: .0027 }, wing: { ...f.wing, span: .19, chord: .066, point: .9, fingers: 4, sweep: .3 }, fold: { ...f.fold, z1: -.086 },
    tail: { z0: -.048, y0: .058, z1: -.095, y1: .051, w0: .012, w1: .022, point: -.1 }, leg: { hip: [.0135, .040, .002], r: .0024, toe: .020, thigh: .008 } };
})();
const eyes = (iris: string) => ({ eye: [P.gloss, iris, iris, .06] as [number, string, string, number], pupil: [P.gloss, '#040404', '#040404', .04] as [number, string, string, number] });
export const crowCoats = (): [number, number][] => [[coat({
  body: [P.feathers, '#0b0c10', '#15171d', .42], head: [P.plain, '#0a0b0e', '#0a0b0e', .4], neck: [P.feathers, '#0b0c10', '#171a21', .4], wing: [P.feathers, '#0b0d14', '#191d2a', .34],
  flight: [P.plain, '#0c0d13', '#0c0d13', .34], tip: [P.plain, '#08090b', '#08090b', .4], tail: [P.plain, '#0b0c10', '#0b0c10', .36], under: [P.feathers, '#15161a', '#202127', .5],
  bill: [P.plain, '#101012', '#101012', .3], cere: [P.plain, '#141416', '#141416', .5], leg: [P.plain, '#161517', '#161517', .5], claw: [P.plain, '#0b0b0c', '#0b0b0c', .4], ...eyes('#1d120c'),
}), 1]];
export const magpieCoats = (): [number, number][] => [[coat({
  body: [P.belly, '#0a0a0d', '#e4e2dc', .5], head: [P.plain, '#08090b', '#08090b', .42], neck: [P.plain, '#09090c', '#09090c', .42], wing: [P.pie, '#0c1c3a', '#e6e4de', .34],
  flight: [P.plain, '#0d2448', '#0d2448', .3], tip: [P.plain, '#d9d8d2', '#d9d8d2', .5], tail: [P.shimmer, '#0a1210', '#0f6a48', .34], under: [P.plain, '#141418', '#141418', .55],
  bill: [P.plain, '#0d0d0f', '#0d0d0f', .3], cere: [P.plain, '#101012', '#101012', .5], leg: [P.plain, '#161416', '#161416', .5], claw: [P.plain, '#0b0b0c', '#0b0b0c', .4], ...eyes('#1a110d'),
}), 1]];
export const starlingCoats = (): [number, number][] => ['#d8c9a6', '#c2b9a2'].map(spot => [coat({
  body: [P.speckle, '#14151a', spot, .38], head: [P.speckle, '#1a1820', spot, .4], neck: [P.speckle, '#171324', '#6f8f78', .34], wing: [P.feathers, '#1c1915', '#6b553a', .42],
  flight: [P.feathers, '#2b251e', '#6b573e', .42], tip: [P.plain, '#25201a', '#25201a', .45], tail: [P.plain, '#1e1b17', '#1e1b17', .42], under: [P.speckle, '#24211e', spot, .55],
  bill: [P.plain, '#3b332a', '#3b332a', .3], cere: [P.plain, '#3b332a', '#3b332a', .5], leg: [P.plain, '#8c4f3c', '#8c4f3c', .5], claw: [P.plain, '#241a16', '#241a16', .4], ...eyes('#241710'),
}), 1]);
