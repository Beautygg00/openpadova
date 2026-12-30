import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { SKY, type Clouds } from './clouds'; import { uniform } from '../../core/uniform';
const { Fn, If, Loop, float, int, vec2, vec3, vec4, uv, texture, max, mix, clamp, smoothstep, exp, fract, varying } = TSL as any;
export const CAST = { size: 512, wide: 24576, dark: .93, thick: .012, low: [.004, .03], steps: 12, rows: 64 };
export class Cast {
  private rt: THREE.RenderTarget; private map: any; private scene: THREE.Scene | null = null; private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    private slant = uniform(new THREE.Vector2()); private off = uniform(new THREE.Vector2()); private dark = uniform(0);
    private mid = uniform(new THREE.Vector2()); private lean = uniform(new THREE.Vector2()); private long = uniform(1); private strip = uniform(new THREE.Vector2(0, 1));   most = 1; private row = -1; private whole = false; private show = 0; private to = new THREE.Vector2(); private now = new THREE.Vector2();
  constructor(private heaps: Clouds, private r: any) { const n = CAST.size, t = this.rt = new THREE.RenderTarget(n, n, { type: THREE.UnsignedByteType, format: THREE.RedFormat, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false }); t.texture.name = 'cloud shadows'; t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; this.map = texture(t.texture); }
  through = (p: any) => float(1).sub(texture(this.map, p.xz.sub(this.slant.mul(p.y)).add(this.off).div(CAST.wide)).level(0).r.oneMinus().mul(this.dark));
  private make() {
    const m = new THREE.MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide } as any), v = mix(this.strip.x, this.strip.y, uv().y), q = varying(vec2(uv().x, v), 'vFell'), H = this.heaps; m.name = 'cloud shadows'; m.vertexNode = vec4(uv().x.mul(2).sub(1), v.mul(-2).add(1), 0, 1);
    m.fragmentNode = Fn(() => {
      const r = fract(q.sub(this.mid.div(CAST.wide)).add(.5)).sub(.5).toVar(), at = this.mid.add(r.mul(CAST.wide)).toVar(), tau = float(0).toVar(), n = CAST.steps, D = SKY.top - SKY.foot;
      Loop({ start: int(0), end: int(n), type: 'int', condition: '<' }, ({ i }: any) => {
        const h = float(i).add(.5).div(n).toVar(), y = h.mul(D).add(SKY.foot), p = at.add(this.lean.mul(y.sub(SKY.mid))).toVar(), w = H.where(p).toVar();
        If(w.greaterThan(.01), () => { tau.addAssign(H.body(vec3(p.x, y, p.y), h, w)); });
        If(H.deck.greaterThan(.01), () => { const l = H.sheet(p).toVar(); tau.addAssign(smoothstep(l.x.sub(.04), l.x.add(.04), h).mul(smoothstep(l.y.add(.04), l.y.sub(.04), h)).mul(smoothstep(0, .5, l.z)).mul(2)); });
      });
      const rim = smoothstep(.5, .4, max(r.x.abs(), r.y.abs())); return vec4(mix(1, exp(tau.mul(this.long).negate()), rim), 0, 0, 1);
    })();
    const g = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); g.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(g);
  }
    end() { this.dark.value = this.show = 0; this.row = -1; }
  frame(dt: number, x: number, z: number, wind: THREE.Vector2, up: number, key: THREE.Vector3) {
    if (!this.heaps.vol) return this.end();   if (!this.scene) this.make();
    const k = Math.max(0, Math.min(1, (up - CAST.low[0]) / (CAST.low[1] - CAST.low[0]))), S = CAST.wide, a = this.slant.value as THREE.Vector2, to = this.to.set(key.x, key.z).divideScalar(Math.max(key.y, .09)), o = this.off.value as THREE.Vector2; if (!k) return this.end();
    if (!this.show || a.distanceTo(to) > 2.5) a.copy(to); else a.lerp(to, 1 - Math.exp(-dt / .9)); const now = this.now.set(x, z).add(wind).addScaledVector(a, SKY.mid); o.copy(wind).addScaledVector(a, SKY.mid); o.set(o.x % S, o.y % S);
    const mid = this.mid.value as THREE.Vector2, lean = this.lean.value as THREE.Vector2, far = this.show ? now.distanceTo(mid) : 1e9, turned = lean.distanceTo(a);
    if (this.row < 0 && (far > 250 || turned > .03) || far > S * .08 || turned > .25) { mid.copy(now); lean.copy(a); this.long.value = CAST.thick * (SKY.top - SKY.foot) / CAST.steps * Math.min(2.2, Math.sqrt(1 + a.lengthSq())); this.row = 0; this.whole = far > S * .08 || turned > .25; }
    if (this.row >= 0) { const n = CAST.size, e = this.whole ? n : Math.min(n, this.row + CAST.rows), r = this.r, was = r.getRenderTarget(), auto = r.autoClear, tone = r.toneMapping; this.strip.value.set(this.row / n, e / n); r.autoClear = false; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.rt); r.render(this.scene, this.cam); r.setRenderTarget(was); r.autoClear = auto; r.toneMapping = tone; this.row = e < n ? e : -1; }
    this.show = Math.min(1, this.show + dt / 1.5); this.dark.value = CAST.dark * this.most * k * k * (3 - 2 * k) * this.show;
  }
}
