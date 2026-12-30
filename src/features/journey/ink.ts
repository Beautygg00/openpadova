import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import type { Ctx } from '../../core/types'; import type { Chain } from '../light/film';
const { Fn, If, float, vec2, vec3, vec4, uniform, texture, screenUV, screenCoordinate, screenSize, mix, smoothstep,  fract, sin, dot, normalize, reference, normalView } = TSL as any;
export const LOOKS: Record<string, readonly [string, string, string]> = {
  loggia: ['#1a0b0c', '#4a1d1a', '#9a5038'], giustina: ['#0a1420', '#1c3a55', '#5583a0'], santo: ['#150a20', '#3a1f4a', '#80587c'],
};
export interface Held { look: string; of: readonly string[];   stone?: number }
const rgb = (hex: string) => new THREE.Vector3(...[1, 3, 5].map(k => parseInt(hex.slice(k, k + 2), 16) / 255) as [number, number, number]);
const seen = (film: Chain): film is Chain & { picture: NonNullable<Chain['picture']> } => !!film.picture;
export class Ink {
    amount = 0;
  private U = { dark: uniform(new THREE.Vector3()), mid: uniform(new THREE.Vector3()), light: uniform(new THREE.Vector3()), how: uniform(0), lens: uniform(new THREE.Vector2()), slack: uniform(1), stone: uniform(0) };
  private quad: THREE.QuadMesh | null = null; private from: THREE.Texture | null = null; private broke = false;
  private of: readonly string[] = []; private alone = new THREE.Scene(); private twins = new Map<THREE.Object3D, THREE.Object3D>(); private mask = new THREE.RenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) }); private white: THREE.Material; private birds: THREE.Object3D[] = [];
  constructor(private ctx: Ctx) { (ctx as any).ink = (film: Chain) => this.draw(film); const m = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide }); m.colorNode = vec4(normalView.mul(.5).add(.5), 1); m.fog = false; m.toneMapped = false; this.white = m; }
  show(h: Held) {
    const L = LOOKS[h.look] ?? LOOKS.giustina, U = this.U; U.dark.value.copy(rgb(L[0])); U.mid.value.copy(rgb(L[1])); U.light.value.copy(rgb(L[2])); this.of = h.of; U.stone.value = h.stone ?? 0;
    const life = (globalThis as any).scoot?.features.find((f: any) => f.name === 'life'); this.back(); this.birds = life?.birds ? Object.values(life.birds).map((b: any) => b.herd.group).filter((o: any) => o?.visible) as THREE.Object3D[] : []; for (const o of this.birds) o.visible = false;
  }
  private back() { for (const o of this.birds) o.visible = true; this.birds = []; }
  private gather() {
    for (const t of this.twins.values()) t.visible = false;
    for (const g of this.ctx.scene.getObjectByName('monumenti')?.children ?? []) if (this.of.includes(g.name)) g.traverseVisible((o: any) => {
      if (!o.isMesh) return; for (let p = o; p !== g; p = p.parent) if (p.name.startsWith('cone, ') && p.position.y < 1) return;
      let t = this.twins.get(o) as any;
      if (!t) { t = o.clone(false); t.material = this.white; t.matrixAutoUpdate = t.matrixWorldAutoUpdate = false; t.castShadow = t.receiveShadow = false; t.static = false; this.twins.set(o, t); this.alone.add(t); }
      t.matrixWorld.copy(o.matrixWorld); t.visible = true;
    });
  }
  private make(film: Chain & { picture: NonNullable<Chain['picture']> }) {
    const U = this.U, cam = this.ctx.camera, color = texture(film.picture.color.value), depth = texture(film.picture.depth.value), face = texture(this.mask.texture), faceDepth = texture(this.mask.depthTexture!), spot = film.spot ? texture(film.spot.texture) : null, near = reference('near', 'float', cam), far = reference('far', 'float', cam), rev = (this.ctx.renderer as any).reversedDepthBuffer === true;
    const m = new THREE.NodeMaterial(); m.transparent = true; m.depthTest = m.depthWrite = false; m.fog = false; m.toneMapped = false;
    m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.SrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
    m.fragmentNode = Fn(() => {
      const q = screenUV, eye = spot ? spot.sample(vec2(.5)).r.clamp(.6, 2.2) : float(1);
      const t = (() => { const l = dot(color.sample(q).rgb.max(0), vec3(.2126, .7152, .0722)).mul(eye); return l.div(l.add(.3)).sqrt().toVar(); })();
      const Z = (of: any) => { const d = of.sample(q).r; return (rev ? near.mul(far).div(near.add(d.mul(far.sub(near)))) : near.mul(far).div(far.sub(d.mul(far.sub(near))))).toVar(); };
      const z = Z(depth), mk = face.sample(q).toVar(), add = vec3(0).toVar(), keep = float(1).toVar();
      If(mk.a.greaterThan(.5).and(Z(faceDepth).sub(z).abs().lessThan(z.mul(.003).add(.08).mul(U.slack))), () => {
        const n = normalize(mk.rgb.mul(2).sub(1)).toVar(), ray = vec2(q.x.mul(2).sub(1), float(1).sub(q.y.mul(2))), v = normalize(vec3(ray.x.div(U.lens.x), ray.y.div(U.lens.y), -1).negate()).toVar(), l = normalize(vec3(-.82, .4, .42));
        const key = smoothstep(-.05, .65, dot(n, l)).toVar(), black = smoothstep(.14, .5, t).oneMinus().toVar(), shade = key.oneMinus().mul(.4).add(black.oneMinus().mul(U.stone));
        const glint = dot(n, normalize(l.add(v))).max(0).pow(26).mul(mix(float(.05), float(.95), black)), turn = dot(n, v).max(0).oneMinus().pow(1.5), rim = turn.mul(smoothstep(-.25, .45, n.x)).mul(mix(float(.1), float(1), black)), edge = turn.mul(smoothstep(-.1, .55, n.x.negate())).mul(mix(float(.1), float(1), black));
        add.assign(U.dark.mul(shade).add(vec3(1, .8, .55).mul(key).mul(t.mul(t).mul(.2).add(black.mul(.2)))).add(vec3(1, .9, .74).mul(glint)).add(vec3(1, .64, .3).mul(edge.mul(1.1))).add(vec3(.66, .8, 1).mul(rim))); keep.assign(shade.oneMinus());
      }).Else(() => {
        const town = mix(mix(U.dark, U.mid, smoothstep(.2, .72, t)), U.light, smoothstep(.62, .95, t).mul(.55)).toVar(); town.assign(mix(town, mix(U.mid, U.light, .6), smoothstep(35, 550, z).mul(.7))); town.assign(mix(town, U.light, smoothstep(.1, .8, q.y).oneMinus().mul(.38)));
        const sky = mix(U.mid, U.light, smoothstep(0, .75, q.y)).mul(t.sub(.74).mul(.9).add(1));
        add.assign(z.greaterThan(9000).select(sky, town)); keep.assign(0);
      });
      const fall = smoothstep(.34, .8, q.sub(.5).mul(vec2(1.15, 1)).length()).mul(.34).oneMinus();
      add.assign(add.mul(fall).add(fract(sin(dot(screenCoordinate.xy, vec2(12.9898, 78.233))).mul(43758.5453)).sub(.5).mul(.012))); keep.mulAssign(fall);
      return vec4(add.mul(U.how), mix(float(1), keep, U.how));
    })();
    this.quad = new THREE.QuadMesh(m); this.from = film.picture.color.value;
  }
  draw(film: Chain) {
    if (this.amount <= 0) this.back();
    if (this.amount <= 0 && this.from || this.broke || !seen(film)) return;
    const r = this.ctx.renderer as any, cam = this.ctx.camera as THREE.PerspectiveCamera;
    try {
      if (this.from !== film.picture.color.value) this.make(film);
      this.U.how.value = this.amount; cam.updateMatrixWorld(); this.U.lens.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
      const tone = r.toneMapping, space = r.outputColorSpace, clear = r.autoClear, was = r.getClearColor(new THREE.Color()), alpha = r.getClearAlpha(); r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.ColorManagement.workingColorSpace;
      const { width, height } = film.picture.depth.value.image; this.gather(); this.mask.setSize(width, height);   r.setClearColor(0x000000, 0); r.autoClear = true; r.setRenderTarget(this.mask); r.render(this.alone, cam); r.setClearColor(was, alpha);
      r.autoClear = false; r.setRenderTarget(null); this.quad!.render(r); r.toneMapping = tone; r.outputColorSpace = space; r.autoClear = clear;
    } catch (e) { this.broke = true; this.back(); console.error('journey: no ink', e); }
  }
}
