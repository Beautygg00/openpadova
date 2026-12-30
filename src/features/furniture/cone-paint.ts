import * as THREE from 'three/webgpu'; import { CONE_KINDS, SHEET, SIZES, SPLIT, TAU, rand, rowAt, skinAt, type ConeKind } from './cone-shape';
const { W: TW, H: TH, BODY, FOOT } = SHEET, NORM = SIZES[2];   const STEP = .00002;

const colour = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t; };
 
function slopes(d: CanvasRenderingContext2D, S: number) {
  const w = TW * S, h = TH * S, src = d.getImageData(0, 0, w, h).data, out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const row = y / S, body = row < BODY, t = 1 - (row - 4) / (BODY - 8), hu = body ? 1 / (TAU * Math.max(.02, skinAt(NORM, Math.max(0, Math.min(.72, t * .75))))) : row < FOOT ? 1.2 : 250 / TW / NORM.half, hv = body ? (BODY - 8) / TH / .75 : row < FOOT ? 28 / TH / NORM.thick : 250 / TH / NORM.half, big = Math.max(hu, hv), kx = STEP * w * big / 2, ky = STEP * h * big / 2, up = y ? -w * 4 : 0, dn = y < h - 1 ? w * 4 : 0;
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, l = x ? -4 : (w - 1) * 4, r = x < w - 1 ? 4 : -(w - 1) * 4, H = (o: number) => src[i + o + 2], sx = -(H(r) - H(l) + (H(r + up) - H(l + up) + H(r + dn) - H(l + dn)) * .5) * .5 * kx, sy = -(H(dn) - H(up) + (H(dn + l) - H(up + l) + H(dn + r) - H(up + r)) * .5) * .5 * ky, n = 1 / Math.hypot(sx, sy, 1); out[i] = (sx * n * .5 + .5) * 255; out[i + 1] = (sy * n * .5 + .5) * 255; out[i + 2] = src[i]; out[i + 3] = src[i + 1]; }
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
 
function reliefOf(d: CanvasRenderingContext2D, S: number) { let a: Uint8ClampedArray | null = null; const w = TW * S, h = TH * S; return (u: number, v: number) => { a ??= d.getImageData(0, 0, w, h).data; const x = ((u % 1 + 1) % 1) * w - .5, y = Math.max(0, Math.min(h - 1.01, v * h - .5)), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, H = (i: number, j: number) => a![(Math.min(h - 1, j) * w + (i + w) % w) * 4 + 2]; return ((H(x0, y0) * (1 - fx) + H(x0 + 1, y0) * fx) * (1 - fy) + (H(x0, y0 + 1) * (1 - fx) + H(x0 + 1, y0 + 1) * fx) * fy - 128) * STEP; }; }
 
