"""Scritte italiane sulla bici: riscrive le etichette nella texture (una volta sola)."""
from PIL import Image,ImageDraw,ImageFont
F='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'
im=Image.open('public/bike/voi_col.webp').convert('RGB')
def scritta(box,righe,giro,sfondo):
    x0,y0,x1,y1=box;w,h=(x1-x0,y1-y0) if giro==180 else (y1-y0,x1-x0);K=4;t=Image.new('RGB',(w*K,h*K),sfondo);d=ImageDraw.Draw(t);y=0;tot=sum(r[1] for r in righe)
    for testo,q,col in righe:
        H=h*K*q/tot;s=int(H*.98)
        while s>6 and (d.textlength(testo,font=ImageFont.truetype(F,s))>w*K*.96): s-=1
        d.text((w*K/2,y+H/2),testo,font=ImageFont.truetype(F,s),fill=col,anchor='mm');y+=H
    im.paste(t.rotate(giro,expand=True).resize((x1-x0,y1-y0),Image.LANCZOS),(x0,y0))
N=(38,38,38);B=(236,235,228);R=(228,94,98);C=(200,72,70)
scritta((1784,622,1916,673),[('TIENI LA DESTRA',3,N),('Precedenza ai pedoni',2.2,(70,70,70))],180,B)
for b in((730,530,762,755),(1487,1130,1516,1335)): 
    scritta((b[0]-(6 if b[0]>1000 else 8),b[1],b[2]+(6 if b[0]>1000 else 8),b[3]),[('PADOVA IN BICI',1,C)],270,B)
for b in((120,165,148,240),(530,378,574,492),(655,378,698,492)): scritta(b,[('PD',1,B)],270,R)
im.save('public/bike/voi_col.webp',quality=92,method=6);p=Image.open('public/bike/voi_col.s.webp').size;im.resize(p,Image.LANCZOS).save('public/bike/voi_col.s.webp',quality=90,method=6)
