import { Mix, type Lib } from './mix'; import { Bike } from './bike'; import { City, LOTS } from './city'; import { Feet } from './feet'; import { phone } from './phone'; import type { Now } from './now';
export function desk(ac: BaseAudioContext, lib: Lib, need: (n: string) => boolean, hrtf: number, lots = LOTS.high) {
  const mix = new Mix(ac, lib, hrtf), bike = new Bike(mix), city = new City(mix, need, lots), feet = new Feet(mix, need);
  const events: Record<string, (o: any, n: Now, t: number) => unknown> = {
    bell: (_, _n, t) => { if (need('trill0')) { mix.once('trill0', mix.own, .55, .98 + Math.random() * .03, t); city.log.add('bell'); } },
    hit: (o, _, t) => city.hit(o, t), kerb: (o, _, t) => { bike.thump(.2 + .6 * (o.hard ?? .5), t); city.log.add('kerb'); }, jolt: (o, _, t) => bike.thump(.08 + .3 * (o.hard ?? .5), t),
    gear: (_, _n, t) => mix.once('shift', mix.own, .12, .95 + Math.random() * .1, t), pedal: (o, _, t) => mix.once('push', mix.own, .015 + .06 * (o.force ?? .5) ** 2, o.left ? .94 : 1.05, t),
    honk: (o, n, t) => city.honk(o, t, n), ring: (o, n, t) => city.ring(o, t, n), shout: (o, n, t) => city.shout(o, t, n), crow: (o, n, t) => city.crow(o, t, n), flutter: (o, n, t) => city.flutter(o, t, n), crunch: (o, n, t) => city.crunch(o, t, n), gullcall: (o, n, t) => city.gull(o, t, n), thunder: (o, n, t) => city.thunder(o, t, n),
    doors: (o, n, t) => city.doors(o, t, n), 'train-doors': (o, n, t) => city.doors(o, t, n), 'air-brake': (o, n, t) => city.airBrake(o, t, n),
    beeper: (o, _, t) => city.beeper(o, t), train: (o, _, t) => city.train(o, t), 'train-horn': (o, n, t) => city.trainHorn(o, t, n), subway: (o, n, t) => city.subway(o, t, n), siren: (o, n, t) => city.siren(o, t, n),
    step: (o, n, t) => feet.step(o, n, t), jump: (_, n, t) => feet.jump(n, t), landed: (o, n, t) => feet.landed(o, n, t), stand: (o, _, t) => feet.stand(o, t), foot: (o, n, t) => feet.foot(o, n, t),
    phone: (o, _, t) => phone(mix, o, t), voice: (o, _, t) => city.voice(o, t),
  };
  return { mix, city, events, frame(n: Now, t: number) { bike.frame(n, t); feet.frame(n, t); city.frame(n, t); } };
}
export type Desk = ReturnType<typeof desk>;
