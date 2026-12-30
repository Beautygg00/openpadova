import { ASHLAR, GLASS, IRONWORK, LAMP, SHEET, landmark, type Shape } from '../kit';
import { write } from '../parts';

type Shop = { name: string; x: number; z: number; facing: number; width: number; bays: number; fascia: number; light: number };
const steel = { c: 0x282c2d, s: IRONWORK, rough: .38 };
const amber = { c: 0xffe1af, s: LAMP, glow: .66 };
const pane = { c: 0x35434b, s: GLASS, rough: .15, metal: .25, glow: .25 };

function windowBay(s: Shape, shop: Shop, door: boolean, b: number) {
  const warm = shop.name === 'KLOUD';
  s.paint(warm ? { ...pane, c: 0x705742 } : pane);
  s.box(0,.08,.23,b-.08,3.3,.12);
  s.paint(steel);
  for (const x of [-b/2,b/2]) s.box(x,-.18,.27,.093,3.75,.21);
  s.box(0,2.73,.33,b,.095,.14);
  s.box(0,-.42,.31,b,.57,.2);
  if (door) {
    s.box(0,.1,.36,.075,2.65,.1);
    s.paint(amber);for(const x of [-.126,.126])s.box(x,.89,.47,.03,.61,.05);
    s.paint(steel);s.box(0,2.87,.86,b+.38,.14,1.32,'');
    s.paint(amber);s.box(0,2.83,1.35,b-.16,.04,.035);
  } else if (warm) {
    s.paint({ c: 0xbfa58a, s: ASHLAR });s.box(0,.22,.36,b-.22,.6,.2);
    s.paint(amber);s.box(0,.81,.44,b-.23,.042,.095);
    for(const x of [-b*.23,b*.23]){
      s.paint(steel);s.box(x,2.03,.33,.028,.72,.025);
      s.paint(amber);s.at(x,1.97,.36,()=>s.lathe([[0,0],[.12,.03],[.13,.19],[.08,.23],[0,.24]],10));
    }
  } else if(shop.name==='EXCEED') {
    for(const y of [.64,1.26,1.88]){
      s.paint(steel);s.box(0,y,.42,b-.35,.07,.28);
      s.paint(amber);s.box(0,y-.02,.52,b-.49,.028,.04);
      for(const x of [-b*.22,b*.22]){
        s.paint({ c: y===1.26 ? 0xb89973 : 0xecebe2 });
        s.box(x,y+.07,.48,.37,.06,.14);
        s.box(x+.065,y+.13,.48,.22,.09,.12);
      }
    }
  } else {
    s.paint(amber); s.box(0,2.58,.36,b-.48,.045,.06);
    s.paint({c:shop.name==='TRON THEATRE'?0x80312b:0xb48351,rough:.56});
    s.box(0,.3,.36,b-.27,.62,.08);
    for(const side of [-1,1]){
      s.paint(steel);s.box(side*.56,2.02,.365,.027,.64,.033);
      s.paint(amber);s.at(side*.56,1.9,.37,()=>s.lathe([[0,0],[.21,.03],[.09,.21],[0,.21]],10));
    }
    s.paint(steel); s.box(0,.18,.32,.04,2.51,.09);
  }
}
function shopfront(q: Shop) {
  const {name,x,z,facing,width:w,bays}=q;
  return landmark({
    name,ll:[55.8555-z/111339.158,-4.2325+x/62625.324],facing,r:w*.55+2,h:5,near:140,mid:580,
    build(s) {
      const band={c:q.fascia,s:SHEET,rough:.47},lit={c:q.light,glow:.55};
      const b=w/bays;
      s.paint(band);s.box(0,-.58,-.075,w,4.92,.56);
      if(s.lod>1)return;
      for(let i=0;i<bays;i++)s.at((i-(bays-1)/2)*b,0,0,()=>windowBay(s,q,i===Math.floor(bays/2),b));
      s.paint(band);s.box(0,3.15,.33,w+.15,1.14,.56,'');
      s.paint(steel);s.box(0,4.29,.28,w+.28,.12,.9,'');
      s.paint(lit);write(s,name,0,3.43,.64,Math.min(.58,w/name.length*.78),.078,.038);
      if(name==='THE SOCIAL HUB'||name==='TRON THEATRE'){
        const x=w*.5-.74;
        s.paint(band);s.box(x,3.35,.94,.55,5.85,1.39,'');
        for(const a of [-1,1])s.at(x+a*.29,0,.99,()=>{
          s.paint(lit);const word=name.startsWith('TRON')?'TRON':'HUB';
          for(let i=0;i<word.length;i++)write(s,word[i],0,7.73-i*1.05,.03,.74,.103,.028);
        },a*Math.PI/2);
      }
    }
  });
}
// Local metres along the old Sheriff Court, Tron and Candleriggs Square fronts.
export const exceed = shopfront({name:'EXCEED', x:-935.6,z:-458.51,facing:11,width:13.2,bays:5,fascia:0x222425,light:0xfdfaf0});
export const kloud = shopfront({name:'KLOUD', x:-952.41,z:-416.55,facing:281.5,width:12.5,bays:5,fascia:0xe2d9c9,light:0x302b25});
export const hub = shopfront({name:'THE SOCIAL HUB',x:-945.04,z:-274.48,facing:103,width:20.5,bays:7,fascia:0x192321,light:0xffdf45});
export const tron = shopfront({name:'TRON THEATRE', x:-826.94,z:-158.01,facing:14.4,width:11.3,bays:5,fascia:0x86232a,light:0xffeed8});
