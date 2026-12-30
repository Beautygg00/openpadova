import type { Feature } from '../../core/types';
import { Town } from './town';
import { Birds, type Species } from './birds';
import { PIGEON, pigeonCoats } from './pigeon';
import { GULL, gullCoats } from './gull';
import { Things } from './things';
import { CROW, crowCoats, MAGPIE, magpieCoats, STARLING, starlingCoats } from './corvids';
import { bench } from './bench';
import { Spawner } from './spawn';
import { Murmuration } from './murmuration';
let town: Town, spawner: Spawner, things: Things, dusk: Murmuration; const birds: Record<string, Birds> = {};
export const feature: Feature = {
  name: 'life',
  async init(ctx) {
    town = new Town(ctx);
    const pigeon: Species = { name: 'pigeon', form: PIGEON, coats: pigeonCoats(), step: .068, walk: .27, run: .85, bob: 1, wary: 1.6, warySpeed: .75, beat: 8.5, fly: 8, size: 1 };
    birds.pigeon = new Birds(pigeon, 256);
    const gull: Species = { name: 'gull', form: GULL, coats: gullCoats(), step: .10, walk: .34, run: 1, bob: .12, wary: 1.3, warySpeed: .45, beat: 3.1, fly: 8.5, size: 1.8, calls: 'long', draught: .17 };
    birds.gull = new Birds(gull, 96);
    const crow: Species = { name: 'crow', form: CROW, coats: crowCoats(), step: .10, walk: .3, run: 1, bob: .35, wary: 2.2, warySpeed: .8, beat: 4, fly: 8, size: 1.35, calls: 'bow' };
    const magpie: Species = { name: 'magpie', form: MAGPIE, coats: magpieCoats(), step: .085, walk: .3, run: .9, bob: .3, hop: true, wary: 2.6, warySpeed: .8, beat: 6, fly: 7.5, size: 1.1, calls: 'bow' };
    const starling: Species = { name: 'starling', form: STARLING, coats: starlingCoats(), step: .045, walk: .3, run: .8, bob: .5, wary: 2, warySpeed: .7, beat: 11, fly: 10, size: .65 };
    birds.crow = new Birds(crow, 48); birds.magpie = new Birds(magpie, 32); birds.starling = new Birds(starling, 160);
    things = new Things(); ctx.scene.add(things.pokes.group, things.bit.group);
    for (const b of Object.values(birds)) { b.onCall = c => ctx.emit(b.species.name === 'gull' ? 'gullcall' : b.species.name === 'crow' ? 'crow' : 'magpie', { x: c.x, z: c.z }); b.onCarry = (x, y, z, yaw) => things.carry(x, y, z, yaw); ctx.scene.add(b.herd.group); b.onFlush = (x, z, n) => ctx.emit('flutter', { x, z, n, kind: b.species.name === 'pigeon' ? 'pigeons' : b.species.name }); }
    dusk = new Murmuration(town); ctx.scene.add(dusk.mesh);
    spawner = new Spawner(town, birds, things);
    if (ctx.params.get('bench')) bench(town, birds);
    Object.assign(feature, { town, birds, spawner, dusk, stats: () => Object.fromEntries(Object.entries(birds).map(([k, b]) => [k, { flocks: b.flocks.length, birds: b.flocks.reduce((a, f) => a + f.birds.length, 0), drawn: b.herd.drawn }])) });
  },
  tile(t) { return { dispose: town.tile(t.data) }; },
  frame(dt, ctx) {
    const step = ctx.paused ? 0 : Math.min(dt, .1);
    town.look(step);
    if (!ctx.params.get('bench')) spawner.update(step);
    const people = (ctx as any).crowd?.people?.filter((p: any) => p.on !== false) ?? [];
    for (const b of Object.values(birds)) { b.update(step, town, people); b.draw(step, town); }
    things.draw(town.eye, town.origin); dusk.update(step);
  },
};
