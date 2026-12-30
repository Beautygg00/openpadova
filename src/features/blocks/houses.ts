/** Houses built by hand, one file for each area: houses/<area>.ts exports `houses`, a list from the number of an outline to a builder. They are found by themselves; a name that begins with _ is left out. docs/houses.md says how to write one. */
import type { Building } from '../../core/shapes'; import type { Shape } from './kit';
/** What a builder is given. The pen writes metres from the tile's corner; kit.lod is 1 for the version seen from beyond 150 m. */
export interface Hand { b: Building; /** Outline, its walls as runs (face 1 = street). */ s: Shape; /** The number its dice are thrown with. */ key: number; /** Height of the pavement at its highest front. */ G: number; /** Upper edge of the shop fronts of features/shops, or G where it has none: leave the wall blank below it. */ shop: number; /** Draws the house as the families would, for a builder who only adds to it; without some of its walls if asked. */ usual(but?: (r: Shape['runs'][number]) => boolean): void }
export type Maker = (h: Hand) => void;
const files = import.meta.glob(['./houses/*.ts', '!./houses/_*.ts'], { eager: true }) as Record<string, { houses?: Record<string, Maker> }>; let all: Map<number, Maker> | null = null;
/** The builder of an outline, if it has one of its own. */
export const hand = (id: number): Maker | undefined => { if (!all) { all = new Map(); for (const f of Object.keys(files).sort()) for (const [k, m] of Object.entries(files[f].houses ?? {})) all.set(+k, m); } return all.get(id); };
