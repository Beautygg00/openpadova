import * as THREE from 'three/webgpu'; import * as TSL from 'three/tsl'; import { pull } from './shared'; import { uniform } from '../../core/uniform';
const { Fn, attribute, varyingProperty, vec3, float, positionLocal, cameraPosition, cos, sin, length, max, normalize, transformNormalToView } = TSL as any;
const HUB = 65, BLADE = 45, RPM = 14,   WIND = 235;
export function turbines(at: Float32Array, u: any) {
  const P: number[] = [], K: number[] = [], I: number[] = [], strip = (w0: number, w1: number, y1: number, z: number, k: number) => { const o = P.length / 3; P.push(-w0, 0, z, w0, 0, z, w1, y1, z, -w1, y1, z); K.push(k, k, k, k); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  strip(2.1, 1.3, 1, 0, 0); for (let b = 1; b < 4; b++) strip(1.7, .4, 1, 3, b);
  const n = at.length / 3, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(K), 1)); g.setIndex(I); g.setAttribute('mill', new THREE.InstancedBufferAttribute(at.length ? at : new Float32Array(3), 3)); g.instanceCount = n;
  const mat = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .6, color: 0xd9dbd9 }), px = uniform(.001), vN = varyingProperty('vec3', 'vMillN'), M = attribute('mill', 'vec3'), part = attribute('part', 'float'), w = WIND * Math.PI / 180, nx = Math.sin(w), nz = -Math.cos(w);
  mat.positionNode = Fn(() => {
    const foot = vec3(M.x, M.z, M.y), d = length(foot.sub(cameraPosition)).toVar(), l = positionLocal,   wide = max(float(1), d.mul(px).mul(.3).div(1.4)), a = part.mul(2.0944).add(M.x.mul(.37)).add(u.time.mul(RPM / 60 * 6.2832).mul(sin(M.y).mul(.08).add(1))), c = cos(a), s = sin(a), tower = part.lessThan(.5), x = tower.select(l.x.mul(wide), l.y.mul(BLADE).mul(s).add(l.x.mul(wide).mul(c))), y = tower.select(l.y.mul(HUB), l.y.mul(BLADE).mul(c).sub(l.x.mul(wide).mul(s)).add(HUB));
    vN.assign(normalize(vec3(nx, .15, nz))); return pull(vec3(foot.x.add(x.mul(-nz)).add(l.z.mul(nx)), foot.y.add(y), foot.z.add(x.mul(nx)).add(l.z.mul(nz))));
  })();
  mat.normalNode = transformNormalToView(vN); const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.name = 'wind turbines'; mesh.visible = n > 0; return { mesh, count: n, look(c: THREE.PerspectiveCamera, h: number) { px.value = 2 * Math.tan(c.fov * Math.PI / 360) / c.zoom / h; } };
}
