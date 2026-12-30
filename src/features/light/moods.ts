import type { Kind } from '../weather/state';
export interface Mood { name: string; words: string; hour: number; weather: Kind }
export const MOODS: Record<string, Mood> = {
  after:    { name: 'Pomeriggio', words: 'Tardo pomeriggio di settembre: luce calda sulle facciate del Prato.', hour: 17.2, weather: 'broken' },
  silver:   { name: 'Mezzogiorno', words: 'Sole alto, cielo velato, ombra fresca sotto i portici.', hour: 13.2, weather: 'broken' },
  dreich:   { name: 'Pioggerella', words: 'Pioggia fine: il giorno giusto per i portici.', hour: 15, weather: 'drizzle' },
  gloaming: { name: 'Tramonto', words: 'Ora dello spritz: aria blu, finestre accese.', hour: 19.4, weather: 'dusk' },
  night:    { name: 'Notte', words: 'Lampioni accesi e pietra lucida.', hour: 22, weather: 'dusk' },
};
export const FIRST = 'after';
export const mood = (key: string | null | undefined): Mood | null => key ? MOODS[key] ?? null : null;
