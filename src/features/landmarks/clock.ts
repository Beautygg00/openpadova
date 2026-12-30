import * as THREE from 'three/webgpu'; import type { Ctx } from '../../core/types'; import type { Clock } from './kit';
const list: (Clock & { mesh: THREE.InstancedMesh; at: THREE.Vector3 })[] = [], M = new THREE.Matrix4(), side = new THREE.Matrix4(), out = new THREE.Matrix4(), turn = new THREE.Matrix4(); let last = -1, shape: THREE.ExtrudeGeometry | undefined;
 
export function makeHands(name: string, clocks: Clock[], group: THREE.Group) {
  if (!shape) { const s = new THREE.Shape(); s.moveTo(-.16, -.55); s.lineTo(.16, -.55); s.lineTo(.12, .7); s.lineTo(.2, .82); s.lineTo(0, 1); s.lineTo(-.2, .82); s.lineTo(-.12, .7); shape = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }); }
  for (const c of clocks) { const h = new THREE.InstancedMesh(shape, new THREE.MeshStandardNodeMaterial({ color: c.c ?? 0x24221f, roughness: .5, metalness: c.c ? .6 : 0 }), c.yaw.length * 2); h.position.set(c.x, c.y, c.z); h.name = `${name} clock`; h.boundingSphere = new THREE.Sphere(new THREE.Vector3(), c.out + c.r); h.visible = false; group.add(h); list.push({ ...c, mesh: h, at: new THREE.Vector3() }); }
}
export function setHands(ctx: Ctx) {
  const h = ctx.hour ?? 10.15, m = Math.floor(h * 60 * 4), e = ctx.camera.position, turned = m !== last;
  for (const c of list) {
    c.at.setFromMatrixPosition(c.mesh.matrixWorld); const near = c.at.distanceTo(e) < (c.near ?? c.r * 260), was = c.mesh.visible; c.mesh.visible = near; if (!near || was && !turned) continue;
    c.yaw.forEach((a, k) => { for (let q = 0; q < 2; q++) { side.makeRotationY(a); out.makeTranslation(0, 0, c.out + .04 + q * .07); turn.makeRotationZ(-(q ? h % 1 : (h % 12) / 12) * Math.PI * 2); M.makeScale((q ? .2 : .3) * c.r, (q ? .9 : .6) * c.r, 1); c.mesh.setMatrixAt(k * 2 + q, M.premultiply(turn).premultiply(out).premultiply(side)); } }); c.mesh.instanceMatrix.needsUpdate = true;
  }
  last = m;
}
