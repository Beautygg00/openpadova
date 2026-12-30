import * as THREE from 'three/webgpu'; import { Near } from '../rider/stuff';
const FLOOR = .908, MID = -.622, R = .033, LONG = .115,   ROOM = .034, SIDE = .038;
function label() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#e8681a'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#17408f'; g.fillRect(0, 0, 512, 34); g.fillRect(0, 222, 512, 34); g.fillStyle = '#f3efe4'; g.fillRect(0, 36, 512, 4); g.fillRect(0, 216, 512, 4);
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (const x of [128, 384]) { g.font = '900 56px Archivo, Arial, sans-serif'; g.fillStyle = '#17408f'; g.fillText('GINGER', x + 3, 115); g.fillStyle = '#fff'; g.fillText('GINGER', x, 111); g.font = '700 19px Archivo, Arial, sans-serif'; g.fillText('PURE DEAD FIZZY', x, 160); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function tartan() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d')!, d = g.createImageData(N, N), S: [number, number[]][] = [[52, [122, 24, 30]], [8, [20, 26, 48]], [26, [24, 66, 48]], [4, [205, 160, 60]], [26, [24, 66, 48]], [8, [20, 26, 48]], [52, [122, 24, 30]], [6, [222, 214, 196]], [34, [20, 26, 48]], [6, [222, 214, 196]], [34, [122, 24, 30]]], line: number[][] = []; for (const [n, q] of S) for (let k = 0; k < n; k++) line.push(q); while (line.length < N) line.push(line[0]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const over = ((x >> 1) + (y >> 1)) % 4 < 2, q = over ? line[x] : line[y], f = .86 + .14 * ((x ^ y) & 1) + (Math.sin(x * 12.99 + y * 78.23) * 43758.5 % 1) * .06, o = (y * N + x) * 4; for (let k = 0; k < 3; k++) d.data[o + k] = q[k] * f; d.data[o + 3] = 255; } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export class Basket {
  group = new THREE.Group(); private can = new THREE.Group(); private z = 0; private x = .01; private vz = 0; private vx = 0; private a = 1;
  constructor() {
    const side = new Near(), end = new Near(); side.map = label(); side.metalness = .55; side.roughness = .34; end.color.setRGB(.62, .63, .64); end.metalness = 1; end.roughness = .3;
    const h = LONG / 2, tube = new THREE.CylinderGeometry(R, R, LONG - .018, 40, 1, true), caps = new THREE.LatheGeometry([[0, h - .004], [.0215, h - .004], [.0235, h - .0005], [.0258, h], [.0268, h - .0015], [.0275, h - .005], [R, h - .009]].map(([r, y]) => new THREE.Vector2(r, y)).reverse(), 40), foot = caps.clone().rotateX(Math.PI); this.can.add(new THREE.Mesh(tube, side), new THREE.Mesh(caps, end), new THREE.Mesh(foot, end)); for (const m of this.can.children) (m as THREE.Mesh).castShadow = false;
    const g = new THREE.BoxGeometry(.222, .112, .160, 22, 8, 16), p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), u = x / .111, v = y / .056, w = z / .080, k = Math.pow(u ** 6 + v ** 6 + w ** 6, -1 / 6) * Math.max(Math.abs(u), Math.abs(v), Math.abs(w)), top = y > 0 ? 1 : 0, sag = top * .010 * Math.exp(-(w * w) * 3), fold = Math.abs(v) < .9 ? .0035 * Math.sin((y + x * .05) * 190) : 0; p.setXYZ(i, x * k * (1 - .06 * (1 - top)) + fold * Math.sign(x) + Math.sin(z * 60 + y * 40) * .002, y * k - sag + Math.sin(x * 47 + z * 31) * .0035 * top, z * k + fold * Math.sign(z) + Math.sin(x * 52) * .0025); const n = g.attributes.normal, side = Math.abs(n.getY(i)) < .5, across = Math.abs(n.getX(i)) > .5; q.setXY(i, (across ? z : x) / .16, (side ? y : z) / .16); } g.computeVertexNormals();
    const cloth = new Near(); cloth.map = tartan(); cloth.roughness = .96; const bag = new THREE.Mesh(g, cloth); bag.position.set(0, .858, MID); this.can.rotation.order = 'ZXY'; this.group.add(this.can, bag);
    this.group.matrixAutoUpdate = false; this.group.name = 'in the basket'; this.group.traverse(o => { o.frustumCulled = false; o.receiveShadow = true; });
  }
  frame(on: THREE.Matrix4, heft: number, lean: number, jolt: number, dt: number) {
    dt = Math.min(dt, .05); this.vz += (heft * .55 - this.z * 9 - this.vz * 1.7 + Math.sin(this.a * 37) * jolt * 1.4) * dt; this.vx += (-Math.sin(lean) * .5 - this.x * 14 - this.vx * 3) * dt; this.z += this.vz * dt; this.x += this.vx * dt; if (Math.abs(this.z) > ROOM) { this.z = ROOM * Math.sign(this.z); this.vz *= -.3; } if (Math.abs(this.x) > SIDE) { this.x = SIDE * Math.sign(this.x); this.vx = 0; } this.a += this.vz * dt / R;
    this.can.position.set(.045 + this.x * .6, FLOOR + R + jolt * .004, MID + this.z); this.can.rotation.set(0, 0, 0); this.can.quaternion.setFromAxisAngle(X, this.a).multiply(Q); this.group.matrix.copy(on); this.group.matrixWorldNeedsUpdate = true;
  }
}
const X = new THREE.Vector3(1, 0, 0), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -Math.PI / 2));
