import type { Quality } from './tiers';
export const USUAL = {
    quality: '' as Quality | '',   sharp: 0,   shadows: '' as Quality | '',   people: 1, traffic: 1,   fov: 68, fps: false,
  volume: .8, music: 1, city: 1, rider: 1,
    look: 1, flip: false,   keys: {} as Record<string, string>,
  units: 'km' as 'mi' | 'km',   day: true,   behind: false,   sway: !matchMedia('(prefers-reduced-motion: reduce)').matches, hints: true, stories: true,   hud: true
};
export type Settings = typeof USUAL; export type Name = keyof Settings;
  export const STORE = 'padovainbici';
const DRAWER = `${STORE}-settings`, copy = (v: any) => typeof v === 'object' ? { ...v } : v;
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, list = (s: string | null) => { try { return JSON.parse(s ?? '{}') ?? {}; } catch { return {}; } };
export const settings: Settings = (() => {
  const s: any = { ...USUAL, keys: {} }, had = list(read(STORE)), mine = { quality: had.quality, volume: had.volume, ...list(read(DRAWER)) }; for (const k in USUAL) if (typeof mine[k] === typeof (USUAL as any)[k] && mine[k] !== null) s[k] = copy(mine[k]); if (!['', 'low', 'mid', 'high'].includes(s.quality)) s.quality = ''; if (!['', 'low', 'mid', 'high'].includes(s.shadows)) s.shadows = ''; s.fov = Math.min(95, Math.max(50, s.fov)); if (s.units !== 'mi') s.units = 'km'; return s;
})();
export const usual = (k: Name) => JSON.stringify(settings[k]) === JSON.stringify(USUAL[k]);
 
export function put<K extends Name>(k: K, v: Settings[K]) {
  settings[k] = copy(v); const l: any = {}; for (const n in USUAL) if (!usual(n as Name)) l[n] = (settings as any)[n];
  try { localStorage.setItem(DRAWER, JSON.stringify(l));   if (k === 'volume' || k === 'quality') { const o = list(read(STORE)); o[k] = settings[k] === '' ? undefined : settings[k]; localStorage.setItem(STORE, JSON.stringify(o)); } } catch {   }
}
export const metric = () => settings.units === 'km';
