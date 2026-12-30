/** Ready paints for Glasgow: `s.paint(blond())`, `s.paint(red({ work: RUSTIC, win: [.9, .45] }))`. Every one takes changes. Colours are measured by eye from open photographs under a grey sky, as clean stone; `soot` and `rain` age it.
 *  win = length and height of a block in metres (0.02 to 12). Material: material.ts. */
import { ASHLAR, BRICK, BRONZED, COPPER, DROVED, GILDED, GLASS, GLAZED, GRANITE, GRID, IRONWORK, LAMP, LEAD, NEON, PANE, POLISHED, ROCKY, RUBBLE, RUSTIC, SLATE, STAINED, TILE, WOOD, type Paint } from './kit';
type More = Partial<Paint>; const make = (p: Paint) => (o: More = {}): Paint => ({ ...p, ...o });
// ---- stone
/** Blond sandstone (Giffnock, Bishopbriggs), cleaned once, soot in the corners. */ export const blond = make({ c: 0xb7a385, s: ASHLAR, win: [.86, .33], rough: .9, soot: .22, rain: .35 });
/** Red sandstone (Locharbriggs, Ballochmyle). */ export const red = make({ c: 0x8b5d50, s: ASHLAR, win: [.8, .31], rough: .92, soot: .18, rain: .3 });
/** Blond stone that nobody has ever cleaned. */ export const black = make({ c: 0x9c8d74, s: ASHLAR, win: [.86, .33], rough: .93, soot: .92, rain: .6 });
/** Portland stone, white where rain washes it. */ export const portland = make({ c: 0xcfcabb, s: ASHLAR, win: [1, .42], rough: .84, soot: .2, rain: .45, vary: .2 });
/** Ground floors: blocks with deep V joints. */ export const rustic = make({ c: 0xb3a082, s: ASHLAR, win: [1.05, .42], work: RUSTIC, rough: .92, soot: .3, rain: .35 });
/** Chiselled in fine lines, as on basements and lintels. */ export const droved = make({ c: 0xb3a083, s: ASHLAR, win: [.9, .36], work: DROVED, rough: .92, soot: .28, rain: .3 });
/** Bulging blocks of plinths, bridges and railway walls. */ export const rocky = make({ c: 0xa89676, s: ASHLAR, win: [.7, .34], work: ROCKY, rough: .95, soot: .4, rain: .4 });
/** Rough walling of rears, lanes and boundary walls. */ export const rubble = make({ c: 0xa8967a, s: RUBBLE, win: [.42, .22], rough: .95, soot: .45, rain: .3 });
/** Stone without joints: columns, mouldings, carving. Same stone as the wall: `plainStone(blond())`. */ export const plainStone = (p: Paint, o: More = {}): Paint => ({ ...p, s: ASHLAR, win: [12, 12], work: 0, vary: 0, ...o });
/** Granite. */ export const pinkGranite = make({ c: 0x92756d, s: GRANITE, win: [1.4, .6], work: POLISHED, rough: .22, soot: .05, rain: .1 }), greyGranite = make({ c: 0x8d8f90, s: GRANITE, win: [1.3, .55], rough: .72, soot: .12, rain: .2 }), blackGranite = make({ c: 0x2b2c2e, s: GRANITE, win: [1.5, .75], work: POLISHED, rough: .14 });
/** Kerbs, steps and landings. */ export const step = make({ c: 0x9a958a, s: ASHLAR, win: [1.8, 12], work: DROVED, rough: .88, soot: .12, rain: 0 });
// ---- roofs
/** Welsh and Ballachulish slate. */ export const slate = make({ c: 0x4a4f57, s: SLATE, win: [.25, .2], rough: .62, rain: .3 }), lead = make({ c: 0x7d8287, s: LEAD, win: [.62, 0], rough: .55, metal: .25, rain: .3 });
/** Green copper. Bright metal: `copper({ c: 0x8a5a3c, rain: 0 })`. */ export const copper = make({ c: 0x5f8576, s: COPPER, win: [.55, 0], rough: .7, metal: .1, rain: .5 });
// ---- metal
/** Painted cast iron; the colour is the paint's. */ export const iron = make({ c: 0x22282a, s: IRONWORK, rough: .5, metal: .1, rain: .3 }), gilt = make({ c: 0xd2a345, s: GILDED, rough: .3, metal: 1 }), bronze = make({ c: 0x4a4036, s: BRONZED, rough: .45, metal: .75, rain: .45 }), steel = make({ c: 0xb4b8bb, rough: .34, metal: .85 });
// ---- brick, tile, timber
export const brick = make({ c: 0x7d5449, s: BRICK, win: [.225, .075], rough: .92, soot: .3, rain: .25 }), /** Glazed white brick of light wells and lanes. */ whiteBrick = make({ c: 0xd8d6cb, s: GLAZED, win: [.225, .075], rough: .16, soot: .15, rain: .3 }), /** Glazed tile (closes, subway stations, pubs). */ tiles = make({ c: 0x2f5a46, s: GLAZED, win: [.152, .152], rough: .12, rain: 0 }), clayTile = make({ c: 0x7b5444, s: TILE, win: [.26, .24], rough: .88 }), wood = make({ c: 0x3c2a1c, s: WOOD, win: [.14, 0], rough: .62 }), /** Oil paint on wood or plaster: window frames, doors with their own mouldings. */ paintwork = make({ c: 0xd6d1c4, rough: .42 }), render = make({ c: 0xb9b2a2, rough: .93, soot: .25, rain: .5 });
// ---- glass and light
/** Windows drawn as cells: uv counts cells, win = share of the cell that is glass, how much it mirrors, seed. glow = share lit at night. The paint's colour is the frame. */
export const sashes = make({ c: 0xd8d2c2, s: GRID, win: [.88, .9, .12, .2], glow: .7, rough: .5 }), /** One window, wholly lit or dark. */ pane = make({ c: 0x3a3a36, s: PANE, win: [.94, .95, .14, .3], glow: .6, rough: .4 }), /** Plain dark glass that mirrors the street. */ glass = make({ c: 0x1c2226, s: GLASS, rough: .06, glow: 0 }), /** Church window. */ stained = make({ c: 0x37507a, s: STAINED, win: [.16, .22], rough: .25, glow: .5 });
/** Lamp behind glass; neon in its own colour. */ export const lamp = make({ c: 0xffe3b8, s: LAMP, glow: .45, rough: .3 }), neon = make({ c: 0xff3a2a, s: NEON, glow: 1, rough: .3 });
