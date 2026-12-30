import { ASHLAR, GLASS, GRANITE, landmark } from '../kit';
import { write } from '../parts';

// Porches of the former General Post Office on the south of George Square.
export const postOffice = landmark({
  name: 'General Post Office', ll: [55.860621, -4.249798], facing: 11.8, r: 31, h: 22, near: 155, mid: 620,
  build(s) {
    const trim = { c: 0xd5c2a6, rough: .77, s: ASHLAR };
    const stone = { ...trim, c: 0xb39a7b };
    const granite = { c: 0x995f55, rough: .36, s: GRANITE };
    for (const [y,d,h] of [[5.8,.6,.23],[6.18,.48,.19],[11.3,.37,.21],[19.6,.66,.32]]) {
      s.paint(trim);s.box(0,y,.12,57.3,h,d);
    }
    for (const x of [-22.7,0,22.7]) {
      const w=x?5.4:8.8;
      s.at(x,s.ground(x,0),0,()=>{
        s.paint(stone);s.box(0,-.35,.12,w,6.32,.78);
        s.paint({c:0x232c35,s:GLASS,glow:.2});s.box(0,.12,.56,2.66,4.05,.19);
        s.paint(granite);
        for(const a of [-1,1]){
          const col=w/2-.65;
          s.at(a*col,.04,1.04,()=>{
            s.box(0,0,0,1.03,.76,1.02);
            s.lathe([[.49,.76],[.47,.93],[.34,1.08],[.31,4.57],[.45,4.73],[.46,5.02]],s.lod?8:16);
            s.box(0,5,0,1.12,.27,1.05);
          });
        }
        s.paint(trim);s.box(0,5.23,.84,w+.2,.72,1.96,'');
        s.box(0,5.97,.83,w+.6,.2,2.14,'');
        if(!x){s.paint({c:0x4d3929});write(s,'GENERAL POST OFFICE',0,5.44,1.84,.31,.048,.03)}
        s.paint(stone); s.tri([-w/2,6.17,1.68],[w/2,6.17,1.68],[0,7.53,1.68]);
        for(const a of [-1,1])s.at(a*w/4,6.86,.92,()=>{s.paint(trim);s.box(0,0,0,Math.hypot(w/2,1.36)+.15,.19,1.83,'')},0,1,0,-a*Math.atan(2.72/w));
      });
    }
  }
});
