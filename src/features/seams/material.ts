import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { noise } from '../ground/noise';
const { Fn, abs, attribute, cameraPosition, exp, float, length, max, mix, normalWorldGeometry, positionWorld, smoothstep, step, texture, varying, vec2, vec3, vec4 } = TSL as any; type N = any;
export function film(reach: number): THREE.Material {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, metalness: 0 }); m.name = 'seams'; m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; const hum = noise();
  const both = Fn(() => {
    const D: N = varying(attribute('dirt', 'vec4')).toVar(), W: N = positionWorld, n: N = normalWorldGeometry, along: N = W.x.mul(n.z).sub(W.z.mul(n.x)).toVar(), h: N = D.y.mul(.62).toVar(), at: N = vec2(along, W.y);
    const a: N = texture(hum, at.div(vec2(2.9, 1.9))).toVar(), b: N = texture(hum, at.div(vec2(.53, .47)).add(.3)).toVar(), c: N = texture(hum, vec2(along.div(11), .37)).toVar(), runs: N = texture(hum, vec2(along.div(.7), W.y.div(4.1))).toVar();
    const top: N = c.x.mul(.3).add(a.x.mul(.26)).add(.02).toVar(), body: N = smoothstep(top.add(.1), top.mul(.25), h.add(b.x.sub(.5).mul(.13)).add(runs.x.sub(.5).mul(.1))).toVar(), drops: N = smoothstep(.72, .86, b.w).mul(smoothstep(.6, .1, h)).mul(.5);
    const much: N = max(body.mul(.62), drops.mul(.4)).mul(D.z.mul(1.27)).mul(smoothstep(.62, .5, h)).toVar(), moss: N = smoothstep(.56, .72, a.y.mul(.5).add(c.y.mul(.35)).add(b.x.mul(.2))).mul(smoothstep(.2, .02, h.add(b.y.sub(.5).mul(.12)))).mul(D.z).toVar();
    const tone: N = mix(mix(vec3(.052, .044, .034), vec3(.092, .080, .062), b.y.mul(.7)), vec3(.036, .050, .014).mul(b.w.add(.55)), moss), dirt: N = max(much, moss.mul(.85)), shade: N = D.x.mul(.8), all: N = float(1).sub(dirt.oneMinus().mul(shade.oneMinus())).toVar();
    return vec4(tone.mul(dirt.div(max(all, .002))).mul(shade.mul(.6).oneMinus()), all.mul(smoothstep(reach, reach * .7, length(W.sub(cameraPosition)))));
  })().toVar();
  m.colorNode = both; m.roughnessNode = float(.95); void abs; void exp; void step; return m;
}
