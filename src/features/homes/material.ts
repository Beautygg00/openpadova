import * as THREE from 'three/webgpu'; import { pixels } from '../../core/image'; import * as TSL from 'three/tsl'; import { uniformArray } from '../../core/uniform'; import { across } from '../../core/windows';
type N = any;
const { Discard, Fn, If, abs, attribute, cameraPosition, cameraViewMatrix, ceil, clamp, cross, dot, exp, exp2, float, floor, fract, fwidth, log2, max, min, mix, normalize, positionLocal, positionWorld, pow, property, reflect, select, sin, smoothstep, specularColor, specularColorBlended, specularF90, step, texture, varying, vec2, vec3, vec4 } = TSL as N;
 
const LOOK: [number, number, number, number][] = [[1.2, .9, 1, 0], [.8, 1, 1, 0], [1.6, .5, .8, 0], [1.2, .3, .5, 0], [2.4, .7, .8, 0], [.9, 1, 1, 0], [3, 1, 1, -.08], [.99, 1, 1, 0], [1.2, 1, 1, 0], [1.2, .8, .9, 0], [1.6, .9, 1, 0], [2.4, .9, 1, -.3], [1.2, .9, 1, 0], [1.2, .2, .4, -.05]];
const LAYERS = 13;
export async function skins(base: string): Promise<THREE.DataArrayTexture> {
  const [p, q] = await Promise.all(['skin', 'skin2'].map(n => pixels(new URL(`homes/${n}.webp`, base).href))), SIZE = p.width, a = p.data, b = q.data, out = new Uint8Array(SIZE * SIZE * 4 * LAYERS);
  for (let l = 0; l < LAYERS; l++) for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const s = ((l * SIZE + SIZE - 1 - y) * SIZE + x) * 4, d = ((l * SIZE + y) * SIZE + x) * 4; out[d] = a[s]; out[d + 1] = a[s + 1]; out[d + 2] = b[s]; out[d + 3] = b[s + 1]; }
  const t = new THREE.DataArrayTexture(out, SIZE, SIZE, LAYERS); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function materials(tex: THREE.DataArrayTexture, u: { sunDir: N; sunColor: N; skyColor: N; night: N }) {
  const sun = u.sunDir, night = u.night, mat = new THREE.MeshStandardNodeMaterial(), info = varying(attribute('info', 'vec4') as N) as N, col = varying(attribute('color', 'vec4') as N) as N, nor = varying(attribute('normal', 'vec4') as N) as N, uv = varying(attribute('uv', 'vec2') as N) as N, pos = varying(positionLocal as N) as N;
  const look = uniformArray(LOOK.map(l => new THREE.Vector4(...l)), 'vec4') as N, oN = property('vec3', 'homeNormal') as N, oR = property('float', 'homeRough') as N, oE = property('vec3', 'homeGlow') as N, oA = property('float', 'homeLight') as N, oS = property('float', 'homeShine') as N;
   
  const room = Fn(([p, wh, v, s, ss]: N[]) => {
    const deep = float(3).add(s.mul(1.8)), x0 = float(-.6).sub(ss), x1 = wh.x.add(.5).add(s), y0 = float(-.9), y1 = wh.y.add(.25), d = v.z.negate().max(.05), tz = deep.div(d), tx = select(v.x.greaterThan(0), x1.sub(p.x), p.x.sub(x0)).div(abs(v.x).max(.001)), ty = select(v.y.greaterThan(0), y1.sub(p.y), p.y.sub(y0)).div(abs(v.y).max(.001)), t = min(tz, min(tx, ty)), q = p.add(v.xy.mul(t)), fall = exp(t.mul(d).mul(-.55)).mul(.85).add(.15), wallHit = step(tz, min(tx, ty));
    const c = select(ty.lessThan(min(tz, tx)), select(v.y.greaterThan(0), vec3(.75), vec3(.26, .22, .19)), mix(vec3(.64, .61, .55), vec3(.52, .55, .56), fract(s.mul(7.3)))).toVar(); c.mulAssign(mix(float(1), float(.45), step(.35, fract(q.x.mul(.45).add(s.mul(5)))).mul(step(.9, q.y)).mul(step(q.y, 1.7)).mul(wallHit))); c.mulAssign(mix(float(1), float(.35), step(q.y, .1).mul(wallHit))); return vec4(c, fall);
  });
  const shade = Fn(() => {
    const id = floor(info.x.mul(255).add(.5)).toVar(), N0 = normalize(nor.xyz).toVar(), up = abs(N0.y).greaterThan(.985), T = normalize(select(up, vec3(1, 0, 0), vec3(N0.z, 0, N0.x.negate()))).toVar(), B = cross(N0, T).toVar(), seed = info.w, glass = id.greaterThan(15.5).and(id.lessThan(27.5));
    const layer = select(id.greaterThan(12.5), float(3), id), L = look.element(min(id, float(13)).toInt()), p2 = vec2(dot(pos, T), dot(pos, B)), s = texture(tex, p2.div(L.x)).depth(layer.toInt()), big = texture(tex, p2.mul(vec2(.071, .053)).add(seed)).depth(4).z.mul(2), runs = texture(tex, vec2(p2.x.mul(.42), p2.y.mul(.03)).add(seed)).depth(4).z.mul(2), fine = texture(tex, vec2(p2.x.mul(1.3), p2.y.mul(.05))).depth(4).z.mul(2);
    const base = pow(col.xyz, vec3(2.2)).toVar(), dirt = col.w, n = s.xy.mul(2).sub(1).mul(L.y).toVar(), c = base.mul(mix(float(1), s.z.mul(2), L.z)).toVar(), rough = clamp(s.w.add(L.w), .2, 1).toVar(), glow = vec3(0).toVar(), shine = float(1).toVar(), light = nor.w.toVar();
    const eye = normalize(positionWorld.sub(cameraPosition)), v = vec3(dot(eye, T), dot(eye, B), dot(eye, N0));
    If(id.lessThan(13.5), () => {
       
      const wall = smoothstep(.75, .4, abs(N0.y)), north = smoothstep(.15, -.75, N0.z).mul(wall), roof = smoothstep(.985, .9, N0.y).mul(step(.3, N0.y)); c.mulAssign(big.sub(1).mul(.5).mul(dirt.mul(.7).add(.3)).add(1)); c.mulAssign(runs.sub(1).mul(.95).mul(dirt).mul(wall).add(1));
      const wet = info.y.mul(wall), drip = smoothstep(.94, 1.12, fine).mul(.85).add(.15).mul(pow(uv.y.clamp(0, 1), 2.2)).mul(wet); c.mulAssign(vec3(1).sub(vec3(.42, .43, .47).mul(drip)));
      const H = info.z.mul(10.2), y = uv.y.mul(H), foot = step(.002, info.z).mul(wall); c.mulAssign(float(1).sub(smoothstep(.55, 0, y.add(big.sub(1).mul(.5))).mul(foot).mul(.34)));
      const alga = north.mul(dirt).mul(smoothstep(.9, 1.2, big.add(runs).mul(.5).add(foot.mul(smoothstep(1.2, 0, y)).mul(.22)).add(wet.mul(.05)))).mul(.6); c.assign(mix(c, c.mul(vec3(.62, .74, .47)), alga));
      const moss = roof.mul(smoothstep(1.02, 1.22, big.add(s.z.mul(2).sub(1).mul(-.4)))).mul(smoothstep(.5, -.7, N0.z).mul(.6).add(.25)); c.assign(mix(c, vec3(.075, .095, .032), moss.mul(.75))); n.mulAssign(float(1).sub(moss.mul(.4))); If(id.greaterThan(12.5), () => { rough.assign(.48); });
    }).Else(() => {
      const wh = vec2(info.y, info.z).mul(5.1).toVar(), p = uv.mul(wh).toVar();
      If(id.lessThan(14.5), () => {  
        const w = fwidth(p.x).max(.004), f = abs(fract(p.x.div(.14)).sub(.5)).mul(.14); c.mulAssign(float(1).sub(smoothstep(w.add(.012), float(.004), f).mul(.4))); c.mulAssign(smoothstep(-.1, .4, p.y).mul(.35).add(.65)); rough.assign(.5);
      }).ElseIf(id.lessThan(15.5), () => {  
        const hw = wh.x, e = min(p.x, hw.sub(p.x)), px = min(abs(p.x.sub(hw.mul(.29))), abs(p.x.sub(hw.mul(.71)))), inL = smoothstep(.125, .115, px.sub(hw.mul(.21).sub(.125))).mul(smoothstep(.2, .21, p.y)).mul(smoothstep(.95, .94, p.y)), style = fract(seed.mul(5.3)), inG = smoothstep(.16, .17, e).mul(smoothstep(1.12, 1.13, p.y)).mul(smoothstep(wh.y.sub(.16), wh.y.sub(.17), p.y)).mul(step(.25, style)), r = room(p, wh, v, seed, fract(seed.mul(31)));
        c.mulAssign(float(1).sub(inL.mul(.22))); rough.assign(.38); c.assign(mix(c, r.xyz.mul(r.w).mul(.12).add(vec3(.03)), inG)); rough.assign(mix(rough, float(.12), inG)); c.assign(mix(c, vec3(.4, .4, .38), smoothstep(.12, .11, abs(p.x.sub(hw.mul(.5)))).mul(smoothstep(.02, .014, abs(p.y.sub(1.02)))))); c.mulAssign(smoothstep(0, .03, e).mul(.4).add(.6));
      }).ElseIf(id.greaterThan(29.5), () => {  
        const g = uv.mul(vec2(4, 9)), f = abs(fract(g).sub(.5)), but = step(f.x, .3).mul(step(f.y, .28)).mul(step(uv.y, .7)); c.assign(mix(base.mul(.8), vec3(.05), but.mul(.75))); c.assign(mix(c, vec3(.02), step(.76, uv.y).mul(step(fract(uv.y.mul(40)), .5)).mul(step(abs(uv.x.sub(.5)), .3)))); rough.assign(.35);
      }).ElseIf(id.greaterThan(28.5), () => { c.assign(vec3(.75)); glow.assign(base.mul(night).mul(3.2)); }).ElseIf(id.greaterThan(27.5), () => { const sl = fract(p2.y.mul(9)); c.assign(base.mul(sl.mul(.5).add(.3))); rough.assign(.8); }).Else(() => {  
        const pat = id.sub(16).toVar(), rs = seed.toVar(), w = wh.x, h = wh.y, px = fwidth(p).length().max(.002), x = p.x, y = p.y, ex = min(x, w.sub(x)), ey = min(y, h.sub(y)), line = (d: N, t: N) => smoothstep(t.add(px.mul(.6)), t.sub(px.mul(.6)), d), slim = step(col.x, .5), F = mix(float(.075), float(.05), slim), M = F.mul(.62);
        const bar = line(min(ex, ey), F).toVar(), join = float(0).toVar(), mul1 = abs(x.sub(w.mul(.5))), trans = h.mul(.7), tops = (q: N) => { bar.assign(max(bar, line(abs(y.sub(trans)), M).mul(q))); }, is = (k: number) => abs(pat.sub(k)).lessThan(.5);
        If(is(1), () => { tops(float(1)); }).ElseIf(is(2), () => { bar.assign(max(bar, line(mul1, M))); }).ElseIf(is(3), () => { bar.assign(max(bar, line(mul1, M))); tops(select(fract(rs.mul(0)).lessThan(.5), step(w.mul(.5), x), float(1))); })
          .ElseIf(is(4), () => { bar.assign(max(bar, line(abs(mul1.sub(w.mul(.21))), M))); }).ElseIf(is(5), () => { bar.assign(max(bar, line(abs(mul1.sub(w.mul(.21))), M))); tops(step(w.mul(.21), mul1)); }).ElseIf(is(6), () => { bar.assign(max(bar, line(abs(y.sub(h.mul(.5))), float(.032)))); })
          .ElseIf(is(8), () => { bar.assign(max(bar, line(mul1, F.mul(1.1)))); bar.assign(max(bar, line(y, float(.13)))); }).ElseIf(is(9), () => { const r = h.div(floor(h.div(.75)).max(2)); bar.assign(max(bar, line(abs(fract(y.div(r).add(.5)).sub(.5)).mul(r), M))); bar.assign(max(bar, line(mul1, M))); }).ElseIf(is(11), () => { const r = w.div(floor(w.div(1.05)).max(1)); bar.assign(max(bar, line(abs(fract(x.div(r).add(.5)).sub(.5)).mul(r), M))); });
         
        join.assign(line(abs(min(ex, ey).sub(F.mul(.55))), float(.004)).mul(smoothstep(.02, .006, px)));
        const r = room(p, wh, v, rs, fract(rs.mul(57.3))), inside = r.xyz.mul(r.w).mul(.24).add(.022).toVar(), k = fract(rs.mul(23.1)), lamp = r.xyz.mul(r.w).toVar(), fold = sin(x.mul(46).add(sin(x.mul(17)).mul(2))).mul(.12).add(.88), cloth = mix(vec3(.66, .65, .62), mix(vec3(.5, .45, .39), vec3(.34, .37, .42), step(.85, fract(rs.mul(91)))), step(.68, fract(rs.mul(91)))).toVar(), own = float(1).sub(slim);
         
        const drop = fract(rs.mul(7.7)), blind = step(.2, k).mul(step(k, .46)).mul(step(h.mul(drop.mul(.75).add(.1)), y)), slats = step(.46, k).mul(step(k, .58)), net = step(.58, k).mul(step(k, .78)).mul(own), aside = step(.78, k).mul(step(w.mul(.5).sub(w.mul(fract(rs.mul(3.3)).mul(.18).add(.1))), mul1)), cover = max(max(blind, slats.mul(.8)), max(net.mul(.8), aside)); cloth.mulAssign(select(slats.greaterThan(.5), smoothstep(.02, .1, fract(x.mul(9)).mul(.111).mul(9)).mul(.25).add(.72), select(blind.greaterThan(.5), float(.92), fold))); inside.assign(mix(inside, cloth.mul(.55), cover)); lamp.assign(mix(lamp, cloth.mul(.75), cover));
        const frost = is(7).or(is(9)); inside.assign(select(frost, vec3(.17, .19, .19).mul(big.mul(.3).add(.8)), inside)); lamp.assign(select(frost, vec3(.6), lamp));
        const lit = step(fract(rs.mul(41.7)), select(is(9), float(.95), float(.42))).mul(night).mul(1.55), tele = step(.92, fract(rs.mul(29.9))), warm = select(is(9), vec3(.9, .95, 1), mix(mix(vec3(1, .5, .19), vec3(1, .76, .46), fract(rs.mul(19.3))), vec3(.34, .5, .9), tele)), lx = x.sub(w.mul(fract(rs.mul(83.1)).mul(.7).add(.15))), ly = y.sub(h.mul(fract(rs.mul(47.3)).mul(.45).add(.35))), pool = exp(lx.mul(lx).add(ly.mul(ly).mul(.8)).mul(-2.1)).mul(1.15).add(.2), even = mix(float(.8), pool, cover);
        const frameC = base.mul(float(1).sub(join.mul(.5))).mul(smoothstep(0, .3, y).mul(.12).add(.88)), g = bar.oneMinus().toVar(); c.assign(mix(inside, frameC, bar)); rough.assign(mix(float(.045), float(.42), bar)); glow.assign(lamp.mul(warm).mul(lit).mul(g).mul(even).mul(fract(rs.mul(61.3)).pow(1.6).mul(1.6).add(.4)));
        const wob = vec2(fract(rs.mul(77.7).add(step(w.mul(.5), x).mul(.37))).sub(.5), fract(rs.mul(33.3)).sub(.5)).mul(.012); n.assign(mix(vec2(0), wob, g)); const rf = reflect(eye, normalize(N0.add(T.mul(wob.x.mul(.4))).add(B.mul(wob.y.mul(.4))))).toVar(), low = positionWorld.y.sub(cameraPosition.y).add(1.7).clamp(1.4, 40), o = across(positionWorld, N0, T, rf, low, px, u).toVar(), back = pow(float(1).sub(abs(dot(eye, N0))), 5).mul(.8).add(.2); glow.addAssign(o.xyz.mul(o.w).mul(back).mul(g)); shine.assign(mix(float(1), o.w.oneMinus().mul(4.4), g));
        If(is(10), () => { c.assign(vec3(.26, .27, .27).mul(big.mul(.4).add(.6))); glow.assign(vec3(0)); rough.assign(.6); shine.assign(1); });
      });
    });
    void glass; void sun; oN.assign(normalize(N0.add(T.mul(n.x)).add(B.mul(n.y)))); oR.assign(rough); oE.assign(glow); oA.assign(light); oS.assign(shine); return vec4(clamp(c, vec3(.012), vec3(.86)), 1);
  });
  mat.colorNode = shade(); mat.normalNode = Fn(() => normalize(cameraViewMatrix.mul(vec4(oN, 0)).xyz))(); mat.roughnessNode = oR; mat.metalnessNode = float(0); mat.emissiveNode = oE; mat.aoNode = oA; (mat as any).setupSpecular = () => { const f = oS.mul(.04); (specularColor as N).assign(vec3(f)); (specularColorBlended as N).assign(vec3(f)); (specularF90 as N).assign(clamp(oS, 0, 1)); };
   
  const inset = (positionLocal as N).sub((attribute('normal', 'vec4') as N).xyz.mul(.13)); mat.castShadowPositionNode = inset; const ghost = new THREE.MeshBasicNodeMaterial(); ghost.positionNode = vec3(0, -1e5, 0) as N; ghost.castShadowPositionNode = inset; ghost.colorWrite = false; ghost.depthWrite = false;
   
  const cut = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .5 }), kind = floor(info.x.mul(255).add(.5)), g = uv.mul(128);
  cut.colorNode = Fn(() => {
    const fw = fwidth(g), y = g.y, a = float(0).toVar();
     
    const bars = (v: N, t: number, w: N) => { const wide = w.max(.001), p = exp2(ceil(log2(wide.div(.24)).max(0))), d = abs(fract(v.div(p)).sub(.5)).mul(p); return step(d, max(float(t), wide.mul(.55))); };
    If(kind.lessThan(.5), () => { a.assign(max(bars(g.x, .075, fw.x), step(abs(y.sub(.05)), max(float(.02), fw.y.mul(.55))))); }).ElseIf(kind.lessThan(1.5), () => { a.assign(bars(y.mul(7), .12, fw.y.mul(7))); }).Else(() => { a.assign(max(bars(g.x, .06, fw.x), bars(y.mul(10), .06, fw.y.mul(10)))); });
    If(a.lessThan(.5), () => { Discard(); }); return vec4(pow(col.xyz, vec3(2.2)), 1);
  })();
   
  const glass = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .06, transparent: true, depthWrite: false }); glass.colorNode = pow(col.xyz, vec3(2.2)).mul(.5); glass.opacityNode = Fn(() => { const e = normalize(positionWorld.sub(cameraPosition)); return pow(float(1).sub(abs(dot(e, normalize(nor.xyz)))), 3).mul(.55).add(.24); })();
  return { mat, ghost, cut, glass };
}
