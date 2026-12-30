import type { Form } from './bird';
import { coat, P, type Coat } from './coats';
export const PIGEON: Form = {
  body: [
    { z: -.098, y: .090, w: .016, t: .011, b: .009 }, { z: -.078, y: .091, w: .029, t: .021, b: .019 }, { z: -.048, y: .092, w: .044, t: .033, b: .035 },
    { z: -.010, y: .094, w: .053, t: .042, b: .048 }, { z: .028, y: .100, w: .053, t: .044, b: .053 }, { z: .058, y: .110, w: .044, t: .040, b: .049 },
    { z: .078, y: .122, w: .031, t: .030, b: .034 }, { z: .091, y: .133, w: .017, t: .017, b: .018 }],
  neck: { from: [0, .117, .056], to: [0, .184, .097], r0: .033, r1: .0172, bend: .12 },
  head: [
    { z: -.022, y: -.007, w: .009, t: .009, b: .009 }, { z: -.013, y: -.002, w: .0164, t: .0150, b: .0165 }, { z: .000, y: .001, w: .0173, t: .0168, b: .0160 },
    { z: .013, y: .001, w: .0140, t: .0152, b: .0130 }, { z: .023, y: -.002, w: .0085, t: .0096, b: .0090 }, { z: .030, y: -.004, w: .0052, t: .0054, b: .0056 }],
  bill: { at: [0, -.004, .027], len: .024, w: .0058, h: .0058, droop: .004, hook: .0015 },
  eye: { x: .0155, y: .0032, z: .0080, r: .0046 },
  fold: { z0: .060, z1: -.150, top: .32, low: 2.05, tipY: .094 },
  wing: { root: [.030, .123, .014], span: .325, chord: .108, point: .55, fingers: 5, sweep: .16 },
  tail: { z0: -.080, y0: .092, z1: -.178, y1: .078, w0: .018, w1: .040, point: .10 },
  leg: { hip: [.023, .062, .004], r: .0045, toe: .030, thigh: .016 },
};
const coats = (body: string, belly: string, head: string, neck: string, wing: string, bar: string, flight: string, tail: string, over: Coat = {}, pattern: number = P.bars): Coat => ({
  body: [P.fade, body, belly, .62], head: [P.feathers, head, head, .55], neck: [P.shimmer, neck, '#1d8a55', .4], wing: [pattern, wing, bar, .6],
  flight: [P.feathers, flight, bar, .55], tip: [P.plain, '#2d2f36', '#2d2f36', .5], tail: [P.band, tail, '#1b1d22', .55], under: [P.feathers, '#a9adb6', '#7c808a', .65],
  bill: [P.plain, '#2b2a2d', '#2b2a2d', .4], cere: [P.plain, '#d9d5cc', '#d9d5cc', .7], eye: [P.gloss, '#d1601a', '#d1601a', .06], pupil: [P.gloss, '#070505', '#070505', .04],
  leg: [P.plain, '#b4535c', '#b4535c', .55], claw: [P.plain, '#2a2225', '#2a2225', .5], ...over,
});
export const pigeonCoats = (): [number, number][] => [
  [coat(coats('#848c99', '#6f7482', '#454d5c', '#3f4654', '#99a1ad', '#1f2127', '#585d68', '#5d6472')), 34],
  [coat(coats('#6c7381', '#646a78', '#3b424f', '#373d4a', '#8b929f', '#24262d', '#4a4e59', '#535a67', {}, P.chequer)), 26],
  [coat(coats('#484c56', '#494c55', '#2b2f39', '#30343f', '#454953', '#1b1c22', '#2e3038', '#3a3e49', {}, P.chequer)), 16],
  [coat(coats('#a5958f', '#9d8a84', '#7a5450', '#754e4c', '#bdaea6', '#8a4634', '#b9aca6', '#a89c98', { tail: [P.plain, '#b3a7a3', '#b3a7a3', .55], tip: [P.plain, '#c5bbb5'] })), 8],
  [coat(coats('#7f8794', '#dcdad4', '#d9d7d0', '#464d5b', '#99a1ad', '#1f2127', '#e2e0da', '#5d6472', { body: [P.pied, '#7c8492', '#e3e1dc', .62], wing: [P.pied, '#8d95a2', '#e8e6e0', .6] })), 8],
  [coat(coats('#dedbd4', '#d5d1ca', '#d8d5ce', '#b9b7b6', '#dcd9d2', '#6c6a6b', '#cfccc6', '#d2cfc9', { body: [P.pied, '#dfdcd5', '#6d7380', .62], neck: [P.shimmer, '#aaa9ac', '#4f8a70', .45], tail: [P.plain, '#d9d6cf', '#d9d6cf', .55], tip: [P.plain, '#77757a'] })), 4],
  [coat(coats('#6a5a55', '#77675f', '#3d3236', '#453840', '#7d6c64', '#33272a', '#4e4244', '#56484a', {}, P.chequer)), 4],
];
