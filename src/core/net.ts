const WAIT = [300, 700, 1500, 3000, 5000], again = (n: number) => new Promise<void>(ok => setTimeout(ok, WAIT[n] * (.8 + Math.random() * .4)));
 
const lasting = (status: number) => status < 500 && ![408, 425, 429].includes(status);
 
export async function get<X>(url: string | URL, read: (r: Response) => Promise<X>, how: RequestInit = {}): Promise<X> {
  for (let n = 0; ; n++) { let over = n >= WAIT.length; try { const r = await fetch(url, n ? { ...how, cache: 'reload' } : how); if (!r.ok) { over ||= lasting(r.status); throw new Error(`${url}: ${r.status}`); } return await read(r); } catch (e) { if (over) throw e; await again(n); } }
}
export const json = (url: string | URL): Promise<any> => get(url, r => r.json());
export const bytes = (url: string | URL, how?: RequestInit): Promise<ArrayBuffer> => get(url, r => r.arrayBuffer(), how);
 
export async function code<X>(load: () => Promise<X>): Promise<X> { for (let n = 0; ; n++) try { return await load(); } catch (e) { if (n >= WAIT.length || !(e instanceof TypeError)) throw e; await again(n); } }
 
export function hire(make: () => Worker): Worker {
  const sent: any[] = []; let w: Worker, n = 0, up = false, gone = false; const me: any = { onmessage: null, onerror: null, postMessage(m: any, move?: Transferable[]) { if (up) return w.postMessage(m, move ?? []); sent.push(m); w.postMessage(m); }, terminate() { gone = true; w.terminate(); sent.length = 0; } };
  const start = () => { w = make(); w.onmessage = e => { up = true; sent.length = 0; me.onmessage?.(e); }; w.onerror = e => { if (up || e.message !== undefined || n >= WAIT.length) return me.onerror?.(e); w.terminate(); void again(n++).then(() => { if (gone) return; start(); for (const m of sent) w.postMessage(m); }); }; };
  start(); return me as Worker;
}
