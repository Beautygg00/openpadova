import type { Hud } from './hud';
import { droppingGame } from './droppings';
import { Vector3 } from 'three';
import { Herd } from '../life/herd';
import { birdShape, poseBird, rest } from '../life/bird';
import { PIGEON, pigeonCoats } from '../life/pigeon';
import { setPose, type Roofs } from './flight';
import type { Ctx } from '../../core/types';

const clamp = (n: number, max=1) => Math.min(max, Math.max(-max,n));

// Reuse the Glasgow flock's articulated model, with a single chase camera.
export function soar(ctx: Ctx, roofs: Roofs, hud: Hud) {
  const flock = new Herd('flight', lod => birdShape(PIGEON,lod), 1);
  const coat = pigeonCoats()[0][0], origin = new Vector3(), pose = rest();
  const pad = document.createElement('div'), touch = matchMedia('(pointer:coarse)').matches;
  pad.id = 'soar';
  pad.innerHTML = '<aside></aside>';
  const hint = pad.querySelector('aside')!;
  hint.textContent = touch ? 'Trascina per volare. Tocca Splat per colpire i passanti.' : 'A / D gira · W / S sali e scendi · Spazio per colpire i passanti · M mappa';
  hud.root.append(pad);
  const game=droppingGame(ctx,pad,touch);
  document.body.classList.add('inFlight');
  ctx.input.enabled = false;
  ctx.scene.add(flock.group);
  // Keep the return point under the player even on a long flight.
  ctx.world.along([[ctx.ride.x,ctx.ride.z]],95,95);
  const keys = new Set<string>(), controller = new AbortController();
  let id = -1, startX=0, startY=0, dx=0, dy=0;
  function release() { id=-1; dx=dy=0; keys.clear(); }
  pad.onpointerdown = e => {
    if (id!==-1 || e.target!==pad) return;
    id=e.pointerId; pad.setPointerCapture(id); startX=e.clientX; startY=e.clientY;
  };
  pad.onpointermove = e => {
    if (e.pointerId!==id) return;
    const u=e.clientX-startX, v=startY-e.clientY;
    const axis=(v:number,other:number)=>Math.sign(v)*Math.max(0,Math.abs(v)-Math.max(6,Math.abs(other)*.25));
    dx=clamp(axis(u,v)/80); dy=clamp(axis(v,u)/90);
  };
  pad.onlostpointercapture = e => { if (e.pointerId===id) {id=-1;dx=dy=0;} };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !/^(Arrow(Up|Down|Left|Right)|Key[A-Z]|Space)$/.test(e.code)) return;
    // The parent owns map and pause. Never dispatch street or photo shortcuts in the air.
    if (['KeyP','KeyM'].includes(e.code)) return;
    if (e.code==='Space' && e.type==='keydown' && !e.repeat) game.drop();
    e.stopImmediatePropagation(); e.preventDefault();
    if(e.type==='keydown')keys.add(e.code);else keys.delete(e.code);
  };
  const options={capture:true,signal:controller.signal};
  window.addEventListener('keydown',key,options); window.addEventListener('keyup',key,options);
  window.addEventListener('blur',release,options);
  const held=(dir:string,k:string)=>Number(keys.has('Arrow'+dir)||keys.has('Key'+k));
  const launch = ctx.foot?.on ? ctx.foot : ctx.ride;
  let {x,z,yaw} = launch;
  let y=Math.max(launch.y+48,roofs.over(x,z,x,z)+8);
  let climb=0, turn=0, t=0, altitude=y;
  const target = new Vector3();
  const flight = {
    x,z,yaw,speed:15,
    async move(a:number,b:number) {
      release();game.reset();
      const before={x,z,y,altitude};
      function place(px:number,pz:number,h:number){
        x=px;z=pz;y=altitude=h;flight.x=x;flight.z=z;
        ctx.camera.position.set(x,y,z);ctx.world.update(x,z,0);hud.repaint();
      }
      place(a,b,Math.max(ctx.world.height(a,b)+48,roofs.at(a,b)+10));
      const start=performance.now();
      while(!ctx.world.settled(a,b,60)){
        if(performance.now()-start>12000){
          place(before.x,before.z,before.y);altitude=before.altitude;return false;
        }
        await new Promise(resolve=>setTimeout(resolve,40));
      }
      y=altitude=Math.max(ctx.world.height(a,b)+48,roofs.at(a,b)+10);
      turn=climb=0;
      return true;
    }
  };
  hud.flight=flight;hud.repaint();
  ctx.cameraman = elapsed => {
    if(ctx.paused) { keys.clear(); dx=dy=0; return; }
    const dt=Math.min(.062,elapsed); t+=dt;
    if(t>9 && !hint.hidden)hint.hidden=true;
    let steer=dx+held('Right','D')-held('Left','A');
    const rise=clamp(dy+held('Up','W')-held('Down','S'));
    // Turn back before the next tile is outside the surveyed area.
    const aheadX=x+Math.sin(yaw)*62,aheadZ=z-Math.cos(yaw)*62;
    if (!ctx.world.have.has(Math.floor(aheadX/256)+'_'+Math.floor(aheadZ/256))) {
      const home=Math.atan2(-1100-x,z+600)-yaw;
      steer=clamp(3*Math.atan2(Math.sin(home),Math.cos(home)));
    }
    turn+=(clamp(steer)-turn)*(1-Math.exp(-dt*5));
    climb+=(rise-climb)*(1-Math.exp(-dt*4));
    yaw+=turn*dt*1.26;
    altitude+=climb*dt*17;
    const sx=Math.sin(yaw),sz=-Math.cos(yaw),speed=15-climb*4;
    x+=sx*speed*dt; z+=sz*speed*dt;
    const ground=ctx.world.height(x,z);
    // Maintain absolute altitude through a turn. Avoid roofs on the flight line,
    // without climbing over buildings on either side of a street.
    altitude=Math.min(ground+132,Math.max(ground+12,altitude));
    let safe=ground+10;
    for(let d=0;d<=26;d+=4) safe=Math.max(safe,roofs.at(x+sx*d,z+sz*d)+5);
    const wanted=Math.max(altitude,safe);
    y=Math.max(roofs.at(x,z)+3,y+(wanted-y)*(1-Math.exp(-dt*(wanted>y?3:.85))));
    const pitch=-.47+climb*.23;
    setPose(ctx,{x,y,z,yaw,pitch});
    flight.x=x;flight.z=z;flight.yaw=yaw;flight.speed=speed;
    game.frame(dt,x,y,z,sx,sz,pitch);
    const reach=ctx.camera.aspect<1?1.95:1.19;
    const beat=Math.min(1,Math.max(0,.24+Math.sin(t*2.6)*1.8+climb)),wave=t*39;
    origin.set(x,0,z);
    target.set(0,-.19*reach,-reach).applyQuaternion(ctx.camera.quaternion);
    Object.assign(pose,{x:target.x,z:target.z,y:y+target.y+.016*Math.cos(t*3)-.009*beat*Math.sin(wave),
      yaw:Math.PI-yaw,pitch:-climb*.24,roll:turn*.54,
      open:1,flap:.13+.68*beat*Math.sin(wave),hand:.1+.33*beat*Math.max(0,Math.cos(wave)),tuck:1,hy:-.02,hz:.012});
    flock.begin(); poseBird(PIGEON,pose,flock.bones,flock.add(coat,1)); flock.end(origin);
  };
  return () => {
    controller.abort();hud.flight=undefined;hud.repaint(); ctx.cameraman=null; ctx.world.along();
    pad.remove(); document.body.classList.remove('inFlight');
    ctx.input.enabled=true; flock.group.removeFromParent(); flock.dispose();
  };
}
