import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { uniform } from '../../core/uniform';
const { attribute, vec2, vec3, float, positionWorld, normalWorld, texture, mix, max, min, abs, smoothstep, fract, floor, fwidth, step, dot } = TSL as any;
const N = 256;
function noise() {
  const d = new Uint8Array(N * N * 4), lat = (n: number, m: number, seed: number) => { const a = new Float32Array(n * m); let s = seed; for (let k = 0; k < a.length; k++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 1013 | 0; a[k] = (s >>> 8 & 65535) / 65535; } return (u: number, v: number) => { const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, p = f * f * (3 - 2 * f), q = g * g * (3 - 2 * g), at = (i: number, j: number) => a[(j % m) * n + i % n]; return (at(i, j) * (1 - p) + at(i + 1, j) * p) * (1 - q) + (at(i, j + 1) * (1 - p) + at(i + 1, j + 1) * p) * q; }; };
  const f = [lat(128, 128, 11), lat(32, 32, 37), lat(6, 6, 53), lat(17, 17, 71), lat(61, 3, 83), lat(127, 5, 97)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, k = (y * N + x) * 4; d[k] = 255 * f[0](u, v); d[k + 1] = 255 * f[1](u, v); d[k + 2] = 255 * (f[2](u, v) * .65 + f[3](u, v) * .35); d[k + 3] = 255 * Math.min(1, Math.max(0, (f[4](u, v) * .65 + f[5](u, v) * .35 - .25) * 1.9)); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const linear = (c: any) => c.pow(vec3(2.2));
export type Mats = ReturnType<typeof materials>;
export function materials(ctx: Ctx) {
  const night = (ctx.u as any).night ?? uniform(0), n = noise(), tone = attribute('tone', 'vec4'), P = positionWorld, side = abs(normalWorld.y).lessThan(.6), flat = abs(normalWorld.x).greaterThan(abs(normalWorld.z)).select(P.z, P.x), face = side.select(vec2(flat, P.y), P.xz);
  const concrete = new THREE.MeshStandardNodeMaterial({ metalness: 0 });
  { const grit = texture(n, face.div(2.3)).r, patch = texture(n, face.div(11)).g, big = texture(n, face.div(53)).b, run = texture(n, vec2(flat.div(9), P.y.div(46))).a, fine = texture(n, vec2(flat.div(2.1), P.y.div(21))).a, under = smoothstep(.3, .9, normalWorld.y.negate());
    let c = linear(tone.rgb).mul(mix(.86, 1.14, grit)).mul(mix(.76, 1.16, big)).mul(mix(.88, 1.1, patch));
    c = mix(c, c.mul(vec3(.42, .42, .4)), smoothstep(.42, .95, run).mul(side.select(.8, 0)));
    c = mix(c, c.mul(vec3(1.35, 1.36, 1.3)), smoothstep(.7, 1, fine).mul(smoothstep(.5, .8, patch)).mul(side.select(.5, 0)));
    c = mix(c, c.mul(vec3(.55, .6, .47)), smoothstep(.55, .85, patch.mul(big).mul(2)).mul(under.mul(.6).add(.15)));
    c = c.mul(under.mul(.3).oneMinus()); const form = smoothstep(.045, .01, abs(fract(P.y.div(.61)).sub(.5)).mul(.61)).mul(side.select(.12, 0)).mul(min(1, float(.03).div(max(fwidth(P.y), .001))));
    concrete.colorNode = c.mul(form.oneMinus()).mul(tone.a.mul(.7).add(.3)); concrete.roughnessNode = mix(.8, .97, patch); concrete.aoNode = tone.a; }
  const steel = new THREE.MeshStandardNodeMaterial({ metalness: .55 }); { const g = texture(n, face.div(.9)).g, b = texture(n, face.div(7)).b; steel.colorNode = linear(tone.rgb).mul(mix(.75, 1.1, g)).mul(mix(.8, 1.05, b)); steel.roughnessNode = mix(.45, .75, b); }
  const road = new THREE.MeshStandardNodeMaterial({ metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } as any);
  { const l = attribute('lane', 'vec4'), x = l.x, s = l.y, W = l.z, code = l.w.add(.5).floor(), shoulder = step(31.5, code), lanes = code.sub(shoulder.mul(32)), fx = max(fwidth(x), .001), fs = max(fwidth(s), .001);
    const line = (d: any, w: number) => smoothstep(float(w / 2).add(fx.mul(.6)), max(float(w / 2).sub(fx.mul(.6)), 0), abs(d)).mul(min(1, float(w).div(fx)));
    const left = mix(float(.45), W.sub(lanes.mul(3.65)).sub(.45), shoulder), right = W.sub(.45), lw = right.sub(left).div(max(lanes, 1)), q = x.sub(left).div(lw), k = floor(q.add(.5)), inside = step(.5, k).mul(step(k, lanes.sub(.5))), dLane = q.sub(k).mul(lw);
    const dash = smoothstep(fs.negate(), fs, abs(fract(s.div(9)).mul(9).sub(4.5)).sub(1)).oneMinus(), edges = max(line(x.sub(left), .2), line(x.sub(right), .2)), white = max(edges, line(dLane, .15).mul(inside).mul(mix(dash, float(.22), min(1, fs.div(4)))));
    const grit = texture(n, vec2(x, s).div(1.3)).r, patch = texture(n, vec2(x.div(9), s.div(37))).g, big = texture(n, vec2(x, s).div(61)).b, seam = texture(n, vec2(x.div(23), s.div(170))).a;
    const w = fract(q), lane = step(left, x).mul(step(x, right)), tracks = smoothstep(.17, .03, abs(abs(w.sub(.5)).sub(.27))).mul(lane), drip = smoothstep(.17, 0, abs(w.sub(.5))).mul(lane);
    let c = vec3(.075, .075, .078).mul(mix(.7, 1.3, grit)).mul(mix(.8, 1.2, big)); c = mix(c, c.mul(.8), smoothstep(.66, .72, patch)); c = c.mul(tracks.mul(.14).oneMinus()).mul(drip.mul(.25).oneMinus()); c = c.mul(smoothstep(.75, .95, seam).mul(.25).oneMinus());
    c = mix(c, vec3(.55, .56, .54), white.mul(mix(.6, .95, smoothstep(.2, .7, texture(n, vec2(x, s).div(.37)).g))));
    const near = smoothstep(.09, .06, abs(fract(s.div(18).add(.25)).sub(.5).mul(18))), dot_ = (d: any) => smoothstep(.07, .05, abs(d)).mul(near).mul(min(1, float(.14).div(fx))), red = dot_(x.sub(left).add(.16)), amber = dot_(x.sub(right).sub(.16)), mid = dot_(dLane).mul(inside), stud = max(red, max(amber, mid));
    const hue = vec3(.55, .03, .02).mul(red).add(vec3(.6, .3, .02).mul(amber)).add(vec3(.6, .62, .65).mul(mid));
    road.colorNode = mix(c, hue.add(.05), min(stud, 1)).mul(tone.a.mul(.6).add(.4)); road.roughnessNode = mix(mix(float(.86), float(.62), tracks.mul(.4)), float(.6), white); road.emissiveNode = hue.mul(night).mul(.9); }
  const lens = new THREE.MeshStandardNodeMaterial({ roughness: .4 }); lens.colorNode = vec3(.55, .55, .52); lens.emissiveNode = vec3(1, .86, .66).mul(night).mul(7);
  return { concrete, steel, road, lens, night, noise: n };
}
