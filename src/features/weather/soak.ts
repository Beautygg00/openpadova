import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import type { Veil } from '../light/veil'; import { W } from './state'; import { darker, foot, hum, pools, rings, sheen, type Soak } from './wet'; import { mirror } from './mirror';
const { Fn, If, float, vec2, vec3, vec4, property, mix, max, min, smoothstep, dot, normalize, normalWorld, positionWorld, cameraPosition, cameraViewMatrix, diffuseColor, diffuseContribution, roughness, metalness } = TSL as any;
 
export const SOAK = { face: .62, lee: .22, rough: .36, still: .045, blur: [.008, .06],   thin: .4, fresnel: 3.1 };
const how = (m: any): Soak | false => { const s = m.userData?.soak; if (s !== undefined) return s; if (m.name === 'ground') return { pool: true }; return m.isMeshBasicNodeMaterial || m.transparent && m.depthWrite === false ? false : {}; };
let done = false;
export function soaked(ctx: Ctx, veil: Veil) {
  if (done || ctx.params.get('wet') === '0') return; done = true; const M = THREE.MeshStandardNodeMaterial.prototype as any, L = (THREE as any).PhysicalLightingModel.prototype, { setupVariants, setupNormal, customProgramCacheKey } = M, { indirectSpecular, direct } = L, time = ctx.u.time, damp = property('float', 'soakDamp'), water = property('float', 'soakWater'), low = (h: Soak) => h.pool === true ? float(.35) : float(h.pool);
  M.customProgramCacheKey = function () { const h = how(this); return `${customProgramCacheKey.call(this)} ${h ? h.pool ? 'pool' : 'wet' : 'dry'}`; };
  M.setupVariants = function (b: any) {
    setupVariants.call(this, b); const h = how(this); if (!h) return; damp.assign(0); water.assign(0);
    If(W.wet.greaterThan(.004), () => {
      const n = normalWorld, up = smoothstep(.12, .75, n.y).toVar(), open = h.open === undefined ? float(1) : float(h.open);
      if (h.pool) { damp.assign(W.wet.mul(open)); water.assign(pools(positionWorld.xz, low(h)).mul(smoothstep(.8, .95, n.y)).mul(open)); }
      else {   const along = dot(positionWorld.xz, vec2(n.z.negate(), n.x)), runs = hum(vec2(along.mul(1.9), positionWorld.y.mul(.16))).mul(.65).add(hum(vec2(along.mul(7), positionWorld.y.mul(.5))).mul(.35)), wind = dot(n.xz, normalize(W.gust)).negate().mul(.5).add(.5), wall = mix(SOAK.lee, SOAK.face, wind.mul(wind)).mul(smoothstep(.2, .75, runs.add(W.wet.mul(.25)))).mul(1.25), under = smoothstep(-.6, -.1, n.y); damp.assign(W.wet.mul(mix(wall.mul(under), 1, up)).mul(open)); }
      const porous = smoothstep(.3, .85, roughness).mul(metalness.oneMinus()).toVar(); diffuseColor.rgb.assign(darker(diffuseColor.rgb, damp.mul(porous))); diffuseColor.rgb.mulAssign(water.mul(-.35).add(1));
      roughness.assign(mix(roughness, min(roughness, h.pool ? float(h.rough ?? SOAK.rough).mul(.74) : h.rough ?? SOAK.rough), damp.mul(mix(.55, 1, up)))); roughness.assign(mix(roughness, SOAK.still, water)); metalness.mulAssign(water.oneMinus());
      this.setupSpecular(b); diffuseContribution.assign(diffuseColor.rgb.mul(metalness.oneMinus()));
    });
  };
  M.setupNormal = function (b: any) {
    const n = setupNormal.call(this, b), h = how(this); if (!h || !h.pool) return n;
    return Fn(() => { const v = vec3(n).toVar(); If(W.wet.greaterThan(.004), () => { const xz = positionWorld.xz, w = pools(xz, low(h)).toVar(), lean = rings(xz, time, foot(xz)).mul(w.mul(.75).add(.1)), flat = cameraViewMatrix.mul(vec4(normalize(vec3(lean.x, 1, lean.y)), 0)).xyz;   v.assign(normalize(mix(v, flat, max(w, W.wet.mul(.3))))); }); return v; })();
  };
   
  const A = (THREE as any).AmbientLightNode.prototype; A.setup = function (b: any) { const c = this.colorNode; b.context.irradiance.addAssign(c); const h = how(b.material), one = c.div(Math.PI).mul(h && b.context.lightingModel instanceof (THREE as any).PhysicalLightingModel ? damp.mul(.9).oneMinus() : 1).toVar(); b.context.lightingModel.indirectRadiance(() => one, b); };
   
  L.direct = function (q: any, b: any) { direct.call(this, q, b); const h = how(b.material); if (!h || !h.pool) return; const s = q.reflectedLight.directSpecular, most = max(s.r, max(s.g, s.b)), px = foot(positionWorld.xz), grain = mix(hum(positionWorld.xz.mul(38)).mul(.7).add(hum(positionWorld.xz.mul(9)).mul(.6)), .65, smoothstep(.008, .035, px)); s.assign(s.mul(mix(1, float(.2).mul(grain.mul(1.25).add(.1)).div(most.mul(.34).add(1)), damp))); };
   
  L.indirectSpecular = function (b: any) {
    const h = how(b.material); if (!h || !h.pool || this.clearcoat) return indirectSpecular.call(this, b); const { radiance, reflectedLight: R } = b.context, sheet = vec3(0).toVar(), took = float(0).toVar();
    If(damp.greaterThan(.05).and(normalWorld.y.greaterThan(.75)), () => {
      const p = positionWorld, v = normalize(p.sub(cameraPosition)).toVar(), px = foot(p.xz).toVar(), fine = mix(hum(p.xz.mul(52)), .5, smoothstep(.006, .025, px)).toVar(), grain = fine.mul(.6).add(mix(hum(p.xz.mul(11)), .5, smoothstep(.03, .12, px)).mul(.4)).toVar(), film = sheen(p.xz, low(h), px).mul(damp).toVar(), clear = max(water, film.mul(.7)).toVar(), n = normalize(mix(normalWorld, vec3(0, 1, 0), mix(.9, .97, film).mul(water.oneMinus()))).toVar(), r = v.sub(n.mul(dot(v, n).mul(2))).toVar(); r.y.assign(max(r.y, .012)); r.assign(normalize(r));
      const c = dot(v, n).negate().clamp(0, 1), F = c.oneMinus().pow(SOAK.fresnel).mul(.94).add(.06), k = F.mul(mix(mix(SOAK.thin, .92, film).mul(grain.mul(.7).mul(film.oneMinus()).add(film.mul(.35)).add(.65)), 1, water)).mul(smoothstep(.05, .5, damp)).mul(  ctx.quality === 'low' ? .55 : 1).clamp(0, 1).toVar();
       
      const sky = radiance.div(max(veil.fill, 1)).toVar(); sheet.assign(sky); if (ctx.quality !== 'low') { const s = mirror.look(p.add(vec3(0, .03, 0)), r, mix(SOAK.blur[1], SOAK.blur[0], clear), grain).toVar(); sheet.assign(sky.mul(s.a.oneMinus()).add(s.rgb)); sheet.addAssign(mirror.streak(p).mul(mix(grain.mul(1.5).add(.25), 1, clear.mul(.7)))); } else sheet.addAssign(mirror.few(p).mul(mix(grain.mul(1.5).add(.25), 1, clear.mul(.7))));
      sheet.mulAssign(k); took.assign(smoothstep(.05, .5, damp)); R.directDiffuse.mulAssign(k.oneMinus()); R.indirectDiffuse.mulAssign(k.oneMinus()); radiance.mulAssign(took.oneMinus());
    }); indirectSpecular.call(this, b);   R.directSpecular.addAssign(sheet);
  };
}
