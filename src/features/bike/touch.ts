import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl';
const { uv, vec2, vec3, float, exp, abs, attribute, positionGeometry, sin, cos, varying } = TSL as any;
  const HALF = .56, WIDE = .62, LONG = 1.12, TYRE = .97, NEAR = .86, BELLY = .70;
export class Touch {
  mesh: THREE.Mesh; private at: THREE.InstancedBufferAttribute; private way: THREE.InstancedBufferAttribute; private n = 0; private g = new THREE.InstancedBufferGeometry();
  constructor(private most: number, name: string) {
    const g = this.g, flat = new THREE.PlaneGeometry(WIDE * 2, LONG * 2).rotateX(-Math.PI / 2); g.setIndex(flat.index); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, flat.getAttribute(k)); const list = (k: string) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4); b.setUsage(THREE.StreamDrawUsage); g.setAttribute(k, b); return b; }; this.at = list('at'); this.way = list('way'); g.instanceCount = 0;
    const k = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); k.name = 'under a bicycle'; k.colorNode = vec3(.004, .004, .005);
    const A = attribute('at', 'vec4'), W = attribute('way', 'vec4'), x = positionGeometry.x.mul(W.z), z = positionGeometry.z, s = sin(W.x), c = cos(W.x); k.positionNode = vec3(x.mul(c).add(z.mul(s)), z.mul(W.y).negate(), z.mul(c).sub(x.mul(s))).add(A.xyz);
    const p = uv().sub(.5).mul(vec2(WIDE * 2, LONG * 2)), e = abs(p.y).sub(HALF),   sq = (v: any) => v.mul(v), bell = (v: any, a: number) => exp(sq(v.div(a)).negate()), tyre = bell(p.x, .034).mul(bell(e, .10)).mul(TYRE), near = bell(p.x, .12).mul(bell(e, .26)).mul(NEAR), belly = bell(p.x, .24).mul(exp(sq(sq(p.y.div(.78))).negate())).mul(BELLY);
    k.opacityNode = float(1).sub(tyre.oneMinus().mul(near.oneMinus()).mul(belly.oneMinus())).mul(varying(A.w)); this.mesh = new THREE.Mesh(g, k); this.mesh.name = name; this.mesh.frustumCulled = false; this.mesh.renderOrder = 2;
  }
  begin() { this.n = 0; }
  add(x: number, y: number, z: number, rx: number, ry: number, much = 1, fell = 0) {
    if (this.n >= this.most || much < .01) return; const o = this.n++ * 4, a = this.at.array, b = this.way.array; a[o] = x - Math.cos(ry) * .42 * fell; a[o + 1] = y + .006; a[o + 2] = z + Math.sin(ry) * .42 * fell; a[o + 3] = much; b[o] = ry; b[o + 1] = Math.tan(rx); b[o + 2] = fell ? 1.7 : 1;
  }
  end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.at.needsUpdate = this.way.needsUpdate = true; }
}
