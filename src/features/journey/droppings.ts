import { Quaternion, Vector3 } from 'three';
import type { Ctx } from '../../core/types';

// Project the landing point and check the actual pedestrian positions at impact.
export function droppingGame(ctx: Ctx, pad: HTMLElement, touch: boolean) {
  const button = document.createElement('button'), aim = document.createElement('i');
  const score = document.createElement('output'), feedback = document.createElement('strong');
  aim.className = 'aim'; aim.setAttribute('aria-hidden','true');
  button.type = 'button'; button.setAttribute('aria-label','Lascia un ricordino');
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C10 7 5 11 5 15a7 7 0 0 0 14 0c0-4-5-8-7-13Z"/><path d="M8.5 15a3.5 3.5 0 0 0 3.5 3.5"/></svg> Poo'+(touch?'':'<kbd>Space</kbd>');
  score.textContent = '0 colpiti'; feedback.setAttribute('role','status');
  const spot=document.createElement('i'), view=new Quaternion(), target=new Vector3();
  spot.className='spot'; spot.hidden=true; spot.setAttribute('aria-hidden','true');
  pad.append(button,aim,spot,score,feedback);
  let count = 0, ready = false, x = 0, z = 0, left = 0, flash = 0;
  let landing: {x:number;y:number;z:number} | undefined;
  function onTarget(a:number,b:number) {
    const people = (ctx as any).crowd?.people ?? [];
    return people.some((p:{x:number;z:number;on:boolean})=>p.on && (a-p.x)**2+(b-p.z)**2<12.25);
  }
  function drop() {
    if (!ready || left>0 || ctx.paused) return;
    landing={x,y:ctx.world.height(x,z)+1,z}; left=.85;
    spot.classList.remove('impact');
    button.disabled=true; aim.classList.add('dropping');
    feedback.textContent=''; flash=0;
  }
  button.onclick=()=>{drop();window.focus()};
  function frame(dt:number,px:number,y:number,pz:number,sx:number,sz:number,pitch:number) {
    // The ring sits below the bird on the centre line of the camera.
    const slope = Math.tan(.38-pitch);
    let d=(y-ctx.world.height(px,pz))/slope;
    for(let i=0;i<2;i++) d=Math.max(3,(y-ctx.world.height(px+sx*d,pz+sz*d))/slope);
    x=px+sx*d; z=pz+sz*d;
    const fov=ctx.camera.fov*Math.PI/360;
    aim.style.top=(50+50*Math.tan(Math.atan(slope)+pitch)/Math.tan(fov))+'%';
    ready=true; aim.classList.toggle('locked',onTarget(x,z));
    if(flash>0 && (flash-=dt)<=0)feedback.textContent='';
    if(!landing)return;
    // Track the original target during turns, independent of the next shot.
    left-=dt;
    const u=Math.min(1,1-left/.85);
    const c=ctx.camera;
    target.set(landing.x-px,landing.y-y,landing.z-pz).applyQuaternion(view.copy(c.quaternion).invert());
    spot.hidden=target.z>=0 || left<-.28;
    if(!spot.hidden){
      target.applyMatrix4(c.projectionMatrix);
      spot.style.left=(50+50*target.x*u)+'%';
      spot.style.top=(50+9.5/Math.tan(fov)*(1-u*u)-50*target.y*u*u)+'%';
    }
    if(left<=0 && button.disabled) {
      const hit=onTarget(landing.x,landing.z);
      spot.classList.add('impact');button.disabled=false;aim.classList.remove('dropping');
      if(hit) count++;
      score.textContent=count+(count===1?' colpito':' colpiti');
      feedback.textContent=hit?'Splat! +1':'Mancato';flash=.8;
    }
    if(left<-.28)landing=undefined;
  }
  return {drop,frame,reset(){spot.hidden=true;landing=undefined;left=0;ready=false;button.disabled=false;aim.classList.remove('dropping');feedback.textContent=''}};
}
