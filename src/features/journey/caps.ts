import { put, settings } from '../../core/settings';
 
export const WORK: [code: string, does: string][] = [
  ['KeyW', 'Pedala, cammina avanti'], ['KeyS', 'Frena, poi indietro'], ['KeyA', 'Sinistra'], ['KeyD', 'Destra'], ['ShiftLeft', 'Pedala forte, corri'], ['Space', 'Frena, salta'],
  ['KeyE', 'Scendi, risali'], ['KeyB', 'Campanello'], ['KeyC', 'Cambia vista'], ['KeyR', 'Torna sulla strada'], ['KeyM', 'Mappa'], ['KeyT', 'Cambia ora del giorno'], ['KeyY', 'Cambia meteo'], ['KeyO', 'Audio acceso, spento'], ['KeyP', 'Pausa'], ['KeyL', 'Registra il giro'], ['KeyF', 'Fotografia']];
const MOVES = new Set(WORK.map(w => w[0]));
const SIGNS: Record<string, string> = { ShiftLeft: 'Maiusc', ShiftRight: 'Maiusc destro', Space: 'Spazio', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', IntlBackslash: '<' };
 
const printed = new Map<string, string>(); (navigator as any).keyboard?.getLayoutMap?.().then((m: Map<string, string>) => { for (const [c, s] of m) printed.set(c, s.toUpperCase()); }, () => {});
const face = (code: string) => /^(Shift|Space)/.test(code) ? SIGNS[code] ?? code : printed.get(code) ?? SIGNS[code] ?? code.replace(/^(Key|Digit)/, '');
 
export const key = (work: string) => { for (const c in settings.keys) if (settings.keys[c] === work) return c; return work in settings.keys ? '' : work; };
 
export const cap = (k: string) => { const c = k.length === 1 ? 'Key' + k : k === 'Shift' ? 'ShiftLeft' : k; if (!MOVES.has(c)) return k; const p = key(c); return p ? face(p) : 'nessuno'; };
 
export const fit = (code: string) => /^(Key[A-Z]|Digit\d|Space|Shift(Left|Right)|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|Slash|IntlBackslash)$/.test(code);
 
export function give(work: string, to: string): string {
  const from = key(work), other = settings.keys[to] ?? (MOVES.has(to) ? to : ''); if (from === to) return '';
  const k = { ...settings.keys }; k[to] = work; if (from) k[from] = other;
  for (const c in k) if (k[c] === c || !k[c] && !MOVES.has(c)) delete k[c];
  put('keys', k); return other;
}
