import type { Ctx } from './types'; import { picked } from './tiers'; import { STORE } from './settings'; import { start as begin } from './begin';
  const MOST = 3, WHILE = 3 * 60e3, NOTE = `${STORE}-lost`;
 
function may() { try { const now = Date.now(), l = (JSON.parse(sessionStorage.getItem(NOTE) ?? '[]') as number[]).filter(t => now - t < WHILE); if (l.length >= MOST) return false; sessionStorage.setItem(NOTE, JSON.stringify([...l, now])); return true; } catch { return false; } }
 
const seen = (f: () => void) => { const look = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', look); setTimeout(() => { if (document.hidden) document.addEventListener('visibilitychange', look); else f(); }, 350); }; document.addEventListener('visibilitychange', look); look(); };
 
export function restart() { if (!may()) return false; seen(() => location.reload()); return true; }
 
export function losing(r: any) { const was = r.onDeviceLost, mine = r.onDeviceLost = (i: any) => { was?.call(r, i); if (r.onDeviceLost === mine && !restart()) begin()?.fail('graphics lost'); }; }
 
export const cannot = (_: unknown) => { try { return !document.createElement('canvas').getContext('webgl2'); } catch { return true; } };
export function lost(ctx: Ctx, lighter: () => void) {
  const r = ctx.renderer as any, tell = r.onDeviceLost; let told = false, rode = false; ctx.on('journey', (s: string) => { rode ||= s === 'ride'; }); r.onDeviceLost = (info: any) => {
    tell?.call(r, info); if (told) return; told = true; if (!document.hidden) lighter(); ctx.paused = true;
    const go = () => { if (!rode && (ctx as any).staged) { location.reload(); return; }   const { x, z, yaw } = ctx.ride, u = new URLSearchParams(location.search), h = (ctx as any).hour; for (const k of ['ll', 'eye', 'tilt']) u.delete(k); u.set('at', [x.toFixed(1), z.toFixed(1), (yaw * 180 / Math.PI).toFixed(0)].join()); if (typeof h === 'number') u.set('hour', h.toFixed(2)); if (picked.q) u.set('q', picked.q); location.replace(`${location.pathname}?${u}`); };
    if (may()) { seen(go); return; }
    const box = document.createElement('div'); box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'L’immagine si è fermata'); box.style.cssText = 'position:fixed;inset:0;z-index:99;display:grid;place-content:center;justify-items:start;gap:12px;padding:24px;pointer-events:auto;background:#fff;color:#101316';
    box.innerHTML = '<p style="margin:0;font-size:22px">L’immagine si è fermata</p><p style="margin:0;max-width:44ch;line-height:1.5;color:#5d646a">La scheda grafica ha esaurito la memoria. Riparti da questo punto, con una grafica più leggera.</p><button style="margin-top:12px;border:0;padding:16px 28px 15px;font:inherit;line-height:1;color:#fff;background:#101316;cursor:pointer">Riparti</button>';
    const b = box.querySelector('button')!; b.onclick = go; document.body.append(box); b.focus();
  };
}
