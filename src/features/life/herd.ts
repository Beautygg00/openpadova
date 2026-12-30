import * as THREE from 'three/webgpu';
import * as TSL from 'three/tsl';
import { coatTexture } from './coats';
import type { Shape } from './shape';

const { Discard, Fn, abs, attribute, cameraPosition, cameraViewMatrix, dot, float, floor, fract, hash, int, interleavedGradientNoise, ivec2, max, mix, mx_noise_float, normalize, positionGeometry, normalGeometry, screenCoordinate, select, sin, smoothstep, step, textureLoad, varyingProperty, vec3, vec4, positionWorld, fwidth } = TSL as any;

 
const REACH = [7, 28, 110];
export const BONES = 18;

interface Level { g: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; mesh: THREE.Mesh; n: number }

export class Herd {
  group = new THREE.Group();
   
  readonly bones: Float32Array;
  private tex: THREE.DataTexture; private levels: Level[] = []; private rows = 0;

  constructor(name: string, make: (lod: number) => Shape, readonly capacity: number,   readonly size = 1) {
    this.group.name = `life ${name}`;
    this.bones = new Float32Array(BONES * 12 * capacity);
    this.tex = new THREE.DataTexture(this.bones, BONES * 3, capacity, THREE.RGBAFormat, THREE.FloatType); this.tex.needsUpdate = true;
    const mat = material(this.tex);
    for (let lod = 0; lod < 3; lod++) {
      const base = make(lod).geometry(), g = new THREE.InstancedBufferGeometry();
      for (const k of ['position', 'normal', 'skin', 'info']) g.setAttribute(k, base.getAttribute(k));
      g.setIndex(base.getIndex()); g.instanceCount = 0;
      const at = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('who', at);
      const mesh = new THREE.Mesh(g, mat); mesh.name = `life ${name} ${lod}`; mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = lod < 2; mesh.receiveShadow = lod === 0;
      this.group.add(mesh); this.levels.push({ g, at, mesh, n: 0 });
    }
  }

  begin() { this.rows = 0; for (const l of this.levels) l.n = 0; }
   
  add(coat: number, d: number, fade = 1): number {
    const k = d / Math.sqrt(this.size), lod = k < REACH[0] ? 0 : k < REACH[1] ? 1 : k < REACH[2] ? 2 : -1;
    if (lod < 0 || this.rows >= this.capacity) return -1;
    const l = this.levels[lod], a = l.at.array as Float32Array, row = this.rows++;
    a[l.n * 3] = row; a[l.n * 3 + 1] = coat; a[l.n * 3 + 2] = fade; l.n++;
    return row * BONES * 12;
  }
  end(origin: THREE.Vector3) {
    this.group.position.copy(origin);
    for (const l of this.levels) { l.g.instanceCount = l.n; l.mesh.visible = l.n > 0; if (l.n) { l.at.clearUpdateRanges(); l.at.addUpdateRange(0, l.n * 3); l.at.needsUpdate = true; } }
    if (this.rows) this.tex.needsUpdate = true;
  }
  dispose() {
    for (const level of this.levels) level.g.dispose();
    (this.levels[0].mesh.material as THREE.Material).dispose();
    this.tex.dispose();
  }
  get drawn() { return this.rows; }
}

