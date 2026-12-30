import { bike } from './make-bike'; import { city } from './make-city'; import { busk, type Act } from './make-busk'; import { kept } from './make-old'; import { places } from './make-places'; import { near } from './make-near'; import type { Sound } from './raw';

export const make: Record<string, () => Sound> = { ...bike, ...city, ...kept, ...places, ...near };
 
export function sound(name: string): Sound {
  const [what, tune] = name.split(' ');
  if (tune !== undefined) return busk(what as Act, Number(tune));
  if (!make[what]) throw new Error(`there is no sound called ${name}`);
  return make[what]();
}
if (typeof (globalThis as any).document === 'undefined') (globalThis as any).onmessage = (e: MessageEvent) => { const { name, id } = e.data, c = sound(name); (globalThis as any).postMessage({ name, id, c }, c.map(x => x.buffer)); };
