import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Veil } from './veil'; import { uniform } from '../../core/uniform';
const { Fn, If, Loop, Break, float, int, vec2, vec3, vec4, uv, texture, texture3D, dot, exp, max, min, mix, clamp, smoothstep, sqrt, sin, cos, atan, fract, length, normalize, pow, screenCoordinate, positionLocal, varying } = TSL as any;
 
export const SKY = { foot: 850, top: 2150, mid: 1150, cover: .025, wide: 5200, fine: 1100, thick: .055, far: 52000,   sun: 2.6, sky: .5,   sheet: [27000, 7600, 2300], dull: .105,   rim: .2,   from: [90000, 9000] }; const R = 6.36e6;
const SIZE = { high: [3072, 768, 88], mid: [2048, 512, 48] } as Record<string, number[]>;
export class Clouds {
  private sheets: THREE.RenderTarget[]; private maps: any[];   vol?: THREE.Data3DTexture; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private W: number; private H: number; private steps: number;
    private to = 0; private row = 0; done = 0; private strip = uniform(new THREE.Vector2()); private off = uniform(new THREE.Vector2()); private key = uniform(new THREE.Vector3(0, 1, 0)); private tick = uniform(0);
      private wind = uniform(new THREE.Vector2()); private from = [0, 1].map(() => new THREE.Vector2()); private shift = [0, 1].map(() => uniform(new THREE.Vector2())); private blend = uniform(0); private show = uniform(0); private seen = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()]; cover = uniform(SKY.cover);   deck = uniform(0); gloom = uniform(.4); gap = uniform(0);
    told = { deck: 0, gloom: .4, gap: 0, cover: SKY.cover };
    ready: (() => void) | null = null;
  constructor(private v: Veil, private r: any, quality: string, noise: Promise<Uint8Array>) { void noise.then(d => this.make(d));
    [this.W, this.H, this.steps] = SIZE[quality] ?? SIZE.mid; this.sheets = [0, 1, 2].map(k => { const t = new THREE.RenderTarget(this.W, this.H, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false }); t.texture.name = `clouds ${k}`; t.texture.wrapS = THREE.RepeatWrapping; return t; }); this.maps = [texture(this.sheets[0].texture), texture(this.sheets[1].texture)];
  }
  private make(data: Uint8Array) {
    const t = this.vol = new THREE.Data3DTexture(data, 64, 64, 64); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.name = 'cloud noise'; t.needsUpdate = true;
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false, toneMapped: false } as any), q = varying(vec2(uv().x, mix(this.strip.x, this.strip.y, uv().y)), 'vSky'); m.vertexNode = vec4(uv().x.mul(2).sub(1), mix(this.strip.x, this.strip.y, uv().y).mul(-2).add(1), 0, 1); m.fragmentNode = this.march(q); m.name = 'clouds'; const g = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); (m as any).side = THREE.DoubleSide; g.frustumCulled = false; this.scene.add(g);
  }
    private at = (y: any, h: number) => float(2 * h).div(y.add(sqrt(y.mul(y).add(2 * h / R))));
   
  where = (p: any) => { const G = this.v.grain, big = texture(G, p.div(74000).add(vec2(.61, .27))).level(0).r, mid = texture(G, p.div(21000).add(vec2(.13, .44))).level(0).r; return smoothstep(.5, .86, big.mul(.55).add(mid.mul(.45)).add(this.cover)).mul(smoothstep(.36, .1, this.deck)); };
   
  body = (p: any, h: any, c: any) => { const V = this.vol!, n = texture3D(V, p.div(SKY.wide)).level(0).r.mul(.84).add(texture3D(V, p.div(SKY.wide * .37).add(.31)).level(0).r.mul(.16)), tall = mix(.38, 1, c), form = smoothstep(0, .07, h).mul(smoothstep(1, .3, h.div(tall))); return clamp(n.mul(form).sub(float(1).sub(c.mul(.62).add(.16))).div(c.mul(.62).add(.16).max(.05)), 0, 1); };
  

  sheet = (p: any, off: any = null) => { const G = this.v.grain, L = SKY.sheet, a = texture(G, p.div(L[0]).add(vec2(.27, .83))).level(0).r, b = texture(G, vec2(p.x.mul(.8).add(p.y.mul(.6)), p.y.mul(1.3).sub(p.x.mul(.9))).div(L[1])).level(0).g.toVar(), far = off ? length(off) : float(0), c0 = texture(G, p.div(L[2]).add(.4)).level(0).g,   c = off ? mix(c0, .5, smoothstep(9000, 24000, far)) : c0; if (off) b.assign(mix(b, .5, smoothstep(15000, 40000, far).mul(.85))); const n = a.mul(.48).add(b.mul(.4)).add(c.mul(.12)); let edge = mix(.86, .1, this.deck); if (off) { const s = this.key.xz.div(max(length(this.key.xz), .001)); edge = edge.add(smoothstep(7000, 17000, dot(off, s)).mul(this.gap).mul(.5)); } const foot = b.oneMinus().mul(.06).add(.09).toVar(); return vec3(foot, foot.add(mix(.13, .3, smoothstep(.3, .75, a.mul(.6).add(b.mul(.4)))).mul(this.gloom.mul(.8).add(.6))), n.sub(edge).div(.26)); };
   
  lump = (l: any, h: any, rag: any) => { const u = h.sub(l.x).div(l.y.sub(l.x)).clamp(0, 1).toVar(), q = l.z.clamp(-1, 1.25).add(rag.sub(.5).mul(2.5)).sub(u.mul(u).mul(.7)).sub(pow(u.oneMinus(), 5).mul(.3)); return smoothstep(0, .34, q).mul(smoothstep(0, .05, h.sub(l.x).div(l.y.sub(l.x)))).mul(smoothstep(1, .9, u)); };
  private march(q: any) {
    const V = this.vol!, K = this.key, body = this.body;
    return Fn(() => {
      const a = q.x.sub(.5).mul(Math.PI * 2), y = q.y.mul(q.y).max(.0008).toVar(), c = sqrt(y.mul(y).oneMinus().max(0)), d = vec3(sin(a).mul(c), y, cos(a).mul(c).negate()).toVar(), t0 = this.at(y, SKY.foot).toVar(), t1 = min(this.at(y, SKY.top), SKY.far).toVar();
      const S = float(0).toVar(), A = float(0).toVar(), T = float(1).toVar(), D = float(0).toVar(), W = float(0).toVar();
      If(t1.greaterThan(t0), () => {
        const n = this.steps, dt = t1.sub(t0).div(n).toVar(), j = fract(sin(dot(screenCoordinate.xy.floor().add(this.tick.mul(17.3)), vec2(12.9898, 78.233))).mul(43758.5453)), t = t0.add(dt.mul(j)).toVar(), mu = dot(d, K).toVar(), hg = (g: number) => float((1 - g * g) / (4 * Math.PI)).div(pow(float(1 + g * g).sub(mu.mul(2 * g)).max(1e-3), 1.5)), P = [[.66, -.25, 1, 1], [.5, -.15, .5, .38], [.25, -.05, .32, .13]].map(([g, b, w, e]) => [mix(hg(b), hg(g), .5).mul(w).toVar(), e]);
        Loop({ start: int(0), end: int(n), type: 'int', condition: '<' }, () => {
          const p = vec3(d.x.mul(t), y.mul(t).add(t.mul(t).div(2 * R)), d.z.mul(t)).toVar(), h = p.y.sub(SKY.foot).div(SKY.top - SKY.foot).toVar(); p.x.addAssign(this.off.x); p.z.addAssign(this.off.y); const w = this.where(p.xz).mul(smoothstep(SKY.far, SKY.far * .6, t)).toVar();
          If(this.deck.greaterThan(.01), () => { const l = this.sheet(p.xz, d.xz.mul(t)).toVar(); If(l.z.greaterThan(-.7).and(h.lessThan(l.y)).and(h.greaterThan(l.x)), () => {
             
              const s0 = vec3(p.x.mul(.42).sub(p.z.mul(.18)), p.y.mul(1.5), p.z.mul(1.05).add(p.x.mul(.45))).toVar(), bend = texture3D(V, s0.div(4300).add(.37)).level(0).r.sub(.5).mul(1500).toVar(), s1 = s0.add(vec3(bend, bend.mul(.25), bend.mul(-.7))).toVar(), rag = texture3D(V, s1.div(2900).add(.13)).level(0).r.mul(.36).add(texture3D(V, s1.div(1050)).level(0).r.mul(.28)).add(texture3D(V, s1.div(610).add(.7)).level(0).r.mul(.2)).add(mix(texture3D(V, s1.div(240).add(.4)).level(0).r, .5, smoothstep(5000, 14000, t)).mul(.16)).toVar(), k = this.lump(l, h, rag).toVar(); If(k.greaterThan(.002), () => {
            const tau = l.y.sub(h).max(0).mul((SKY.top - SKY.foot) * SKY.thick).mul(mix(.34, 1, smoothstep(-.1, .9, l.z.add(rag.sub(.5))))).toVar(), low = tau.div(K.y.max(.16)),   under = exp(h.sub(l.x).max(0).mul(-7)).mul(smoothstep(.16, .03, K.y)).mul(this.gap.mul(.8).add(.1)).mul(mu.mul(.5).add(.75)).mul(.075), sun = P.reduce((o: any, [w0, e]) => o.add(w0.mul(exp(low.mul(e).negate()))), under), sky = float(1.6).div(tau.mul(SKY.dull).mul(this.gloom.mul(1.1).add(.55)).add(1)), g = T.mul(exp(k.mul(SKY.thick * .8).mul(dt).negate()).oneMinus()).toVar(); S.addAssign(sun.mul(g)); A.addAssign(sky.mul(g)); D.addAssign(t.mul(g)); W.addAssign(g); T.subAssign(g); }); });
             
            If(h.lessThan(.13).and(t.lessThan(20000)), () => { const q = vec3(p.x.mul(.75).add(p.z.mul(.3)), p.y.mul(.8), p.z.mul(1.2).sub(p.x.mul(.35))), s = texture3D(V, q.div(3900).add(.62)).level(0).r.mul(.62).add(texture3D(V, q.div(1450).add(.2)).level(0).r.mul(.25)).add(texture3D(V, q.div(520)).level(0).r.mul(.13)), k = smoothstep(.56, .84, s.add(this.gloom.mul(.08))).mul(smoothstep(0, .035, h)).mul(smoothstep(.13, .06, h)).mul(smoothstep(20000, 9000, t)).toVar(); If(k.greaterThan(.002), () => {
              const g = T.mul(exp(k.mul(SKY.thick * .22).mul(dt).negate()).oneMinus()).toVar(), sky = float(1.6).div(l.y.sub(l.x).max(0).mul(smoothstep(-.35, .55, l.z)).mul((SKY.top - SKY.foot) * SKY.thick * SKY.dull).mul(this.gloom.mul(1.1).add(.55)).add(1)).mul(.62); S.addAssign(smoothstep(.16, .03, K.y).mul(this.gap).mul(.035).mul(g)); A.addAssign(sky.mul(g)); D.addAssign(t.mul(g)); W.addAssign(g); T.subAssign(g); }); }); });
          If(w.greaterThan(.01), () => {
            const b = body(p, h, w).toVar();
            If(b.greaterThan(.001), () => {
              const f = texture3D(V, p.div(SKY.fine)).level(0).g.mul(.62).add(texture3D(V, p.div(SKY.fine * .31).add(.17)).level(0).g.mul(.38)).oneMinus(), k = clamp(b.sub(f.mul(mix(.5, .34, h)).mul(b.mul(1.6).min(1).oneMinus())).mul(2.3), 0, 1).mul(smoothstep(.1, .42, w)).toVar();       
              If(k.greaterThan(.002), () => {
                 
                const tau = float(0).toVar(); let was = 0; for (const s of [45, 130, 280, 520, 950]) { const e = p.add(K.mul(s)).toVar(), hh = e.y.sub(SKY.foot).div(SKY.top - SKY.foot); tau.addAssign(body(e, hh, w).mul((s - was) * SKY.thick)); was = s; }
                const sun = P.reduce((o: any, [w0, e]) => o.add(w0.mul(exp(tau.mul(e).negate()))), float(0)), sky = mix(.42, 1, smoothstep(0, .75, h)).mul(exp(b.mul(-.7))), tr = exp(k.mul(SKY.thick).mul(dt).negate()), g = T.mul(tr.oneMinus()).toVar(); S.addAssign(sun.mul(g)); A.addAssign(sky.mul(g)); D.addAssign(t.mul(g)); W.addAssign(g); T.mulAssign(tr);
              });
            });
          });
          If(T.lessThan(.015), () => { Break(); }); t.addAssign(dt);
        });
      });
      const o = W.max(1e-4), di = fract(sin(dot(screenCoordinate.xy, vec2(39.346, 11.135))).mul(24634.6345)).sub(.5).div(255); return vec4(sqrt(S.div(2)), A.mul(.5), D.div(o).div(SKY.far).mul(T.oneMinus()), T).add(di.mul(T.lessThan(.999).select(1, 0))).clamp(0, 1);       
    })();
  }
    anew() { this.done = this.row = this.show.value = 0; }
   
  frame(x: number, z: number, wind: THREE.Vector2) {
    if (!this.vol) return;
    const at = this.seen[this.to], now = NOW.set(x + wind.x, z + wind.y), k = this.v.keyDir.value as THREE.Vector3; if (this.done && now.distanceTo(this.from[1]) > 1500) { this.done = this.row = this.show.value = 0; }        if (!this.row) {   this.deck.value = this.told.deck; this.gloom.value = this.told.gloom; this.gap.value = this.told.gap; this.cover.value = this.told.cover; at.copy(now); this.off.value.copy(now); this.moved = this.key.value.angleTo(k); this.key.value.copy(k); this.tick.value = (this.tick.value + 1) % 64; }
    const n = this.done < 2 ? 24 : this.moved > .05 ? 16 : 4, r = this.r, was = r.getRenderTarget(), auto = r.autoClear, tone = r.toneMapping; this.strip.value.set(this.row / this.H, Math.min(this.H, this.row + n) / this.H); r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.sheets[this.to]); r.render(this.scene, this.cam); r.setRenderTarget(was); r.autoClear = auto; r.toneMapping = tone; this.row += n;
    if (this.row >= this.H) { this.row = 0; this.done++; if (this.done === 1) { this.maps[0].value = this.maps[1].value = this.sheets[this.to].texture; this.from[0].copy(at); this.from[1].copy(at); this.ready?.(); } else { this.maps[0].value = this.maps[1].value; this.from[0].copy(this.from[1]); this.maps[1].value = this.sheets[this.to].texture; this.from[1].copy(at); } const used = [this.maps[0].value, this.maps[1].value]; this.to = [0, 1, 2].find(i => !used.includes(this.sheets[i].texture))!; }
    if (this.done) { this.show.value = Math.min(1, this.show.value + .02); this.blend.value = this.row / this.H; this.wind.value.copy(now); for (const i of [0, 1]) this.shift[i].value.copy(now).sub(this.from[i]); }
  }
  private moved = 0;
   
  look = (d: any) => { const y = max(d.y, .0005), L = this.at(y, SKY.mid), one = (i: number) => { const g = d.xz.mul(L).add(this.shift[i]), h = float(SKY.mid).sub(dot(g, g).div(2 * R)).max(1), e = normalize(vec3(g.x, h, g.y)), q = texture(this.maps[i], vec2(atan(e.x, e.z.negate()).div(Math.PI * 2).add(.5), sqrt(e.y))).level(0); return q; }; const m = one(0), n = one(1); return mix(m, n, this.blend).toVar(); };
   
  over = (c: any, d: any) => { const v = this.v, q = this.look(d).toVar(), k = this.show.mul(smoothstep(.004, .03, d.y)), t = q.w.oneMinus().toVar(), t0 = q.w.oneMinus().max(.02); If(t.greaterThan(.003), () => { const s = q.x.mul(q.x).mul(2 * SKY.sun).toVar();
     
    const at = d.xz.mul(this.at(max(d.y, .02), SKY.mid)).add(this.wind).toVar(), al = vec2(at.x.mul(.9).sub(at.y.mul(.42)), at.y.mul(.9).add(at.x.mul(.42))).toVar(), f1 = texture(v.grain, al.div(vec2(4600, 2900))), f2 = texture(v.grain, al.add(vec2(f1.r.sub(.5).mul(500), f1.g.sub(.5).mul(260))).div(vec2(1700, 1150))), fray = f1.g.mul(.5).add(f2.g.mul(.32)).add(f2.b.mul(.18)).sub(.5).mul(smoothstep(.03, .22, d.y)).toVar(), thin = q.w.mul(t).mul(4).toVar(); t.assign(clamp(t.add(fray.mul(thin.mul(1.3).add(.05))), 0, 1)); const rim = thin.mul(smoothstep(-.05, .2, fray).mul(.5).add(.5));
    const own = v.high.mul(s).add(v.flat.mul(q.y.mul(SKY.sky / .5))).add(v.town.mul(vec3(.8, .92, 1.1)).mul(t.sub(q.y).max(0).mul(.3).add(t.mul(.12)))), body = own.mul(fray.mul(.7).add(1)),   day = v.night.oneMinus(), grey = dot(body, vec3(.2126, .7152, .0722)), lit = mix(body, vec3(grey).mul(vec3(.985, 1, 1.03)), day.mul(.5)).add(v.flat.mul(rim.mul(SKY.rim).mul(t0))).toVar(), haze = exp(q.z.div(t0).mul(SKY.far / -30000)); c.assign(mix(c, c.mul(t.oneMinus()).add(mix(c, lit.div(t0), haze).mul(t)), k)); }); };
}
const NOW = new THREE.Vector2(); void length;