function lattice(c: CanvasRenderingContext2D, d: CanvasRenderingContext2D, y0: number, y1: number, S: number, kind: ConeKind, r: () => number) {
  const w = TW * S, top = Math.ceil(y0 * S), h = Math.floor(y1 * S) - top, C = new ImageData(w, h), D = new ImageData(w, h), [h0, r0, h1, r1] = NORM.sleeve, k = (r0 - r1) / (h1 - h0), sin = k / Math.hypot(1, k), P = .019, dim = { new: 0, faded: .25, filthy: .4, taped: .3, squashed: .35 }[kind], tone = Array.from({ length: 512 }, r);
  for (let y = 0; y < h; y++) { const R = r1 + (r0 - r1) * y / h, rho = R / sin; for (let x = 0; x < w; x++) {
    const f = (x / w - .5) * TAU * sin, X = rho * Math.sin(f) / P, Y = rho * Math.cos(f) / P, Q = Math.sqrt(3), near = (ox: number, oy: number) => { const i = Math.round(X - ox), j = Math.round((Y - oy) / Q); return [X - ox - i, Y - oy - j * Q, i * 2 + (ox ? 1 : 0), j * 2 + (oy ? 1 : 0)]; }, a = near(0, 0), b = near(.5, Q / 2), m = a[0] ** 2 + a[1] ** 2 < b[0] ** 2 + b[1] ** 2 ? a : b;
    const ax = Math.abs(m[0]), ay = Math.abs(m[1]), e = .5 - Math.max(ax, ax * .5 + ay * Q / 2), wall = 1 - Math.min(1, Math.max(0, (e - .03) / .035)), id = tone[((m[2] * 73 + m[3] * 151) % 512 + 512) % 512], id2 = tone[((m[2] * 37 + m[3] * 211 + 99) % 512 + 512) % 512], i = (y * w + x) * 4;
    const g = wall > .01 ? 168 : 236 + (id - .5) * 26; C.data[i] = g; C.data[i + 1] = g + 2; C.data[i + 2] = g + 5; C.data[i + 3] = 255 * (wall > .01 ? .2 + wall * .55 : .62 - dim * 1.1); 
    D.data[i] = 255 * (.2 + id2 * .09 + wall * .2); D.data[i + 1] = 255 * (wall > .5 ? .25 : 1 - dim * id * .7); D.data[i + 2] = 134 + (m[0] * (id - .5) + m[1] * (id2 - .5)) * 16 + wall * 12; D.data[i + 3] = 255; } }
  for (const [g, img] of [[c, C], [d, D]] as const) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d')!.putImageData(img, 0, 0); g.globalAlpha = 1; g.drawImage(cv, 0, top / S, TW, h / S); }
}

 
export function paint(kind: ConeKind, firm = '', S = 1) {
  const make = () => { const c = document.createElement('canvas'); c.width = TW * S; c.height = TH * S; return c; }, C = make(), D = make(), c = C.getContext('2d')!, d = D.getContext('2d', { willReadFrequently: true })!, r = rand(91 + CONE_KINDS.indexOf(kind) * 17);
  const dirty = { new: .12, faded: .45, filthy: 1, taped: .55, squashed: .75 }[kind], worn = { new: .08, faded: .7, filthy: .8, taped: .6, squashed: .9 }[kind];
  c.scale(S, S); d.scale(S, S);   const only = (y: number, h: number, f: () => void, x = 0, w = TW) => { for (const g of [c, d]) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); } f(); c.restore(); d.restore(); };
  const rgb = (a: number, b: number, k: number) => `rgb(${a | 0},${b | 0},${k | 0})`, data = (rough: number, retro = 0, height = 128) => rgb(rough * 255, retro * 255, height);
  const rows = (h: number) => rowAt(h / .75), pxX = (h: number) => TW / (TAU * skinAt(NORM, h)), pxY = (BODY - 8) / .75;
   
  const both = (f: (g: CanvasRenderingContext2D, data: boolean) => void, x0 = 0, x1 = TW, wrap = [-TW, 0, TW].filter(o => x1 + o > 0 && x0 + o < TW)) => { for (const [g, isData] of [[c, false], [d, true]] as const) for (const o of wrap) { g.save(); g.translate(o, 0); f(g, isData); g.restore(); } };
  const blob = (x: number, y: number, w: number, h: number, a: number, colour: string, dat: string | null, soft = false, rot = 0) => both((g, isData) => { if (isData && !dat) return; g.globalAlpha = isData ? Math.min(1, a * 1.4) : a; if (soft && !isData) { const gr = g.createRadialGradient(x, y, 0, x, y, Math.max(w, h) / 2); gr.addColorStop(0, colour); gr.addColorStop(1, colour.replace('rgb', 'rgba').replace(')', ',0)')); g.fillStyle = gr; } else g.fillStyle = isData ? dat! : colour; g.beginPath(); g.ellipse(x, y, w / 2, h / 2, rot, 0, TAU); g.fill(); }, x - Math.max(w, h), x + Math.max(w, h));
  const line = (pts: number[][], wide: number, a: number, colour: string, dat: string | null) => both((g, isData) => { if (isData && !dat) return; g.globalAlpha = a; g.strokeStyle = isData ? dat! : colour; g.lineWidth = wide; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }, Math.min(...pts.map(q => q[0])) - wide, Math.max(...pts.map(q => q[0])) + wide);
   
  const splat = (x: number, y: number, w: number, a: number, colour: string, dat: string | null, drops = 9) => { const n = 72, p1 = r() * TAU, p2 = r() * TAU, p3 = r() * TAU, R = Array.from({ length: n }, (_, i) => { const q = i / n * TAU; return w / 2 * (.72 + .16 * Math.sin(q * 2 + p1) + .1 * Math.sin(q * 3 + p2) + .05 * Math.sin(q * 11 + p3) + .04 * Math.sin(q * 17 + p1) + (r() - .5) * .07); }); both((g, isData) => { if (isData && !dat) return; g.globalAlpha = a; g.fillStyle = isData ? dat! : colour; g.beginPath(); for (let i = 0; i <= n; i++) { const q = i / n * TAU; g.lineTo(x + Math.cos(q) * R[i % n], y + Math.sin(q) * R[i % n] * .85); } g.fill(); }, x - w, x + w); for (let i = 0; i < drops; i++) { const q = r() * TAU, l = w * (.45 + r() * r() * .8), s = w * (.02 + r() * r() * .1); blob(x + Math.cos(q) * l, y + Math.sin(q) * l * .85, s, s * (1 + r() * .6), a, colour, dat); } };
   
  const crease = (x: number, y: number, l: number, a: number, wide: number) => { const turn = (r() - .5) * .8; for (let i = 0; i < 30; i++) { const q = i / 29, b = a + turn * q, X = x + Math.cos(b) * l * q, Y = y + Math.sin(b) * l * q, w = wide * Math.sin(Math.PI * q) + .3; blob(X, Y, l / 22, w, .16, rgb(112, 114, 120), data(.32, .5, 116), false, b); blob(X, Y - w, l / 22, w, .2, rgb(250, 250, 250), data(.16, 1, 150), false, b); } };
   
  c.fillStyle = kind === 'faded' ? '#e4561f' : kind === 'filthy' ? '#de4513' : '#ec4a12'; c.fillRect(0, 0, TW, BODY); d.fillStyle = data(kind === 'new' ? .34 : .52); d.fillRect(0, 0, TW, BODY);
  for (let i = 0; i < 700; i++) blob(r() * TW, r() * BODY, 20 + r() * 90, 30 + r() * 120, .05 + r() * .07, r() < .5 ? rgb(255, 120, 40) : rgb(196, 48, 8), null, true);
  for (let i = 0; i < 9000; i++) blob(r() * TW, r() * BODY, 1.5, 1.5, .25, r() < .5 ? rgb(255, 150, 90) : rgb(150, 40, 10), data(.6, 0, 128 + (r() - .5) * 30));       
  if (kind === 'faded') for (let i = 0; i < 260; i++) { const x = 250 + (r() - .5) * 520; blob(x, r() * BODY, 60 + r() * 160, 90 + r() * 200, .06, rgb(246, 166, 124), data(.72), true); }       
  for (const x of [3, TW / 2]) line([[x, 0], [x, BODY]], 3, .35, rgb(160, 40, 8), data(.5, 0, 150));       
   
  for (let i = 0; i < worn * 26; i++) { const h = [.1, .19, .34][i % 3] + (r() - .5) * .05, x = r() * TW, len = 80 + r() * 260, y = rows(h); line([[x, y], [x + len * .5, y + (r() - .5) * 5], [x + len, y + (r() - .5) * 7]], 1 + r() * 5, .12 + r() * .3, r() < .6 ? rgb(70, 30, 18) : rgb(255, 190, 150), data(.7)); }
   
  for (let i = 0; i < worn * 380; i++) { const x = r() * TW, h = r() ** 1.4 * .74, y = rows(h), a = (r() - .5) * 2.6 + Math.PI / 2, l = 3 + r() * r() * 70; line([[x, y], [x + Math.cos(a) * l * .5 + (r() - .5) * 6, y + Math.sin(a) * l * .5], [x + Math.cos(a) * l, y + Math.sin(a) * l]], .6 + r() * 1.6, .25 + r() * .5, r() < .75 ? rgb(255, 205, 170) : rgb(60, 24, 14), data(.66, 0, 112)); }
  for (let i = 0; i < worn * 16; i++) { const x = r() * TW, y = rows(r() * .3), a = (r() - .5) * .9, l = 20 + r() * 70; for (let k = 0; k < 26; k++) { const o = (r() - .5) * 16, q = (r() - .5) * l; line([[x + Math.cos(a) * q - Math.sin(a) * o, y + Math.sin(a) * q + Math.cos(a) * o], [x + Math.cos(a) * (q + 8 + r() * 22) - Math.sin(a) * o, y + Math.sin(a) * (q + 8 + r() * 22) + Math.cos(a) * o]], .7 + r() * 2.6, .1 + r() * .24, rgb(26, 22, 20), data(.78)); } }       
   
  const y0 = rowAt(SHEET.S1), y1 = rowAt(SHEET.S0), grey = { new: 226, faded: 204, filthy: 160, taped: 190, squashed: 184 }[kind];
  c.globalAlpha = d.globalAlpha = 1; c.fillStyle = rgb(grey, grey + 3, grey + 6); c.fillRect(0, y0, TW, y1 - y0); d.fillStyle = data(.24, kind === 'new' ? 1 : .8, 140); d.fillRect(0, y0, TW, y1 - y0);
  lattice(c, d, y0, y1, S, kind, r);
  for (const y of [y0 + 6, y1 - 6]) line([[0, y], [TW, y]], 3, .5, rgb(150, 155, 160), data(.3, .4, 156));
  for (let i = 0; i < 4 + worn * 22; i++) crease(r() * TW, y0 + 16 + r() * (y1 - y0 - 32), 24 + r() * r() * 170, r() < .7 ? (r() - .5) * .7 : r() * 3, 1.2 + r() * 2.6);
  if (worn > .5) for (let i = 0; i < 5; i++) { const x = r() * TW, y = r() < .5 ? y0 : y1; for (let k = 0; k < 30; k++) blob(x + (r() - .5) * 60, y + (r() - .5) * 12, 3 + r() * 14, 3 + r() * 8, .9, rgb(230, 82, 30), data(.55, 0, 118)); }       
   
  const grime = () => { const k = .75 + r() * .5; return rgb(100 * k + r() * 5, 87 * k, 68 * k - r() * 5); };
  for (const [g, a] of [[c, .62 * dirty]] as const) { const f = g.createLinearGradient(0, rows(.4), 0, rows(.03)); f.addColorStop(0, 'rgba(92,80,62,0)'); f.addColorStop(.6, `rgba(92,80,62,${a * .35})`); f.addColorStop(1, `rgba(84,73,57,${a})`); g.globalAlpha = 1; g.fillStyle = f; g.fillRect(0, 0, TW, BODY); }       
  for (let i = 0; i < dirty * 4200; i++) { const h = .045 + r() ** 2.6 * .45, s = (.7 + r() ** 5 * 8) * (1.2 - h), x = r() * TW, y = rows(h); blob(x, y, s, s * (.8 + r() * .5), .2 + r() * .5, grime(), data(.85, 0, 134)); if (s > 3) for (let q = 0; q < 6; q++) blob(x + (r() - .5) * s * 1.6, y + (r() - .3) * s * 1.6, s * .3 * r(), s * .4 * r(), .6, grime(), data(.85, 0, 134), false, r() * 3); }
  for (let i = 0; i < dirty * 300; i++) blob(r() * TW, rows(.05 + r() ** 2 * .16), 30 + r() * 90, 14 + r() * 60, .1 + r() * .22, grime(), data(.88), true);
  for (let i = 0; i < dirty * 90; i++) { const x = r() * TW, h = .1 + r() * .62, y = rows(h), l = 20 + r() * 220; line([[x, y], [x + (r() - .5) * 5, y + l * .6], [x + (r() - .5) * 8, y + l]], 1 + r() * 6, .05 + r() * .17, grime(), data(.7)); }
  if (kind === 'filthy') { for (let i = 0; i < 26; i++) { const x = r() * TW, y = rows(.06 + r() * .3); const g_ = grime(); splat(x, y, 16 + r() * 44, .82, g_, data(.95, 0, 150), 26); splat(x + 3, y + 2, 8 + r() * 14, .5, rgb(58, 48, 36), data(.95, 0, 166), 4); }       
    blob(610, rows(.33), 34, 30, 1, rgb(196, 190, 176), data(.5, 0, 200)); blob(614, rows(.33) - 3, 20, 16, .9, rgb(220, 214, 200), data(.4, 0, 214)); }       
  if (kind === 'squashed') for (let j = 0; j < 17; j++) for (const [o, sk] of [[0, 14], [62, -14], [124, 14]]) { const x = 190 + o + j * 2, y = rows(.34) + j * 14; line([[x, y], [x + 24, y + sk * .5], [x + 48, y]], 7, .5 * (1 - j / 26), rgb(26, 22, 20), data(.85, 0, 100)); }       
  if (kind === 'taped') { const X0 = (SPLIT + Math.PI) / TAU * TW; for (const o of [-20, 20]) line([.06, .1, .15, .2, .245].map((h, i) => [X0 + o * (1 - (i / 4) ** 1.6), rows(h)]), 4, .8, rgb(255, 196, 160), data(.6, 0, 150)); line([[X0, rows(.24)], [X0 + 3, rows(.262)]], 2, .7, rgb(255, 200, 170), data(.6, 0, 110)); }       
   
  const mark = { new: 'RD 14', faded: 'W 7', filthy: '12', taped: 'YARD 3', squashed: '41' }[kind];
  both((g, isData) => { if (isData) return; g.globalAlpha = kind === 'new' ? .9 : .7; g.fillStyle = '#151414'; g.font = `700 ${kind === 'taped' ? 46 : 62}px "Marker Felt","Comic Sans MS",cursive`; g.textAlign = 'center'; g.save(); g.translate(512, rows(.185)); g.rotate(-.07); g.scale(1.1, 1); g.fillText(mark, 0, 0); g.restore(); });
   
  both((g, isData) => { const X = 232, Y = rows(.152), w = 96, h = 78, up = isData ? data(.42, 0, 165) : 'rgba(128,30,2,.32)', edge = isData ? data(.42, 0, 172) : 'rgba(255,150,100,.3)'; g.globalAlpha = 1; g.strokeStyle = edge; g.lineWidth = 2; g.strokeRect(X - w / 2, Y - h / 2, w, h); g.fillStyle = up; g.textAlign = 'center'; for (const [k, [f, s]] of ([['800 21px Arial', '750'], ['700 11px Arial', 'BS EN 13422'], ['700 11px Arial', 'CLASS R1B'], ['700 10px Arial', 'PE-LD  4']] as const).entries()) { g.font = f; g.fillText(s, X - 6 + (k > 1 ? -8 : 0), Y - 17 + k * 14.5); } g.strokeStyle = up; g.lineWidth = 1.6; g.beginPath(); g.arc(X + 33, Y + 21, 9, 0, TAU); g.moveTo(X + 33, Y + 21); g.lineTo(X + 33 + 7 * Math.cos(CONE_KINDS.indexOf(kind)), Y + 21 + 7 * Math.sin(CONE_KINDS.indexOf(kind))); g.stroke(); });
  if (firm) both((g, isData) => { if (isData) return; g.globalAlpha = .82; g.fillStyle = '#f1ede4'; g.font = '800 54px "Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.fillText(firm.toUpperCase(), 60, rows(.215), 300); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ec4a12'; g.fillRect(-90, rows(.215) - 20, 320, 2.5); });       
   
  c.globalAlpha = d.globalAlpha = 1; const black = kind === 'new' ? '#1b1c1e' : '#262625';
  const rubber = (x0: number, y0: number, w: number, h: number, under = false) => only(y0, h, () => {
    c.globalAlpha = d.globalAlpha = 1; c.fillStyle = black; c.fillRect(x0, y0, w, h); d.fillStyle = data(.8); d.fillRect(x0, y0, w, h); const n = w * h / 262144;
    for (let i = 0; i < 120 * n; i++) blob(x0 + r() * w, y0 + r() * h, 30 + r() * 110, 12 + r() * 46, .16, r() < .5 ? rgb(64, 66, 70) : rgb(14, 14, 15), null, true, r() * 3);       
    for (let i = 0; i < 5200 * n; i++) { const t = r(); blob(x0 + r() * w, y0 + r() * h, .8 + r() * 2.8, .8 + r() * 2, .55, t < .5 ? rgb(74, 75, 77) : t < .8 ? rgb(9, 9, 9) : t < .97 ? rgb(96, 88, 74) : t < .985 ? rgb(164, 70, 38) : rgb(70, 90, 128), data(.7 + r() * .25, 0, 112 + r() * 32)); }
    if (!under) for (let i = 0; i < worn * 170 * n; i++) { const x = x0 + r() * w, y = y0 + r() * h; line([[x, y], [x + (r() - .5) * 60, y + (r() - .5) * 44]], .6 + r() * 1.8, .3, rgb(136, 134, 128), data(.6, 0, 108)); }
  }, x0, w);
  rubber(0, BODY, TW, 32); only(BODY, 32, () => { for (let i = 0; i < worn * 150; i++) blob(r() * TW, BODY + 3 + r() * 9, 2 + r() * 9, .8 + r() * 1.6, .3, rgb(122, 120, 114), data(.7, 0, 116)); for (let i = 0; i < dirty * 260; i++) blob(r() * TW, BODY + 14 + r() * 18, 3 + r() * 30, 1.5 + r() * 6, .22, grime(), data(.92, 0, 134), r() < .8); });
  only(BODY + 32, 32, () => { c.fillStyle = '#c4400f'; c.fillRect(0, 992, 512, 32); d.fillStyle = data(.55); d.fillRect(0, 992, TW, 32); for (let i = 0; i < 300; i++) blob(r() * 512, 992 + r() * 32, 10 + r() * 50, 3 + r() * 8, .12 + dirty * .14, r() < .4 ? rgb(228, 96, 40) : grime(), null, true);
    c.globalAlpha = d.globalAlpha = 1; c.fillStyle = '#7f8386'; c.fillRect(512, 992, 512, 32); d.fillStyle = data(.32, .12, 128); d.fillRect(512, 992, 512, 32); for (let x = 512; x < TW; x += 2.6) { c.fillStyle = `rgba(255,255,255,${.04 + r() * .1})`; c.fillRect(x, 992, 1, 32); } for (let k = 0; k < 26; k++) { const x = 516 + r() * 470, y = 994 + r() * 28; line([[x, y], [x + 6 + r() * 20, y + (r() - .5) * 3]], .3 + r() * .4, .4, rgb(206, 210, 214), data(.22, .2, 148)); } for (let k = 0; k < 220; k++) blob(516 + r() * 504, 992 + r() * 32, 2 + r() * 16, .4 + r() * 1.2, .2, rgb(62, 56, 48), data(.8)); });
   
  const plan = (x0: number, under: boolean) => { rubber(x0, FOOT, 512, 512, under); only(FOOT, 512, () => {
    const X = x0 + 256, Y = FOOT + 256, at = (a: number, q: number) => [X + Math.sin(a) * q * 250, Y + Math.cos(a) * q * 250]; if (!under) {
      for (let k = 0; k < 28; k++) { const a = (k + .5) / 28 * TAU, m = Math.min(1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), 1.2) - .1; line([at(a, .74), at(a, m)], 4.5, .9, rgb(8, 8, 9), data(.9, 0, 78)); line([at(a + .014, .75), at(a + .012, m)], 1.4, .35, rgb(104, 106, 110), null); }
      both((g, isData) => { g.globalAlpha = 1; g.fillStyle = isData ? data(.6, 0, 168) : 'rgba(96,98,102,.55)'; g.font = '800 17px Arial'; g.textAlign = 'center'; for (const [s, turn] of [['BS EN 13422', 0], ['100% RECYCLED PVC', Math.PI]] as const) { g.save(); g.translate(X, Y); g.rotate(turn); g.fillStyle = isData ? data(.8, 0, 128) : black; g.fillRect(-88, 218, 176, 20); g.fillStyle = isData ? data(.6, 0, 168) : 'rgba(112,114,118,.6)'; g.fillText(s, 0, 234); g.restore(); } }, x0, x0 + 512, [0]);
      for (let i = 0; i < worn * 420; i++) { const a = r() < .6 ? Math.PI / 4 * (1 + 2 * (r() * 4 | 0)) + (r() - .5) * .45 : r() * TAU, q = 1.12 - r() * r() * .24; const [x, y] = at(a, Math.min(q, 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))))); blob(x, y, 2 + r() * 16, 1 + r() * 5, .22, rgb(140, 138, 132), data(.62, 0, 120), false, r() * 3); }
      for (let i = 0; i < 90 + dirty * 520; i++) { const [x, y] = at(r() * TAU, .66 + r() ** 2.2 * .4); blob(x, y, 4 + r() * 34, 3 + r() * 18, .1 + dirty * .24, grime(), data(.94, 0, 134), true, r() * 3); }
      for (let i = 0; i < dirty * 120; i++) { const [x, y] = at(r() * TAU, .67 + r() * .1); blob(x, y, 1.5 + r() * 4, 1.5 + r() * 3, .9, r() < .5 ? rgb(130, 122, 108) : rgb(60, 56, 50), data(.9, 0, 178), false, r() * 3); }       
      if (kind === 'faded' || kind === 'filthy') for (let i = 0; i < 260; i++) { const [x, y] = at(2.6 + r() * 1.5, .67 + r() * r() * .16); blob(x, y, 2 + r() * 8, 2 + r() * 6, .5, r() < .6 ? rgb(52, 58, 34) : rgb(80, 82, 48), data(.97, 0, 150)); }       
    } else for (let i = 0; i < 200 + dirty * 500; i++) blob(x0 + r() * 512, FOOT + r() * 512, 6 + r() * 40, 5 + r() * 24, .22, grime(), data(.95, 0, 134), true, r() * 3);
  }, x0, 512); }; plan(0, false); plan(512, true);
   
  if (kind === 'filthy' || kind === 'squashed') { only(0, BODY, () => { for (let i = 0; i < 7; i++) { const x = 700 + r() * 260, y = rows(.05 + r() * .17), s = 10 + r() * 26; splat(x, y, s, 1, rgb(17, 16, 16), data(.3, 0, 182), 12); if (r() < .6) line([[x, y], [x + 1, y + s * 2.4]], 4, 1, rgb(17, 16, 16), data(.3, 0, 176)); } }); only(FOOT, 512, () => { for (let i = 0; i < 9; i++) { const s = 8 + r() * 30; splat(360 + r() * 110, FOOT + 40 + r() * 330, s, 1, rgb(14, 14, 14), data(.3, 0, 176), 8); } }, 0, 512); }
  return { map: colour(C), data: slopes(d, S), relief: reliefOf(d, S) };
}
