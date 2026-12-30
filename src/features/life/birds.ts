import { birdShape, poseBird, rest, type Form, type Pose } from './bird';
import { Herd } from './herd';
import { WATER } from '../../core/tile';
import type { Perch, Town } from './town';
export interface Species {
  name: string; form: Form; coats: [number, number][];
  step: number; walk: number; run: number; bob: number;   hop?: boolean;
    wary: number; warySpeed: number;
    beat: number; fly: number;   size: number;
    calls?: 'long' | 'bow';   draught?: number;
}
const { sin, cos, atan2, hypot, min, max, abs, PI, floor } = Math, TAU = PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a = 0, b = 1) => max(a, min(b, v));
const ease = (t: number) => t * t * (3 - 2 * t);
export const turnTo = (from: number, to: number, by: number) => { const d = atan2(sin(to - from), cos(to - from)); return from + clamp(d, -by, by); };
export const pick = (coats: [number, number][]) => { let t = Math.random() * coats.reduce((a, c) => a + c[1], 0); for (const [row, w] of coats) if ((t -= w) <= 0) return row; return coats[0][0]; };
type State = 'stand' | 'walk' | 'peck' | 'preen' | 'sit' | 'flee' | 'ready' | 'fly' | 'land' | 'swim' | 'call' | 'soar';
export class Bird {
  x = 0; y = 0; z = 0; yaw = rand(0, TAU); coat = 0; scale = rand(.93, 1.07);
  state: State = 'stand'; t = 0; wait = rand(0, 3); private cyc = Math.random(); private speed = 0; private goal = 0; private paddle = 0;
  private look = 0; private lookTo = 0; private lookWait = 0; private pecks = 0;
  perch: Perch | null = null; pose: Pose = rest();
  private from = [0, 0, 0]; private to = [0, 0, 0]; private rise = 0; private long = 1; private beatPhase = Math.random(); private onto: Perch | null = null; private side = 0;
  orbit = { x: 0, z: 0, r: 20, a: 0, w: .3, y: 20 };
    carries = false; onCall: () => void = () => {};
    feast: [number, number] | null = null;
    then: (() => void) | null = null;
  constructor(readonly s: Species) { this.coat = pick(s.coats); }
  soar(x: number, y: number, z: number) { const r = rand(10, 30); this.orbit = { x, y, z, r, a: rand(0, TAU), w: (Math.random() < .5 ? -1 : 1) * rand(5, 8) / r, }; this.set('soar', rand(1, 5)); this.flyStep(0); }
  private flyStep(dt: number) {
    const o = this.orbit; o.a += o.w * dt; const x = o.x + sin(o.a) * o.r, z = o.z + cos(o.a) * o.r;
    this.yaw = o.a + (o.w > 0 ? PI / 2 : -PI / 2); this.x = x; this.z = z; this.y = o.y + sin(o.a * 1.7 + o.r) * 2.2;
    if (this.t > this.wait) { this.t = 0; this.wait = this.beatOn ? rand(3, 8) : rand(.7, 1.8); this.beatOn = !this.beatOn; }
    this.beatPhase += dt * this.s.beat * .8;
  }
  private beatOn = false;
  set(state: State, wait = 0) { this.state = state; this.t = 0; this.wait = wait; }
  takeOff(to: [number, number, number], onto: Perch | null, delay: number) {
    this.from = [this.x, this.y, this.z]; this.to = to; this.onto = onto; this.perch = null;
    const d = hypot(to[0] - this.x, to[2] - this.z), up = to[1] - this.y;
    this.rise = 1.2 + rand(0, 1.6) + max(0, up) * .15 + d * .04; this.long = max(1.3, hypot(d, up) / this.s.fly * rand(.95, 1.15) + .8); this.side = rand(-.18, .18);
    this.set('ready', delay);
  }
  get airborne() { return this.state === 'fly' || this.state === 'soar'; }
  get grounded() { return this.state === 'stand' || this.state === 'walk' || this.state === 'peck' || this.state === 'preen'; }
  update(dt: number, town: Town, home: { x: number; z: number; r: number }) {
    const s = this.s; this.t += dt; this.speed = 0;
    switch (this.state) {
      case 'stand': case 'sit': case 'preen':
        if (this.t > this.wait) this.choose(home);
        break;
      case 'peck':
        if (this.t > .5) { this.t = 0; if (--this.pecks <= 0) this.choose(home); }
        break;
      case 'walk': case 'flee': {
        const fast = this.state === 'flee';
        this.yaw = turnTo(this.yaw, this.goal, (fast ? 7 : 3) * dt); this.speed = fast ? s.run : s.walk;
        const nx = this.x + sin(this.yaw) * this.speed * dt, nz = this.z + cos(this.yaw) * this.speed * dt;
        if (this.perch || !town.open(nx, nz, .06)) { this.goal += PI * rand(.6, 1.4); this.speed = 0; } else { this.x = nx; this.z = nz; }
        if (this.t > this.wait) this.choose(home);
        break;
      }
      case 'ready':
        if (this.t > this.wait + .13) { this.set('fly'); this.yaw = atan2(this.to[0] - this.x, this.to[2] - this.z) + rand(-.4, .4); }
        break;
      case 'fly': this.flyOn(dt); break;
      case 'call':
        if (this.t > this.wait) this.set('stand', rand(1, 3));
        break;
      case 'soar': this.flyStep(dt); break;
      case 'swim':
        if (this.t > this.wait) { this.t = 0; this.wait = rand(2, 7); this.goal = hypot(this.x - home.x, this.z - home.z) > home.r ? atan2(home.x - this.x, home.z - this.z) : this.yaw + rand(-2, 2); this.paddle = Math.random() < .6 ? rand(.08, .3) : 0; }
        this.yaw = turnTo(this.yaw, this.goal, .8 * dt);
        { const nx = this.x + sin(this.yaw) * this.paddle * dt, nz = this.z + cos(this.yaw) * this.paddle * dt; if (town.surface(nx, nz) === WATER) { this.x = nx; this.z = nz; } else this.goal += PI; }
        this.y = town.water(this.x, this.z);
        break;
      case 'land':
        if (this.t > .35) this.set(this.perch ? rand(0, 1) < .7 ? 'sit' : 'stand' : 'stand', rand(.5, 3));
        break;
    }
    if (this.speed > 0) this.cyc += this.speed * dt / (s.step * 2 * this.scale);
    if (!this.perch && this.state !== 'fly' && this.state !== 'ready' && this.state !== 'soar' && this.state !== 'swim') this.y = town.floor(this.x, this.z, this.y + .5);
  }
  private choose(home: { x: number; z: number; r: number }) {
    const q = Math.random();
    if (this.s.calls && q > .965) { this.set('call', this.s.calls === 'bow' ? 1.6 : 2.6); this.onCall(); return; }
    if (this.perch) {
      if (q < .5) this.set('sit', rand(3, 12)); else if (q < .72) this.set('stand', rand(1, 4)); else this.set('preen', rand(1.2, 3));
      return;
    }
    const away = hypot(this.x - home.x, this.z - home.z);
    if (this.feast) {
      const [fx, fz] = this.feast, d = hypot(this.x - fx, this.z - fz), to = atan2(fx - this.x, fz - this.z), reach = .22 * this.s.size;
      this.yaw = turnTo(this.yaw, to, .8);
      if (d > reach + .12) { this.set('walk', min(1.2, (d - reach) / this.s.walk)); this.goal = to; }
      else if (q < .5) { this.set('peck'); this.pecks = floor(rand(1, 4)); this.yaw = to; }
      else if (q < .62) this.set('call', 2.4);
      else if (q < .8) { this.set('walk', rand(.3, .9)); this.goal = to + (q < .71 ? PI : PI / 2); }
      else this.set('stand', rand(.3, 1.2));
      return;
    }
    if (q < .42) { this.set('walk', rand(.5, 2.4)); this.goal = away > home.r ? atan2(home.x - this.x, home.z - this.z) + rand(-.5, .5) : this.yaw + rand(-1.4, 1.4); }
    else if (q < .77) { this.set('peck'); this.pecks = floor(rand(1, 6)); }
    else if (q < .93) this.set('stand', rand(.4, 2.2));
    else this.set('preen', rand(1, 2.6));
  }
  hurry(away: number) { if (this.state === 'flee') return; this.set('flee', rand(.4, 1.1)); this.goal = away + rand(-.6, .6); }
  private flyOn(dt: number) {
    const s = this.s, u = min(1, this.t / this.long), [ax, ay, az] = this.from, [bx, by, bz] = this.to;
    const at = (u: number) => {
      const e = u * u * (3 - 2 * u) * .75 + u * .25, up = sin(PI * min(1, u * 1.08)) ** .8 * this.rise, w = sin(PI * u) * this.side;
      return [ax + (bx - ax) * e - (bz - az) * w, ay + (by - ay) * (by > ay ? ease(min(1, u * 1.25)) : ease(max(0, u * 1.35 - .35))) + up, az + (bz - az) * e + (bx - ax) * w];
    };
    const p = at(u), q = at(min(1, u + .03));
    if (hypot(q[0] - p[0], q[2] - p[2]) > .01 && u < .92) this.yaw = turnTo(this.yaw, atan2(q[0] - p[0], q[2] - p[2]), 9 * dt);
    [this.x, this.y, this.z] = p;
    if (u >= 1) { this.perch = this.onto; if (this.perch && (this.perch.nx || this.perch.nz)) this.yaw = atan2(this.perch.nx, this.perch.nz) + rand(-.7, .7); this.set('land'); if (this.then) { const t = this.then; this.then = null; t(); } }
    this.beatPhase += dt * s.beat * (this.t < .7 ? 1.25 : u > .78 ? 1.15 : 1);
  }
  posed(dt: number): Pose {
    const p = this.pose, s = this.s, f = s.form, t = this.t;
    p.x = this.x; p.y = this.y; p.z = this.z; p.yaw = this.yaw; p.scale = this.scale;
    p.pitch = p.roll = p.hx = p.hy = p.hz = p.headPitch = p.headRoll = p.lz = p.ly = p.rz = p.ry = p.open = p.flap = p.hand = p.fold = p.tail = p.jaw = p.tuck = 0; p.spread = 1; p.fluff = 1;
    if ((this.lookWait -= dt) < 0) { this.lookWait = rand(.25, 1.6); this.lookTo = rand(-1.3, 1.3); }
    this.look = turnTo(this.look, this.lookTo, 14 * dt); p.headYaw = 0;
    if (this.state === 'stand') { p.headYaw = this.look; p.headRoll = this.look * .12; p.pitch = -.04; }
    else if (this.state === 'walk' || this.state === 'flee') {
      const c = this.cyc - floor(this.cyc), S = s.step, fast = this.state === 'flee';
      if (fast && s.hop) { const h = sin(PI * min(1, ((c * 2) % 1) * 1.4)); p.y += h * .045; p.ly = p.ry = h * .012; p.pitch = .08; p.tail = h * .3; }
      else {
        const foot = (c: number) => c < .6 ? [S * 1.2 * (.5 - c / .6), 0] : [S * 1.2 * (-.5 + ease((c - .6) / .4)), sin(PI * (c - .6) / .4) * S * .3];
        [p.lz, p.ly] = foot(c); [p.rz, p.ry] = foot((c + .5) % 1);
        const q = (c * 2 + .15) % 1, hold = .66, A = S * hold / 2;
        p.hz = (q < hold ? A - S * q : -A + 2 * A * ease((q - hold) / (1 - hold))) * s.bob;
        p.hy = q < hold ? 0 : sin(PI * (q - hold) / (1 - hold)) * .004;
        p.roll = sin(c * TAU) * .05; p.y += abs(sin(c * TAU)) * .004; p.pitch = fast ? .14 : .02;
        if (fast) p.hy -= .012;
      }
    } else if (this.state === 'peck') {
      const q = t / .5, d = q < .35 ? ease(q / .35) : q < .55 ? 1 : 1 - ease((q - .55) / .45);
      const down = f.neck.to[1] - f.bill.len * .8 - .012;
      p.pitch = .5 * d; p.hy = -down * d; p.hz = .035 * d; p.headPitch = 1.05 * d; p.jaw = q > .33 && q < .5 ? .25 : 0; p.tail = .18 * d; p.headYaw = this.look * .25 * (1 - d);
    } else if (this.state === 'preen') {
      const d = ease(min(1, min(t / .35, (this.wait - t) / .35))), side = this.coat & 1 ? 1 : -1, nib = sin(t * 17) * .006;
      p.headYaw = side * 2.55 * d; p.hz = -.075 * d + nib * d; p.hx = side * .035 * d; p.hy = (-.045 + abs(nib)) * d; p.headPitch = .55 * d; p.fluff = 1 + .07 * d; p.fold = .18 * d; p.roll = side * .06 * d;
    } else if (this.state === 'sit') {
      const d = ease(min(1, t / .5));
      p.y -= f.leg.hip[1] * .62 * d * this.scale; p.tuck = 0; p.ly = p.ry = f.leg.hip[1] * .55 * d; p.lz = p.rz = -.008 * d; p.hy = -.028 * d; p.hz = -.022 * d; p.fluff = 1 + .1 * d; p.pitch = -.03; p.headYaw = this.look * .7;
    } else if (this.state === 'call' && s.calls === 'bow') {
      const d = ease(min(1, min(t / .2, (this.wait - t) / .25))), caw = max(0, sin(t * 13)) ;
      p.pitch = d * (.22 + caw * .22); p.hz = d * (.02 + caw * .012); p.hy = -d * (.01 + caw * .014); p.headPitch = d * (.1 - caw * .2); p.jaw = d * caw * .5; p.tail = d * caw * .3; p.spread = 1 + d * caw * .8; p.fold = d * .08;
    } else if (this.state === 'call') {
      const d = ease(min(1, min(t / .3, (this.wait - t) / .4))), up = ease(clamp((t - .55) / .35)), note = abs(sin(t * 11)) * up;
      p.hy = d * (-.055 * (1 - up) + .045 * up); p.hz = d * (.03 * (1 - up) - .02 * up); p.headPitch = d * (.7 * (1 - up) - .85 * up + note * .15); p.jaw = d * (.15 + note * .45); p.pitch = d * (.18 * (1 - up) - .14 * up); p.tail = -.15 * d;
    } else if (this.state === 'swim') {
      p.y -= (s.draught ?? f.body[3].y * .75) * this.scale - sin(t * 2.3 + this.cyc * 9) * .006; p.roll = sin(t * 1.7 + this.cyc * 7) * .025; p.pitch = -.05; p.headYaw = this.look * .6; p.hy = -.012; p.hz = -.01; p.tuck = .4;
    } else if (this.state === 'soar') {
      const beat = sin(this.beatPhase * TAU), on = this.beatOn ? min(1, t / .25) : 0;
      p.open = 1; p.flap = .14 + on * beat * .55; p.hand = .08 + on * max(0, cos(this.beatPhase * TAU)) * .25; p.tuck = 1; p.roll = this.orbit.w > 0 ? -.35 : .35; p.headPitch = .25; p.headYaw = this.look * .5; p.hy = -.01; p.spread = 1.2; p.y += on * -beat * .02;
    } else if (this.state === 'ready') {
      const d = clamp((t - this.wait) / .13);
      p.hy = .012 - .02 * d; p.headYaw = this.look * (1 - d); p.y -= .025 * d; p.pitch = -.25 * d; p.fold = d; p.tail = .3 * d;
    } else if (this.state === 'fly') {
      const u = min(1, t / this.long), flare = clamp((u - .74) / .2), start = clamp(1 - t / .6);
      const w = this.beatPhase * TAU, gliding = u > .55 && u < .74 && this.long > 2.4;
      const beat = sin(w + .5 * sin(w)), amp = .95 + start * .45 - flare * .1;
      p.open = 1; p.flap = gliding ? .22 : beat * amp + .12 + start * .1; p.hand = gliding ? .15 : max(0, cos(w)) * .5 * (1 - flare);
      p.tuck = ease(min(1, t / .25)) * (1 - ease(clamp((u - .7) / .18)));
      p.pitch = -.45 * start - .06 - .75 * flare * (1 - ease(clamp((u - .94) / .06)));
      p.spread = 1 + 1.1 * max(flare, start * .7); p.tail = .35 * flare - .1 * start;
      p.hz = .012; p.hy = -.022 * p.tuck; p.headPitch = -p.pitch * .2; p.y += -beat * .012;
      p.ly = p.ry = .012 * flare; p.lz = p.rz = .02 * flare;
    } else if (this.state === 'land') {
      const d = 1 - ease(min(1, t / .35));
      p.fold = d * .8; p.pitch = -.35 * d; p.y -= .02 * sin(PI * min(1, t / .3)); p.tail = .25 * d;
    }
    return p;
  }
}
export class Flock {
  birds: Bird[] = []; air = 0; calm = 0;
  constructor(public x: number, public z: number, public r: number, readonly species: Species, readonly id: string, public perched: Perch | null = null) {}
  get grounded() { return !this.perched; }
}
export class Birds {
  herd: Herd; flocks: Flock[] = [];
  private near: Perch[] = [];
  onFlush: (x: number, z: number, n: number) => void = () => {};
    onCarry: (x: number, y: number, z: number, yaw: number) => void = () => {};
  constructor(readonly species: Species, capacity: number) { this.herd = new Herd(species.name, lod => birdShape(species.form, lod), capacity, species.size); }
  ground(town: Town, id: string, x: number, z: number, n: number, r = 1.6) {
    const f = new Flock(x, z, r, this.species, id); this.flocks.push(f);
    for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) {
      const a = rand(0, TAU), d = Math.sqrt(Math.random()) * r, bx = x + sin(a) * d, bz = z + cos(a) * d;
      if (!town.open(bx, bz, .1) || f.birds.some(o => hypot(o.x - bx, o.z - bz) < .24 * this.species.size)) continue;
      const b = this.bird(); b.x = bx; b.z = bz; b.y = town.floor(bx, bz); f.birds.push(b); k++;
    }
    return f;
  }
  row(id: string, p: Perch, n: number) {
    const x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2, f = new Flock(x, z, 4, this.species, id, p); this.flocks.push(f);
    const l = hypot(p.x1 - p.x0, p.z1 - p.z0), gap = .2 * this.species.size;
    let at = max(.15, rand(0, l - n * gap * 1.5));
    for (let k = 0; k < n && at < l - .1; k++) {
      const b = this.bird(), u = at / l;
      b.x = p.x0 + (p.x1 - p.x0) * u; b.y = p.y0 + (p.y1 - p.y0) * u; b.z = p.z0 + (p.z1 - p.z0) * u; b.perch = p;
      const out = p.nx || p.nz ? atan2(p.nx, p.nz) : atan2(p.x1 - p.x0, p.z1 - p.z0) + PI / 2;
      b.yaw = out + rand(-.7, .7) + (Math.random() < .12 ? PI : 0); b.set(Math.random() < .6 ? 'sit' : 'stand', rand(0, 8)); b.t = 1; b.wait += 1; f.birds.push(b);
      at += gap * (Math.random() < .2 ? rand(1.8, 3.5) : rand(1, 1.35));
    }
    return f;
  }
  bird() { const b = new Bird(this.species); b.onCall = () => this.onCall(b); return b; }
  onCall: (b: Bird) => void = () => {};
  aloft(id: string, x: number, z: number, r: number) { const f = new Flock(x, z, r, this.species, id); this.flocks.push(f); return f; }
  afloat(town: Town, f: Flock, n: number) {
    for (let k = 0, tries = 0; k < n && tries < n * 6; tries++) {
      const a = rand(0, TAU), d = Math.sqrt(Math.random()) * f.r, x = f.x + sin(a) * d, z = f.z + cos(a) * d;
      if (town.surface(x, z) !== WATER) continue;
      const b = this.bird(); b.x = x; b.z = z; b.y = town.water(x, z); b.set('swim', 0); b.t = 1; f.birds.push(b); k++;
    }
  }
  remove(f: Flock) { const k = this.flocks.indexOf(f); if (k >= 0) this.flocks.splice(k, 1); }
  private refuge(town: Town, b: Bird, away: number, taken: { x: number; y: number; z: number }[]): { to: [number, number, number]; onto: Perch | null } {
    if (Math.random() < .45) {
      const P = town.perches(b.x, b.z, 30, this.near);
      for (let k = 0; k < 8 && P.length; k++) {
        const p = P[floor(Math.random() * P.length)], u = rand(.1, .9), x = p.x0 + (p.x1 - p.x0) * u, y = p.y0 + (p.y1 - p.y0) * u, z = p.z0 + (p.z1 - p.z0) * u;
        if (y - b.y > 16 || hypot(x - b.x, z - b.z) < 6 || taken.some(o => hypot(o.x - x, o.y - y, o.z - z) < .25)) continue;
        taken.push({ x, y, z }); return { to: [x, y, z], onto: p };
      }
    }
    for (let k = 0; k < 14; k++) {
      const a = away + rand(-1.1, 1.1) * (k < 8 ? 1 : 3), d = rand(9, 24), x = b.x + sin(a) * d, z = b.z + cos(a) * d;
      if (town.open(x, z, .2)) return { to: [x, town.floor(x, z), z], onto: null };
    }
    return { to: [b.x + sin(away) * 14, b.y + 6, b.z + cos(away) * 14], onto: null };
  }
  private flush(town: Town, f: Flock, fx: number, fz: number, urgent: number) {
    const taken: { x: number; y: number; z: number }[] = []; let n = 0;
    for (const b of f.birds) {
      if (b.airborne || b.state === 'ready' || b.state === 'swim') continue;
      const d = hypot(b.x - fx, b.z - fz), away = atan2(b.x - fx, b.z - fz);
      if (d > 4 + urgent * .5 && Math.random() < .35) continue;
      const r = this.refuge(town, b, away, taken); b.takeOff(r.to, r.onto, min(.5, d * .07) * rand(.6, 1.4)); n++;
    }
    if (n) this.onFlush(fx, fz, n);
  }
  update(dt: number, town: Town, people: { x: number; z: number }[]) {
    const R = town.rider;
    for (const f of this.flocks) {
      let cx = 0, cz = 0, on = 0, boo: { x: number; z: number; v: number } | null = null;
      for (const b of f.birds) {
        b.update(dt, town, f);
        if (b.grounded || b.state === 'call') {
          cx += b.x; cz += b.z; on++;
          if (town.riding && abs(b.y - town.ctx.ride.y) < 2.5) {
            const dx = b.x - R.x, dz = b.z - R.z, d = hypot(dx, dz), ahead = R.v > .3 ? (dx * R.vx + dz * R.vz) / (d * R.v || 1) : 0;
            const near = this.species.wary + R.v * this.species.warySpeed * max(0, ahead);
            if (R.v > 1.6 && d < near) boo = { x: R.x, z: R.z, v: R.v };
            else if (d < near && d < 2.2) { if (d < .7) boo = { x: R.x, z: R.z, v: 1 }; else if (R.v > .2 || d < 1.2) b.hurry(atan2(dx, dz)); }
          }
          if (!b.perch) for (const o of people) { const dx = b.x - o.x, dz = b.z - o.z; if (abs(dx) < .9 && abs(dz) < .9 && dx * dx + dz * dz < .8) b.hurry(atan2(dx, dz)); }
        }
      }
      if (boo) this.flush(town, f, boo.x, boo.z, boo.v);
      if (on > f.birds.length * .6 && !f.perched) { const x = cx / on, z = cz / on; if (hypot(x - f.x, z - f.z) > 4) { f.x = x; f.z = z; } }
    }
  }
  draw(dt: number, town: Town) {
    const h = this.herd, o = town.origin; h.begin();
    for (const f of this.flocks) for (const b of f.birds) {
      const d = town.dist(b.x, b.y, b.z);
      if (d > 4 && !town.seen(b.x, b.y, b.z, .6)) continue;
      const at = h.add(b.coat, d); if (at < 0) continue;
      const p = b.posed(dt); p.x -= o.x; p.z -= o.z; poseBird(this.species.form, p, h.bones, at); p.x += o.x; p.z += o.z;
      if (b.carries) { const form = this.species.form, m = at + 4 * 12, a = h.bones, q = [0, form.neck.to[1] + form.bill.at[1] - .008, form.neck.to[2] + form.bill.at[2] + form.bill.len * .75]; const at3 = (r: number) => a[m + r * 4] * q[0] + a[m + r * 4 + 1] * q[1] + a[m + r * 4 + 2] * q[2] + a[m + r * 4 + 3]; this.onCarry(at3(0) + o.x, at3(1), at3(2) + o.z, b.yaw); }
    }
    h.end(o);
  }
}
