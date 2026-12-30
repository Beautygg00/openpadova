import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { SW, SH } from './air'; import { uniform } from '../../core/uniform';
const { Fn, If, float, vec2, vec3, vec4, texture, dot, exp, max, min, mix, clamp, smoothstep, length, positionWorld, cameraPosition, output, pow, sqrt } = TSL as any;
export const TUNE = { haze: [.000046, .000064, .0001], hazeTop: 700, murkTop: 1100, mist: .0029, mistTop: 48, river: .021, riverTop: 5.5, sea: 1.2, near: 55, drift: [1.4, -.6],   dust: .0011, dustFar: 460, cool: [.68, .79, .95], coolFar: [140, 2400] };
export class Veil {
  sky = new THREE.DataTexture(new Uint16Array(SW * SH * 4), SW, SH, THREE.RGBAFormat, THREE.HalfFloatType);
  sunDir: any; sun = uniform(new THREE.Vector3(1, 1, 1)); high = uniform(new THREE.Vector3(1, 1, 1)); glow = uniform(new THREE.Vector3(1, 1, 1)); flat = uniform(new THREE.Vector3(.3, .4, .5)); rim = uniform(new THREE.Vector4(.1, .1, .1, 0)); gain = uniform(1);   fill = uniform(1); night = uniform(0); dark = uniform(new THREE.Vector3()); low = uniform(new THREE.Vector3()); town = uniform(new THREE.Vector3());
    thick = uniform(1); hazy = uniform(1);   halo = uniform(1); murk = uniform(0);   mist = uniform(0); river = uniform(0);   gap = uniform(0); drift = uniform(new THREE.Vector2());   keyDir = uniform(new THREE.Vector3(0, 1, 0));
    lit: ((ro: any, rd: any, d: any) => any) | null = null;
    shafts: ((ro: any, rd: any, d: any) => any) | null = null;   gold = uniform(0);   depth = uniform(1);
  layer = (d: any) => mix(vec3(1), mix(vec3(...TUNE.cool as [number, number, number]), vec3(1), smoothstep(TUNE.coolFar[0], TUNE.coolFar[1], d)), this.depth);
  constructor(sunDir: any, public grain: THREE.DataTexture) { this.sunDir = sunDir; const s = this.sky; s.magFilter = s.minFilter = THREE.LinearFilter; s.wrapS = s.wrapT = THREE.ClampToEdgeWrapping; s.generateMipmaps = false; }
  air = (dir: any, glare = 1) => { const y = max(dir.y, 0), f = dir.xz.div(max(length(dir.xz), 1e-4)), sf = this.sunDir.xz.div(max(length(this.sunDir.xz), 1e-4)), c = dot(f, sf), u = c.oneMinus().mul(.5), v = sqrt(y), t = texture(this.sky, vec2(u.mul((SW - 1) / SW).add(.5 / SW), v.mul((SH - 1) / SH).add(.5 / SH))), m = clamp(dot(dir, this.sunDir), -1, 1), g = .78, ph = m.mul(m).add(1).mul(3 / (8 * Math.PI) * (1 - g * g) / (2 + g * g)).div(pow(m.mul(-2 * g).add(1 + g * g), 1.5)); return t.rgb.add(this.glow.mul(t.a.mul(min(ph, 2.6)).mul(glare).mul(this.halo))).mul(this.gain).add(this.dark.add(this.low.mul(exp(y.mul(-3.2)))).add(this.town.mul(exp(y.mul(-11))))); };
  end = (rd: any) => { const r = this.rim as any, open = smoothstep(.55, .97, dot(rd.xz, this.sunDir.xz).div(length(rd.xz).mul(length(this.sunDir.xz)).max(1e-4))).mul(this.gap).oneMinus(); return mix(this.air(vec3(rd.x, max(rd.y, .012), rd.z), .55), r.xyz.add(this.dark).add(this.low).add(this.town.mul(.7)), r.w.mul(open)); };
  private span = (ro: any, rd: any, d: any, top: number, base: number) => { const k = rd.y.mul(d).div(top).clamp(-60, 60).toVar(), kk = k.abs().lessThan(.001).select(float(1).sub(k.mul(.5)), exp(k.negate()).oneMinus().div(k.abs().lessThan(.001).select(1, k))); return d.mul(exp(ro.y.sub(base).max(-4).div(-top))).mul(kk); };
  damp = Fn(([ro, rd, d, sky = float(1)]: any[]) => {
    const out = vec4(0, 0, 0, 1).toVar(); If(this.murk.add(this.mist).add(this.river).mul(this.thick).greaterThan(1e-6), () => {
      const m = dot(rd, this.keyDir).toVar(), grey = this.span(ro, rd, d, TUNE.murkTop, TUNE.sea).mul(this.murk).mul(sky).toVar(), fog = float(0).toVar();
      If(this.mist.add(this.river).greaterThan(.002), () => {
        const low = rd.y.lessThan(-.001).select(ro.y.sub(TUNE.sea + 2).div(rd.y.negate().max(.001)), float(TUNE.mistTop * .8).div(rd.y.max(.001))), at = min(d, low).min(1400).toVar(), n = (f: number, s: number) => texture(this.grain, ro.xz.add(rd.xz.mul(at.mul(f))).sub(this.drift).div(s)).level(0), patch = n(.95, 620).r.mul(.6).add(n(.45, 230).g.mul(.4)).toVar();
        fog.assign(this.span(ro, rd, d, TUNE.mistTop, TUNE.sea).mul(TUNE.mist).mul(this.mist).mul(patch.mul(.8).add(.6)));   fog.mulAssign(d.div(d.add(TUNE.near)).mul(1.15).mul(  sky.mul(.95).add(.05))); fog.addAssign(this.span(ro, rd, d, TUNE.riverTop, TUNE.sea).mul(TUNE.river).mul(this.river).mul(smoothstep(.28, .72, patch)));
      });
      const T = exp(grey.add(fog).mul(this.thick).negate()).toVar(), wet = fog.div(fog.add(grey).max(1e-6)), c = this.end(rd).toVar();
      const lobe = m.max(0).pow(2.5).mul(.04).add(m.max(0).pow(9).mul(.1)).add(m.max(0).pow(80).mul(.34)).mul(this.mist.mul(-.72).add(1)).add(.03); c.assign(mix(c, this.flat.mul(.27).add(mix(vec3(dot(this.sun, vec3(.2126, .7152, .0722))), this.sun, .34).mul(lobe)).add(this.town.mul(.5)), wet.mul(.8)));
      c.mulAssign(this.layer(d)); out.assign(vec4(c.mul(T.oneMinus()), T)); if (this.lit) If(this.night.greaterThan(.02), () => { out.rgb.addAssign(this.lit!(ro, rd, d).mul(this.murk.mul(1.4).add(this.mist.mul(TUNE.mist))).mul(this.thick)); });
    });
    if (this.shafts) { const m = dot(rd, this.keyDir).toVar(), lobe = m.max(0).pow(3).mul(.045).add(m.max(0).pow(12).mul(.08)).add(m.max(0).pow(60).mul(.08)).toVar(); If(this.gold.mul(this.thick).greaterThan(.001).and(lobe.greaterThan(.004)), () => { const reach = min(d, TUNE.dustFar).toVar(), k = exp(reach.mul(-TUNE.dust)).oneMinus(); out.rgb.addAssign(this.sun.mul(lobe).mul(k).mul(this.shafts!(ro, rd, reach)).mul(this.gold).mul(this.thick)); }); }
    return out; });
    cast: ((p: any) => any) | null = null;
  sunIn = Fn(([p]: any[]) => { const h = p.y.sub(TUNE.sea).max(0), up = this.keyDir.y.max(.12); return exp(exp(h.div(-TUNE.mistTop)).mul(TUNE.mistTop * TUNE.mist * .22).mul(this.mist).add(exp(h.div(-TUNE.riverTop)).mul(TUNE.riverTop * TUNE.river * .6).mul(this.river)).mul(this.thick).div(up).negate()); });
  fog(city?: { tile: number; tiles: readonly (readonly number[])[] }) {
    const cols = city?.tiles.map(t => t[0]) ?? [], rows = city?.tiles.map(t => t[1]) ?? [];
    const size = city?.tile ?? 0;
    const west = Math.min(...cols) * size, east = (Math.max(...cols) + 1) * size;
    const north = Math.min(...rows) * size, south = (Math.max(...rows) + 1) * size;
    return Fn(() => {
      const ro = cameraPosition, v = positionWorld.sub(ro), d = length(v).toVar(), rd = v.div(d.max(.001)).toVar(), T = exp(vec3(...TUNE.haze as [number, number, number]).mul(this.span(ro, rd, d, TUNE.hazeTop, 0).mul(this.hazy).negate())).toVar(), c = output.rgb.mul(T).add(this.end(rd).mul(this.layer(d)).mul(T.oneMinus())).toVar(), f = this.damp(ro, rd, d).toVar();
      const surface = c.mul(f.a).add(f.rgb);
      if (!city?.tiles.length) return vec4(surface, output.a);
      const x = positionWorld.x, z = positionWorld.z;
      const room = min(min(x.sub(west), float(east).sub(x)), min(z.sub(north), float(south).sub(z)));
      const edge = smoothstep(-10, 310, room).oneMinus().mul(smoothstep(5, 110, d));
      const horizon = this.end(rd).mul(this.layer(d));
      return vec4(mix(surface, horizon, edge), output.a);
    })();
  }
}
