export type Family = 'plain' | 'hooded' | 'bayed' | 'baronial' | 'georgian' | 'terrace' | 'villa' | 'early' | 'warehouse';
export type Letter = 'S' | 'T' | 'H' | 'B' | 'O' | 'C' | 'W' | 'D';
export interface Model {
  what: string;
    main: string[]; side: string[];
    wide: Partial<Record<Letter, number>>; beside: number;
    one: number; two: number; three: [number, number]; over: number[][]; face: number[][]; flank: number;
    tall: number[]; sill: number;
    deep: number;
    usual: number;
    small?: boolean;
}
const W = { S: 2.8, T: 3.75, H: 4.7, B: 3.3, O: 3.4, C: 2.5 },   flat = ['SC', 'SCS', 'TCT', 'TCSS', 'STCTS', 'TSCST', 'SHCHS', 'HSCSH', 'STCSTS', 'SSTCTSS', 'TSSCSST'], sides = ['S', 'T', 'SS', 'ST', 'TT', 'TST', 'STS', 'SHS', 'STTS', 'TSST', 'SSTSS', 'STSTS', 'HSSH'];
const plain: Model = { what: 'four storeys of ashlar, a window to each room, nothing but margins, one band and a gutter', main: flat, side: sides, wide: W, beside: .4, one: 1.08, two: .95, three: [.62, 1.05], over: [[1.0], [.72], [1.08]], face: [[1.2]], flank: .6, tall: [2.15, 2.2, 2.1, 1.92], sill: .72, deep: .22, usual: 15.5 };
export const MODELS: Record<Family, Model> = {
  plain,
  hooded: { ...plain, what: 'the better street: architraves, hoods or pediments on the first floor, cut channels below, cornice on brackets', tall: [2.2, 2.45, 2.2, 1.95], over: [[1.0], [1.08]], deep: .23 },
  bayed: { ...plain, what: 'canted or bowed bays stacked over the close from 1890 on', main: ['CB', 'BCB', 'BSCB', 'BSCSB', 'BTCTB', 'SBCBS', 'BSSCSSB', 'BTSCSTB', 'TBSCSBT'], side: ['S', 'B', 'SB', 'TB', 'BB', 'BSB', 'BTB', 'SBS', 'BSSB', 'BTTB', 'SBSBS', 'BSTSB'], over: [[.72], [.66, .66], [1.0]], face: [[1.25], [.86, .86], [1.3]], flank: .58, tall: [2.2, 2.3, 2.2, 2.05], sill: .66, deep: .22, usual: 16.5 },
  baronial: { ...plain, what: 'the improvement trust: gablets with crow steps, corner towers, corbelled bays', main: ['SC', 'SCB', 'BCB', 'BSCS', 'BSCB', 'TSCST', 'BSCSB', 'BSCST', 'BTCTB', 'SBSCSBS'], side: ['S', 'B', 'SB', 'SS', 'BSS', 'BSB', 'SBS', 'BSSB', 'SBSS', 'SBSBS'], over: [[.72], [1.0]], face: [[.8, .8], [1.2]], tall: [2.1, 2.15, 2.05, 1.9], deep: .24, usual: 15 },
  georgian: { ...plain, what: 'a town house of three windows: channelled street floor over a sunk one, tall first floor, columns at the door', main: ['CS', 'CSS', 'CSSS', 'SSCSS'], side: ['S', 'SS', 'SSS', 'SSSS', 'SSSSS'], wide: { ...W, S: 2.85, C: 3.05 }, one: 1.06, over: [[1.06]], tall: [2.25, 2.75, 2.05, 1.45], sill: .72, deep: .2, usual: 9 },
  terrace: { ...plain, what: 'the grand terrace: steps, columned door, pediments and a balustrade', main: ['CS', 'CT', 'CB', 'CSS', 'CSB', 'CST', 'CSSS', 'BSCSB'], side: ['S', 'T', 'SS', 'SB', 'SSS', 'SBS', 'SSSS'], wide: { ...W, C: 3.05 }, over: [[1.06]], face: [[1.25], [.88, .88]], tall: [2.35, 2.65, 2.15, 1.6], sill: .6, deep: .23, usual: 8.6 },
  villa: { ...plain, what: 'stands alone, two floors and an attic', main: ['SCS', 'SCB', 'BCB', 'BCS', 'SBCBS'], side: ['S', 'SS', 'TS', 'SSS'], wide: { ...W, C: 2.8 }, over: [[.95]], tall: [2.2, 1.95, 1.7], deep: .2, usual: 40 },
  early: { ...plain, what: 'before 1840: small windows with thin margins in droved stone, long and short corners, a wallhead gable with its chimney', main: ['SC', 'SCS', 'SSCS', 'SSCSS', 'SSSCSS', 'SSSCSSS', 'SSSSCSSS'], side: ['S', 'SS', 'SSS', 'SSSS', 'SSSSS'], wide: { ...W, S: 2.45, C: 2.15 }, one: .96, over: [[.96]], tall: [1.8, 1.78, 1.72, 1.45], sill: .8, deep: .2, usual: 14, small: true },
  warehouse: { ...plain, what: 'a warehouse of the merchants made into flats: big windows between tall piers, a hoist bay with glazed doors and rails', main: ['WC', 'WDW', 'WWD', 'WWDW', 'WWDWW', 'WWWDWWW'], side: ['W', 'WW', 'WWW', 'WWWW', 'WWWWW'], wide: { ...W, W: 3.35, D: 2.9 }, over: [[1.55]], tall: [2.75, 2.6, 2.45, 2.1], sill: .55, deep: .3, usual: 20 },
};
export type Life = 'sooty' | 'weathered' | 'cleaned' | 'harmed';
export interface Lived { soot: [number, number]; wear: [number, number]; plastic: number; pale: number; tone: number;   painted: number;   shut: number }
export const LIVES: Record<Life, Lived> = {
  sooty: { soot: [.56, .82], wear: [.25, .75], plastic: .1, pale: 0, tone: .8, painted: .05, shut: .012 },
  weathered: { soot: [.26, .46], wear: [.15, .65], plastic: .15, pale: .12, tone: .95, painted: .05, shut: .008 },
  cleaned: { soot: [.07, .2], wear: [.05, .32], plastic: .04, pale: .42, tone: 1.03, painted: 0, shut: .002 },
  harmed: { soot: [.3, .56], wear: [.78, 1], plastic: .58, pale: .05, tone: .9, painted: .24, shut: .035 },
};
