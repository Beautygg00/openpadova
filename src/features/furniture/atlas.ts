export const FONT = 'GlasgowSign';
export const C = 256;
 
export const CELL = { noEntry: 0, oneWay: 1, twenty: 2, thirty: 3, parking: 4, permit: 5, stop: 6, miniRound: 7, noWaiting: 8, roundAbout: 9, giveWay: 10, sticker: 11  , advert: 24  , estate: 32  , telephone: 40, collect: 41, button: 42, timetable: 43, volts: 44, busHead: 45, dock: 46, grate: 47, boards: 48, lez: 49, voi: 50, bay: 51 };
export const AGENTS = [['CASE DEL PRATO', '#163a5f', '#f4efe2'], ['IMMOBILIARE BRENTA', '#6d1b2b', '#f4efe2'], ['CASA EUGANEA', '#1d5c46', '#f1f0ea'], ['STUDIO BACCHIGLIONE', '#20242a', '#e8c66a']];

let ready: Promise<void> | null = null;
export function font(): Promise<void> {
  return ready ??= new FontFace(FONT, `url(${new URL('journey/archivo.woff2', document.baseURI).href})`, { weight: '100 900' }).load().then(f => { document.fonts.add(f); }, e => { console.warn('sign font', e); });
}
type G = CanvasRenderingContext2D;
 
export function words(g: G, s: string, x: number, y: number, size: number, colour: string, wide = 0, weight = 700, align: CanvasTextAlign = 'center') {
  g.font = `${weight} ${size}px ${FONT}, sans-serif`; g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'middle'; const w = g.measureText(s).width;
  if (wide && w > wide) { g.save(); g.translate(x, y); g.scale(wide / w, 1); g.fillText(s, 0, 0); g.restore(); } else g.fillText(s, x, y);
}
const disc = (g: G, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const poly = (g: G, p: number[][], c: string) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
export const WHITE = '#e9e9e4', RED = '#b3141c', BLUE = '#14579e', BLACK = '#17181a', GREEN = '#00653e', YELLOW = '#f2c100';
 
function arrow(g: G, x: number, y: number, len: number, w: number, a: number, c: string) { g.save(); g.translate(x, y); g.rotate(a); poly(g, [[0, -len / 2], [w, -len / 2 + w * 1.15], [w * .38, -len / 2 + w * 1.15], [w * .38, len / 2], [-w * .38, len / 2], [-w * .38, -len / 2 + w * 1.15], [-w, -len / 2 + w * 1.15]], c); g.restore(); }
 
function circulate(g: G, r: number, w: number, c: string) { for (let i = 0; i < 3; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI * 2 / 3); g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, -2.6, -1.0); g.stroke(); const a = -.78, x = Math.cos(a) * r, y = Math.sin(a) * r, t = a + Math.PI / 2; poly(g, [[x + Math.cos(t) * w * .9, y + Math.sin(t) * w * .9], [x + Math.cos(a - .2) * w * 1.05 - Math.cos(t) * w * .9, y + Math.sin(a) * w * 1.3 - Math.sin(t) * w * .9], [x - Math.cos(a) * w * 1.3 - Math.cos(t) * w * .9, y - Math.sin(a) * w * 1.3 - Math.sin(t) * w * .9]], c); g.restore(); } }

