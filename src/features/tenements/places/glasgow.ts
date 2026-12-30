import { ASHLAR, CHANNEL, DROVED, HARL, ROCKFACE } from '../pen'; import { leaded, one, six, two, type Place, type Style } from '../styles'; import { TENEMENT, TOWNHOUSE } from './scotland';
const blond: Style = { ...TENEMENT, name: 'glasgow-blond-1870', family: [['hooded', 5], ['plain', 3], ['bayed', 4]], stone: [[176, 166, 147], [164, 155, 137], [186, 177, 160], [157, 149, 134], [172, 158, 135]] };
const red: Style = { ...TENEMENT, name: 'glasgow-red-1900', family: [['bayed', 7], ['plain', 2], ['hooded', 1.5]], stone: [[124, 90, 80], [113, 85, 77], [128, 99, 89], [104, 80, 74], [119, 86, 75]], soot: [80, 72, 68], life: [['weathered', 6], ['cleaned', 3], ['sooty', 1.5], ['harmed', 1.5]], upper: [[ASHLAR, 5], [DROVED, 3], [ROCKFACE, 1.6]], rear: [160, 141, 112], bay: { out: [.8, 1.05], slant: [.55, .85], bow: .2, corbel: .22 }, sash: [[one, 4], [two, 3], [leaded, 3]], close: [['tiled', 5], ['secure', 3], ['panel', 1], ['storm', 2]] };
const trust = (s: Style, name: string): Style => ({ ...s, name, family: [['baronial', 6], ['plain', 2.5], ['hooded', 1.5]], corner: [.7, .16], gablet: .7, bay: { ...s.bay, corbel: .5 } });
const early: Style = { ...blond, name: 'glasgow-early-1810', family: [['early', 1]], life: [['sooty', 5], ['weathered', 3], ['harmed', 2]], upper: [[DROVED, 5], [ASHLAR, 2]], ground: [[DROVED, 4], [ASHLAR, 3]], gable: [[HARL, 4], [ROCKFACE, 1]], corner: [0, .5], parapet: [['gutter', 1]], sash: [[six, 5], [one, 3]], close: [['secure', 3], ['panel', 3]], arch: .45, dormer: .2, storey: 3.05 };
const town: Style = { ...TOWNHOUSE, name: 'glasgow-georgian-1830', stone: blond.stone };
const terrace: Style = { ...TOWNHOUSE, name: 'glasgow-terrace-1870', family: [['terrace', 1]], stone: blond.stone, upper: [[ASHLAR, 6], [DROVED, 2]], ground: [[CHANNEL, 5], [ASHLAR, 4]], storey: 3.55, cellar: [.75, 1.15], parapet: [['gutter', 4], ['block', 3], ['balustrade', 3]], sash: [[one, 5], [two, 3], [leaded, 1]], close: [['panel', 5], ['storm', 3]] };
const villa: Style = { ...terrace, name: 'glasgow-villa-1870', family: [['villa', 1]], upper: [[ASHLAR, 3], [DROVED, 2], [ROCKFACE, 2]], storey: 3.35, parapet: [['gutter', 1]] };
const stores: Style = { ...blond, name: 'glasgow-stores-1860', family: [['warehouse', 1]], life: [['cleaned', 6], ['weathered', 4], ['harmed', 1]], close: [['secure', 1]], arch: .5, parapet: [['block', 1]], storey: 3.45, sash: [[two, 1]], white: .55 };
const OLD: [number, number, number, number] = [-1250, -1000, 1100, 700];
export const GLASGOW: Place = {
  name: 'Glasgow', quarters: [
    { box: [-2400, -1150, -1150, -300], kind: 1, red: false, style: [[town, 1]] },
    { box: OLD, kind: 1, alone: false, long: 14, style: [[stores, 1]] },
    { box: OLD, kind: 0, red: true, style: [[trust(red, 'glasgow-red-trust-1895'), 55], [red, 45]] }, { box: OLD, kind: 0, red: false, style: [[trust(blond, 'glasgow-blond-trust-1890'), 4], [blond, 5], [early, 1.6]] },
    { box: null, kind: 0, red: true, style: [[red, 1]] }, { box: null, kind: 0, style: [[blond, 12], [early, 1]] }, { box: null, kind: 1, alone: true, style: [[villa, 1]] }, { box: null, kind: 1, style: [[terrace, 1]] },
  ],
  known: [
    { x: -377, z: -110, r: 12, family: 'warehouse', life: 'cleaned', why: 'guess: 28 m long, 14.6 m high front of Bell Street among former stores' },
  ],
};
