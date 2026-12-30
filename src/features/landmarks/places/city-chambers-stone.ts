import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { still } from '../../../core/mesh'; import { across } from '../../../core/windows'; import { picture as load } from '../../../core/picture'; import { lean } from '../../../core/image'; import { Cutter, chambers, type Model } from './city-chambers-cut';
const { attribute, float, floor, Fn, fract, fwidth, max, min, mix, normalLocal, positionLocal, sin, cos, pow, sign, cross, dFdx, dFdy, normalize, reflect, saturate, positionView, normalView, normalWorld, positionWorld, cameraPosition, smoothstep, step, texture, vec2, vec3, dot } = TSL as any, BASE = `${import.meta.env.BASE_URL}landmarks/city-chambers/`;
async function models(file: string): Promise<Model[]> {
  const b = await (await fetch(BASE + file)).arrayBuffer(), h = new Uint32Array(b, 0, 1)[0], S = new Uint32Array(b, 4, h * 2); let o = 4 + h * 8; const out: Model[] = [];
  for (let k = 0; k < h; k++) { const n = S[k * 2], t = S[k * 2 + 1], P = new Int16Array(b, o, n * 4); o += n * 8; const N = new Int8Array(b, o, n * 4); o += n * 4; const U = new Uint16Array(b, o, n * 2); o += n * 4; const I = new Uint32Array(b, o, t * 3); o += t * 12; out.push({ P, N, U, I }); } return out;
}
async function picture(file: string) { const t = lean.on ? await load(BASE + file) : await new THREE.TextureLoader().loadAsync(BASE + file); if (lean.on) t.userData.whole = true;   t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; }
 
