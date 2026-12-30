import type { Building } from '../../core/shapes'; import { correct } from './facts'; import { dress } from './palace'; import { shape } from './kit'; import type { RGB } from './pen';
export function tone(b: Building, _nx = 0, _nz = 0, _x = 0, _z = 0): { c: RGB; brick: boolean } | null { correct(b); return b.kind === 4 ? { c: dress(b, b.id, shape(b).area).c, brick: false } : null; }
