import { Ear } from './mix';
export type Feel = 'tarmac' | 'setts' | 'slabs' | 'soft' | 'wood' | 'grit';
export class Water { d = 1e4; x = 1; z = 0; }
export class Now {
  ear = new Ear(); t = 0; dt = 0;   on = false; x = 0; y = 0; z = 0; speed = 0;
    gas = 0; brake = 0; squeal = 0; bump = 0; rough = 0; cadence = 0; coasting = false; feel: Feel = 'tarmac';
    afoot = 0; cls = 0; deck = false; floor = 0; vx = 0; vz = 0; kicking = 0; near = 0;
    rain = 0; wet = 0; hour = 16.5; night = 0;
    close = 0; open = 0; under = 0;   left = 60; right = 60; width = 80;   roads: number[][] = [];   green = 0;   road = .3;
  river = new Water(); weir = new Water();   shop = 1e3;
    mway = new Water();
  cars: any[] | null = null; people: any[] | null = null;
}