function stone(lm: any, light: any, walls: THREE.Texture, street: THREE.Texture | null) {
  const m = new THREE.MeshStandardNodeMaterial(); m.name = 'city chambers'; const q = attribute('uv', 'vec2'), lay = attribute('lay', 'vec4'), pane = attribute('pane', 'vec4'), P = positionLocal, N = normalLocal, T = (d: any) => texture(lm.map, d);
  const raw = Fn(() => { const a = texture(walls, q).rgb; return street ? mix(a, texture(street, q).rgb, step(.5, lay.x)) : a; })().toVar(), glass = smoothstep(1.1, 1.32, raw.b.div(raw.r.max(.002))).mul(float(1).sub(lay.y)).mul(step(N.y.abs(), .5)).toVar();
  const h = lay.w, room = step(.9, pane.z).mul(glass), leaded = step(.4, pane.z).mul(step(pane.z, .6)).mul(glass), own = (k: number) => fract(h.mul(k).add(.137)), u = pane.x, v = pane.y;
   
  const blind = room.mul(step(.42, own(17.3))).mul(smoothstep(.988, 1, v.add(own(41.7).mul(own(29.9)).mul(.8)).add(.06))), net = room.mul(step(.7, own(93.1))).mul(smoothstep(.49, .47, v));
  m.colorNode = Fn(() => {
     
    const lum = dot(raw, vec3(.3, .59, .11)), flank = float(1).sub(smoothstep(34.6, 36.3, P.z)).mul(step(P.y, 26.3)), frame = smoothstep(1.85, 2.3, raw.r.div(raw.b.max(.002))), thin = flank.mul(float(1).sub(frame)).mul(float(1).sub(glass)).mul(float(1).sub(smoothstep(.06, .3, lum))).mul(texture(lm.map, vec2(P.x.add(P.z), P.y).div(5.3)).r.mul(.5).add(.24)), worn = mix(raw, vec3(.3, .243, .197), thin).toVar();
    const c = mix(worn, vec3(dot(worn, vec3(.3, .59, .11))), float(.36).add(float(1).sub(lay.z.mul(1.275)).max(0).mul(.35))).mul(1.06).mul(lay.z.mul(1.275)).toVar(),   w = mix(vec2(P.x.add(P.z), P.y), P.xz, step(.7, normalLocal.y.abs())).toVar(), wide = max(fwidth(w.x), fwidth(w.y)).toVar(), near = float(1).sub(smoothstep(.004, .03, wide)), mid = float(1).sub(smoothstep(.03, .16, wide));
     
    const dirt = float(1).sub(lay.z).max(0), run = T(vec2(w.x.div(3.1), w.y.div(37))).b.sub(.5), g = T(w.div(vec2(.9, .55))).g.sub(.5).mul(.34).mul(mid).add(T(w.div(vec2(.21, .13))).g.sub(.5).mul(.36).mul(near)).add(T(w.div(7.3)).r.sub(.5).mul(.22)).add(run.mul(dirt.mul(.7).add(.12)));
     
    const row = floor(w.y.div(.36)), f = vec2(fract(w.x.div(.92).add(row.mul(.5)).add(fract(sin(row.mul(12.99)).mul(4375.5)).mul(.3))).mul(.92), fract(w.y.div(.36)).mul(.36)).toVar(), e = min(min(f.x, float(.92).sub(f.x)), min(f.y, float(.36).sub(f.y))), line = float(1).sub(smoothstep(.004, wide.mul(1.2).add(.009), e)).mul(float(1).sub(smoothstep(.03, .1, wide))).mul(lay.y), block = fract(sin(dot(vec2(floor(w.x.div(.92).add(row.mul(.5)).add(fract(sin(row.mul(12.99)).mul(4375.5)).mul(.3))), row), vec2(12.9898, 78.233))).mul(43758.5)).sub(.5).mul(.12).mul(lay.y);
     
    const foot = step(P.y, 1.4).mul(step(7.4, P.x.abs())).mul(float(1).sub(glass)).toVar(), gx = fract(w.x.div(1.45)).mul(1.45), gy = P.y.add(3.55).div(.74).fract().mul(.74), ge = min(min(gx, float(1.45).sub(gx)), min(gy, float(.74).sub(gy)));
    c.mulAssign(float(1).sub(foot.mul(float(1).sub(smoothstep(.004, wide.mul(1.2).add(.01), ge))).mul(.5))); c.assign(mix(c, vec3(dot(c, vec3(.3, .59, .11))).mul(vec3(.93, .9, .9)), foot.mul(.75))); c.mulAssign(T(w.div(.075)).g.sub(.5).mul(.55).mul(near).mul(foot).add(1));
    c.mulAssign(mix(g.add(1).add(block), float(1), glass)); c.mulAssign(float(1).sub(line.mul(.45))); const moss = smoothstep(.35, .85, N.y).mul(smoothstep(.05, .3, dirt)).mul(smoothstep(.35, .6, T(w.div(1.9)).g)).mul(.6); c.assign(mix(c, vec3(.075, .09, .04), moss)); 
    const dim = mix(raw.mul(.5), raw.mul(.24).add(vec3(.016, .013, .01).mul(v)), room).toVar(); dim.assign(mix(dim, raw.mul(.8), leaded)); dim.assign(mix(dim, vec3(.17, .168, .155).mul(sin(u.mul(71).add(h.mul(40))).mul(.13).add(.87)), net.mul(.75)));
    const hem = smoothstep(.0, .05, v.add(own(41.7).mul(own(29.9)).mul(.8)).sub(.94)); dim.assign(mix(dim, mix(vec3(.31, .295, .25), vec3(.25, .265, .26), step(.6, own(61.7))).mul(hem.mul(.3).add(.7)), blind)); return mix(c, dim, glass);
  })();
   
  m.normalNode = Fn(() => { const w = mix(vec2(P.x.add(P.z), P.y), P.xz, step(.7, normalLocal.y.abs())), wide = max(fwidth(w.x), fwidth(w.y)), d = mix(T(w.div(vec2(.43, .31))).g.mul(.003).add(T(w.div(vec2(.11, .09))).g.mul(.0012)).mul(float(1).sub(smoothstep(.003, .016, wide))), T(w.div(17)).r.mul(.012), glass).toVar(), N = normalView, px = dFdx(positionView), py = dFdy(positionView), a = cross(py, N), b = cross(N, px), det = dot(px, a), g = a.mul(dFdx(d)).add(b.mul(dFdy(d))).mul(sign(det)); const tilt = (k: number) => fract(sin(dot(vec2(step(.5, u), step(.66, v)), vec2(3.1, 7.7)).add(h.mul(90)).add(k)).mul(437.5)).sub(.5);   return normalize(normalize(det.abs().max(1e-9).mul(N).sub(g)).add(vec3(tilt(0), tilt(1), 0).mul(room).mul(.035))); })();
  m.roughnessNode = mix(float(.9), float(.07), glass); m.metalnessNode = float(0);
   
  m.emissiveNode = Fn(() => {
     
    const on = step(.45, h).mul(own(7.9).mul(.75).add(.3)), warm = mix(vec3(1, .58, .27), vec3(1, .78, .5), own(7.3)), q0 = vec2(u.sub(.5), v.sub(.74).mul(1.7)), lampy = q0.dot(q0).mul(-26).exp().mul(1.5), foot = smoothstep(.34, .3, v.add(T(vec2(u.mul(.21).add(h.mul(3)), .3)).r.sub(.5).mul(.5))).mul(.6), side = max(smoothstep(.17, .12, u), smoothstep(.83, .88, u)).mul(step(.35, own(23.1))).mul(sin(u.mul(140)).mul(.2).add(.5));
    const inside = float(.16).add(smoothstep(.1, 1, v).mul(.52)).add(lampy).mul(float(1).sub(foot)).mul(float(1).sub(side)), deep = mix(float(.5), mix(mix(inside, float(.5), net.mul(.6)), v.mul(.25).add(.34), blind), room);
    const flood = raw.mul(lay.z).mul(vec3(1, .74, .46)).mul(P.y.max(0).div(-26).exp().mul(.85).add(P.y.greaterThan(26).select(float(.42), float(.12)))).mul(N.y.mul(-.5).add(.7)).mul(float(1).sub(glass)).mul(step(P.z, 40)).mul(mix(float(.3), float(1), smoothstep(30, 36, P.z.add(P.y.greaterThan(26).select(float(80), float(0))))));
    const out = warm.mul(on).mul(glass).mul(deep).mul(.8).add(flood.mul(.8)).mul(lm.u.night).toVar();
     
    const day = float(1).sub(lm.u.night); out.addAssign(warm.mul(step(.8, h)).mul(room).mul(float(1).sub(blind)).mul(smoothstep(.2, 1, v).mul(.07).add(lampy.mul(.16))).mul(day));
    if (light) { const V = normalize(positionWorld.sub(cameraPosition)), F = normalWorld, R = normalize(reflect(V, F).add(vec3(T(P.xy.add(P.zz).div(13)).r.sub(.5), T(P.yx.add(P.zz).div(19)).r.sub(.5).mul(.7), 0).mul(.16)).add(vec3(own(5.1).sub(.5), own(3.7).sub(.5), own(4.3).sub(.5)).mul(.07))), a = across(positionWorld, F, vec3(F.z, 0, F.x.negate()), R, P.y.add(.5), fwidth(P.y).add(.002), light), sky = light.skyColor.mul(.36).mul(smoothstep(-.1, .9, R.y).mul(.5).add(.7)), fr = pow(float(1).sub(saturate(dot(V.negate(), F))), 4).mul(.7).add(.1); out.addAssign(mix(sky, a.xyz, a.w).mul(fr).mul(glass).mul(day.mul(.85).add(.15))); }
    return out;
  })();
  return m;
}
interface Kept { mesh?: THREE.Mesh; busy?: Promise<void> }
const nap = () => new Promise(o => setTimeout(o, 0));
 
