import SMALL from './small.json'; import { get } from './net';
const has = new Set<string>(SMALL);
export const lean = { on: false };
export const suited = (url: string) => { const m = lean.on && /([^/]+\/[^/]+)\.(webp|jpg)$/.exec(url); return m && has.has(m[1]) ? url.slice(0, -m[2].length) + 's.webp' : url; };
export async function bitmap(url: string, o: ImageBitmapOptions = {}): Promise<ImageBitmap> {
  return get(suited(url), async r => createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', ...o }));
}
/** At half its size. The blob is read twice, away from the page's own thread; making a finished picture smaller would hold that thread up in the middle of the flight. */
export async function half(url: string): Promise<ImageBitmap> {
  return get(suited(url), async r => { const f = await r.blob(), o: ImageBitmapOptions = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }, b = await createImageBitmap(f, o), w = b.width >> 1, h = b.height >> 1; b.close(); return createImageBitmap(f, { ...o, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }); });
}
export async function pixels(url: string, w = 0, h = 0): Promise<ImageData> {
  const b = await bitmap(url), W = w || b.width, H = h || b.height, c = new OffscreenCanvas(W, H), x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0, W, H); b.close(); const d = x.getImageData(0, 0, W, H); c.width = c.height = 1; return d;
}
