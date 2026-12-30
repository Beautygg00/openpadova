import { clamp, rnd, type Mix, type Strip } from './mix'; import { Pack } from './cuts'; import type { Now } from './now';

 
const HEAR = 12, STEP = 9,   HEEL = 21;
const dice = (id: number, salt: number) => { let h = Math.imul((id | 0) + 11 * salt, 2654435761) >>> 0; h ^= h >>> 15; return (Math.imul(h, 2246822519) >>> 0) / 4294967296; };
 
const chats = (p: any) => p.talking || p.gait === 'wcall' || p.mate || p.kid || dice(p.id, 3) < .36;
const heeled = (p: any) => p.woman && !p.child && dice(p.id, 5) < .15;
const speed = (p: any) => Math.hypot(p.vx ?? 0, p.vz ?? 0);
class Mouth { p: any = null; free = 0; next = 0; src: AudioBufferSourceNode | null = null; quiet = 0; constructor(public s: Strip) {} }
class Shoes { p: any = null; at = 0; left = false; constructor(public s: Strip) {} }

export class Mouths {
  private mouths: Mouth[] = []; private shoes: Shoes[] = []; private man = new Pack('man'); private woman = new Pack('woman'); private laugh = new Pack('laugh'); private tick = 0; private top: { p: any; v: number }[] = [];
    life = .4; said = 0; steps = 0;   closest = 99;
  constructor(private m: Mix, private need: (n: string) => boolean, voices: number, feet: number) { for (let k = 0; k < voices; k++) this.mouths.push(new Mouth(m.strip())); for (let k = 0; k < feet; k++) this.shoes.push(new Shoes(m.strip())); }
  private best(n: Now, far: number, ok: (p: any) => boolean, size: number, feet = false) {
    const e = n.ear, l = this.top; l.length = 0; if (!size) return l;   for (const p of n.people ?? []) { if (p.on === false || p.gone) continue; const dx = p.x - e.x, dz = p.z - e.z, d = dx * dx + dz * dz; const hard = feet && heeled(p); if (d > (hard ? HEEL * HEEL : far * far) || !ok(p)) continue; const v = (hard ? d * .15 : d) - (this.mouths.some(q => q.p === p) ? 20 : 0); if (l.length >= size && v >= l[l.length - 1].v) continue; let k = l.length; while (k > 0 && l[k - 1].v > v) k--; l.splice(k, 0, { p, v }); if (l.length > size) l.pop(); } return l;
  }
  frame(n: Now, t: number) {
    if (!n.people?.length && !this.mouths.some(q => q.p)) return;
    if (this.tick++ % 7 === 0) {
      const l = this.best(n, HEAR, chats, this.mouths.length); for (const q of this.mouths) if (q.p && !l.some(o => o.p === q.p)) { q.p = null; q.free = t + .4; q.s.hush(t); q.src?.stop(t + .3); q.src = null; }
      for (const { p } of l) { if (this.mouths.some(q => q.p === p)) continue; const q = this.mouths.find(q => !q.p && t > q.free); if (q) { q.p = p; q.next = t + rnd() * .9; } }
      const f = this.best(n, STEP, p => speed(p) > .5, this.shoes.length, true); for (const q of this.shoes) if (q.p && !f.some(o => o.p === q.p)) { q.p = null; q.s.hush(t); } for (const { p } of f) if (!this.shoes.some(q => q.p === p)) { const q = this.shoes.find(q => !q.p); if (q) { q.p = p; q.at = t + rnd() * .4; } }
    }
    for (const q of this.mouths) {
      const p = q.p; if (!p) continue; const small = p.child || p.scale < .8, tall = small ? 1.15 : p.woman ? 1.55 : 1.66, d = q.s.put(n.ear, p.x, (p.y ?? n.ear.y - 1.7) + tall, p.z, (.38 + .5 * this.life) * (1 + .3 * n.night) * clamp((HEAR - q.s.dist) / 5, 0, 1), 1.8, 12000, .22, t); if (p.talking || speed(p) > .4) this.closest = Math.min(this.closest, d);
      if (t < q.next) continue; if (this.mouths.reduce((s, o) => s + (o !== q && o.p && t < o.quiet ? 1 : 0), 0) > (this.life > .45 ? 1 : 0)) { q.next = t + .3 + rnd() * .8; continue; } const high = p.woman || small, name = rnd() < .09 ? this.laugh.next() : (high ? this.woman : this.man).next(); if (!this.need(name)) { q.next = t + .5; continue; }
       
      const rate = (small ? 1.24 : 1) * (.93 + .14 * dice(p.id, 7)); q.src = this.m.once(name, q.s.in, .8 + rnd() * .35, rate, t); const len = this.m.lib[name]!.duration / rate; q.quiet = t + len; q.next = t + len + (p.talking ? .4 + rnd() * 1.8 : 1 + rnd() * (9 - 5 * this.life)); this.said++;
    }
    for (const q of this.shoes) {
      const p = q.p; if (!p) continue; const v = speed(p); q.s.put(n.ear, p.x, n.ear.y - 1.65, p.z, (heeled(p) ? .62 * clamp((HEEL + 1 - q.s.dist) / 6) : .5 * clamp((STEP + 1 - q.s.dist) / 3)), heeled(p) ? 2.2 : 1.1, 11000, .4, t); if (t < q.at || v < .4) continue;
      const heels = heeled(p), run = v > 2.4, name = heels ? `heel${rnd() * 4 | 0}` : `s-${run ? 'run' : 'walk'}${rnd() * 10 | 0}`; if (!this.need(name)) { q.at = t + .5; continue; }
      this.m.once(name, q.s.in, (.75 + .2 * v) * (heels ? 1.1 : 1.2), (.92 + .16 * dice(p.id, 6)) * (q.left ? .985 : 1.015) * (.97 + rnd() * .06), t); q.left = !q.left; q.at = t + (run ? .34 : clamp(.74 / Math.max(.6, v) * .95, .4, .75)) * (.96 + rnd() * .08); this.steps++;
    }
  }
  busy() { return { voices: this.mouths.filter(q => q.p).length, steps: this.shoes.filter(q => q.p).length, said: this.said, closest: +this.closest.toFixed(1) }; }
}
