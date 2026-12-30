import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import * as shared from '../../core/uniform'; import { BIRCH, IVY, LAYERS, LEAF, PINE, SIZE, SUMMER, TWIG } from './grow'; import { TABLE_W, type Loaded } from './load.worker';
const { Fn, attribute, cameraViewMatrix, cos, cross, dFdx, dFdy, Discard, dot, float, If, int, ivec2, length, log2, max, mix, normalize, positionLocal, positionViewDirection, positionWorld, screenCoordinate, select, sign, sin, smoothstep, texture, textureLoad, varyingProperty, vec2, vec3, vec4, vertexIndex, diffuseColor, normalView, frontFacing, interleavedGradientNoise, fwidth } = TSL as any;
class LeafLight extends (THREE as any).PhysicalLightingModel {
  constructor(private leaf: any, private through: any, private shine: any, private sunny: any) { super(); }
  direct({ lightDirection, lightColor: full, reflectedLight }: any) {
    const lightColor = full.mul(this.sunny), nl = normalView.dot(lightDirection), V = positionViewDirection, wrap = nl.add(.5).div(1.5).clamp(), hit = mix(nl.clamp(), wrap.mul(wrap).mul(.86).add(wrap.mul(.14)), this.leaf), back = V.dot(lightDirection.negate()).clamp(), thru = back.pow(5).mul(1.5).add(.34).mul(nl.mul(-.4).add(.6)).mul(this.leaf);
    reflectedLight.directDiffuse.addAssign(lightColor.mul(diffuseColor.rgb.mul(hit).add(this.through.mul(thru))).mul(1 / Math.PI)); const h = normalize(lightDirection.add(V)); reflectedLight.directSpecular.addAssign(lightColor.mul(normalView.dot(h).clamp().pow(22).mul(this.shine).mul(nl.clamp())));
  }
  indirectDiffuse(b: any) { super.indirectDiffuse(b); b.context.reflectedLight.indirectDiffuse.mulAssign(mix(vec3(1), vec3(2, 2.15, 1.3), this.leaf));   }
  indirectSpecular(b: any) { super.indirectSpecular(b); b.context.reflectedLight.indirectSpecular.mulAssign(mix(float(1), float(.18), this.leaf)); }
}
export class LeafMaterial extends THREE.MeshStandardNodeMaterial { leaf: any = float(1); through: any = vec3(0); shine: any = float(.02);   sunny: any = float(1); setupLightingModel() { return new LeafLight(this.leaf, this.through, this.shine, this.sunny) as any; } }
export interface Maps { color: THREE.DataArrayTexture; normal: THREE.DataArrayTexture; cut: THREE.DataTexture; table: THREE.DataTexture; stride: number;   summer: boolean }
export function maps(l: Loaded, summer = false): Maps {
  const color = new THREE.DataArrayTexture(l.color as any, l.size, l.size, LAYERS), normal = new THREE.DataArrayTexture(l.normal as any, l.size, l.size, LAYERS); color.colorSpace = THREE.SRGBColorSpace; normal.format = THREE.RGFormat;
  for (const t of [color, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; }
  const q = new Uint8Array(8 * LAYERS * 4); for (let k = 0; k < q.length; k++) q[k] = l.cut[k] * 255; const cut = new THREE.DataTexture(q, 8, LAYERS * 4, THREE.RedFormat); cut.magFilter = cut.minFilter = THREE.LinearFilter; cut.needsUpdate = true;
  const table = new THREE.DataTexture(l.table as any, TABLE_W, l.tableH, THREE.RGBAFormat, THREE.FloatType); table.magFilter = table.minFilter = THREE.NearestFilter; table.userData.still = true; table.needsUpdate = true; return { color, normal, cut, table, stride: l.stride, summer };
}
export const coverage = (m: Maps, a: any, uv: any, layer: any, blur = 0) => { const g = uv.mul(SIZE), l = log2(max(max(length(dFdx(g)), length(dFdy(g))), 1)).add(blur).clamp(0, 7), quarter = uv.y.fract().greaterThan(.5).select(2, 0).add(uv.x.fract().greaterThan(.5).select(1, 0)), row = float(layer).mul(4).add(quarter).add(.5).div(LAYERS * 4); return texture(m.cut, vec2(l.add(.5).div(8), row)).level(0).r; };
export const dither = (a: any, fade: any, many: boolean) => { const n = interleavedGradientNoise(screenCoordinate.xy); return a.mul(fade.greaterThanEqual(1).select(1, many ? fade.add(n.sub(.5).mul(.25)).clamp() : n.lessThan(fade).select(1, 0))); };
export const dressed = (layer: any, summer: boolean) => summer ? layer.greaterThanEqual(TWIG).and(layer.lessThan(LEAF)).select(layer.equal(TWIG + 2).or(layer.equal(TWIG + 5)).select(SUMMER + 1, SUMMER), layer) : layer;
export const pixel = shared.uniform(.0015);
const WET = .66;
export const bump = (N: any, uv: any, n: any, k: any) => { const p1 = dFdx(positionWorld), p2 = dFdy(positionWorld), u1 = dFdx(uv), u2 = dFdy(uv), s = sign(u1.x.mul(u2.y).sub(u2.x.mul(u1.y))), T = p1.mul(u2.y).sub(p2.mul(u1.y)).mul(s), B = p2.mul(u1.x).sub(p1.mul(u2.x)).mul(s), q = max(dot(T, T), dot(B, B)).max(1e-20).inverseSqrt(); return normalize(N.add(T.mul(q).mul(n.x.mul(k))).sub(B.mul(q).mul(n.y.mul(k)))); };
export const blow = (ctx: Ctx, at: any, p: any, flutter: any, own: any) => { const w = ctx.u.wind, t = ctx.u.time, v = length(w).min(4), h = p.y.max(0), gust = sin(dot(at.xz, w).mul(.06).sub(t.mul(1.1))).mul(.5).add(.5).mul(sin(t.mul(.37).add(at.x.mul(.013))).mul(.3).add(.7)), k = h.mul(h).mul(.00042).mul(gust.mul(1.4).add(.35)).add(sin(t.mul(1.7).add(at.x).add(at.z)).mul(h).mul(.0006).mul(v)), a = own.mul(37).add(at.x), f = sin(t.mul(own.mul(2).add(3.1)).add(a)).add(sin(t.mul(7.3).add(a.mul(1.7))).mul(.4)).mul(flutter).mul(gust.mul(.7).add(.35)).mul(v).mul(.021); return vec3(w.x.mul(k).add(f.mul(.8)), f, w.y.mul(k).add(f.mul(.6))); };
export function treeMaterial(ctx: Ctx, m: Maps, table: boolean, shadow = false) {
  const mat = new LeafMaterial({ side: THREE.DoubleSide, roughness: .82, metalness: 0 }), many = ((ctx.renderer as any).samples || 0) > 0, A = attribute('iA', 'vec4'), B = attribute('iB', 'vec4'), C = attribute('iC', 'vec4');
  const vN = varyingProperty('vec3', 'treeN'), vUv = varyingProperty('vec2', 'treeUv'), vS = varyingProperty('vec4', 'treeS'), vT = varyingProperty('vec4', 'treeT'), vH = varyingProperty('vec4', 'treeH');
  mat.positionNode = Fn(() => {
    let p: any, n: any, uv: any, s: any, wide: any, side: any;
    if (table) { const i = int(B.z.add(.5)).mul(m.stride).add(int(vertexIndex)).mul(3).toVar(), g = (k: number) => { const j = i.add(k); return textureLoad(m.table, ivec2(j.mod(TABLE_W), j.div(TABLE_W))); }, a = g(0).toVar(), b = g(1).toVar(), c = g(2).toVar(), l = length(b.xyz).toVar(); p = a.xyz; n = b.xyz; uv = c.xy; s = vec4(a.w, c.z, c.w, b.w); wide = l.lessThan(.7).select(l, 0); side = float(1); }
    else { const q = attribute('misc', 'vec4'), e = attribute('nor', 'vec4'); p = positionLocal; n = e.xyz; uv = attribute('uv', 'vec2'); s = vec4(q.xyz, q.w.mul(255)); wide = e.w.mul(e.w); side = sign(e.w); }
    s = s.toVar(); wide = wide.toVar(); const layer = dressed(s.w.add(.5).floor(), m.summer).toVar(), c = cos(A.w), d = sin(A.w), turn = (v: any) => vec3(v.x.mul(c).add(v.z.mul(d)), v.y, v.z.mul(c).sub(v.x.mul(d))), q = p.mul(vec3(B.y, B.x, B.y)).toVar(); q.x.addAssign(B.w.mul(q.y)); const r = turn(q).toVar();
    const own = fractOf(s.z.mul(7.13).add(A.x)); vUv.assign(uv); vS.assign(vec4(s.x, layer, C.w, s.z)); vT.assign(vec4(C.x.add(own.sub(.5).mul(.3)), C.y.mul(own.mul(.2).add(.9)), 1, 0));
    vH.assign(vec4(r.y, A.w.greaterThan(9).select(smoothstep(0, 14, r.y).mul(.35).add(.6), smoothstep(-.05, .5, r.y).mul(.3).add(.7)), fractOf(A.x.mul(.37).add(A.z.mul(.61))), length(r.xz)));
    r.addAssign(blow(ctx, A.xyz, r, s.y, s.z)); const gone = layer.greaterThanEqual(LEAF).and(layer.lessThan(IVY)).and(fractOf(s.z.mul(3.77).add(A.z)).lessThan(C.z)), at = A.xyz.add(r).toVar(), N = turn(n).toVar();
    const E = (shadow ? vec3(ctx.u.sunDir) : ctx.u.eye.sub(at)).toVar(), X = normalize(cross(N, E).add(1e-7)).mul(side), half = wide.mul(B.y), least = shadow ? float(.010) : length(E).mul(pixel).mul(.55), w = max(half, least); at.addAssign(wide.greaterThan(0).select(X.mul(w), vec3(0))); vT.z.assign(wide.greaterThan(0).select(half.div(w), 1));
    const twig = layer.greaterThanEqual(TWIG).and(layer.lessThan(LEAF)), dome = normalize(r.sub(vec3(0, float(4).mul(B.x), 0))); vN.assign(wide.greaterThan(0).select(X.mul(.92).add(normalize(E).mul(.42)), twig.select(N.mul(N.dot(E).greaterThanEqual(0).select(1, -1)), m.summer ? layer.greaterThanEqual(SUMMER).select(dome, N) : N)));
    return A.xyz.add(at.sub(A.xyz).mul(gone.select(0, 1)));
  })();
  const layer = vS.y.add(.5).floor(), leaf = layer.greaterThanEqual(LEAF).select(1, 0).toFloat(), twig = layer.greaterThanEqual(TWIG).and(layer.lessThan(LEAF)).select(1, 0).toFloat(), blur = table && !shadow ? .5 : 0, soft = (t: any) => blur ? t.bias(leaf.mul(blur)) : t, tex = soft(texture(m.color, vUv).depth(int(layer)));
  if (shadow) { mat.maskShadowNode = Fn(() => { const n = interleavedGradientNoise(screenCoordinate.xy); return tex.a.mul(vT.z).greaterThan(select(leaf.greaterThan(.5), coverage(m, tex.a, vUv, layer), n.mul(.9).add(.05))); })(); return mat; }
  const nm = soft(texture(m.normal, vUv).depth(int(layer))).xy.mul(2).sub(1), N = bump(normalize(vN), vUv, nm, mix(mix(float(1.35), float(1), twig), float(.75), leaf));
  const card = leaf.add(twig), flat = mix(float(1), smoothstep(.06, .24, normalize(cross(dFdx(positionWorld), dFdy(positionWorld))).dot(normalize(ctx.u.eye.sub(positionWorld))).abs()), card), g = vUv.mul(SIZE), lod = log2(max(max(length(dFdx(g)), length(dFdy(g))), .02));
  const seen = (t: any) => {
    const c = coverage(m, t.a, vUv, layer, blur), firm = t.a.sub(mix(1.05, c, flat)).div(fwidth(t.a).max(.004)).add(.5).clamp();
    const near = t.a.sub(.42).div(fwidth(t.a).max(.01)).add(.5).clamp(), fine = mix(near, t.a.mul(1.18), smoothstep(-.6, .5, lod)).mul(flat), a = mix(mix(float(1), fine, twig), firm, leaf).mul(vT.z).toVar(); if (many) a.addAssign(interleavedGradientNoise(screenCoordinate.xy.add(vec2(17, 3))).sub(.5).mul(.25).mul(a.greaterThan(.004).and(a.lessThan(.996)).select(1, 0)));
    a.assign(dither(a, vS.z, many)); Discard(a.lessThan(many ? .02 : .3)); return a; };
  const W = normalize(vN), bark = float(1).sub(card), wave = sin(positionWorld.x.mul(5.1).add(positionWorld.y.mul(2.3))).mul(sin(positionWorld.z.mul(4.7).sub(positionWorld.y.mul(1.7)))).mul(.5).add(sin(positionWorld.y.mul(11).add(positionWorld.x.mul(7))).mul(.2));
  mat.colorNode = Fn(() => {
    const t = tex.toVar(), a = seen(t), warm = vec3(vT.x.mul(.30).add(1), 1, float(1).sub(vT.x.mul(.22))), c = t.rgb.toVar(), y = vH.x, grey = t.g;
    c.assign(mix(c, vec3(.42, .165, .072).mul(grey.mul(7).add(.35).min(1.5)), layer.equal(PINE).select(smoothstep(4, 8, y).mul(.85), 0))); c.mulAssign(layer.equal(BIRCH).select(mix(float(.28), float(1), smoothstep(.1, 1.5, y.add(wave.mul(.7)))), 1));
    const damp = W.z.mul(-.8).add(W.x.mul(.25)).mul(.5).add(.5), foot = smoothstep(1.5, 0, y), much = damp.mul(.75).add(W.y.max(0).mul(.75)).add(foot.mul(.55)).add(wave.mul(.28)).add(vH.z.mul(.5)).sub(1.02).clamp().mul(1.7).min(.8).mul(bark).mul(layer.equal(BIRCH).or(layer.equal(PINE)).select(.35, 1)); c.assign(mix(c, mix(vec3(.105, .125, .040), vec3(.060, .082, .018), foot).mul(grey.mul(3.2).add(.55)), much));
    const wet = mix(vec3(.60, .58, .55), vec3(1), smoothstep(-.05, .42, y.add(wave.mul(.12)))); c.mulAssign(mix(wet, vec3(1), card)); c.mulAssign(mix(vH.y.mul(.3).add(.7), 1, card));   c.mulAssign(mix(float(WET), float(1), leaf));
    return vec4(c.mul(mix(vec3(1), warm, leaf.mul(.8).add(.2))).mul(mix(vT.y.mul(.6).add(.4), vT.y, leaf)).mul(mix(float(1), vS.x.mul(.38).add(.62), leaf)), a); })();
  mat.alphaToCoverage = true; mat.normalNode = cameraViewMatrix.mul(vec4(N, 0)).xyz; mat.aoNode = mix(vS.x.mul(vH.y).mul(.7).add(.3), vS.x.mul(.62).add(.38), leaf); mat.leaf = leaf; mat.through = diffuseColor.rgb.mul(vec3(1.7, 1.5, .55)).mul(vS.x.mul(.6).add(.4)); mat.shine = leaf.mul(.012).add(.006); return mat;
}
const fractOf = (v: any) => v.fract();
