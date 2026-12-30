/** The words in which facts/<area>.json and cast.json speak of a house. docs/houses.md explains each. */
/** Families that palace.ts draws (kind 4: stone, brick and faience, to the 1950s) and tower.ts draws (kind 5: offices, hotels and flats since). */
export const OLD = ['palazzo', 'greek', 'arcade', 'baroque', 'free', 'american', 'thirties', 'iron', 'georgian', 'warehouse', 'ironbay', 'giant', 'bowed', 'chicago', 'deco', 'store'] as const;
export const NEW = ['grid', 'rib', 'alum', 'pebble', 'strip', 'granite', 'stone', 'brick', 'curtain', 'clear', 'fine', 'finned', 'shelves', 'terra', 'panels', 'rooms', 'deck', 'spandrel', 'brown', 'pomo', 'zinc', 'student'] as const;
/** Families that features/tenements draws (kinds 0 and 1). */
export const HOME = ['plain', 'bayed', 'hooded', 'georgian', 'terrace', 'warehouse', 'free', 'early', 'villa', 'baronial'] as const;
export type Old = typeof OLD[number]; export type New = typeof NEW[number];
export type Window = 'sash' | 'pair' | 'three' | 'arch' | 'segment' | 'square' | 'wide' | 'tall' | 'small';
export type Ground = 'shop' | 'arch' | 'rustic' | 'plain' | 'windows' | 'glass';
/** Windows that a built front (stone.ts) has of its own: told with its family they change nothing. Any other window told takes its place. */
export const OWN: Record<string, Window[]> = { ironbay: ['three', 'wide', 'arch', 'segment'], giant: ['arch', 'segment', 'three', 'wide', 'pair'], bowed: ['sash', 'small', 'tall', 'three', 'square'], chicago: ['three', 'wide', 'square', 'arch'], deco: ['wide', 'three', 'tall', 'square'], store: ['square', 'small', 'tall', 'wide'], spandrel: ['wide', 'square', 'three'], brown: ['wide', 'square', 'three'], pomo: ['square', 'sash', 'arch'], zinc: ['tall', 'square', 'wide'], student: ['tall', 'small', 'sash', 'square'] };
export type Crown = 'cornice' | 'parapet' | 'balustrade' | 'stepped' | 'mansard' | 'attic' | 'dome' | 'turret' | 'pediment' | 'block' | 'arc' | 'ends' | 'gables' | 'flat' | 'setback';
export type Corner = 'square' | 'chamfer' | 'round' | 'turret' | /* no tower, the outline as the map has it */ 'plain';
export type Way = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';
/** Kinds of wall (b_mat): 1 blond sandstone, 2 red sandstone, 3 grey or whin, 4 red brick, 5 roughcast, 6 render, 7 glass and metal, 8 concrete, 9 buff brick, 10 white faience, 11 black glass or faience, 12 Portland stone, 13 terracotta, 14 zinc or metal panels. */
export const MATS = ['', 'blond', 'red', 'grey', 'brick', 'roughcast', 'render', 'glass', 'concrete', 'buffbrick', 'faience', 'black', 'portland', 'terracotta', 'metal'] as const; export type Mat = Exclude<typeof MATS[number], ''>;
/** What one front of a house looks like. All of it may be left out; what is said is drawn. */
export interface Look {
  /** A number or word of MATS. */ mat?: number | Mat; /** Colour of the wall, and of its mouldings, frames or second panels: '#b7a58a'. */ colour?: string; trim?: string; year?: number;
  /** Storeys that show in the wall, the street floor among them; an attic storey counts, windows in a roof do not. */ storeys?: number; /** Their heights in metres, the street floor first; the last goes on for the rest. */ heights?: number[];
  family?: string; /** Which make of the family: 1, 2 or 3. */ variant?: number; /** Bays of the longest front (columns of windows; a group of lights between two piers is one). */ bays?: number; window?: Window; ground?: Ground; crown?: Crown; corner?: Corner;
}
/** A house. `fronts`: one outline on the map that is several houses side by side, from left to right as one stands before it, `w` metres wide each (they are stretched to fit). `along`: on which side they are counted; left out: the longest street front. `sides`: a front that differs from the others, by the way it looks. */
export interface Fact extends Omit<Look, 'family'> { kind?: number; family?: string | string[]; /** A builder of its own (market.ts). */ make?: string; fronts?: (Look & { w: number })[]; along?: Way; sides?: Partial<Record<Way, Look>>; /** Says nothing of how many houses the outline is: it may still be cut. */ loose?: boolean; /** What was seen, where and when. */ why?: string }
const WAYS: Way[] = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
/** Which way a wall looks. x = east, z = south. */ export const wayOf = (nx: number, nz: number): Way => WAYS[(Math.round(Math.atan2(nz, nx) / (Math.PI / 4)) + 8) % 8];
/** Does a wall that looks along (nx, nz) belong to that side? Within a little more than 45 degrees, so that a grid that is out of true still has four sides. */ export const looks = (w: Way, nx: number, nz: number) => { const a = WAYS.indexOf(w) * Math.PI / 4; return nx * Math.cos(a) + nz * Math.sin(a) > .68; };
