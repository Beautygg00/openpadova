import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { uniform } from '../../core/uniform'; import { bitmap } from '../../core/image'; import { wettable } from '../weather/wet';
const { attribute, vec2, vec3, float, positionGeometry, positionWorld, normalWorldGeometry, texture, mix, select, max, min, abs, clamp, smoothstep, fract, floor, fwidth, normalize, cross, length, dot, pow, step, sin, varying, transformNormalToView, normalMap, int, uv, faceDirection, positionView, dFdx, dFdy } = TSL as any;
const N = 1024, D = 8;
export const linear = (c: any) => pow(c, vec3(2.2));
function stack(t: 'c' | 'n', srgb: boolean) {
  const a = new Uint8Array(N * N * 4 * D).fill(128), x = new THREE.DataArrayTexture(a, N, N, D); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.magFilter = THREE.LinearFilter; x.anisotropy = 8; if (srgb) x.colorSpace = THREE.SRGBColorSpace;
  const ready = Promise.all(Array.from({ length: D }, async (_, k) => { const b = await bitmap(new URL(`rail/${t}${k}.webp`, document.baseURI).href, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(N, N), g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(b, 0, 0, N, N); a.set(g.getImageData(0, 0, N, N).data, N * N * 4 * k); b.close?.(); })).then(() => { x.needsUpdate = true; }).catch(e => console.error('rail: pictures', e)); return { x, ready };
}
export type Mats = ReturnType<typeof materials>;
export function materials(ctx: Ctx) {
  const night = (ctx.u as any).night ?? uniform(0), px = uniform(.0015), C = stack('c', true), S = stack('n', false), tone = attribute('tone', 'vec4'), kind = attribute('kind', 'vec4'), P = positionGeometry;
  const solid = (own: 'still' | 'moving' = 'still') => {
    const m = new THREE.MeshStandardNodeMaterial(), layer = floor(kind.x.add(.5)), bed = step(7.5, layer), l = int(min(select(layer.greaterThan(7.5), float(2), layer), 7)), at = uv(), W = own === 'still' ? positionWorld : P, G = normalWorldGeometry;
    const pic = texture(C.x, at).depth(l), big = texture(S.x, vec2(W.x.add(W.z.mul(.63)), W.y.add(W.z.mul(.77))).div(83)).depth(int(5)).b, mid = texture(S.x, vec2(W.x.sub(W.z.mul(.7)), W.y.mul(1.3).add(W.x.mul(.4))).div(17)).depth(int(5)).b, run = texture(S.x, vec2(W.x.add(W.z.mul(.9)).div(23), W.y.div(90))).depth(int(5)).b;
    let c = linear(tone.rgb).mul(pic.rgb.div(.3)); const wall = smoothstep(.75, .3, abs(G.y)), old = step(layer, 3.5).max(step(6.5, layer).mul(step(layer, 7.5)));
     
    if (own === 'still') { c = c.mul(mix(1, mix(.62, 1.25, big), old)).mul(mix(1, mix(.8, 1.16, mid), old)); c = mix(c, c.mul(vec3(.42, .42, .4)), smoothstep(.55, .95, run).mul(wall).mul(old).mul(.75)); c = mix(c, vec3(dot(c, vec3(.33))).mul(vec3(.62, .8, .42)), smoothstep(.52, .8, mid.mul(big).mul(2)).mul(old).mul(wall).mul(.3)); }
     
    const u = at.x.mul(2.2), s = at.y.mul(2.2), w = max(length(vec2(dFdx(s), dFdy(s))), .001), one = s.div(.65), q = abs(fract(one).sub(.5)).mul(.65), half = float(.13), e = w.mul(.5).add(.008), across = smoothstep(half.add(e), half.sub(e), q), ends = smoothstep(1.3, 1.26, abs(u)), far = smoothstep(.12, .4, w), band = mix(across, float(.4), far).mul(ends).mul(bed), each = fract(sin(floor(one).mul(12.98)).mul(4375.5)), wood = step(.5, tone.g);
    const sleeper = mix(vec3(.24, .23, .21), vec3(.062, .05, .04), wood).mul(each.mul(.35).add(.8)).mul(mix(.75, 1.2, pic.g.div(.3).mul(.5))), rust = smoothstep(.5, 0, abs(abs(u).sub(.72)).sub(.05)).mul(.55), gravel = mix(vec3(.155, .14, .122).mul(pic.rgb.div(.3)), vec3(.13, .074, .042).mul(pic.g.div(.3)), rust).mul(mix(.75, 1.2, big)), shade = float(1).sub(smoothstep(half.add(.1), half, q).sub(across).max(0).mul(.5).mul(ends).mul(far.oneMinus()));
    c = mix(c, mix(gravel.mul(shade), sleeper, band), bed);
    m.colorNode = c.mul(tone.a.mul(.72).add(.28)); const nm = texture(S.x, at).depth(l), xy = vec2(nm.r.mul(2).sub(1), float(1).sub(nm.g.mul(2))).mul(mix(1, float(.25), band)), z = max(float(1).sub(dot(xy, xy)), .04).sqrt(); m.normalNode = normalMap(vec3(xy, z).mul(.5).add(.5)); const rough = kind.y.div(255); m.roughnessNode = clamp(rough.add(mid.sub(.5).mul(.14)), .05, 1); m.metalnessNode = kind.z.div(255); m.aoNode = tone.a;
    const g = kind.w.div(255);   m.emissiveNode = select(g.greaterThan(.5), linear(tone.rgb).mul(g.sub(.5).mul(2)).mul(night.mul(5).add(.6)), vec3(1, .84, .62).mul(g).mul(night.mul(2.4).add(.03)).mul(mix(.55, 1.4, mid))); wettable(m, { open: smoothstep(.35, .8, tone.a), rough: .42 }); return m;
  };
   
  const rope = (eye: any) => {
    const m = new THREE.MeshStandardNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false } as any), r = attribute('run', 'vec4'), R = attribute('thick', 'float'), d = length(P.sub(eye)), wide = max(R, d.mul(px).mul(.6)), v = varying(r.w), sideways = normalize(cross(r.xyz, normalize(eye.sub(P)))); m.positionNode = P.add(sideways.mul(r.w).mul(wide)); const te = varying(normalize(eye.sub(P))), sv = varying(sideways), cover = varying(R.div(wide));
    m.normalNode = transformNormalToView(normalize(sv.mul(v).add(te.mul(max(v.mul(v).oneMinus(), .0001).sqrt())))); m.colorNode = vec3(.06, .062, .058); m.opacityNode = pow(clamp(cover, 0, 1), .8); m.roughnessNode = float(.5); m.metalnessNode = float(.4); m.alphaTest = .02; wettable(m, false); return m;
  };
   
  const glass = () => { const m = new THREE.MeshPhysicalNodeMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false } as any), V = normalize(positionView.negate()), n = abs(dot(V, (TSL as any).normalView)), slant = pow(n.oneMinus(), 3); m.colorNode = linear(tone.rgb).mul(.55); m.opacityNode = mix(tone.a, float(.86), slant); m.roughnessNode = float(.06); m.metalnessNode = float(0); m.emissiveNode = linear(tone.rgb).mul(vec3(1, .97, .88)).mul(night).mul(.16); wettable(m, false); return m; };
   
  const sign = (t: THREE.Texture, shine = 1.1, clear = false) => { const m = new THREE.MeshStandardNodeMaterial({ side: clear ? THREE.DoubleSide : THREE.FrontSide, transparent: clear } as any), x = texture(t, uv()); m.colorNode = x.rgb; if (clear) { m.opacityNode = x.a; m.alphaTest = .05; } m.emissiveNode = x.rgb.mul(night).mul(shine); m.roughnessNode = float(.35); m.metalnessNode = float(0); wettable(m, false); return m; };
  return { solid: solid(), train: solid('moving'), rope, glass: glass(), sign, px, night, ready: Promise.all([C.ready, S.ready]) };
}
