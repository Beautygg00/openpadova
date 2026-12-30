export const calm = (...l: AudioParam[]) => { for (const p of l) try { p.automationRate = 'k-rate'; } catch {   } };
export type Ac = AudioContext & { rest?: boolean; kept?: boolean };
export function keep(ac: Ac) {
  if (ac.kept) return; ac.kept = true;
  const look = () => { if (document.hidden) { if (ac.state === 'running') ac.suspend().catch(() => {}); } else if (!ac.rest && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); };
  setInterval(look, 500); document.addEventListener('visibilitychange', look); ac.addEventListener('statechange', look); for (const e of ['pointerdown', 'pointerup', 'keydown', 'keyup', 'touchend']) addEventListener(e, look, { capture: true, passive: true });
}
