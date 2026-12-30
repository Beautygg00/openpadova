const asked = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('world') ?? '';
export const WORLD = /^[\w-]+$/.test(asked) ? asked : 'world';
 
export const ofWorld = (file: string) => new URL(`${WORLD}/${file}`, document.baseURI).href;
 
export const half = (index: { tiles: number[][]; tile: number }) => index.tile * index.tiles.reduce((m, [i, j]) => Math.max(m, Math.abs(i), Math.abs(i + 1), Math.abs(j), Math.abs(j + 1)), 1);
