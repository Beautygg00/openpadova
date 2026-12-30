import * as THREE from 'three/webgpu'; import { words, FONT, WHITE, BLACK, GREEN, YELLOW } from './atlas';
 
export interface Board { x: number; y: number; z: number; yaw: number; w: number; h: number; paint(g: CanvasRenderingContext2D, w: number, h: number): void; back?: boolean; key: string }
const PX = 380, SHEET = 1024;
 
export function* letter(boards: Board[]): Generator<void, THREE.Mesh | null> {
  if (!boards.length) return null; const places = new Map<string, number[]>(); let x = 0, y = 0, row = 0;
  for (const b of boards) { if (places.has(b.key)) continue; const q = Math.min(1, (SHEET - 8) / (b.w * PX)), w = Math.ceil(b.w * PX * q), h = Math.ceil(b.h * PX * q); if (x + w + 4 > SHEET) { x = 0; y += row + 6; row = 0; } places.set(b.key, [x + 2, y + 2, w, h]); x += w + 6; row = Math.max(row, h); }
  const c = document.createElement('canvas'); c.width = SHEET; c.height = Math.min(4096, y + row + 6); const g = c.getContext('2d')!; g.fillStyle = '#777'; g.fillRect(0, 0, c.width, c.height); const done = new Set<string>();
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; let ox = 1e9, oz = 1e9; for (const b of boards) { ox = Math.min(ox, b.x); oz = Math.min(oz, b.z); }
  for (const b of boards) {
    const [px, py, w, h] = places.get(b.key)!; if (!done.has(b.key)) { yield; done.add(b.key); g.save(); g.translate(px, py); g.beginPath(); g.rect(-2, -2, w + 4, h + 4); g.clip(); b.paint(g, w, h); g.restore(); }
    for (const yaw of b.back ? [b.yaw, b.yaw + Math.PI] : [b.yaw]) { const nx = Math.sin(yaw), nz = Math.cos(yaw), rx = nz * b.w / 2, rz = -nx * b.w / 2, n = pos.length / 3; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(b.x - ox + rx * s + nx * .004, b.y + t * b.h / 2, b.z - oz + rz * s + nz * .004); nor.push(nx, 0, nz); uv.push((px + (s + 1) / 2 * w) / c.width, (py + (1 - t) / 2 * h) / c.height); } idx.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
  const map = new THREE.CanvasTexture(c); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.userData.still = true;  
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: .5, metalness: 0, color: 0xdddddd })); mesh.position.set(ox, 0, oz); mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.name = 'furniture words'; mesh.receiveShadow = true;
  mesh.userData.free = () => { geo.dispose(); map.dispose(); (mesh.material as THREE.Material).dispose(); }; return mesh;
}
 