export async function dress(name: string, shift: number) {
  const { feature } = await import('../index') as any; const kept: Kept[] = [{}, {}, {}]; let far: Promise<Model[]> | undefined, small: Promise<THREE.Texture> | undefined, mat: Promise<THREE.Material> | undefined;
  const build = async (lod: number) => {
    const lm = feature.mat, all = (window as any).scoot?.ctx?.u, light = all?.skyColor && all?.sunColor && all?.night ? all : null, get = lod ? (far ??= models('far.bin')) : models('near.bin'), look = lod ? (mat ??= (small ??= picture('small.jpg')).then(t => stone(lm, light, t, null))) : Promise.all([picture('walls.jpg'), picture('street.jpg')]).then(([a, b]) => stone(lm, light, a, b)), M = await get, src = M[lod === 1 ? 1 : 0], c = new Cutter(src, lod === 0 ? [.4516, .38] : lod === 1 ? [.1703, .2076] : [.1993, .8396], lod); let t = performance.now();
    for (const _ of chambers(c)) if (performance.now() - t > 5) { await nap(); t = performance.now(); }
    const a = c.done(), g = new THREE.BufferGeometry(); for (let k = 2; k < a.position.length; k += 3) a.position[k] += shift; g.setAttribute('position', new THREE.BufferAttribute(a.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(a.normal, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(a.uv, 2, true)); g.setAttribute('lay', new THREE.BufferAttribute(a.lay, 4, true)); g.setAttribute('pane', new THREE.BufferAttribute(a.pane, 4, true)); g.setIndex(new THREE.BufferAttribute(a.index, 1)); g.computeBoundingBox(); g.computeBoundingSphere();
    const o = new THREE.Mesh(still(g), await look); o.name = `${name} stone ${lod}`; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = lod < 2; (o as any).static = true; kept[lod].mesh = o; feature.stats.tris[o.name] = a.index.length / 3;
  };
  const look = () => { const s = feature.states?.find((s: any) => s.name === name); if (s) for (let k = 0; k < 3; k++) { const p = s.mesh[k], w = kept[k]; if (!p) continue; if (!w.mesh) { w.busy ??= build(k).catch(e => console.error('landmark city-chambers.ts, stone', k, e)); continue; } if (w.mesh.parent !== p) { p.add(w.mesh); w.mesh.updateMatrixWorld(true); } } };
  setInterval(look, 150);
}
