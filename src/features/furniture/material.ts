import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import { uniform } from '../../core/uniform';
const { Fn, If, attribute, cos, dot, float, floor, fract, length, max, min, mix, mod, normalize, positionGeometry, pow, sin, smoothstep, step, texture, transformNormalToView, uv, varying, vec2, vec3, vec4, clamp, cameraPosition, cameraProjectionMatrix, screenSize, cross } = TSL as any;
  export const GRID = 8; const RA = 1.5;
function grime() {
  const N = 128, d = new Uint8Array(N * N * 4), r = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const val = (x: number, y: number, p: number, q: number, s: number) => { const u = x / N * p, v = y / N * q, i = Math.floor(u), j = Math.floor(v); let f = u - i, g = v - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); const a = r(i % p, j % q, s), b = r((i + 1) % p, j % q, s), c = r(i % p, (j + 1) % q, s), e = r((i + 1) % p, (j + 1) % q, s); return (a * (1 - f) + b * f) * (1 - g) + (c * (1 - f) + e * f) * g; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; d[k] = 255 * (val(x, y, 4, 4, 1) * .5 + val(x, y, 9, 9, 2) * .3 + val(x, y, 21, 21, 3) * .2); d[k + 1] = 255 * (val(x, y, 32, 32, 4) * .5 + r(x, y, 5) * .5); d[k + 2] = 255 * (val(x, y, 28, 3, 6) * .6 + val(x, y, 60, 5, 7) * .4); d[k + 3] = 255 * (val(x, y, 16, 16, 8) * .6 + val(x, y, 40, 40, 9) * .4); }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function materials(ctx: Ctx, sheet: THREE.Texture) {
  const u = ctx.u as any, night = u.night ?? uniform(0), time = u.time, noise = grime(); const srgb = (c: any) => pow(c, vec3(2.2));
  const i0 = attribute('i0', 'vec4'), i1 = attribute('i1', 'vec4'), i2 = attribute('i2', 'vec4'), i3 = attribute('i3', 'vec4'), paint = attribute('paint', 'vec4'), kind = attribute('kind', 'vec4'), glow = floor(kind.y.mul(255).add(.5));
  const turned = (v: any) => { const c = cos(i0.w), s = sin(i0.w); return vec3(v.x.mul(c).add(v.z.mul(s)), v.y, v.z.mul(c).sub(v.x.mul(s))); };
  const lamp = Fn(() => {
    const o = vec3(0).toVar(), t = mod(time.sub(i3.y), max(i3.x, 1)).toVar(), g = i3.z, c = i3.w;
    If(glow.greaterThan(.5).and(glow.lessThan(5.5)), () => {
      const go = step(t, g), am = step(t, g.add(3.5)).sub(go), ra = step(i3.x.sub(RA), t), flash = step(g.sub(c), t).mul(go);
      If(glow.lessThan(1.5), () => { o.assign(vec3(3.2, .03, .01).mul(max(go.add(am).oneMinus(), 0))); })
        .ElseIf(glow.lessThan(2.5), () => { o.assign(vec3(2.6, .85, .005).mul(max(am, ra))); })
        .ElseIf(glow.lessThan(3.5), () => { o.assign(vec3(.01, 2.2, .8).mul(go)); })
        .ElseIf(glow.lessThan(4.5), () => { o.assign(vec3(2.4, .04, .02).mul(go.oneMinus())); })
        .Else(() => { o.assign(vec3(.02, 2, .6).mul(go.mul(max(flash.oneMinus(), step(.5, fract(time.mul(1.6))))))); });
    }).ElseIf(glow.greaterThan(29.5).and(glow.lessThan(30.5)), () => { o.assign(vec3(.82, .9, 1).mul(night).mul(11)); })
      .ElseIf(glow.greaterThan(30.5).and(glow.lessThan(31.5)), () => { o.assign(vec3(1, .56, .16).mul(night).mul(7).add(vec3(.02, .012, .003))); })
      .ElseIf(glow.greaterThan(32.5).and(glow.lessThan(33.5)), () => { o.assign(vec3(.1, .5, .2).mul(night.mul(.3).add(.03))); })
      .ElseIf(glow.greaterThan(33.5), () => { o.assign(vec3(2.6, 1.05, .02).mul(step(.5, fract(time.mul(.95).add(i2.w)))).mul(night.mul(1.4).add(.5))); });
    return o;
  })().toVar(), lit = varying(lamp);
  const place = Fn(() => { const p = positionGeometry.mul(i2.xyz).toVar(); const r = turned(p).toVar(); If(i3.x.lessThan(1), () => { r.x.addAssign(p.y.mul(i3.x)); r.z.addAssign(p.y.mul(i3.y)); }); return r.add(i0.xyz); });
  const own = step(.75, kind.w), has = varying(mix(step(.5, i1.w).mul(step(.25, kind.w)), float(1), own)), at = varying(uv().add(vec2(max(i1.w.sub(1), 0).mul(own.oneMinus()), 0)).div(GRID)), local = varying(vec4(positionGeometry.mul(i2.xyz), i2.w));
  const up = varying(turned(attribute('normal', 'vec3')).y), north = varying(turned(attribute('normal', 'vec3')).z.negate()), box = varying(step(31.5, glow).mul(step(glow, 32.5))), shining = varying(step(.5, glow));
  const base = Fn(() => {
    const n = texture(noise, vec2(local.x.add(local.z), local.y).mul(1.7).add(local.w.mul(7.3))).toVar(), f = texture(noise, vec2(local.x.sub(local.z).mul(4.1), local.y.mul(3.3)).add(local.w.mul(3.1))).toVar(), p = varying(paint), k = varying(kind);
    const c = srgb(p.xyz.mul(mix(vec3(1), varying(i1.xyz), k.z))).toVar(), pic = texture(sheet, at); c.assign(mix(c, pic.rgb, pic.a.mul(has)));
    const rough = p.w.add(f.r.sub(.5).mul(.22)).toVar(), plain = max(shining, has.mul(pic.a)).oneMinus().toVar(), ground = step(0, local.w).toVar();
    c.mulAssign(n.r.sub(.5).mul(.36).add(f.g.sub(.5).mul(.16)).add(1)); c.mulAssign(float(1).sub(smoothstep(.52, .74, n.b).mul(.24).mul(plain).mul(step(p.w, .82).mul(.75).add(.25))));
    const soft = step(p.w, .82), chip = smoothstep(.775, .8, f.a.add(n.r.mul(.16)).sub(.04).add(smoothstep(.7, 0, local.y).mul(.05).mul(ground))).mul(soft).mul(plain).mul(step(k.x, .7)).toVar();
    c.assign(mix(c, mix(vec3(.16, .06, .018), vec3(.22, .21, .2), step(.66, n.g)), chip)); rough.addAssign(chip.mul(.3));
    const foot = smoothstep(.3, 0, local.y).mul(ground).toVar(); c.assign(mix(c, vec3(.13, .052, .016), clamp(foot.mul(n.a.add(f.a.sub(.62)).mul(1.2)).mul(soft).mul(plain), 0, .7))); c.assign(mix(c, vec3(.075, .062, .048), clamp(foot.mul(n.r.add(f.a.mul(.5))).mul(.55), 0, .55)));
    c.assign(mix(c, vec3(.13, .118, .095), smoothstep(.6, 1, up).mul(.28)));
    const stone = soft.oneMinus(), moss = stone.mul(plain).mul(clamp(smoothstep(.4, 1, up).add(smoothstep(.2, 1, north).mul(.7)).add(smoothstep(.3, 0, local.y).mul(.6)), 0, 1)).mul(smoothstep(.38, .68, n.r.add(f.g.sub(.5).mul(.6)))); c.assign(mix(c, vec3(.052, .086, .02), moss.mul(.85))); rough.assign(mix(rough, float(.96), moss));
    return vec4(c, clamp(rough, .06, 1));
  });
  const look = (m: any) => { const c = base().toVar(); m.positionNode = place(); m.normalNode = transformNormalToView(normalize(varying(turned(attribute('normal', 'vec3'))))); m.colorNode = c.xyz; m.roughnessNode = c.w; m.metalnessNode = varying(kind).x; m.emissiveNode = lit.add(c.xyz.mul(box).mul(night.mul(1.9).add(.3))); return m; };
  const solid = look(new THREE.MeshStandardNodeMaterial()); solid.name = 'furniture';
  const sheer = look(new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })); sheer.name = 'furniture glass'; sheer.opacityNode = float(.2); sheer.roughnessNode = float(.1); sheer.metalnessNode = float(0);
  const h0 = attribute('h0', 'vec4'), h1 = attribute('h1', 'vec4'), halo = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } as any); halo.name = 'furniture halos';
  { const q = positionGeometry.xy, V = varying(float(0)); halo.positionNode = Fn(() => { const to = cameraPosition.sub(h0.xyz).toVar(), d = length(to).toVar(), f = to.div(d), r = normalize(cross(vec3(0, 1, 0), f)), top = cross(f, r), pix = d.mul(2).div(cameraProjectionMatrix.element(1).element(1).mul(screenSize.y)), s = max(h0.w, pix.mul(2.2)).toVar(); V.assign(h0.w.div(s).mul(smoothstep(1300, 900, d)).mul(smoothstep(2, 9, d))); return h0.xyz.add(f.mul(.35)).add(r.mul(q.x.mul(s))).add(top.mul(q.y.mul(s))).mul(step(.02, night)); })(); const l = length(varying(q)), k = max(l.oneMinus(), 0); halo.colorNode = h1.xyz.mul(k.mul(k).mul(k).mul(.55).add(smoothstep(.16, .02, l).mul(2.2))).mul(V).mul(night); halo.opacityNode = float(1); }
  return { solid, sheer, halo };
}
