import { landmark, type P2 } from '../kit';
import { face } from './umbrella-face';
import { FACING, facing, here, LL, SEA_Y } from './umbrella-parts';
import { ends, lift, under } from './umbrella-shops';
export const EAST: P2 = here(55.858415, -4.257525), WEST: P2 = here(55.858538, -4.259095);
const gone = (lat: number, lon: number, note: string) => ({ ll: [lat, lon] as [number, number], r: 2, open: true, note });
export const umbrella = landmark({
  name: 'The Hielanman’s Umbrella', ll: LL, facing: FACING, y: SEA_Y, r: 54, h: 24, land: 62, near: 150, mid: 520, look: [EAST[0], EAST[1]],
  takes: [gone(55.858446, -4.257951, 'the bridge over Argyle Street, east part'), gone(55.858537, -4.258858, 'the bridge, middle'), gone(55.858534, -4.258932, 'the bridge, Hope Street end'), gone(55.858432, -4.258857, 'station beside the bridge, south'), gone(55.858708, -4.258815, 'station beside the bridge, north'), gone(55.858668, -4.258979, 'station at the corner of Hope Street'), gone(55.858792, -4.258716, 'low-level way in'), gone(55.859372, -4.258151, 'station north of Argyle Street'), { ...gone(55.858036, -4.258402, 'station south of Argyle Street'), r: 4 }],
  build(s) {
    s.at(EAST[0] + .1, 0, EAST[1] + .35, () => face(s, { P: [-12.95, -9.65, -5.79, -1.93, 1.93, 5.79, 9.65, 12.55], l: -13.3, r: 12.9, name: 0, open: ends(s, EAST, 112.3), shift: 2 }), facing(112.3));
    s.at(WEST[0], lift(-50), WEST[1] - .35, () => face(s, { P: [-15.3, -14.4, -11.4, -8.35, -5.3, -2.25, .8, 3.85, 6.9, 9.25], l: -15.65, r: 9.55, name: -2.25, open: [-9.15, 9.15], shift: -3 }), facing(275));
    if (s.lod > 1) return; under(s);
  }
});
