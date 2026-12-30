import * as THREE from 'three/webgpu';
const BLUE = '#0a5aa8', FONT = (px: number) => `600 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
export interface Panel { to: string[]; ref: string[]; j: string }
 
function board(w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number, m: number) => void, ppm = 90) {
  const c = document.createElement('canvas'), k = Math.min(ppm, 1024 / Math.max(w, h)); c.width = Math.ceil(w * k); c.height = Math.ceil(h * k); const g = c.getContext('2d')!; draw(g, c.width, c.height, k);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function plate(g: CanvasRenderingContext2D, W: number, H: number, m: number, fill = BLUE, edge = '#f4f4ee') { g.fillStyle = edge; g.beginPath(); g.roundRect(0, 0, W, H, .18 * m); g.fill(); g.fillStyle = fill; g.beginPath(); g.roundRect(.06 * m, .06 * m, W - .12 * m, H - .12 * m, .13 * m); g.fill(); }
function words(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, max: number, align: CanvasTextAlign = 'left') { g.fillStyle = '#f7f7f2'; g.font = FONT(px); g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y, max); }
 
function arrow(g: CanvasRenderingContext2D, x: number, y: number, l: number, a: number) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#f7f7f2'; g.beginPath(); const h = l / 2; g.moveTo(0, -h); g.lineTo(l * .34, -h + l * .42); g.lineTo(l * .1, -h + l * .34); g.lineTo(l * .1, h); g.lineTo(-l * .1, h); g.lineTo(-l * .1, -h + l * .34); g.lineTo(-l * .34, -h + l * .42); g.closePath(); g.fill(); g.restore(); }
const SHORT: Record<string, string> = { 'Scottish Exhibition and Conference Centre': 'SEC', 'Kinning Parkway Industrial Estate': 'Kinning Park' };
 
export function direction(p: Panel, w: number, h: number, arrows: 'left' | 'down' | 'none', n = 1, tail = '') {
  return board(w, h, (g, W, H, m) => {
    plate(g, W, H, m); const names = p.to.slice(0, 3).map(v => SHORT[v] ?? v), lines = [...names, ...(p.ref.length ? [p.ref.join('  ')] : [])], foot = (arrows === 'down' ? .75 : tail || p.j ? .62 : .12) * m, top = .16 * m, x0 = arrows === 'left' ? 1.05 * m : .28 * m, step = Math.min(.66 * m, (H - top - foot) / Math.max(lines.length, 1)), from = top + (H - top - foot - step * lines.length) / 2;
    lines.forEach((s, i) => words(g, s, arrows === 'left' ? x0 : W / 2, from + step * (i + .5), step * .82, arrows === 'left' ? W - x0 - .2 * m : W - .5 * m, arrows === 'left' ? 'left' : 'center'));
    if (arrows === 'left') arrow(g, .55 * m, H / 2 - foot / 3, .95 * m, -Math.PI / 4);
    if (arrows === 'down') for (let i = 0; i < n; i++) arrow(g, W * (i + .5) / n, H - .4 * m, .56 * m, Math.PI);
    if (tail) words(g, tail, W - .25 * m, H - .34 * m, .42 * m, W / 2, 'right');
    if (p.j) { g.fillStyle = '#f7f7f2'; g.fillRect(.14 * m, H - .66 * m, .9 * m, .54 * m); g.fillStyle = '#111'; g.fillRect(.18 * m, H - .62 * m, .82 * m, .46 * m); words(g, p.j, .59 * m, H - .385 * m, .4 * m, .76 * m, 'center'); }
  });
}
 
export const countdown = (n: number) => board(.9, 1.5, (g, W, H, m) => { plate(g, W, H, m); g.strokeStyle = '#f7f7f2'; g.lineWidth = .16 * m; g.lineCap = 'butt'; for (let i = 0; i < n; i++) { const y = H / 2 + (i - (n - 1) / 2) * .42 * m; g.beginPath(); g.moveTo(.14 * m, y + .14 * m); g.lineTo(W - .14 * m, y - .14 * m); g.stroke(); } }, 140);
function symbol(g: CanvasRenderingContext2D, W: number, H: number) {       
  g.fillStyle = '#f7f7f2'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + s * W * .08, H * .12); g.lineTo(W / 2 + s * W * .16, H * .12); g.lineTo(W / 2 + s * W * .36, H * .9); g.lineTo(W / 2 + s * W * .12, H * .9); g.closePath(); g.fill(); }
  g.fillRect(W * .08, H * .36, W * .84, H * .085); g.fillRect(W * .15, H * .445, W * .06, H * .1); g.fillRect(W * .79, H * .445, W * .06, H * .1);
}
export const start = (ref: string) => board(1.5, 1.8, (g, W, H, m) => { plate(g, W, H, m); g.save(); g.translate(W * .1, .08 * m); symbol(g, W * .8, W * .95); g.restore(); if (ref) words(g, ref, W / 2, H - .28 * m, .38 * m, W * .8, 'center'); }, 200);
export const end = () => board(1.5, 1.8, (g, W, H, m) => { plate(g, W, H, m); g.save(); g.translate(W * .1, W * .14); symbol(g, W * .8, W * .95); g.restore(); g.strokeStyle = '#d0202e'; g.lineWidth = .13 * m; g.beginPath(); g.moveTo(.12 * m, H - .18 * m); g.lineTo(W - .12 * m, .18 * m); g.stroke(); }, 200);
 
export const noCycles = () => board(.9, 1.25, (g, W, H, m) => {
  const R = .44 * m, cy = R; g.fillStyle = '#c8102e'; g.beginPath(); g.arc(W / 2, cy, R, 0, 7); g.fill(); g.fillStyle = '#f7f7f2'; g.beginPath(); g.arc(W / 2, cy, R * .77, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = .032 * m; g.lineJoin = g.lineCap = 'round';
  const u = R / 100, X = (v: number) => W / 2 + v * u, Y = (v: number) => cy + v * u, path = (...p: number[]) => { g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); for (let i = 2; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1])); g.stroke(); };
  for (const x of [-34, 34]) { g.beginPath(); g.arc(X(x), Y(14), 22 * u, 0, 7); g.stroke(); } path(-34, 14, -12, -20, 22, -20, 4, 14, -34, 14); path(4, 14, -18, -30); path(-26, -32, -10, -32); path(34, 14, 18, -36, 30, -38);
  g.fillStyle = '#f7f7f2'; g.fillRect(0, H - .34 * m, W, .34 * m); g.fillStyle = '#111'; g.font = FONT(.135 * m); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('No cycling', W / 2, H - .23 * m, W * .94); g.fillText('on motorway', W / 2, H - .08 * m, W * .94);
}, 220);
