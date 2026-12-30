import { Shape } from './shape';
import { coat, P, Z } from './coats';
import { Herd } from './herd';
import { joint, mul } from './bird';
let paper = 0, gold = 0;
const seeded = () => { let v = 7; return () => (v = (v * 16807) % 2147483647) / 2147483647; };
function chips(lod: number) {
  const s = new Shape(), r = seeded();
  s.sheet(lod ? 3 : 8, lod ? 3 : 8, (u, v) => { const x = (u - .5) * .3, z = (v - .5) * .26, e = Math.max(Math.abs(u - .5), Math.abs(v - .5)) * 2; return [x, .004 + e ** 3 * .022 * (.5 + Math.abs(Math.sin(u * 9 + v * 5))), z]; }, () => .0012, () => [0, 0, 1], (u, v, under) => ({ zone: Z.under, u, v: under ? 1 : v }), true);
  for (let k = 0; k < (lod ? 10 : 34); k++) {
    const x = (r() - .5) * .17 * (k > 26 ? 2.4 : 1), z = (r() - .5) * .14 * (k > 26 ? 2.4 : 1), a = r() * Math.PI, l = .018 + r() * .028, y = .01 + (k < 14 ? r() * .02 : 0);
    s.tube([x - Math.cos(a) * l, y, z - Math.sin(a) * l], [x + Math.cos(a) * l, y + (r() - .5) * .012, z + Math.sin(a) * l], .0058, .0052, lod ? 3 : 4, [0, 0, 1], Z.body);
  }
  return s;
}
function chip() { const s = new Shape(); s.tube([-.03, 0, 0], [.03, 0, 0], .006, .0055, 4, [0, 0, 1], Z.body); return s; }
export class Things {
  pokes: Herd; bit: Herd;
  private list: { x: number; y: number; z: number; yaw: number; key: string }[] = []; private carried: number[] = [];
  private M = new Float64Array(12); private I = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]);
  constructor() {
    const k = { body: [P.speckle, '#d9a640', '#b47426', .45] as [number, string, string, number], under: [P.speckle, '#d8d2c2', '#b9ab8c', .7] as [number, string, string, number] };
    gold = coat(k); paper = gold; this.pokes = new Herd('chips', chips, 16, 1); this.bit = new Herd('chip', () => chip(), 8, 1);
  }
  drop(key: string, x: number, y: number, z: number, yaw: number) { this.list.push({ x, y, z, yaw, key }); }
  take(key: string) { this.list = this.list.filter(o => o.key !== key); }
  carry(x: number, y: number, z: number, yaw: number) { this.carried.push(x, y, z, yaw); }
  draw(eye: { x: number; y: number; z: number }, origin: { x: number; z: number; y: number }) {
    const put = (h: Herd, coatRow: number, x: number, y: number, z: number, yaw: number) => {
      const at = h.add(coatRow, Math.hypot(x - eye.x, y - eye.y, z - eye.z)); if (at >= 0) mul(h.bones, at, joint(this.M, [x - origin.x, y, z - origin.z], [0, 0, 0], 0, yaw, 0, 1), this.I);
    };
    this.pokes.begin(); for (const o of this.list) put(this.pokes, paper, o.x, o.y, o.z, o.yaw); this.pokes.end(origin as any);
    this.bit.begin(); for (let k = 0; k < this.carried.length; k += 4) put(this.bit, gold, this.carried[k], this.carried[k + 1], this.carried[k + 2], this.carried[k + 3]); this.bit.end(origin as any);
    this.carried.length = 0;
  }
}