function material(bones: THREE.DataTexture) {
  const m = new THREE.MeshStandardNodeMaterial() as any;
  const vN = varyingProperty('vec3', 'aN'), vInfo = varyingProperty('vec4', 'aI'), vWho = varyingProperty('vec3', 'aW'), vRest = varyingProperty('vec3', 'aR');
  m.positionNode = Fn(() => {
    const who = attribute('who', 'vec3'), skin = attribute('skin', 'vec3'), row = int(who.x).toVar();
    const fetch = (b: any, k: number) => textureLoad(bones, ivec2(int(b).mul(3).add(k), row));
    const r0 = mix(fetch(skin.y, 0), fetch(skin.x, 0), skin.z).toVar(), r1 = mix(fetch(skin.y, 1), fetch(skin.x, 1), skin.z).toVar(), r2 = mix(fetch(skin.y, 2), fetch(skin.x, 2), skin.z).toVar();
    const p = vec4(positionGeometry, 1).toVar(), n = normalGeometry.toVar();
    vInfo.assign(attribute('info', 'vec4')); vWho.assign(who); vRest.assign(positionGeometry);
    vN.assign(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)));
    return vec3(dot(r0, p), dot(r1, p), dot(r2, p));
  })();

  const zone = int(vInfo.x.add(.5)), u = vInfo.y, v = vInfo.z, row = int(vWho.y.add(.5));
  const A = textureLoad(coatTexture, ivec2(zone.mul(2), row)).toVar('coatA'), B = textureLoad(coatTexture, ivec2(zone.mul(2).add(1), row)).toVar('coatB');
  const pattern = int(A.w.add(.5)), is = (k: number) => pattern.equal(k), N = normalize(vN);
   
  const clear = (x: any) => smoothstep(.45, 1.2, fwidth(x)).oneMinus();
  m.colorNode = Fn(() => {
    Discard(interleavedGradientNoise(screenCoordinate.xy).greaterThan(vWho.z));
    const seed = float(vWho.x).mul(.371), p = vRest, a = A.xyz, b = B.xyz;
    const soft = mx_noise_float(p.mul(38).add(seed)).toVar(), fine = mx_noise_float(p.mul(230).add(seed)).mul(clear(p.x.add(p.y).add(p.z).mul(230))).toVar();
     
    const fu = u.mul(16).add(floor(v.mul(11)).mul(.5)), fv = v.mul(11), scale = smoothstep(.55, 1, fract(fu).add(abs(fract(fv).sub(.5)).mul(.7))).mul(clear(fu)).mul(clear(fv));
    let c: any = a.toVar('coat');
     
    c.assign(select(is(1), mix(a, b, smoothstep(.34, .72, v.add(soft.mul(.12)))), c));
     
    const bu = u.add(v.mul(-.26)).add(.1).add(soft.mul(.012));
    const stripe = (x: any, a: number, b: number) => smoothstep(a, a + .018, x).mul(smoothstep(b - .018, b, x).oneMinus());
    const bar = stripe(bu, .29, .40).add(stripe(bu, .55, .68)).mul(smoothstep(.12, .28, v));
    c.assign(select(is(2), mix(a, b, bar.add(smoothstep(.84, .9, u)).clamp(0, 1)), c));
     
    const cv = v.mul(7).add(u.mul(1.5)).add(soft.mul(.3)), cu = u.mul(19).add(floor(cv).mul(.5)).add(soft.mul(.4)), cell = floor(cu).mul(7).add(floor(cv).mul(113)).add(int(vWho.y).mul(1009));
    const dab = smoothstep(.34, .55, abs(fract(cu).sub(.5)).add(abs(fract(cv).sub(.5)))).oneMinus().mul(step(.3, hash(cell))).mul(clear(cu)).mul(smoothstep(.08, .3, v));
    c.assign(select(is(3), mix(a, b, dab.add(bar.mul(.75)).add(smoothstep(.84, .9, u)).clamp(0, 1)), c));
     
    const V = normalize(cameraPosition.sub(positionWorld)), face = max(dot(N, V), 0);
    const turn = smoothstep(.3, .75, face.mul(.5).add(soft.mul(.3)).add(float(.8).sub(u.mul(.75))).add(fine.mul(.2)));
    const sheen = mix(b, vec3(b.z.mul(.7).add(.015), b.x.mul(.3), b.y.mul(.9)), turn);
    c.assign(select(is(4), mix(a, sheen, smoothstep(.02, .3, u.add(soft.mul(.1))).mul(smoothstep(.7, 1.05, u.add(soft.mul(.12))).oneMinus()).mul(fine.mul(.35).add(.75)).clamp(0, 1)), c));
     
    c.assign(select(is(5), mix(a, b, smoothstep(.68, .72, u).mul(smoothstep(.92, .95, u).oneMinus())), c));
     
    const sp = mx_noise_float(p.mul(150).add(seed));
    c.assign(select(is(7), mix(a, b, smoothstep(.18, .38, sp).mul(clear(p.x.add(p.z).mul(150))).add(smoothstep(.0, .6, soft).mul(.35)).clamp(0, 1)), c));
    c.assign(select(is(8), mix(a, b, scale), c));
     
    c.assign(select(is(9), mix(a, b, smoothstep(.02, .1, mx_noise_float(p.mul(24).add(seed.mul(9.1))))), c));
     
    const hair = mx_noise_float(p.mul(vec3(420, 420, 90)).add(seed)).mul(clear(p.x.add(p.y).mul(420)));
    c.assign(select(is(10), mix(a, b, smoothstep(.55, .85, v.add(soft.mul(.2)).add(hair.mul(.15)))).mul(hair.mul(.5).add(soft.mul(.25)).add(1)), c));
     
    c.assign(select(is(11), mix(a, b, smoothstep(.1, .5, sin(u.mul(38).add(soft.mul(2.5))))), c));
     
    const white = vec3(.8, .8, .78);
    c.assign(select(is(12), mix(b, a, smoothstep(.34, .42, v.add(soft.mul(.04))).oneMinus().mul(smoothstep(.72, .8, u).oneMinus()).mul(smoothstep(.0, .1, u))), c));
    c.assign(select(is(13), mix(a, b, smoothstep(.6, .66, u).mul(smoothstep(.8, .86, u).oneMinus()).mul(step(.5, v))), c));
    const tips = smoothstep(.93, .95, u).mul(step(.45, fract(v.mul(3.2))));
    c.assign(select(is(14), mix(mix(a, b, smoothstep(.76, .8, u.add(v.mul(.05)).add(soft.mul(.02)))), white, tips.add(smoothstep(.92, .97, v).mul(smoothstep(.68, .74, u).oneMinus())).clamp(0, 1)), c));
    c.assign(select(is(15), mix(a, white, smoothstep(.965, .975, u).add(smoothstep(.88, .895, u).mul(smoothstep(.92, .935, u).oneMinus()).mul(step(v, .3))).clamp(0, 1)), c));
    c.assign(select(is(16), mix(a, white, smoothstep(.86, .9, v)), c));
     
    const band = (lo: number, hi: number) => smoothstep(lo, lo + .015, u).mul(smoothstep(hi - .015, hi, u).oneMinus()).mul(smoothstep(.55, .62, v));
    c.assign(select(is(17), mix(mix(a, b, band(.55, .72)), white, band(.52, .55).add(band(.72, .75))), c));
     
    c.assign(select(is(18), mix(a, b, smoothstep(.5, .58, v.add(soft.mul(.04))).mul(smoothstep(.18, .28, u)).mul(smoothstep(.7, .8, u).oneMinus())), c));
    c.assign(select(is(19), mix(a, b, smoothstep(.06, .12, u).mul(smoothstep(.45, .52, u.add(v.mul(.15))).oneMinus()).mul(smoothstep(.55, .65, v).oneMinus())), c));
    const feathered = step(float(pattern), 5.5).add(select(pattern.greaterThan(11), 1, 0)).add(select(is(9), 1, 0)).add(select(is(7), 1, 0)).clamp(0, 1);
     
    const long = zone.equal(4).or(zone.equal(5)), quill = smoothstep(.3, .5, abs(fract(u.mul(34)).sub(.5))).mul(clear(u.mul(34)));
    c.mulAssign(float(1).add(soft.mul(.09).add(fine.mul(.11)).sub(select(long, quill.mul(.16), scale.mul(.10))).mul(feathered)));
    return vec4(c.mul(vInfo.w), 1);
  })();
  const shimmer = is(4);
  m.roughnessNode = select(shimmer, float(.38), B.w);
  m.metalnessNode = select(shimmer, float(.45).mul(smoothstep(.0, .3, u)), 0);
  m.normalNode = normalize(cameraViewMatrix.mul(vec4(N, 0)).xyz);
  return m as THREE.MeshStandardNodeMaterial;
}
