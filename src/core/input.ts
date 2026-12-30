import { settings } from './settings';
export interface Want { gas: number; brake: number; steer: number; kick: boolean;   thumb?: boolean }
  export interface Walk { x: number; z: number; run: boolean; jump: boolean }
  const WILD = 300;
export class Input {
  keys = new Set<string>(); look = { x: 0, y: 0 }; auto: Want | null = null; touch: Want = { gas: 0, brake: 0, steer: 0, kick: false }; private down = new Map<string, (() => void)[]>();
  legs: Walk | null = null;   stick: Walk = { x: 0, z: 0, run: false, jump: false }; private w: Walk = { x: 0, z: 0, run: false, jump: false };
    free = false;   rest = false;
    code(e: { code: string }) { return settings.keys[e.code] ?? e.code; }
    glance(x: number, y: number) { this.look.x += x * settings.look; this.look.y += y * (settings.flip ? -settings.look : settings.look); }
  private able = true; private again = false; private drag = false; private far = 0; private mouse = true;
  constructor(private el: HTMLElement, private tell: (free: boolean) => void = () => {}) {
    addEventListener('keydown', e => { if ((e.target as HTMLElement)?.matches?.('input,textarea')) return; const c = this.code(e); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault(); if (!c) return; if (!e.repeat) for (const f of this.down.get(c) ?? []) f(); this.keys.add(c); });
    addEventListener('keyup', e => this.keys.delete(this.code(e))); addEventListener('blur', () => this.keys.clear());
    el.addEventListener('pointerdown', e => { this.mouse = e.pointerType === 'mouse'; if (!this.mouse) return; this.far = 0; el.focus(); if (this.free) return; this.drag = true; try { el.setPointerCapture(e.pointerId); } catch {   } }); addEventListener('pointerup', () => this.drag = false); addEventListener('pointercancel', () => this.drag = false);
    el.addEventListener('pointermove', e => { if (this.drag && !this.free && e.pointerType === 'mouse') { this.far += Math.abs(e.movementX) + Math.abs(e.movementY); this.turn(e); } });
    addEventListener('mousemove', e => { if (this.free) this.turn(e); }); el.addEventListener('click', () => { if (this.mouse && this.far < 10) this.grab(); });
    document.addEventListener('pointerlockchange', () => { const f = document.pointerLockElement === el; if (f === this.free) return; this.free = f; this.drag = false; if (f && !this.able) { this.release(); return; } this.tell(f); }); document.addEventListener('pointerlockerror', () => {   });
  }
  private turn(e: MouseEvent) { if (!this.able) return; this.glance(Math.min(Math.max(e.movementX, -WILD), WILD), Math.min(Math.max(e.movementY, -WILD), WILD)); }
  get enabled() { return this.able; } set enabled(v: boolean) { if (v === this.able) return; this.able = v; if (!v) { this.again = this.free; this.look.x = this.look.y = 0; this.release(); } else if (this.again) { this.again = false; this.grab(); } }
    grab() { if (this.free || !this.able || !this.el.requestPointerLock) return; try { (this.el.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch {   } }
    release() { if (document.pointerLockElement === this.el) document.exitPointerLock(); }
  press(code: string, f: () => void) { const l = this.down.get(code) ?? []; l.push(f); this.down.set(code, l); }
  want(): Want {
    if (this.rest) return { gas: 0, brake: 1, steer: 0, kick: false }; if (this.auto) return this.auto; const k = (...c: string[]) => c.some(q => this.keys.has(q)) ? 1 : 0; if (!this.enabled) return { gas: 0, brake: 0, steer: 0, kick: false };
    return { gas: Math.max(k('KeyW', 'ArrowUp'), this.touch.gas), brake: Math.max(k('KeyS', 'ArrowDown', 'Space'), this.touch.brake), steer: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') || this.touch.steer, kick: !!k('ShiftLeft', 'ShiftRight') || this.touch.kick, thumb: !!this.touch.steer };
  }
  walk(): Walk {
    if (this.legs) return this.legs; const w = this.w, k = this.keys, s = this.stick; if (!this.able) { w.x = w.z = 0; w.run = w.jump = false; return w; }
    w.x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) || s.x; w.z = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) || s.z; w.run = k.has('ShiftLeft') || k.has('ShiftRight') || s.run; w.jump = k.has('Space') || s.jump; return w;
  }
}
