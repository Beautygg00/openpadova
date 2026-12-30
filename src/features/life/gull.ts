import type { Form } from './bird';
import { coat, P, type Coat } from './coats';
export const GULL: Form = {
  body: [
    { z: -.175, y: .200, w: .022, t: .016, b: .012 }, { z: -.135, y: .198, w: .046, t: .036, b: .030 }, { z: -.080, y: .192, w: .072, t: .056, b: .055 },
    { z: -.015, y: .190, w: .086, t: .068, b: .078 }, { z: .050, y: .196, w: .084, t: .068, b: .084 }, { z: .100, y: .212, w: .068, t: .060, b: .074 },
    { z: .135, y: .234, w: .048, t: .045, b: .050 }, { z: .158, y: .255, w: .026, t: .026, b: .028 }],
  neck: { from: [0, .228, .098], to: [0, .355, .165], r0: .056, r1: .031, bend: .10 },
  head: [
    { z: -.038, y: -.012, w: .015, t: .016, b: .016 }, { z: -.022, y: -.003, w: .028, t: .027, b: .029 }, { z: .000, y: .001, w: .030, t: .029, b: .028 },
    { z: .022, y: .000, w: .025, t: .026, b: .024 }, { z: .040, y: -.004, w: .015, t: .017, b: .016 }, { z: .050, y: -.008, w: .010, t: .011, b: .011 }],
  bill: { at: [0, -.008, .045], len: .058, w: .0095, h: .0125, droop: .004, hook: .010 },
  eye: { x: .027, y: .006, z: .014, r: .0062 },
  fold: { z0: .105, z1: -.335, top: .28, low: 1.95, tipY: .205 },
  wing: { root: [.052, .235, .030], span: .66, chord: .185, point: .75, fingers: 5, sweep: .20 },
  tail: { z0: -.150, y0: .198, z1: -.265, y1: .182, w0: .032, w1: .062, point: .05 },
  leg: { hip: [.040, .135, -.005], r: .0075, toe: .060, thigh: .022, web: true },
};
const adult = (mantle: string, leg: string): Coat => ({
  body: [P.saddle, mantle, '#e8e6e0', .6], head: [P.speckle, '#e9e7e1', '#a39f96', .6], neck: [P.speckle, '#e9e7e1', '#b3afa6', .6], wing: [P.mantle, mantle, '#17181b', .6],
  flight: [P.edge, mantle, '#e8e6e0', .55], tip: [P.mirror, '#17181b', '#e8e6e0', .55], tail: [P.plain, '#eceae5', '#eceae5', .55], under: [P.plain, '#dddcd7', '#dddcd7', .65],
  bill: [P.billspot, '#dcae2c', '#c2321c', .35], cere: [P.plain, '#cf9f2a', '#cf9f2a', .4], eye: [P.gloss, '#d9c455', '#d9c455', .06], pupil: [P.gloss, '#060605', '#060605', .04],
  leg: [P.plain, leg, leg, .5], claw: [P.plain, '#3a2f2c', '#3a2f2c', .5],
});
const young: Coat = {
  body: [P.speckle, '#b0a595', '#5c5046', .65], head: [P.speckle, '#b6ac9e', '#6d6256', .65], neck: [P.speckle, '#b0a595', '#66594e', .65], wing: [P.chequer, '#9a8e7e', '#47392f', .65],
  flight: [P.feathers, '#5a4d42', '#7d6f60', .6], tip: [P.plain, '#35291f', '#35291f', .55], tail: [P.band, '#b9aea0', '#453830', .6], under: [P.speckle, '#a89d8e', '#6d6053', .65],
  bill: [P.plain, '#35302d', '#35302d', .4], cere: [P.plain, '#35302d', '#35302d', .4], eye: [P.gloss, '#3a2416', '#3a2416', .06], pupil: [P.gloss, '#060404', '#060404', .04],
  leg: [P.plain, '#a58a82', '#a58a82', .55], claw: [P.plain, '#3a2f2c', '#3a2f2c', .5],
};
export const gullCoats = (): [number, number][] => [
  [coat(adult('#9aa0a8', '#d09a94')), 58],
  [coat(adult('#4b5058', '#d8b13a')), 24],
  [coat(young), 18],
];
