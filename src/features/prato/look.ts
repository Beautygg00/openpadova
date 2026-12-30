import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { heaven } from '../far/shared'; import { W, Y } from './fab';
const { Fn, attribute, abs, cameraPosition, cameraViewMatrix, clamp, cos, dot, exp, float, floor, fract, length, max, min, mix, normalize, normalLocal, positionLocal, positionWorld, pow, select, sin, smoothstep, step, texture, vec2, vec3, vec4, varying, normalWorldGeometry, normalWorld, transformNormalToView, atan, instanceIndex } = TSL as any;
/** Tileable noise: r cloudy, g fine, b vertical runs, a blotches. */
export function rumore() {
  const N = 256, d = new Uint8Array(N * N * 4), r = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const val = (x: number, y: number, p: number, q: number, s: number) => { const u = x / N * p, v = y / N * q, i = Math.floor(u), j = Math.floor(v); let f = u - i, g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = r(i % p, j % q, s), b = r((i + 1) % p, j % q, s), c = r(i % p, (j + 1) % q, s), e = r((i + 1) % p, (j + 1) % q, s); return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + e * f) * g; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = 255 * (val(x, y, 4, 4, 1) * .45 + val(x, y, 9, 9, 2) * .3 + val(x, y, 23, 23, 3) * .25); d[k + 1] = 255 * (val(x, y, 64, 64, 4) * .5 + val(x, y, 128, 128, 5) * .5); d[k + 2] = 255 * (val(x, y, 26, 2, 6) * .6 + val(x, y, 61, 5, 7) * .4); d[k + 3] = 255 * (val(x, y, 14, 14, 8) * .55 + val(x, y, 38, 38, 9) * .45); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function looks(ctx: Ctx, onde: THREE.Texture) {
  onde.wrapS = onde.wrapT = THREE.RepeatWrapping; const hum = rumore(), t = ctx.u.time, light = heaven(ctx), low = ctx.quality === 'low', S = (p: any) => texture(hum, p);
  // ---- stone, brick, slabs, iron: albedo from place and kind
  const tinta = attribute('tinta', 'vec4'), modo = attribute('modo', 'vec4');
  const colore = Fn(([p, n]: any[]) => {
    const m = modo.x, k = floor(m.add(.5)).toVar(), flat = smoothstep(.55, .8, abs(n.y)).toVar(), q = mix(vec2(p.x.mul(n.z).sub(p.z.mul(n.x)).add(modo.w.mul(7)), p.y), p.xz, flat).toVar(), a = S(q.div(5.1)).toVar(), b = S(q.div(1.3).add(.31)).toVar(), runs = S(vec2(q.x.div(2.6), p.y.div(9))).b, d = length(p.sub(cameraPosition)).toVar(), fine = smoothstep(45, 12, d).toVar();
    // Istrian stone: white-grey, warm patches, black crust running down, moss low on the water side
    const joint = smoothstep(.016, .005, modo.z.sub(abs(modo.y))).mul(fine.mul(.75).add(.1)), st = mix(vec3(.34, .325, .285), vec3(.50, .485, .44), a.r).mul(b.g.mul(.24).add(.84)).mul(mix(vec3(1.05, .99, .87), vec3(1), smoothstep(.3, .6, a.a))).toVar(); st.mulAssign(mix(1, .6, smoothstep(.5, .85, runs.add(a.r.sub(.5).mul(.6))).mul(flat.oneMinus()).mul(.42))); st.mulAssign(mix(1, .66, smoothstep(.55, .8, b.a.mul(.5).add(a.a.mul(.5))).mul(flat))); st.mulAssign(joint.oneMinus().mul(.75).add(.25));
    // brick wall: courses of 7 cm, mortar, stained; dark wet band with algae above the water
    const row = floor(p.y.div(.072)).toVar(), bu = modo.y.div(.27).add(fract(row.mul(.5))).toVar(), fy = fract(p.y.div(.072)), fx = fract(bu), mort = max(smoothstep(.13, .04, min(fy, fy.oneMinus())), smoothstep(.045, .015, min(fx, fx.oneMinus()))).mul(fine), h1 = fract(sin(floor(bu).mul(12.9898).add(row.mul(78.233))).mul(43758.5453)), brick = mix(mix(vec3(.30, .165, .105), vec3(.44, .29, .19), h1), vec3(.36, .33, .27), clamp(a.r.sub(.42).mul(3.4), 0, .8)).toVar(); brick.assign(mix(brick, vec3(.40, .37, .31), mort.mul(.75))); brick.mulAssign(b.g.mul(.35).add(.8)); brick.mulAssign(mix(1, .5, smoothstep(.5, .75, runs)));
    const wet = smoothstep(W + .62, W + .22, p.y.add(a.a.sub(.5).mul(.5)).add(runs.sub(.5).mul(.3))), slime = mix(vec3(.030, .040, .020), vec3(.075, .095, .035), b.a); brick.assign(mix(brick, slime, wet.mul(.9)));
    // slabs: rows along the bank, stones of uneven length
    const T = modo.z, r1 = floor(T.div(.56)), sh = fract(sin(r1.mul(41.7).add(modo.w)).mul(977.3)), su = modo.y.div(mix(.85, 1.25, sh)).add(sh.mul(9)), sx = fract(su), sy = fract(T.div(.56)), gap = max(smoothstep(.028, .010, min(sx, sx.oneMinus())), smoothstep(.04, .014, min(sy, sy.oneMinus()))).mul(smoothstep(60, 15, d)), h2 = fract(sin(floor(su).mul(17.13).add(r1.mul(57.31))).mul(24634.6)), slab = mix(vec3(.17, .163, .15), vec3(.29, .28, .255), h2.mul(.65).add(a.r.mul(.35))).mul(b.g.mul(.25).add(.85)).toVar(); slab.assign(mix(slab, mix(vec3(.09, .085, .07), vec3(.10, .13, .05), a.a), gap.mul(.8))); slab.mulAssign(mix(1, .8, smoothstep(.5, .7, a.a)));
    const iron = vec3(.022, .026, .024).mul(b.g.add(.5)), conc = mix(vec3(.32, .31, .29), vec3(.42, .41, .385), a.r).mul(b.g.mul(.25).add(.85)).mul(mix(1, .7, smoothstep(.5, .75, runs).mul(flat.oneMinus()))), green = mix(vec3(.035, .075, .018), vec3(.09, .16, .04), b.g.mul(.6).add(a.g.mul(.4)));
    const out = select(k.lessThan(.5), st, select(k.lessThan(1.5), brick, select(k.lessThan(2.5), slab, select(k.lessThan(3.5), iron, select(k.lessThan(4.5), conc, select(k.lessThan(5.5), green, select(k.lessThan(6.5), vec3(.012), vec3(.85, .82, .74)))))))).toVar();
    return out.mul(tinta.xyz.mul(2)).mul(mix(.35, 1, tinta.w));
  });
  const pietra = new THREE.MeshStandardNodeMaterial({ roughness: .86, side: THREE.DoubleSide }); pietra.name = 'prato'; pietra.colorNode = colore(positionWorld, normalWorldGeometry); (pietra as any).aoNode = tinta.w; pietra.roughnessNode = select(abs(modo.x.sub(1)).lessThan(.5), mix(.35, .92, smoothstep(W + .2, W + .6, positionWorld.y)), select(modo.x.greaterThan(2.5).and(modo.x.lessThan(3.5)), .5, select(modo.x.greaterThan(1.5).and(modo.x.lessThan(2.5)), 1, .92)));
  { const l = select(modo.x.greaterThan(6.5), vec3(1.0, .72, .38).mul(((ctx.u as any).night ?? float(0)).mul(6)), vec3(0)); (pietra as any).emissiveNode = l; }
  // ---- statues: soft grey-white stone, crust in the hollows, rain-washed tops, dark tears under them
  const forma = attribute('forma', 'vec4'), statua = new THREE.MeshStandardNodeMaterial({ roughness: .88 }); statua.name = 'statua';
  const corpo = Fn(([p, n, ao, cav, seed]: any[]) => {
    const q = vec2(p.x.mul(.8).add(p.z.mul(.6)).add(seed.mul(3.7)), p.y), a = S(q.div(1.9)).toVar(), b = S(q.div(.43)).toVar(), runs = S(vec2(q.x.div(.85), p.y.div(4.3).add(seed))).b.toVar(), up = clamp(n.y, -1, 1), deep = smoothstep(.05, .75, cav).toVar();
    const c = mix(vec3(.38, .362, .318), vec3(.505, .488, .444), a.r).mul(b.g.mul(.2).add(.88)).toVar(); c.mulAssign(mix(vec3(1.04, .985, .86), vec3(1), a.a));
    const tears = smoothstep(.48, .8, runs.add(a.a.sub(.5).mul(.6))).mul(smoothstep(.75, .1, up)); c.mulAssign(mix(vec3(1), vec3(.44, .43, .42), tears.mul(.55))); c.mulAssign(mix(vec3(1), vec3(.40, .385, .36), deep.mul(.95))); c.mulAssign(mix(1, .62, smoothstep(.0, -.6, up).mul(.8)));
    c.mulAssign(mix(vec3(1), vec3(.70, .69, .62), smoothstep(.52, .72, b.a).mul(smoothstep(.2, .8, up)).mul(.6))); return c.mul(mix(.5, 1, ao));
  });
  const seme = varying(TSL.modelWorldMatrix ? (TSL as any).modelWorldMatrix.element(3).x : float(0)); statua.colorNode = corpo(positionWorld, normalWorld, forma.x, forma.y, seme); (statua as any).aoNode = forma.x;
  if (!low) statua.normalNode = Fn(() => { const p = positionWorld, q = vec2(p.x.mul(.8).add(p.z.mul(.6)), p.y), e = .012, f = (v: any) => S(v.div(.31)).g.add(S(v.div(.9)).a.mul(1.2)), h = f(q), g = vec2(f(q.add(vec2(e, 0))).sub(h), f(q.add(vec2(0, e))).sub(h)), near = smoothstep(16, 5, length(p.sub(cameraPosition))); return transformNormalToView(normalize(normalLocal.add(vec3(g.x, g.y, g.x.negate()).mul(near.mul(.22))))); })();
  // ---- water
  const onda = (p: any, d: any) => { const k = smoothstep(260, 30, d), breath = texture(onde, p.div(61).add(t.mul(.003))).b; return texture(onde, p.div(1.7).sub(t.mul(.035))).xy.add(texture(onde, vec2(p.y, p.x).div(4.3).add(t.mul(.021))).xy).sub(1).mul(breath.mul(.9).add(.1)).mul(k).mul(.085); };
  const corpoAcqua = (p: any) => { const g = texture(onde, p.div(37)).b, sun = light.sun.mul(light.shade(vec3(p.x, W, p.y))).mul(max(light.dir.y, 0)); return mix(vec3(.050, .076, .056), vec3(.072, .102, .074), g).mul(light.flat.add(sun)).div(Math.PI); };
  const fres = (c: any) => float(.05).add(pow(float(1).sub(clamp(c, 0, 1)), 3.7).mul(.9));
  const acqua = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, depthWrite: false }); acqua.name = 'acqua';
  acqua.colorNode = Fn(() => {
    const P = positionWorld, w = P.sub(cameraPosition).toVar(), d = length(w).toVar(), view = w.div(d).toVar(), m = onda(P.xz, d).toVar(), N = normalize(vec3(m.x.negate(), 1, m.y.negate())), F = fres(dot(N, view.negate())).toVar(), r = view.sub(N.mul(dot(view, N).mul(2))).toVar(); r.y.assign(abs(r.y).add(.015)); const up = normalize(r).toVar(), clear = light.through(P), sky = mix(light.fog(up), light.sky(up, .12), clear.mul(clear)).toVar();
    // the rows of houses round the square: a warm band low in the mirror, broken into fronts
    const f = r.xz.div(max(length(r.xz), 1e-3)), at = P.xz.add(f.mul(105)), ang = atan(at.y.sub(8), at.x.sub(40)).mul(18), id = floor(ang), h = fract(sin(id.mul(91.17)).mul(4375.85)), el = r.y.div(max(length(r.xz), 1e-3)), top = mix(.13, .21, h), sunny = light.sun.mul(max(dot(vec3(f.x.negate(), 0, f.y.negate()), light.dir), 0).mul(.8).add(.06)), house = mix(mix(vec3(.46, .34, .20), vec3(.42, .21, .14), step(.5, fract(h.mul(7)))), vec3(.50, .46, .37), step(.66, h)).mul(light.flat.mul(.55).add(sunny)).div(Math.PI).mul(mix(.45, 1, smoothstep(.015, .05, el)));
    const wood = vec3(.035, .06, .022).mul(light.flat.add(light.sun.mul(.35))).div(Math.PI), mirror = mix(sky, mix(wood, house, smoothstep(12, 30, length(P.xz.sub(vec2(40, 8))))), smoothstep(top.add(.018), top.sub(.018), el).mul(smoothstep(150, 90, length(P.xz.sub(vec2(40, 8)))).mul(.92))), H = normalize(light.dir.sub(view)), z = vec2(H.x, H.z).div(max(H.y, .02)).add(m), glint = exp(dot(z, z).div(-.0018)).mul(5).mul(light.shade(P));
    return corpoAcqua(P.xz).mul(F.oneMinus()).add(mirror.add(light.sun.mul(glint)).mul(F));
  })();
  /** Upside-down copies below the water, drawn over it: what is mirrored there. `lit` gives the albedo. */
  const specchio = (albedo: (p: any, n: any) => any, side: THREE.Side = THREE.DoubleSide) => {
    const m = new THREE.MeshBasicNodeMaterial({ side }), real = varying(positionLocal), n0 = varying(normalLocal); m.name = 'specchio';
    m.positionNode = Fn(() => { const p = positionLocal, h = p.y.sub(W).toVar(), wob = sin(h.mul(5.3).add(t.mul(1.1)).add(p.x.mul(.9))).mul(.6).add(sin(h.mul(11.7).sub(t.mul(1.7)).add(p.z.mul(1.3))).mul(.4)).mul(min(h.mul(.022), .05)); return vec3(p.x.add(wob), float(W).sub(h), p.z.add(wob.mul(.6))); })();
    m.colorNode = Fn(() => {
      const P = positionWorld, e = cameraPosition, k = e.y.sub(W).div(max(e.y.sub(P.y), 1e-3)), w = P.sub(e), hit = e.add(w.mul(k)).toVar(), view = normalize(w), d = length(hit.sub(e)), mm = onda(hit.xz, d), F = fres(dot(normalize(vec3(mm.x.negate(), 1, mm.y.negate())), view.negate())), n = normalize(n0), a = albedo(real, n), sun = light.sun.mul(max(dot(n, light.dir), 0)).mul(light.shade(real)).mul(.55), lit = a.mul(sun.add(light.flat.mul(n.y.mul(.3).add(.6)))).div(Math.PI);
      return corpoAcqua(hit.xz).mul(F.oneMinus()).add(lit.mul(F));
    })(); return m;
  };
  const sPietra = specchio((p, n) => colore(p, n)), sStatua = specchio((p, n) => corpo(p, n, attribute('forma', 'vec4').x, attribute('forma', 'vec4').y, float(.3)), THREE.DoubleSide);
  const velo = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, colorWrite: false }); velo.name = 'pelo';
  // ---- fountain spray: ballistic drops, all in the vertex shader
  const spruzzo = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }); {
    const g0 = attribute('getto', 'vec4'), g1 = attribute('origine', 'vec4'), q = attribute('uv', 'vec2'), T = g1.w, s = fract(t.div(T).add(g0.w)), tt = s.mul(T), pos = g1.xyz.add(vec3(g0.x.mul(tt), g0.y.mul(tt).sub(tt.mul(tt).mul(4.9)), g0.z.mul(tt))), vel = vec3(g0.x, g0.y.sub(tt.mul(9.8)), g0.z), see = normalize(cameraPosition.sub(pos)), along = normalize(vel.add(vec3(0, .01, 0))), side = normalize(TSL.cross(along, see) as any), sz = mix(.022, .075, s), len = mix(.11, .20, s);
    spruzzo.positionNode = pos.add(side.mul(q.x.sub(.5).mul(sz.mul(2)))).add(along.mul(q.y.sub(.5).mul(len.mul(2)))); const fade = varying(smoothstep(0, .04, s).mul(smoothstep(1, .8, s)).mul(mix(.75, .4, s)));
    spruzzo.colorNode = light.flat.mul(.38).add(light.sun.mul(.16)); const e = q.sub(.5).mul(2); spruzzo.opacityNode = smoothstep(1, .1, length(e)).mul(fade);
  }
  return { pietra, statua, acqua, velo, sPietra, sStatua, spruzzo, hum, light };
}
export { Y };