const DRAW: Record<number, (g: G) => void> = {
  [CELL.noEntry]: g => { disc(g, 128, 128, 128, WHITE); disc(g, 128, 128, 118, RED); g.fillStyle = WHITE; g.fillRect(32, 106, 192, 44); },
    [CELL.oneWay]: g => { g.fillStyle = BLUE; g.fillRect(0, 0, 256, 256); g.strokeStyle = WHITE; g.lineWidth = 8; g.strokeRect(6, 14, 244, 228); g.save(); g.translate(128, 128); g.scale(.34, 1); g.rotate(-Math.PI / 2); poly(g, [[0, -330], [84, -200], [26, -200], [26, 310], [-26, 310], [-26, -200], [-84, -200]], WHITE); g.restore(); },
  [CELL.twenty]: g => { disc(g, 128, 128, 128, RED); disc(g, 128, 128, 102, WHITE); words(g, '20', 128, 134, 138, BLACK, 160, 800); },
  [CELL.thirty]: g => { disc(g, 128, 128, 128, RED); disc(g, 128, 128, 102, WHITE); words(g, '30', 128, 134, 138, BLACK, 160, 800); },
  [CELL.parking]: g => { g.fillStyle = WHITE; g.fillRect(0, 0, 256, 256); g.fillStyle = BLUE; g.fillRect(12, 14, 92, 92); words(g, 'P', 58, 64, 90, WHITE, 0, 800); words(g, 'Lun - Sab', 180, 46, 34, BLACK, 130); words(g, '8 - 18', 180, 84, 34, BLACK, 130); words(g, '2 ore', 128, 148, 52, BLACK, 220, 800); words(g, 'disco orario', 128, 196, 30, BLACK, 220, 500); words(g, 'obbligatorio', 128, 230, 30, BLACK, 220, 500); },
  [CELL.permit]: g => { g.fillStyle = WHITE; g.fillRect(0, 0, 256, 256); g.fillStyle = BLUE; g.fillRect(12, 14, 92, 92); words(g, 'P', 58, 64, 90, WHITE, 0, 800); words(g, 'Riservato', 178, 46, 40, BLACK, 130); words(g, 'ai', 178, 88, 40, BLACK, 130); words(g, 'RESIDENTI', 128, 144, 44, BLACK, 220, 800); words(g, 'Lun - Ven', 128, 190, 32, BLACK, 220, 500); words(g, '8.30 - 18.30', 128, 228, 30, BLACK, 232, 500); },
  [CELL.giveWay]: g => { poly(g, [[0, 4], [256, 4], [128, 252]], RED); poly(g, [[44, 30], [212, 30], [128, 190]], WHITE); },
  [CELL.roundAbout]: g => { poly(g, [[128, 4], [256, 230], [252, 240], [4, 240], [0, 230]], RED); poly(g, [[128, 48], [222, 214], [34, 214]], WHITE); g.save(); g.translate(128, 156); g.scale(.55, .55); g.translate(-128, -128); circulate(g, 72, 24, BLACK); g.restore(); },
  [CELL.stop]: g => { const o = (r: number) => Array.from({ length: 8 }, (_, i) => [128 + Math.cos(Math.PI / 8 + i * Math.PI / 4) * r, 128 + Math.sin(Math.PI / 8 + i * Math.PI / 4) * r]); poly(g, o(138.5), WHITE); poly(g, o(128), RED); words(g, 'STOP', 128, 132, 88, WHITE, 214, 800); },
  [CELL.miniRound]: g => { disc(g, 128, 128, 128, WHITE); disc(g, 128, 128, 120, BLUE); circulate(g, 70, 24, WHITE); },
  [CELL.noWaiting]: g => { disc(g, 128, 128, 128, RED); disc(g, 128, 128, 104, BLUE); g.strokeStyle = RED; g.lineWidth = 24; g.beginPath(); g.moveTo(54, 54); g.lineTo(202, 202); g.stroke(); },
   
  [CELL.sticker]: g => { disc(g, 128, 128, 112, '#e8e2cf'); words(g, 'IN BICI', 128, 84, 56, '#1c2b4a', 170, 800); words(g, 'A PADOVA', 128, 140, 40, '#b3141c', 180, 800); words(g, 'è meglio', 128, 184, 30, '#1c2b4a', 150, 500); },
  [CELL.sticker + 1]: g => { g.save(); g.translate(128, 128); g.rotate(-.1); g.fillStyle = '#111316'; g.fillRect(-116, -64, 232, 128); words(g, 'SPRITZ', 0, -24, 36, '#f1c94a', 210, 800); words(g, 'E OMBRE', 0, 24, 52, '#f1f0ea', 210, 800); g.restore(); },
  [CELL.sticker + 2]: g => { g.fillStyle = '#2c7ea1'; g.beginPath(); g.roundRect(28, 40, 200, 176, 26); g.fill(); disc(g, 96, 108, 26, WHITE); disc(g, 134, 92, 36, WHITE); disc(g, 172, 112, 26, WHITE); g.fillStyle = WHITE; g.fillRect(96, 108, 76, 30); for (let i = 0; i < 4; i++) poly(g, [[92 + i * 26, 152], [100 + i * 26, 152], [88 + i * 26, 178]], WHITE); words(g, 'CALIGO', 128, 196, 34, WHITE, 180, 800); },
  [CELL.sticker + 3]: g => { g.fillStyle = WHITE; g.fillRect(34, 70, 188, 116); g.fillStyle = '#b3141c'; g.fillRect(34, 70, 188, 30); words(g, 'CIAO, MI CHIAMO', 128, 86, 18, WHITE, 170, 700); words(g, 'Toni', 128, 144, 40, BLACK, 170, 800); },
  [CELL.sticker + 4]: g => { disc(g, 128, 128, 100, '#e3b21c'); disc(g, 92, 100, 14, BLACK); disc(g, 164, 100, 14, BLACK); g.strokeStyle = BLACK; g.lineWidth = 14; g.beginPath(); g.arc(128, 122, 60, .35, 2.8); g.stroke(); },
  [CELL.telephone]: g => { g.fillStyle = '#efece0'; g.fillRect(0, 0, 256, 256); words(g, 'TELEFONO', 128, 128, 150, BLACK, 236, 700); },
  [CELL.collect]: g => { g.fillStyle = '#e6e2d4'; g.fillRect(0, 0, 256, 256); words(g, 'LEVATA', 128, 36, 32, BLACK, 230, 800); words(g, 'Lun - Ven  ore 17.30', 128, 90, 26, BLACK, 232, 500); words(g, 'Sabato  ore 12', 128, 130, 26, BLACK, 232, 500); words(g, 'Domenica nessuna levata', 128, 170, 22, BLACK, 232, 500); g.strokeStyle = BLACK; g.lineWidth = 4; g.strokeRect(8, 8, 240, 240); words(g, 'PADOVA', 128, 220, 28, BLACK, 200, 700); },
  [CELL.button]: g => { g.fillStyle = YELLOW; g.fillRect(0, 0, 256, 256); words(g, 'ATTENDI', 128, 56, 60, BLACK, 220, 800); disc(g, 128, 152, 52, BLACK); disc(g, 128, 152, 36, '#8c9092'); words(g, 'premi il pulsante', 128, 232, 30, BLACK, 230, 700); },
  [CELL.timetable]: g => { g.fillStyle = '#e8e6dc'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#4a1b62'; g.fillRect(0, 0, 256, 40); words(g, 'Partenze da questa fermata', 128, 21, 20, WHITE, 236); for (let i = 0; i < 17; i++) { g.fillStyle = i % 2 ? '#d5d2c6' : '#e8e6dc'; g.fillRect(8, 48 + i * 12, 240, 12); g.fillStyle = '#333'; for (let k = 0; k < 7; k++) g.fillRect(20 + k * 32 + (k ? 8 : 0), 51 + i * 12, k ? 20 : 14, 5); } },
  [CELL.volts]: g => { g.fillStyle = YELLOW; g.fillRect(0, 0, 256, 256); poly(g, [[128, 22], [224, 190], [32, 190]], BLACK); poly(g, [[128, 52], [196, 172], [60, 172]], YELLOW); poly(g, [[138, 70], [106, 124], [128, 124], [114, 170], [154, 108], [130, 108]], BLACK); words(g, 'Pericolo 400 volt', 128, 224, 28, BLACK, 232, 800); },
  [CELL.busHead]: g => { g.fillStyle = '#4a1b62'; g.fillRect(0, 0, 256, 256); words(g, 'Fermata', 128, 92, 120, WHITE, 232, 800); words(g, 'BUS', 128, 196, 76, WHITE, 200, 800); },
   
  [CELL.lez]: g => { g.fillStyle = WHITE; g.fillRect(0, 0, 256, 256); g.strokeStyle = BLACK; g.lineWidth = 6; g.strokeRect(8, 5, 240, 246); g.save(); g.translate(128, 76); g.scale(1, .667); disc(g, 0, 0, 100, '#5cb531'); words(g, 'ZTL', 0, 6, 88, WHITE, 172, 800); g.restore(); words(g, 'VARCO', 128, 162, 54, BLACK, 220, 800); g.fillStyle = BLACK; g.fillRect(84, 196, 66, 34); g.beginPath(); g.moveTo(150, 213); g.lineTo(180, 198); g.lineTo(180, 228); g.fill(); disc(g, 103, 213, 9, WHITE); g.fillRect(112, 230, 10, 14); },
  [CELL.voi]: g => { g.fillStyle = '#f0646a'; g.fillRect(0, 0, 256, 256); words(g, 'VOI', 128, 136, 190, WHITE, 236, 800); },
  [CELL.bay]: g => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#f0646a'; g.fillRect(0, 0, 256, 74); words(g, 'VOI', 128, 40, 58, WHITE, 200, 800); words(g, 'Sosta bici', 128, 130, 40, BLACK, 232, 700); words(g, 'Lasciala qui', 128, 180, 26, BLACK, 232, 500); words(g, 'a fine corsa', 128, 214, 26, BLACK, 232, 500); },
  [CELL.dock]: g => { g.fillStyle = '#e9e7dd'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#0d5f66'; g.fillRect(0, 0, 256, 74); words(g, 'BICI IN PIAZZA', 128, 38, 40, WHITE, 232, 800); words(g, 'Prendi una bici', 128, 104, 22, BLACK, 232); g.strokeStyle = '#9fb4ae'; g.lineWidth = 7; for (const [a, b, c, d] of [[20, 180, 240, 140], [60, 126, 110, 240], [150, 124, 210, 246], [20, 230, 244, 214]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); } disc(g, 128, 180, 13, '#c4461f'); },
  [CELL.grate]: g => { g.fillStyle = '#26282a'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#060707'; for (let i = 0; i < 7; i++) g.fillRect(26, 28 + i * 30, 204, 15); g.strokeStyle = '#3a3c3d'; g.lineWidth = 14; g.strokeRect(10, 10, 236, 236); },
  [CELL.boards]: g => { g.fillStyle = '#111316'; g.fillRect(0, 0, 256, 256); },
};
 
const ADVERTS: ((g: G) => void)[] = [
  g => { g.fillStyle = '#122a3a'; g.fillRect(0, 0, 256, 512); disc(g, 128, 170, 92, '#e9a23b'); g.fillStyle = '#0c1d29'; g.fillRect(0, 210, 256, 120); for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(233,162,59,${.7 - i * .05})`; g.fillRect(40 + i * 5, 220 + i * 9, 176 - i * 10, 3); } words(g, 'INVERNO', 128, 370, 62, '#f3e9d2', 228, 800); words(g, 'SUL PIOVEGO', 128, 424, 32, '#f3e9d2', 228, 700); words(g, 'Luci lungo il canale  |  dal tramonto', 128, 470, 16, '#b9c8d2', 232, 500); },
  g => { g.fillStyle = '#e8d9bd'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#7a2e1f'; g.beginPath(); g.ellipse(128, 214, 78, 26, 0, 0, 7); g.fill(); g.fillRect(50, 214, 156, 76); g.beginPath(); g.ellipse(128, 290, 78, 26, 0, 0, 7); g.fill(); g.strokeStyle = '#d9b98c'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(92 + i * 34, 180); g.bezierCurveTo(110 + i * 34, 140, 74 + i * 34, 130, 96 + i * 34, 90); g.stroke(); } words(g, 'BIGOLI', 128, 366, 96, '#7a2e1f', 220, 800); words(g, 'CALDI FINO A TARDI', 128, 438, 28, '#1f1a16', 224, 700); words(g, 'Fatti a mano, al torchio', 128, 476, 18, '#5a4a3a', 224, 500); },
  g => { g.fillStyle = '#0f5c4c'; g.fillRect(0, 0, 256, 512); g.strokeStyle = '#d7e7c9'; g.lineWidth = 9; for (const x of [70, 186]) { g.beginPath(); g.arc(x, 250, 46, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(70, 250); g.lineTo(112, 180); g.lineTo(172, 180); g.lineTo(186, 250); g.moveTo(112, 180); g.lineTo(130, 250); g.lineTo(172, 180); g.moveTo(130, 250); g.lineTo(70, 250); g.stroke(); words(g, 'LASCIA A CASA', 128, 70, 42, '#d7e7c9', 232, 800); words(g, 'LA MACCHINA', 128, 116, 42, '#f1c94a', 232, 800); words(g, 'Vai in bici', 128, 372, 38, '#fff', 220, 700); words(g, 'Il Prato si gira meglio pedalando', 128, 420, 20, '#d7e7c9', 220, 500); },
  g => { g.fillStyle = '#2b1b45'; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 40; i++) { g.fillStyle = ['#ff5d73', '#4fd1c5', '#f6c453'][i % 3]; g.fillRect((i * 97) % 250, (i * 53) % 280 + 6, 4, 26 + i % 5 * 9); } words(g, 'IL PRATO', 128, 330, 56, '#f6f0e4', 236, 800); words(g, 'MERCATO DI SERA', 128, 388, 34, '#f6c453', 232, 800); words(g, 'Banchi, musica, cibo', 128, 440, 22, '#d8cfe8', 224, 500); words(g, 'Prato della Valle', 128, 476, 22, '#d8cfe8', 224, 500); },
  g => { g.fillStyle = '#d5d9d6'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#44606e'; for (let i = 0; i < 90; i++) g.fillRect((i * 71) % 256, (i * 131) % 300, 2, 16); words(g, 'NON È', 128, 316, 56, '#1c2f3b', 228, 800); words(g, 'PIOGGIA', 128, 372, 56, '#1c2f3b', 228, 800); words(g, 'è solo umido', 128, 424, 28, '#b3141c', 228, 700); words(g, 'Un caffè al caldo, sotto i portici', 128, 480, 15, '#33454f', 236, 500); },
  g => { g.fillStyle = '#b8432f'; g.fillRect(0, 0, 256, 512); g.fillStyle = '#e8c79b'; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillRect(34 + c * 52, 40 + r * 66, 30, 46); } words(g, 'GUARDA SU', 128, 356, 58, '#fff3e0', 232, 800); words(g, 'Palazzi aperti', 128, 412, 27, '#fff3e0', 228, 700); words(g, 'Le pietre della nostra città', 128, 462, 20, '#ffd9c2', 228, 500); },
  g => { g.fillStyle = '#f0b52e'; g.fillRect(0, 0, 256, 512); disc(g, 128, 190, 90, '#1d1d1f'); disc(g, 128, 190, 66, '#2d2d31'); disc(g, 128, 190, 30, '#b3141c'); disc(g, 128, 190, 6, '#f0b52e'); words(g, 'SABATO', 128, 340, 46, '#1d1d1f', 232, 800); words(g, 'VINILI', 128, 390, 52, '#1d1d1f', 232, 800); words(g, 'Scambia, vendi, ascolta', 128, 446, 24, '#4a3410', 224, 500); },
  g => { g.fillStyle = '#163a5f'; g.fillRect(0, 0, 256, 512); words(g, 'DIFFERENZIA', 128, 120, 52, '#f4efe2', 232, 800); words(g, 'GIOVEDÌ', 128, 180, 46, '#8fd0a3', 232, 800); for (const [x, c] of [[62, '#2f6ea8'], [128, '#3b7a46'], [194, '#6b4a30']] as const) { g.fillStyle = c; g.fillRect(x - 24, 270, 48, 92); g.fillRect(x - 28, 258, 56, 14); disc(g, x - 16, 366, 9, '#111'); disc(g, x + 16, 366, 9, '#111'); } words(g, 'Carta  |  Vetro  |  Umido', 128, 430, 14, '#c5d3e0', 236, 500); }
];
function estate(g: G, k: number) {
  const [name, bg, ink] = AGENTS[k % 4], what = ['AFFITTASI', 'VENDESI', 'AFFITTASI', 'VENDUTO', 'VENDESI', 'AFFITTASI', 'AFFITTATO', 'VENDESI'][k];
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256); g.fillStyle = ink; g.fillRect(8, 8, 240, 4); g.fillRect(8, 244, 240, 4); words(g, what, 128, 78, 76, ink, 232, 800); words(g, name, 128, 160, 30, ink, 232, 700); words(g, 'Padova', 128, 208, 30, ink, 232, 500);       
}
 
export function sheet(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = C * 8; const g = c.getContext('2d')!;
  const at = (cell: number, tall: number, f: (g: G) => void) => { g.save(); g.translate((cell % 8) * C, (Math.floor(cell / 8) - tall + 1) * C); g.beginPath(); g.rect(0, 0, C, C * tall); g.clip(); f(g); g.restore(); };
  for (const [cell, f] of Object.entries(DRAW)) at(Number(cell), 1, f);
  ADVERTS.forEach((f, k) => at(CELL.advert + k, 2, f)); for (let k = 0; k < 8; k++) at(CELL.estate + k, 1, g => estate(g, k));
  return c;
}
