import type { Birds } from './birds';
import type { Town } from './town';
export function bench(town: Town, birds: Record<string, Birds>) {
  const q = town.ctx.params, kind = q.get('bench')!, b = birds[kind]; if (!b) return;
  const pose = q.get('pose'), when = Number(q.get('t') ?? .2);
  let done = false;
  town.ctx.on('ready', () => {
    if (done) return; done = true;
    const at = (q.get('at') ?? '').split(',').map(Number), r = town.ctx.ride, yaw = at[2] !== undefined ? at[2] * Math.PI / 180 : r.yaw, x = q.get('at') ? at[0] : r.x, z = q.get('at') ? at[1] : r.z;
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), sx = Math.cos(yaw), sz = Math.sin(yaw), far = Number(q.get('far') ?? 1.6);
    const n = Number(q.get('n') ?? 7), f = b.ground(town, 'bench', x + fx * far, z + fz * far, 0);
    const Bird = (b.ground(town, 'tmp', x + fx * far, z + fz * far, 1, 1).birds[0] ?? null); b.flocks.pop(); if (!Bird) return;
    for (let k = 0; k < n; k++) {
      const c = new (Bird.constructor as any)(b.species), u = (k - (n - 1) / 2) * .27 * b.species.size, v = (k % 2) * .3 * b.species.size;
      c.x = x + fx * (far + v) + sx * u; c.z = z + fz * (far + v) + sz * u; c.y = town.floor(c.x, c.z);
      c.yaw = Math.atan2(sx, sz) + [0, .6, -.5, 3.1, .25, 2.4, -1.2][k % 7]; c.coat = b.species.coats[k % b.species.coats.length][0]; c.scale = 1;
      if (pose) { c.set(pose, 1e9); c.t = when + k * Number(q.get('dt') ?? 0); if (pose === 'fly') { c.x = x + fx * far + sx * u * 2.8; c.z = z + fz * far + sz * u * 2.8; const yw = c.yaw, h = k % 2 * .25; c.y += .45 + h; c.takeOff([c.x + Math.sin(yw) * 2, c.y, c.z + Math.cos(yw) * 2], null, 0); (c as any).rise = .05; (c as any).long = 3; c.set('fly'); c.yaw = yw; c.t = when + k * Number(q.get('dt') ?? .07); } c.update(0, town, f); c.pecks = 1e9; const up = c.update.bind(c); if (pose === 'fly') (c as any).beatPhase = k * .29; c.update = () => { if (pose === 'walk' || pose === 'flee') { up(1 / 600, town, f); c.t = when; } }; }
      f.birds.push(c);
    }
  });
}
