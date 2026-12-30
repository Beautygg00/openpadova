import type * as THREE from 'three/webgpu'; import { glow } from '../../core/glow'; import { uniform } from '../../core/uniform';
const HIGH = 70;
const OWN: number[][] = [];
export function beacons(tops: number[][], u: any) {
  const list: number[] = [], done: number[][] = [], own = (k: number) => 8 + (k * .618034 + .05) % .9; tops = tops.filter(t => t[5] > HIGH).sort((p, q) => q[1] + q[5] - p[1] - p[5]);
  for (const t of tops) { const [x, y, z, w, d, h] = t; if (done.some(p => Math.hypot(p[0] - x, p[2] - z) < (p[3] + p[4]) / 4 + 8)) continue; done.push(t); const c = Math.cos(t[6]), s = Math.sin(t[6]); for (const e of w > 24 ? [-1, 1] : [0]) list.push(x + w * .42 * e * c, y + h + 2.5, z + w * .42 * e * s, own(done.length)); }
  OWN.forEach(([x, y, z], k) => list.push(x, y, z, own(k + 400)));
  const px = uniform(.001), mesh = glow(list.length ? list : [0, -999, 0, 8], px, u.night, u.time); mesh.name = 'tower lights'; mesh.visible = false; return { mesh, count: list.length / 4, look(c: THREE.PerspectiveCamera, h: number) { px.value = 2 * Math.tan(c.fov * Math.PI / 360) / c.zoom / h; mesh.visible = u.night.value > .02; } };
}
