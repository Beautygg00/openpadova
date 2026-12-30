import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { WATER } from '../../core/tile';
import { uniform } from '../../core/uniform';
import type { Town } from './town';
const { Fn, attribute, cameraPosition, distance, cos, cross, float, mix, normalize, positionGeometry, sin, smoothstep, vec3, abs, max } = TSL as any;
const COUNT = 2600;
const FROM = 14.8, FULL = 15.25, DOWN = 16.35, GONE = 16.7;
export class Murmuration {
  mesh: THREE.Mesh; private centre = uniform(new THREE.Vector3()); private time = uniform(0); private show = uniform(0);
  private placed = false; private wait = 0;
  constructor(private town: Town) {
    const g = new THREE.InstancedBufferGeometry(), v = [0, 0, .11, .025, 0, 0, -.025, 0, 0, 0, 0, -.09, 0, .02, 0, .2, 0, -.035, -.2, 0, -.035, 0, 0, .04, 0, 0, -.035];
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 4, 1, 0, 2, 4, 1, 4, 3, 4, 2, 3, 7, 5, 8, 7, 8, 6]);
    const seed = new Float32Array(COUNT * 4); let s = 12345; const r = () => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let k = 0; k < COUNT; k++) {
      let x, y, z; do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
      seed.set([x, y, z, r()], k * 4);
    }
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = COUNT;
    const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }) as any, T = this.time, C = this.centre;
    const path = (t: any) => vec3(sin(t.mul(.11)).mul(55).add(sin(t.mul(.29).add(1)).mul(22)), sin(t.mul(.23)).mul(9).add(sin(t.mul(.41).add(2)).mul(5)), cos(t.mul(.085)).mul(45).add(sin(t.mul(.21).add(3)).mul(20)));
    const place = (t: any, sd: any) => {
      const late = sd.w.mul(sin(t.mul(.13)).mul(3.2).add(3.6)), q = t.sub(late);
      const breathe = sin(q.mul(.37)).mul(.4).add(1), flat = sin(q.mul(.19).add(1.7)).mul(.3).add(.45);
      const a = q.mul(.31), ca = cos(a), sa = sin(a);
      const e = vec3(sd.x.mul(21).mul(breathe), sd.y.mul(12).mul(flat), sd.z.mul(9).mul(float(2).sub(breathe)));
      const turned = vec3(e.x.mul(ca).add(e.z.mul(sa)), e.y, e.z.mul(ca).sub(e.x.mul(sa)));
      const w = vec3(sin(turned.z.mul(.21).add(q.mul(1.7))), sin(turned.x.mul(.17).add(turned.z.mul(.11)).add(q.mul(1.3))).mul(1.4), sin(turned.x.mul(.19).add(q.mul(1.1)))).mul(4.2);
      const own = vec3(sin(t.mul(2.1).add(sd.w.mul(43))), sin(t.mul(1.7).add(sd.w.mul(71))), cos(t.mul(1.9).add(sd.w.mul(29)))).mul(.7);
      return path(q).add(turned).add(w).add(own);
    };
    m.positionNode = Fn(() => {
      const sd = attribute('seed', 'vec4'), p = place(T, sd).toVar(), ahead = place(T.add(.12), sd), f = normalize(ahead.sub(p).add(vec3(.001, 0, 0))).toVar();
      const side = normalize(cross(vec3(0, 1, 0), f)).toVar(), up = cross(f, side);
      const l = positionGeometry.toVar(), tip = smoothstep(.02, .2, abs(l.x)), beat = sin(T.mul(34).add(sd.w.mul(90))).mul(smoothstep(-.2, .5, sin(T.mul(.9).add(sd.w.mul(17)))));
      l.y.addAssign(tip.mul(beat).mul(.09));
      const down = max(float(1).sub(this.show), 0);
      p.y.assign(mix(p.y, p.y.mul(.2).sub(C.y.mul(.0)).sub(40), down.mul(smoothstep(0, 1, down.mul(1.6).sub(sd.w.mul(.6))))));
      const grow = smoothstep(0, .04, this.show.sub(sd.w.mul(.9)).add(.05)).toVar();
      grow.mulAssign(smoothstep(14, 45, distance(C.add(p), cameraPosition)));
      return C.add(p).add(side.mul(l.x).add(up.mul(l.y)).add(f.mul(l.z)).mul(1.7).mul(grow));
    })();
    m.colorNode = vec3(.012, .011, .013);
    this.mesh = new THREE.Mesh(g, m); this.mesh.name = 'life murmuration'; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  private find() {
    const e = this.town.eye; let best = 1e9;
    for (let d = 40; d <= 520; d += 40) for (let a = 0; a < 24; a++) {
      const x = e.x + Math.sin(a / 24 * Math.PI * 2) * d, z = e.z + Math.cos(a / 24 * Math.PI * 2) * d;
      const W = this.town.ctx.world;
      if (d < best && [[0, 0], [30, 0], [-30, 0], [0, 30]].filter(o => W.surface(x + o[0], z + o[1]) === WATER).length >= 3 && W.height(x, z) < 30) { best = d; this.centre.value.set(x, this.town.water(x, z) + 48, z); this.placed = true; }
    }
  }
  update(dt: number) {
    const hour = this.town.ctx.hour ?? Number(this.town.ctx.params.get('hour') ?? 13), c = this.centre.value, e = this.town.eye;
    const k = hour < FROM || hour > GONE ? 0 : hour < FULL ? (hour - FROM) / (FULL - FROM) : hour > DOWN ? 1 - (hour - DOWN) / (GONE - DOWN) : 1;
    this.show.value = k; this.time.value += dt;
    if (k > 0 && (this.wait -= dt) < 0) { this.wait = 4; if (!this.placed || Math.hypot(c.x - e.x, c.z - e.z) > 900) { this.placed = false; this.find(); } }
    this.mesh.visible = k > 0 && this.placed;
  }
}
