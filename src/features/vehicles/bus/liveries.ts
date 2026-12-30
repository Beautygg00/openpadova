export interface Livery { name: string;   plan: 'ribbon' | 'violet'; front: number; base: number; band: number; thin: number; rear: number; nose: number; brow: number; fair: number; rump: number;   cant: number; field: number }
export const LIVERIES: Livery[] = [
  { name: 'ultraviolet', plan: 'violet', front: 0x9a9da9, base: 0x36246a, band: 0x9350c4, thin: 0x9350c4, rear: 0x36246a, nose: 0x9a9da9, brow: 0x9a9da9, fair: 0x9a9da9, rump: 0x36246a, cant: 0x36246a, field: 0x36246a },
  { name: 'white and slate', plan: 'ribbon', front: 0xbcc5d6, base: 0xbcc5d6, band: 0x7f8bbb, thin: 0xc9d0e0, rear: 0x3b4479, nose: 0x2f3f74, brow: 0x7eb31a, fair: 0x7eb31a, rump: 0x7eb31a, cant: 0x0c0d10, field: 0x3b4479 },
  { name: 'pink front', plan: 'ribbon', front: 0x9e124b, base: 0xb8c3d6, band: 0x7f8bbb, thin: 0xe2e7f6, rear: 0x3b4479, nose: 0x9e124b, brow: 0x5fae14, fair: 0x5fae14, rump: 0x7eb31a, cant: 0x900e42, field: 0xe6e8ee },
  { name: 'mint front', plan: 'ribbon', front: 0x74d3bd, base: 0xbac4d6, band: 0x7f8bbb, thin: 0xc9d0e0, rear: 0x3b4479, nose: 0x74d3bd, brow: 0x74d3bd, fair: 0x74d3bd, rump: 0x3b4479, cant: 0x74d3bd, field: 0x74d3bd },
  { name: 'green front', plan: 'ribbon', front: 0x0f8f44, base: 0xbac4d6, band: 0x7f8bbb, thin: 0xc9d0e0, rear: 0x3b4479, nose: 0x0f8f44, brow: 0x7eb31a, fair: 0x7eb31a, rump: 0x7eb31a, cant: 0x0d7a3a, field: 0x0d7a3a }
];
