  export const SIDE = 8, SQUARE = 32;
export const SKIN = 0, WALL = 1, SPILL = 2, RUN = 3, RUST = 4, SHADE = 5, GUM = 6;
export const OIL = 7, TAR = 8, PATCH = 9, SKID = 10, SPRAY = 11, GUTTER = 12, GRATE = 13, BAY = 14, SPLAT = 15;
  export const CUP = 0, CRUSHED = 1, BOX = 2, BAG = 3, NAPKIN = 4, CAN = 5, LEAVES = 6, SHEET = 7, CLAM = 8, WEED = 9, BARK = 10, CARD = 11, KINDS = 12;   export const CORNERS = 144;
  export const CART = 0, HEAPED = 1, SOFA = 2, CHAIR = 3, BOOKS = 4, STACK = 5, CRATES = 6, BAGS = 7, BILLS = 8, MODELS = 9;   export const POINTS = 840;
  export const STREET = 12;
  export const STAIN = 8;
  export const LITTER = 8;
  export const GLASS = 12;
  export const CRUMB = 8;
  export const PLACE = 8;
  export const WINDOW = 11;
export interface Job { key: string; i: number; j: number; meta: any; a: Record<string, any>;   pos: Float32Array; nor: Int8Array; cls: Uint8Array; idx: Uint32Array; ramps: Float32Array | null; streets: Float32Array;   round: Float32Array }
  export interface Heap { data: Float32Array; runs: Uint32Array }
export interface Done { key: string; ms: number; stain: Heap; litter: Heap; things: Heap;   solids: Float32Array; glass: Heap; crumbs: Float32Array; places: Float32Array; windows: Float32Array }
export interface Grid { w: number; d: number; step: number; x0: number; z0: number; stain: Uint8Array; litter: Uint8Array; road: Uint8Array; kerb: Uint8Array }
export function much(g: Grid, of: Uint8Array, x: number, z: number) { const u = Math.min(Math.max((x - g.x0) / g.step - .5, 0), g.w - 1.001), v = Math.min(Math.max((z - g.z0) / g.step - .5, 0), g.d - 1.001), c = u | 0, r = v | 0, a = u - c, b = v - r, k = r * g.w + c; return ((of[k] * (1 - a) + of[k + 1] * a) * (1 - b) + (of[k + g.w] * (1 - a) + of[k + g.w + 1] * a) * b) / 255; }