function age(g: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  let s = seed | 1; const r = () => (s = Math.imul(s, 48271) % 2147483647 || 1, Math.abs(s % 10000) / 10000);
  for (let i = 0; i < w / 14; i++) { g.fillStyle = `rgba(70,62,48,${.04 + r() * .08})`; g.fillRect(r() * w, 0, 1 + r() * 3, h * (.3 + r() * .7)); }
  const gr = g.createLinearGradient(0, h * .6, 0, h); gr.addColorStop(0, 'rgba(60,54,40,0)'); gr.addColorStop(1, 'rgba(60,54,40,.22)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 4; i++) { const x = r() < .5 ? r() * 10 : w - r() * 10, y = r() < .5 ? 4 + r() * 6 : h - 4 - r() * 6; g.fillStyle = 'rgba(122,58,20,.55)'; g.beginPath(); g.arc(x, y, 1.5 + r() * 3, 0, 7); g.fill(); }
}
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
let measure: CanvasRenderingContext2D | null = null;
const wide = (s: string, size: number, weight = 700) => { measure ??= document.createElement('canvas').getContext('2d')!; measure.font = `${weight} ${size}px ${FONT}, sans-serif`; return measure.measureText(s).width; };

 
/** A Paduan street name: a slab of white Istrian stone let into the wall, the letters cut and blackened. */
export function namePlate(name: string, dark: boolean): { w: number; h: number; key: string; paint: Board['paint'] } {
  const s = name.toUpperCase(), h = .34, w = Math.min(2.1, Math.max(.7, wide(s, 100, 600) / 100 * .13 + .2));
  return { w, h, key: `n${dark}${s}`, paint: (g, W, H) => {
    g.fillStyle = '#dcd8cb'; g.fillRect(-2, -2, W + 4, H + 4); let q = hash(s) | 1; const r = () => (q = Math.imul(q, 48271) % 2147483647 || 1, Math.abs(q % 10000) / 10000);
    for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(120,122,120,${.05 + r() * .12})`; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * W, y = 0; g.moveTo(x, y); while (y < H) { x += (r() - .35) * H * .3; y += H * .2; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(70,66,58,.55)'; g.lineWidth = H * .018; g.strokeRect(H * .07, H * .07, W - H * .14, H - H * .14); words(g, s, W / 2, H * .53, H * .42, '#23211d', W - H * .4, 600);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(60,56,44,.22)'); gr.addColorStop(.35, 'rgba(60,56,44,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  } };
}
 
export interface Way { to: string; road?: string; way: -1 | 0 | 1 }
 
export function directions(ways: Way[], look: 'primary' | 'local' | 'tourist') {
  const h = .16 + ways.length * .25, w = Math.min(2.4, Math.max(1.3, Math.max(...ways.map(q => wide(q.to, 100) / 100 * .15 + (q.road ? .36 : 0))) + .55));
  return { w, h, key: `d${look}${ways.map(q => q.to + q.road + q.way).join()}`, paint: (g: CanvasRenderingContext2D, W: number, H: number) => {
    const bg = look === 'primary' ? GREEN : look === 'tourist' ? '#6b3d1f' : WHITE, ink = look === 'local' ? BLACK : WHITE, m = H / h; g.fillStyle = bg; g.fillRect(-2, -2, W + 4, H + 4); g.strokeStyle = ink; g.lineWidth = .022 * m; g.beginPath(); g.roundRect(.025 * m, .025 * m, W - .05 * m, H - .05 * m, .07 * m); g.stroke();
    ways.forEach((q, i) => { const y = (.08 + i * .25 + .125) * m, L = .1 * m;
      g.save(); g.translate(q.way > 0 ? W - .2 * m : .2 * m, y); g.rotate(q.way * Math.PI / 2); g.fillStyle = ink; g.beginPath(); g.moveTo(0, -L); g.lineTo(L * .72, -L * .18); g.lineTo(L * .24, -L * .18); g.lineTo(L * .24, L); g.lineTo(-L * .24, L); g.lineTo(-L * .24, -L * .18); g.lineTo(-L * .72, -L * .18); g.closePath(); g.fill(); g.restore();
      const left = (q.way > 0 ? .14 : .38) * m, right = W - (q.way > 0 ? .38 : .14) * m, rw = q.road ? .34 * m : 0; words(g, q.to, left, y + .006 * m, .15 * m, ink, right - left - rw, 700, 'left'); if (q.road) words(g, q.road, right, y + .006 * m, .15 * m, look === 'primary' ? YELLOW : ink, rw - .03 * m, 750, 'right'); });
    age(g, W, H, hash(ways[0].to + look));
  } };
}
 
export function routes(list: string[]) {
  return { w: .42, h: .44, key: `r${list.join()}`, paint: (g: CanvasRenderingContext2D, W: number, H: number) => { g.fillStyle = '#2c1140'; g.fillRect(-2, -2, W + 4, H + 4); const rows = Math.ceil(list.length / 2); list.forEach((t, i) => { const x = list.length === 1 ? W / 2 : (i % 2 ? .75 : .25) * W, y = (Math.floor(i / 2) + .5) * H / rows; g.fillStyle = WHITE; g.beginPath(); g.roundRect(x - W * .22, y - H / rows * .4, W * .44, H / rows * .8, W * .04); g.fill(); words(g, t, x, y + 2, Math.min(H / rows * .66, W * .26), '#2c1140', W * .4, 800); }); age(g, W, H, hash(list.join())); } };
}
