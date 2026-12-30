import { rnd } from '../../core/shapes';
import { GRASS, PLAZA, WATER, YARD } from '../../core/tile';
import type { Birds, Flock } from './birds';
import type { Perch, Town } from './town';
import type { Things } from './things';

const CELL = 24, IN = 75, OUT = 110;
interface Cell { x: number; z: number; flocks: [Birds, Flock][] }

export class Spawner {
  private cells = new Map<string, Cell>(); private wait = 0; private P: Perch[] = [];
    private sky: Flock | null = null; private theft = 30;
  constructor(private town: Town, private birds: Record<string, Birds>, private things: Things) {}

  update(dt: number) {
    this.thieve(dt);
    if ((this.wait -= dt) > 0) return; this.wait = .5;
    const T = this.town, ex = T.eye.x, ez = T.eye.z;
    for (const [k, c] of this.cells) if (Math.hypot(c.x - ex, c.z - ez) > OUT) { for (const [b, f] of c.flocks) b.remove(f); this.things.take(k); this.cells.delete(k); }
    this.overhead();
    const n = Math.ceil(IN / CELL); let made = 0;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const I = Math.floor(ex / CELL) + i, J = Math.floor(ez / CELL) + j, x = (I + .5) * CELL, z = (J + .5) * CELL, k = `${I}_${J}`;
      if (this.cells.has(k) || Math.hypot(x - ex, z - ez) > IN || !T.data(x, z) || !T.unnoticed(x, T.floor(x, z), z)) continue;
      const id = (I + 5000) * 10000 + J + 5000, cell: Cell = { x, z, flocks: [] };
      this.cells.set(k, cell); this.fill(cell, id, k);
      if (++made > 6 && T.fresh > 3) return;
    }
  }

  private fill(cell: Cell, id: number, key: string) {
    const T = this.town, { pigeon, gull } = this.birds;
     
    let spot: [number, number] | null = null, wet: [number, number] | null = null, water = 0, plaza = false;
    for (let q = 0; q < 24; q++) {
      const x = cell.x + (rnd(id, q * 2) - .5) * CELL, z = cell.z + (rnd(id, q * 2 + 1) - .5) * CELL;
      if (T.surface(x, z) === WATER) { water++; wet ??= [x, z]; }
      else if (!spot && T.pavement(x, z) && T.open(x, z, .7)) { spot = [x, z]; plaza = T.surface(x, z) === PLAZA; }
    }
    const shops = T.shops(cell.x, cell.z, CELL / 2), P = T.perches(cell.x, cell.z, CELL / 2, this.P);
    const add = (b: Birds, f: Flock) => cell.flocks.push([b, f]);
     
    if (spot && rnd(id, 91) < (plaza ? .55 : .09 + Math.min(.16, shops.length * .03))) {
      const n = plaza ? 6 + Math.floor(rnd(id, 92) * 14) : 2 + Math.floor(rnd(id, 92) * 8);
      add(pigeon, pigeon.ground(T, key, spot[0], spot[1], n, .6 + n * .1));
    }
    if (rnd(id, 93) < .3 && P.length) add(pigeon, pigeon.row(key + 'r', P[Math.floor(rnd(id, 94) * P.length)], 2 + Math.floor(rnd(id, 95) ** 1.5 * 11)));
     
    if (wet && water > 8 && rnd(id, 96) < .4) { const f = gull.ground(T, key + 'w', wet[0], wet[1], 0, 4); gull.afloat(T, f, 2 + Math.floor(rnd(id, 97) * 6)); add(gull, f); }
    if (rnd(id, 98) < .14 && P.length) add(gull, gull.row(key + 'gr', P[Math.floor(rnd(id, 99) * P.length)], 1 + Math.floor(rnd(id, 100) ** 2 * 3)));
    if (spot && rnd(id, 101) < .07) add(gull, gull.ground(T, key + 'g', spot[0], spot[1], 1 + Math.floor(rnd(id, 102) * 3), 2.5));
     
    const green = this.green(id, cell);
    const { crow, magpie, starling } = this.birds;
    if (green && rnd(id, 110) < .16) add(crow, crow.ground(T, key + 'k', green[0], green[1], 1 + Math.floor(rnd(id, 111) * 2.4), 4));
    if (rnd(id, 112) < .07 && P.length) add(crow, crow.row(key + 'kr', P[Math.floor(rnd(id, 113) * P.length)], 1 + Math.floor(rnd(id, 114) * 2)));
    if (green && rnd(id, 115) < .12) add(magpie, magpie.ground(T, key + 'm', green[0] + 2, green[1], rnd(id, 116) < .6 ? 2 : 1, 3));
    if ((green || spot) && rnd(id, 117) < .07) { const at = (green ?? spot)!; add(starling, starling.ground(T, key + 's', at[0], at[1], 6 + Math.floor(rnd(id, 118) * 14), 2)); }
    if (rnd(id, 119) < .05 && P.length) add(starling, starling.row(key + 'sr', P[Math.floor(rnd(id, 120) * P.length)], 5 + Math.floor(rnd(id, 121) * 10)));
     
    const s = shops[0];
    if (s && rnd(id, 103) < (T.ctx.params.has('feasts') ? 1 : .16)) {
      const x = s.x + s.nx * 1.5, z = s.z + s.nz * 1.5;
      if (T.open(x, z, .4)) {
        this.things.drop(key, x, T.floor(x, z), z, rnd(id, 104) * 7);
        const f = gull.ground(T, key + 'c', x, z, 3 + Math.floor(rnd(id, 105) * 3), 1); add(gull, f);
        for (const b of f.birds) b.feast = [x, z];
      }
    }
  }

   
  private green(id: number, cell: Cell): [number, number] | null {
    const T = this.town;
    for (let q = 0; q < 14; q++) { const x = cell.x + (rnd(id, 130 + q) - .5) * CELL, z = cell.z + (rnd(id, 150 + q) - .5) * CELL, s = T.surface(x, z); if ((s === GRASS || s === YARD) && T.open(x, z, .5)) return [x, z]; }
    return null;
  }

  private overhead() {
    const T = this.town, b = this.birds.gull;
    if (this.sky && Math.hypot(this.sky.x - T.eye.x, this.sky.z - T.eye.z) > 120) { b.remove(this.sky); this.sky = null; }
    if (!this.sky) {
      this.sky = b.aloft('sky', T.eye.x, T.eye.z, 0);
      for (let k = 0; k < 7; k++) { const g = b.bird(), x = T.eye.x + (Math.random() - .5) * 90, z = T.eye.z + (Math.random() - .5) * 90; g.soar(x, T.floor(x, z) + 18 + Math.random() * 30, z); this.sky.birds.push(g); }
    }
  }

   
  private thieve(dt: number) {
    if ((this.theft -= dt) > 0 || !this.sky) return;
    const T = this.town, people = (T.ctx as any).crowd?.people as any[] | undefined;
    const prey = people?.find(p => p.on !== false && T.dist(p.x, p.y ?? 0, p.z) < 25 && T.seen(p.x, (p.y ?? 0) + 1, p.z, 1));
    const g = this.sky.birds.find(b => b.state === 'soar');
    if (!prey || !g) { this.theft = 5; return; }
    this.theft = 45 + Math.random() * 90;
    const y = T.floor(prey.x, prey.z) + 1.15;
    g.takeOff([prey.x, y, prey.z], null, 0);
    g.then = () => { g.carries = true; T.ctx.emit('gullcall', { x: g.x, z: g.z }); T.ctx.emit('flutter', { x: g.x, z: g.z, n: 1, kind: 'gull' }); g.takeOff([g.x + (Math.random() - .5) * 30, y + 9, g.z + (Math.random() - .5) * 30], null, 0); g.then = () => { g.carries = false; g.soar(g.x, g.y + 8, g.z); }; };
  }
}
