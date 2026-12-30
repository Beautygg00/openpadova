"""Scolpisce le statue del Prato: campi di distanza -> superficie -> /tmp/prato/st/<n>.npz; poi strumenti/statue.mjs semplifica e impacca.
python3 strumenti/statue.py [n ...] [--prova] (--prova: griglia grossa e sola immagine)"""
import sys,os,numpy as np
from scipy.ndimage import gaussian_filter,map_coordinates,zoom
OUT='/tmp/prato/st';F=np.float32
V=lambda *a:np.array(a,float)
def noise(shape,cell,seed):
    r=np.random.default_rng(seed);n=[max(4,int(np.ceil(s/cell))+3) for s in shape];g=r.normal(size=n).astype(F)
    z=zoom(g,[s/(m-2.) for s,m in zip(shape,n)],order=1)[:shape[0],:shape[1],:shape[2]];return gaussian_filter(z,min(cell/2.5,6))
class Vol:
    def __init__(s,lo,hi,h):
        s.lo=V(*lo);s.h=h;s.n=[int(np.ceil((b-a)/h))+1 for a,b in zip(lo,hi)];s.x,s.y,s.z=[(lo[k]+h*np.arange(s.n[k])).astype(F) for k in range(3)];s.D=np.full(s.n,1.,F)
    def grid(s,sl=None):
        sl=sl or(slice(None),)*3;return s.x[sl[0]][:,None,None],s.y[sl[1]][None,:,None],s.z[sl[2]][None,None,:]
    def box(s,lo,hi):
        r=[]
        for k in range(3):
            a=max(0,int((lo[k]-s.lo[k])/s.h));b=min(s.n[k],int((hi[k]-s.lo[k])/s.h)+2)
            if b<=a: return None
            r.append(slice(a,b))
        return tuple(r)
    def put(s,f,lo,hi,k=.02,op='+'):
        m=k+.06;sl=s.box([a-m for a in lo],[a+m for a in hi])
        if sl is None: return
        d=np.broadcast_to(f(*s.grid(sl)),[q.stop-q.start for q in sl]).astype(F);A=s.D[sl]
        if op=='-': s.D[sl]=smax(A,-d,k)
        else: s.D[sl]=smin(A,d,k)
    def cone(s,a,b,ra,rb,k=.02,op='+',flat=None):
        a,b=V(*a),V(*b);ab=b-a;L=ab@ab+1e-9;R=max(ra,rb)
        def f(x,y,z):
            t=np.clip(((x-a[0])*ab[0]+(y-a[1])*ab[1]+(z-a[2])*ab[2])/L,0,1);return np.sqrt((x-a[0]-ab[0]*t)**2+(y-a[1]-ab[1]*t)**2+(z-a[2]-ab[2]*t)**2)-(ra+(rb-ra)*t)
        s.put(f,np.minimum(a,b)-R,np.maximum(a,b)+R,k,op)
    def ell(s,c,r,k=.02,op='+',rot=None):
        c=V(*c);r=V(*r);M=np.eye(3) if rot is None else rot;R=r.max()
        def f(x,y,z):
            X,Y,Z=x-c[0],y-c[1],z-c[2];p=[(M[0,q]*X+M[1,q]*Y+M[2,q]*Z)/r[q] for q in range(3)];k0=np.sqrt(p[0]**2+p[1]**2+p[2]**2);k1=np.sqrt(sum((p[q]/r[q])**2 for q in range(3)))+1e-6;return k0*(k0-1)/k1
        e=np.abs(M)@r;s.put(f,c-e,c+e,k,op)
    def bx(s,c,r,e=.006,k=.01,op='+',rot=None):
        c=V(*c);r=V(*r)-e;M=np.eye(3) if rot is None else rot
        def f(x,y,z):
            X,Y,Z=x-c[0],y-c[1],z-c[2];q=[np.abs(M[0,i]*X+M[1,i]*Y+M[2,i]*Z)-r[i] for i in range(3)];return np.sqrt(sum(np.maximum(v,0)**2 for v in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-e
        w=np.abs(M)@(r+e);s.put(f,c-w,c+w,k,op)
    def path(s,P,R,k=.01,op='+'):
        for a,b,ra,rb in zip(P,P[1:],R,R[1:]): s.cone(a,b,ra,rb,k,op)
def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.maximum(k-np.abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
smax=lambda a,b,k:-smin(-a,-b,k)
def rot(ax,a):
    c,s=np.cos(a),np.sin(a);return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
fold=lambda p,e=.75:np.abs(np.sin(p*.5))**e
def tab(y,T): a=np.array(T,float);o=np.argsort(a[:,0]);return [np.interp(y,a[o,0],a[o,c]).astype(F) for c in range(1,a.shape[1])]
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# ---------- superficie
def nets(D,lo,h):
    n=D.shape;I=D<0;mx=I[:-1,:-1,:-1].copy();mn=mx.copy()
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):
                q=I[a:n[0]-1+a,b:n[1]-1+b,c:n[2]-1+c];mx|=q;mn&=q
    act=np.argwhere(mx&~mn);ix=np.full([m-1 for m in n],-1,np.int32);ix[tuple(act.T)]=np.arange(len(act));S=np.zeros((len(act),3));W=np.zeros(len(act));C=[(a,b,c) for a in(0,1) for b in(0,1) for c in(0,1)]
    for p in C:
        for ax in range(3):
            if p[ax]: continue
            q=list(p);q[ax]=1;d0=D[tuple((act+p).T)];d1=D[tuple((act+q).T)];m=(d0<0)!=(d1<0);t=d0[m]/(d0[m]-d1[m]);v=np.tile(np.array(p,float),(m.sum(),1));v[:,ax]+=t;S[m]+=v;W[m]+=1
    P=lo+(act+S/W[:,None])*h;Q=[]
    for ax in range(3):
        u,w=(ax+1)%3,(ax+2)%3;sl0=[slice(1,m-1) for m in n];sl0[ax]=slice(0,n[ax]-1);sl1=list(sl0);sl1[ax]=slice(1,n[ax]);a=I[tuple(sl0)];b=I[tuple(sl1)]
        for flip,m in((0,a&~b),(1,~a&b)):
            e=np.argwhere(m);o=np.ones(3,int);o[ax]=0;e=e+o;f=lambda du,dw:(lambda r:ix[tuple(r.T)])(e-np.array([du if k==u else dw if k==w else 0 for k in range(3)]));q=[f(1,1),f(0,1),f(0,0),f(1,0)];q=q[::-1] if flip else q;Q.append(np.stack(q,1))
    Q=np.concatenate(Q);Q=Q[(Q>=0).all(1)];T=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]]);return P,T
def finish(v,sm=.6):
    D=gaussian_filter(v.D,sm) if sm else v.D;P,T=nets(D,v.lo,v.h);q=((P-v.lo)/v.h).T;G=np.stack([map_coordinates(g,q,order=1,mode='nearest') for g in np.gradient(gaussian_filter(D,.5))],1);N=G/(np.linalg.norm(G,axis=1,keepdims=True)+1e-9)
    occ=(D<0).astype(F);A=[]
    for r in(.02,.07):
        b=gaussian_filter(occ,r/v.h,truncate=2.5);p=((P+N*r*.8-v.lo)/v.h).T;A.append(map_coordinates(b,p,order=1,mode='nearest'))
    return P,N,T,np.stack(A,1)
# ---------- testa (centro a meta' cranio, guarda +z), griglia fine
def head(c,h):
    v=Vol((-.21,-.3 if c.get('barba')!='lunga' else -.36,-.2),(.21,.34,.24),h);r=np.random.default_rng(c['seme'])
    v.ell((0,.03,-.012),(.076,.092,.095),.0);v.ell((0,-.045,.03),(.054,.066,.06),.04);v.cone((-.034,-.004,.056),(-.05,-.02,.03),.022,.02,.025);v.cone((.034,-.004,.056),(.05,-.02,.03),.022,.02,.025);v.ell((0,-.094,.068),(.022,.017,.02),.025)
    v.cone((0,-.05,-.025),(0,-.17,-.042),.056,.064,.03)
    for s in(-1,1):
        v.cone((s*.012,.034,.083),(s*.047,.034,.064),.010,.008,.016);v.ell((s*.031,.013,.088),(.018,.0105,.016),.014,'-');v.ell((s*.031,.0125,.0665),(.0165,.0125,.0155),.002);v.cone((s*.014,.017,.0775),(s*.031,.0245,.0815),.0042,.0045,.004);v.cone((s*.031,.0245,.0815),(s*.048,.014,.069),.0045,.004,.004);v.cone((s*.016,.006,.077),(s*.046,.007,.069),.0038,.0034,.005)
        v.ell((s*.0125,-.030,.092),(.0085,.0075,.011),.008);v.ell((s*.077,.002,-.006),(.010,.032,.019),.006,rot=rot('x',-.15));v.ell((s*.085,.004,.0),(.006,.02,.010),.004,'-')
        v.cone((s*.024,-.022,.082),(s*.036,-.055,.066),.002,.002,.006,'-')
    v.cone((0,.03,.086),(0,-.022,.109),.0075,.0105,.012);v.ell((0,-.026,.106),(.0115,.0095,.012),.008)
    v.ell((0,-.0525,.0865),(.021,.0062,.011),.006);v.ell((0,-.0655,.084),(.0175,.007,.012),.006);v.cone((-.022,-.0585,.083),(.022,-.0585,.083),.0022,.0022,.0045,'-');v.cone((0,-.036,.097),(0,-.047,.095),.003,.003,.005,'-')
    x,y,z=v.grid();b=c.get('barba')
    if b:
        L={'corta':.03,'media':.075,'lunga':.17}[b];w=Vol(v.lo,(.21,.34,.24),h);w.ell((0,-.066,.034),(.061,.05,.062),0);w.ell((0,-.085-L*.45,.066),(.046,.035+L*.55,.036),.03);
        for s in(-1,1): w.cone((s*.064,.0,.018),(s*.055,-.06,.036),.013,.022,.02)
        w.ell((0,-.050,.095),(.038,.012,.06),.012,'-') if b=='corta' else w.ell((0,-.052,.105),(.026,.014,.03),.012,'-')
        n=noise(w.n,.05/h,c['seme']+3);w.D-=(.0085*(fold(x*260+y*(40+90*np.sign(x))+n*7)-.45)).astype(F)*step(.0,-.05,y);v.D=smin(v.D,w.D,.004)
        for s in(-1,1): v.path([(s*.003,-.043,.1),(s*.022,-.049,.092),(s*.04,-.066,.076),(s*.046,-.082,.066)],[.0065,.0085,.007,.003],.005)
    cap=c.get('capelli','corti')
    if cap!='calvo':
        w=Vol(v.lo,(.21,.34,.24),h);g=[]
        front=lambda p:p[2]>.035 and p[1]<.052 or p[2]>.0 and p[1]<.02 and abs(p[0])<.07
        n=150 if cap in('ricci','lunghi','parrucca') else 230
        for k in range(n*2):
            u=1-(k+.5)/(n);  # sfera di Fibonacci fin sotto la nuca
            if u<-.75: break
            a=k*2.39996;q=np.sqrt(max(0,1-u*u));p=V(np.cos(a)*q*.078,.03+u*.094,-.012+np.sin(a)*q*.097)
            if front(p): continue
            g.append(p)
        for p in g:
            d=p-V(0,.03,-.012);d/=np.linalg.norm(d);e=np.cross(d,V(0,1,0)+r.normal(size=3)*.6);e/=np.linalg.norm(e);R=r.uniform(.011,.017) if cap!='corti' else r.uniform(.007,.010);t=.016 if cap!='corti' else .014
            if cap=='corti': e=np.cross(d,V(1,.2,0));e/=np.linalg.norm(e)+1e-6
            m=p+d*(R*.55);w.path([m-e*t,m+d*R*.5,m+e*t],[R*.6,R,R*.55],.004)
        if cap in('lunghi','parrucca'):
            for s in(-1,1):
                for q in range(9):
                    a=np.radians(75+q*11.5)*s;X,Z=np.sin(a)*.09,np.cos(a)*.1-.02;P=[];amp=.013;ph=r.uniform(0,6);end=-.15 if cap=='lunghi' else -.2
                    for t in np.linspace(0,1,9): P.append((X*(1+.25*t)+amp*np.sin(ph+t*13)*np.cos(a),.03+(end-.03)*t,Z-.02*t+amp*np.cos(ph+t*13)))
                    w.path(P,np.interp(np.linspace(0,1,9),[0,.6,1],[.016,.019,.008]),.006)
        v.D=smin(v.D,w.D,.005)
    k=c.get('capo')
    if k=='tricorno':
        w=Vol(v.lo,(.21,.34,.24),h);w.ell((0,.09,-.012),(.083,.062,.098),0);w.D=smax(w.D,(.078-y).astype(F)+0*w.D,.004);v.D=smin(v.D,w.D,.004)
        a=np.arctan2(x,z+.01);R=np.sqrt(x**2+(z+.01)**2);lob=np.cos(1.5*(a))**2;rim=.10+.055*lob;yy=.078+(.052)*(1-lob)*step(.085,.12,R)+.018*lob;d=np.maximum(np.maximum(np.abs(y-yy)-.0065-.03*(1-lob)*step(.1,.105,R)*(R<.13),R-rim-.0),.0*R-.02);v.D=smin(v.D,(d*.7).astype(F),.004)
    if k=='elmo':
        w=Vol(v.lo,(.21,.34,.24),h);w.ell((0,.045,-.016),(.092,.105,.112),0);w.D=smax(w.D,(np.where(z>.03,.052,-.06+.0*z)-y+.0*w.D).astype(F),.006);w.D=smax(w.D,(-(np.sqrt((x/.075)**2+((y-.0)/.055)**2)-1)*.055*1.+np.where(z<.02,1,0)).astype(F),.006);v.D=smin(v.D,w.D,.003)
        for s in(-1,1): v.path([(s*.0,.062,.104),(s*.05,.054,.083),(s*.086,.045,.03)],[.009,.009,.008],.004);v.ell((s*.083,-.03,.02),(.012,.045,.028),.006)
        q=[(0,.13+.075*np.sin(t),-.02+.0-.15*np.cos(t)*-1) for t in np.linspace(.6,3.3,16)];v.path(q,[.012]+[.0215]*13+[.016,.01],.004);d=np.arctan2(y-.1,z);
        w=Vol(v.lo,(.21,.34,.24),h)
        for a in np.linspace(.35,2.9,30): w.cone((0,.09+.09*np.sin(a),.0+.095*np.cos(a)-.02),(0,.10+.165*np.sin(a),.0+.165*np.cos(a)-.03),.0105,.0085,.002)
        for t in np.linspace(0,1,7): w.cone((0,.1-.2*t,-.15-.02*np.sin(t*3)),(0,.07-.2*t,-.165),.012,.009,.004)
        v.D=smin(v.D,w.D,.003)
    if k=='lauro':
        for s in(-1,1):
            for t in np.linspace(.12,2.75,13):
                X,Z=np.sin(t)*.092,np.cos(t)*.112-.012;yy=.075-.028*(t/2.75);d=V(np.cos(t)*s,0,-np.sin(t));n=V(np.sin(t)*s,0,np.cos(t));
                for e in(-1,1): c0=V(s*X,yy+e*.007,Z)+n*.005;v.path([c0+d*.012,c0-d*.006+V(0,e*.010,0)+n*.006,c0-d*.026+V(0,e*.017,0)+n*.012],[.0035,.0095,.0025],.002)
    if k in('berretto','tocco'):
        w=Vol(v.lo,(.21,.34,.24),h)
        if k=='tocco': w.ell((0,.07,-.015),(.09,.045,.108),0);w.ell((.0,.112,-.02),(.112,.036,.125),.02);n=np.arctan2(x,z+.02);w.D-=(.006*(fold(n*22)-.5)*step(.065,.10,y)).astype(F);
        else: w.cone((0,.06,-.012),(0,.13,-.022),.088,.086,.0);w.D=smax(w.D,(np.sqrt((x/1.)**2+((z+.015)/1.1)**2)-.092).astype(F)+0*w.D,.01);w.D=smax(w.D,(y-.165)+0*w.D,.02)
        w.D=smax(w.D,(.05-y-.02*step(.05,-.05,z))+0*w.D,.006);v.D=smin(v.D,w.D,.003)
    if k=='tiara':
        w=Vol(v.lo,(.21,.34,.24),h);T=[(.045,.090),(.09,.0935),(.15,.093),(.21,.080),(.255,.052),(.285,.02),(.29,.0)];R,=tab(y,T);w.D=((np.sqrt(x**2+((z+.012)*.86)**2)-R)*.85).astype(F);w.D=np.maximum(w.D,np.maximum(.043-y,y-.29));a=np.arctan2(x,z)
        for y0 in(.06,.125,.19): w.D-=(.009*np.exp(-((y-y0)/.0085)**2)+.012*np.exp(-((y-y0-.024)/.013)**2)*(np.cos(a*8)**2>.55)).astype(F)
        v.D=smin(v.D,w.D,.003);v.ell((0,.305,-.012),(.016,.016,.016),.004);v.bx((0,.325,-.012),(.004,.014,.004));v.bx((0,.327,-.012),(.011,.004,.004))
        for s in(-1,1): v.path([(s*.045,.05,-.11),(s*.05,-.08,-.115),(s*.055,-.2,-.13)],[.012,.013,.015],.004)
    if k=='corona':
        a=np.arctan2(x,z+.012);R=np.sqrt(x**2+((z+.012)*.86)**2);top=.105+.026*np.abs(np.cos(a*4))**6;d=np.maximum(np.abs(R-.093)-.0065,np.maximum(.062-y,y-top));v.D=smin(v.D,d.astype(F),.003)
        for q in range(8): t=q*np.pi/4;v.ell((np.sin(t)*.094,.138,np.cos(t)*.109-.012),(.008,.008,.008),.003)
    if k=='cappuccio':
        w=Vol(v.lo,(.21,.34,.24),h);w.ell((0,.03,-.03),(.108,.125,.125),0);w.ell((0,-.08,-.04),(.11,.12,.12),.05);u=Vol(v.lo,(.21,.34,.24),h);u.ell((0,.0,.10),(.082,.118,.12),0);u.ell((0,-.09,.1),(.075,.1,.1),.04);w.D=smax(w.D,-u.D,.008);w.D-=(.006*(fold(y*90+np.abs(x)*40+z*50)-.5)).astype(F);v.D=smin(v.D,w.D,.004)
    return v
# ---------- mano: polso in 0, dita verso +y, palmo verso +z, pollice verso +x*lato
def hand(tipo,lato,h):
    v=Vol((-.09,-.06,-.07),(.09,.215,.13),h);v.cone((0,-.05,0),(0,.0,0),.026,.024,0);v.bx((0,.045,0),(.036,.042,.014),.012,.02);cu={'rilassata':[.35,.5,.35],'presa':[1.25,1.45,.8],'benedice':[.05,.08,.05],'aperta':[.12,.2,.15],'indice':[1.2,1.5,.7]}[tipo]
    for f in range(4):
        X=(.027-f*.018)*lato;L=[.044,.05,.046,.036][f];c=list(cu)
        if tipo=='benedice' and f>1 or tipo=='indice' and f==0: c=[1.3,1.4,.8] if tipo=='benedice' else [.05,.1,.05]
        p=V(X,.084-.004*abs(f-1),0);a=0;P=[p]
        for q,l in zip(c,(L,L*.62,L*.5)): a+=q;p=p+V(X*.12 if a<1 else 0,np.cos(a)*l,np.sin(a)*l);P.append(p)
        v.path(P,[.0105,.0098,.009,.0075],.004)
    g=lato;P=[V(g*.026,.012,.008),V(g*.048,.04,.022),V(g*.05,.068,.034),V(g*.045,.088,.044)] if tipo!='presa' else [V(g*.026,.012,.01),V(g*.044,.035,.03),V(g*.03,.055,.055),V(g*.008,.063,.062)];v.path(P,[.015,.0125,.0105,.008],.008);return v
def frame(d,up):
    y=V(*d);y/=np.linalg.norm(y);z=V(*up);z=z-y*(z@y);z/=np.linalg.norm(z);return np.stack([np.cross(y,z),y,z],1)
# ---------- corpo
P0=dict(anR=(-.075,.09,-.01),knR=(-.105,.5,.02),hiR=(-.125,.945,0),anL=(.165,.095,.09),knL=(.135,.51,.15),hiL=(.06,.905,.005),vita=(-.030,1.10,.0),petto=(-.012,1.32,-.005),collo=(.0,1.515,-.015),shR=(-.172,1.435,-.015),shL=(.172,1.478,-.02),elR=(-.265,1.17,-.03),wrR=(-.20,1.02,.19),elL=(.275,1.19,-.03),wrL=(.13,1.22,.20),dR=(.3,-.5,.8),pR=(1,0,0),dL=(-.8,.35,.5),pL=(0,.6,-.8),testa=(.012,1.668,.014),giro=.35,china=.05)
def legs(v,p,g=0,k=.03,polp=1):
    for s in'RL':
        h,n,a=[V(*p[q+s]) for q in('hi','kn','an')];v.cone(h,n,.088+g,.058+g,k);v.ell(n+V(0,.0,.018),(.045+g,.05+g,.044+g),.04);v.cone(n,a+V(0,.02,0),.052+g,.036+g,k);v.ell(n*.68+a*.32+V(0,0,-.022),(.05+g,.105,.05+g),.03) if polp else 0
def feet(v,p,stiv=False):
    for s in'RL':
        a=V(*p['an'+s]);d=V(-.35 if s=='R' else .55,0,1);d/=np.linalg.norm(d);y0=.062;b=V(a[0],y0+.03,a[2])
        v.cone(a+V(0,.03,0),b-d*.03,.040,.038,.02);v.cone(b+d*.0,b+d*.13+V(0,-.008,0),.040,.034,.03);v.cone(b+d*.13+V(0,-.01,0),b+d*.185+V(0,-.012,0),.034,.026,.02)
        if stiv:
            n=V(*p['kn'+s]);q=n*.78+a*.22;v.cone(q,q+(a-n)*.12,.068,.064,.004);v.cone(q,a+V(0,.03,0),.058,.044,.01)
def torso(v,p,g=0):
    w,c,n=V(*p['vita']),V(*p['petto']),V(*p['collo']);hp=(V(*p['hiR'])+V(*p['hiL']))/2;v.ell(hp+V(0,.03,-.005),(.165+g,.115+g,.115+g),.05);v.ell(w,(.135+g,.14,.102+g),.08);v.ell(c+V(0,-.02,0),(.168+g,.17+g,.118+g),.08);v.cone(V(*p['shR']),V(*p['shL']),.054+g,.054+g,.05);v.cone(c+V(0,.1,-.01),n+V(0,.03,0),.08+g,.056+g*.5,.06)
def arm(v,p,s,g=0,r=(.056,.044,.04,.028),k=.03):
    a,e,w=[V(*p[q+s]) for q in('sh','el','wr')];v.ell(a,(.058+g,.064+g,.058+g),k);v.cone(a,e,r[0]+g,r[1]+g,k);v.cone(e,e*.6+w*.4,r[2]+g*.9,r[2]+.003+g,.02);v.cone(e*.6+w*.4,w,r[2]+.003+g,r[3]+g,.02)
def sleeve(v,p,s,g0,g1,sem,k=.02,frac=1.,amp=.012,passo=62):
    """manica: due coni con grinze che girano attorno al braccio"""
    a,e,w=[V(*p[q+s]) for q in('sh','el','wr')];w=e+(w-e)*frac;u=Vol(v.lo,v.lo+(np.array(v.n)-1)*v.h,v.h);u.ell(a,(g0*1.03,)*3,.02);u.cone(a,e,g0,(g0+g1)*.5,.03);u.cone(e,w,(g0+g1)*.5,g1,.03);d=(w-e)/np.linalg.norm(w-e)
    lo=np.minimum(np.minimum(a,e),w)-g1-g0-.03;hi=np.maximum(np.maximum(a,e),w)+g1+g0+.03;sl=v.box(lo,hi);x,y,z=v.grid(sl);t=(x-w[0])*d[0]+(y-w[1])*d[1]+(z-w[2])*d[2];D=u.D[sl];n=NOI[sl];ang=np.arctan2(z-e[2],x-e[0]);D-=(amp*(fold(y*passo+t*30+ang*2+n*5+sem)-.5)).astype(F)
    if g1>.055: inn=np.sqrt((x-w[0]-d[0]*t)**2+(y-w[1]-d[1]*t)**2+(z-w[2]-d[2]*t)**2)-(g1-.014);D=smax(D,-np.maximum(inn,-t-.10).astype(F),.006);D-=.004*np.exp(-((t+.01)/.012)**2).astype(F)
    v.D[sl]=smin(v.D[sl],smax(D,t.astype(F)-.0,.008),k)
def falda(v,T,n,amp,sem,liscia=None,k=.05,base=None,spir=0.,warp=2.2,e=.75):
    """veste a sezione ellittica: T=[(y,rx,rz,cx,cz)], pieghe a canne che crescono verso il basso"""
    x,y,z=v.grid();rx,rz,cx,cz=tab(y,T);X,Z=(x-cx)/rx,(z-cz)/rz;R=np.sqrt(X*X+Z*Z);D=((R-1)*np.minimum(rx,rz)).astype(F);y0,y1=min(t[0] for t in T),max(t[0] for t in T);a=np.arctan2(X,Z);
    if base is not None: D=smin(D,base,k)
    f=np.clip((y1-y)/(y1-y0),0,1);A=amp*(.25+.75*f**.8);m=fold(a*n+NOI*warp+spir*y+sem,e)*.62+fold(a*(n*2-3)+NOI2*warp*1.3+sem*2,e)*.38
    if liscia is not None: A=A*liscia
    D=D-(A*(m-.45)*1.9).astype(F);D=np.maximum(D,np.maximum(y0-y,y-y1).astype(F));return D
def piega(n,sem=0,e=.75,w=2.5): return fold(n+NOI*w+sem,e)*.65+fold(n*1.9+NOI2*w+sem*3+1,e)*.35
def libro(v,c,M,r=(.085,.115,.024),k=.003):
    v.bx(c,r,.004,k,rot=M);v.bx(V(*c)+M@V(.012,0,0),(r[0]-.006,r[1]-.008,r[2]-.007),.002,.0,'+',M);
    for s in(-1,1): v.bx(V(*c)+M@V(r[0]-.002,0,0),(.008,r[1]-.007,r[2]-.0075),.002,.002,'-',M)
def base(v,sem,appoggio=None,lato=1,p=None):
    r=np.random.default_rng(sem);v.bx((0,.03,.03),(.27,.034,.235),.014,.01)
    for q in range(9): a=r.uniform(0,6.28);v.ell((np.cos(a)*.17,.06,.02+np.sin(a)*.14),(r.uniform(.05,.09),r.uniform(.012,.03),r.uniform(.05,.08)),.02)
    X=-.19*lato;Z=-.075
    if appoggio=='tronco':
        P=[(X,.05,Z),(X-.01*lato,.25,Z-.005),(X+.02*lato,.45,Z+.01),(X+.0,.66,Z+.02)];v.path(P,[.095,.07,.066,.06],.03);v.cone((X,.42,Z),(X-.075*lato,.56,Z+.05),.034,.028,.02);v.cone((X,.2,Z),(X-.06*lato,.05,Z+.09),.04,.03,.03)
        x,y,z=v.grid();sl=v.box((X-.16,.06,Z-.15),(X+.16,.72,Z+.16));xx,yy,zz=v.grid(sl);v.D[sl]-=(.007*(fold(np.arctan2(xx-X,zz-Z)*9+NOI[sl]*4,.6)-.5)*step(.16,.1,np.sqrt((xx-X)**2+(zz-Z)**2))).astype(F)
    if appoggio=='libri':
        y=.065
        for q in range(5): t=[.03,.026,.034,.024,.03][q];M=rot('y',r.uniform(-.5,.5));M=M@rot('x',np.pi/2);libro(v,(X+r.uniform(-.015,.015),y+t,Z+.02),M,(.085-.004*q,.115-.004*q,t));y+=2*t+.001
    if appoggio=='globo': v.cone((X,.06,Z),(X,.2,Z),.07,.03,.02);v.ell((X,.32,Z),(.125,.125,.125),.006);x,y,z=v.grid();sl=v.box((X-.17,.16,Z-.17),(X+.17,.5,Z+.17));xx,yy,zz=v.grid(sl);v.D[sl]-=(.008*np.exp(-(((yy-.32)*.9+(xx-X)*.45)/.013)**2)).astype(F)
    if appoggio=='scudo': v.ell((X-.03*lato,.36,Z+.09),(.045,.30,.18),.01,rot=rot('z',.12*lato));v.ell((X-.07*lato,.36,Z+.10),(.03,.06,.05),.01)
    if appoggio=='busto': v.bx((X,.22,Z+.02),(.075,.16,.07),.008,.008);v.ell((X,.42,Z+.02),(.085,.055,.05),.02);v.cone((X,.44,Z+.02),(X,.5,Z+.025),.03,.028,.015);v.ell((X,.55,Z+.03),(.045,.06,.052),.012);v.cone((X,.56,Z+.08),(X,.54,Z+.088),.008,.01,.008)
def mantello(v,fuori,taglio,off,amp,ph,e=.75,bordo=.006,k=.004):
    """panno sopra a tutto: superficie sfocata, tagliata dal campo `taglio`(>0 = via)"""
    D=fuori-off-(amp*(ph-.45)*1.9);D=smax(D,taglio.astype(F),.012);v.D=smin(v.D,D.astype(F),k)
def corpo(c,h):
    global NOI,NOI2
    v=Vol((-.56,-.01,-.44),(.56,c.get('alto',1.75),.5),h);NOI=noise(v.n,.16/h,c['seme']);NOI2=noise(v.n,.07/h,c['seme']+1);p={**P0,**c.get('posa',{})};x,y,z=v.grid();X,Y,Z=np.broadcast_arrays(x,y,z);t=c['veste'];sem=c['seme'];un=lambda:Vol(v.lo,v.lo+(np.array(v.n)-1)*h,h)
    kn=V(*p['knL']);lis=1-.75*np.exp(-(((x-kn[0])/.085)**2+((y-kn[1]-.12)/.24)**2+((z-kn[2]-.05)/.12)**2));ang=np.arctan2(x,z)
    if t in('toga','veste','frate','papa','dotto'):
        b=un();torso(b,p,.012);legs(b,p,.022,.05);w=.0 if t!='papa' else .03
        T=[(.055,.27+w,.215+w,.03,.045),(.30,.225+w,.185+w,.025,.035),(.62,.198+w,.165+w,.015,.025),(.95,.185,.142,0,.01),(1.10,.155,.122,-.01,0),(1.30,.18,.135,0,0),(1.47,.15,.10,0,-.01),(1.52,.062,.062,0,-.02),(1.545,.03,.03,0,-.02)]
        D=falda(v,T,13 if t!='frate' else 11,.028 if t!='toga' else .024,sem,lis,.06,b.D);v.D=smin(v.D,D,.0);feet(v,p)
        if t in('frate','dotto','veste'):  # cintura o cordone
            cy=1.075-.12*x+.02*NOI;v.D+=(.016*np.exp(-((y-cy)/.03)**2)).astype(F)
            if t=='frate':
                for dy in(-.008,.008): 
                    d=np.maximum(np.abs(y-cy-dy)-.0065,0)
                    q=np.sqrt((v.D-.004)**2+(y-cy-dy)**2)-.0085;v.D=np.minimum(v.D,q.astype(F))
                pp=[(-.06,1.075,.125),(-.07,.95,.155),(-.065,.78,.19),(-.06,.62,.225)];v.path(pp,[.0085]*4,.002)
                for yy in(.9,.8,.7): v.ell((-.066,yy,.15+(1.0-yy)*.17),(.013,.016,.013),.002)
        if t=='dotto':  # toga aperta da professore: due bande lisce davanti
            for s in(-1,1): v.path([(s*.06,1.5,.075),(s*.075,1.3,.135),(s*.07,1.05,.14),(s*.08,.6,.2),(s*.1,.12,.27)],[.02,.026,.026,.03,.034],.004)
    if t in('corazza','farsetto','settecento','tunica'):
        g={'corazza':.012,'farsetto':.016,'settecento':.012,'tunica':.01}[t];torso(v,p,g);legs(v,p,.004 if t!='corazza' else .006,.03);feet(v,p,t in('settecento','corazza'));w,ch=V(*p['vita']),V(*p['petto'])
        if t=='corazza':
            for s in(-1,1): v.ell((ch[0]+s*.078,ch[1]+.045,.103),(.082,.062,.018),.03);v.ell((w[0]+s*.034,w[1]+.075,.104),(.03,.026,.016),.012);v.ell((w[0]+s*.034,w[1]+.02,.100),(.03,.025,.016),.012);v.ell((s*.1,1.36,-.09),(.07,.09,.03),.03)
            v.D-=(.007*np.exp(-((y-(.985+.05*np.cos(x*9)*0-.045*np.exp(-(x/.07)**2)))/.011)**2)*(np.abs(v.D)<.05)).astype(F)
            for R0,y1,y0,rx,rz,m in((0,1.0,.72,.215,.175,20),(1,1.02,.86,.20,.16,17)):  # pteruges
                T=[(y0,rx,rz,-.0,.02),(y1,.165,.125,-.008,.005)];r1,r2,cx,cz=tab(y,T);XX,ZZ=(x-cx)/r1,(z-cz)/r2;Q=np.sqrt(XX**2+ZZ**2);a=np.arctan2(XX,ZZ)*m/2;q=np.abs(np.sin(a+R0*.8));d=np.abs(Q-1)*np.minimum(r1,r2)-.010-.006*np.minimum(q*2.2,1);d=np.maximum(d,(.16-q)*.05);yb=y0+.022*(1-np.sqrt(np.clip(q,0,1)))*1.5;d=np.maximum(d,np.maximum(yb-y,y-y1));v.D=smin(v.D,d.astype(F),.004)
            for s in'RL': a,e=V(*p['sh'+s]),V(*p['el'+s]);v.ell(a+V(0,.012,0),(.085,.066,.082),.006);v.cone(a,a+(e-a)*.42,.08,.072,.004);v.cone(a+(e-a)*.38,a+(e-a)*.45,.078,.076,.002)
            for q in range(13): a=q*.5236;
        if t=='farsetto':
            v.D-=(.0085*(np.abs(np.sin(np.arctan2(x,z)*7))**.5-.5)*step(1.02,1.08,y)*step(1.5,1.42,y)*(np.abs(v.D)<.05)).astype(F)
            for q in range(9): v.ell((p['vita'][0]*(1-q/8),1.08+q*.047,.112+.016*np.sin(q*.4)),(.0085,.0085,.0085),.002)
            for s in'RL':  # brache a sbuffo
                a,k_=V(*p['hi'+s]),V(*p['kn'+s]);u=un();q=a*.55+k_*.45;u.ell(q+V(.0,.045,0),(.128,.215,.128),0,rot=frame(a-k_,(0,0,1)));an=np.arctan2(x-q[0],z-q[2]);sl=v.box(q-.25,q+.3);u.D-=(.014*(fold(an*12+NOI*1.5,.6)-.4)).astype(F);v.D=smin(v.D,u.D,.006);v.cone(k_+V(0,.03,0),k_+V(0,.055,0),.068,.07,.003)
            q=(np.sqrt((x/.185)**2+(z/.14)**2)-1)*.14;v.D=smin(v.D,np.maximum(np.maximum(np.abs(q)-.012,.985-y),y-1.075).astype(F),.004);v.D-=(.008*np.exp(-((y-1.075)/.013)**2)*(np.abs(v.D)<.04)).astype(F)
        if t=='settecento':
            T=[(.56,.275,.225,.0,-.005),(.80,.235,.185,0,0),(1.06,.165,.132,-.01,.0),(1.30,.19,.142,0,0),(1.47,.16,.108,0,-.01),(1.53,.07,.07,0,-.015)];b=un();torso(b,p,.024);D=falda(v,T,9,.026,sem,step(1.12,.9,y)+.25,.05,b.D);th=.017;D=np.maximum(D,-(D+th));aper=.055+.16*step(1.0,.55,y)+.02*step(1.2,1.5,y);cut=(aper-np.abs(x-.0-.012*np.sin(y*8)))*(z>0)-(z<=0)*1.;D=smax(D,cut.astype(F),.012);v.D=smin(v.D,D,.003)
            for s in(-1,1):
                for q in range(7): yy=1.38-q*.085;v.ell((s*(.077+.02*step(1.0,.8,yy)),yy,.143+.03*step(1.05,.8,yy)-.012*(yy>1.3)),(.009,.009,.006),.002)
                v.bx((s*.155,.93,.125),(.052,.022,.03),.008,.006,rot=rot('y',s*.75))
            v.D-=(.0035*(fold(x*0+y*95+NOI*4)-.5)*(np.abs(x)<.055)*step(.0,.05,z)*step(.98,1.02,y)).astype(F)
            for q in range(6): v.ell((p['vita'][0]*.6,1.03+q*.058,.121+.012*np.sin(q*.55)),(.0075,)*3,.002)
            v.D-=(.006*np.exp(-((y-.985)/.01)**2)*(np.abs(v.D)<.03)*(np.abs(x)<.1)).astype(F);v.path([(-.02,1.52,.05),(0,1.47,.085),(.01,1.40,.118),(.005,1.33,.13)],[.03,.03,.036,.026],.006);v.path([(-.05,1.53,.02),(0,1.522,.05),(.05,1.53,.02)],[.022]*3,.006)
        if t=='tunica':
            b=un();torso(b,p,.018);D=falda(v,[(.60,.25,.2,.01,.03),(.85,.215,.17,.005,.02),(1.06,.155,.122,-.01,0),(1.3,.18,.135,0,0),(1.47,.15,.1,0,-.01),(1.53,.075,.075,0,-.015)],12,.026,sem,step(1.3,.95,y)*.8+.3,.05,b.D);v.D=smin(v.D,D,.004);cy=1.07-.1*x;v.D+=(.016*np.exp(-((y-cy)/.028)**2)*(v.D<.05)).astype(F)
    m=c.get('maniche','strette')
    for s in'RL':
        mm=m if isinstance(m,str) else m['RL'.index(s)]
        if mm=='nude': arm(v,p,s,.004,k=.012)
        elif mm=='strette': arm(v,p,s,.0);sleeve(v,p,s,.063,.041,sem+s.__hash__()%1,.03,.96,.010,85);w_=V(*p['wr'+s]);e_=V(*p['el'+s]);v.cone(w_+(e_-w_)*.1,w_+(e_-w_)*.02,.046,.044,.003)
        elif mm=='polsini': arm(v,p,s,.0);sleeve(v,p,s,.066,.058,sem,.03,.8,.010,75);w_=V(*p['wr'+s]);e_=V(*p['el'+s]);d_=w_-e_;v.cone(e_+d_*.52,e_+d_*.8,.074,.084,.003);v.cone(e_+d_*.8,w_,.036,.045,.004)
        elif mm=='larghe': arm(v,p,s,-.002);sleeve(v,p,s,.076,.108,sem,.04,.86,.017,46)
        elif mm=='sbuffo': arm(v,p,s,.006);a_,e_,w_=[V(*p[q+s]) for q in('sh','el','wr')];u=un();u.ell(a_*.72+e_*.28,(.105,.135,.105),0,rot=frame(a_-e_,(0,0,1)));u.D-=(.013*(fold(np.arctan2(x-a_[0],z-a_[2])*11+NOI*2,.6)-.4)).astype(F);v.D=smin(v.D,u.D,.006);sleeve(v,p,s,.05,.042,sem,.02,.97,.008,95)
    # ---- panni sopra
    for q in c.get('panni',[]):
        big=gaussian_filter(np.minimum(v.D,.12),.035/h).astype(F);S=1 if q.get('lato','L')=='L' else -1;xx=x*S
        if q['tipo']=='mantello':  # dietro, dalle spalle ai polpacci; largo ai lati
            y0=q.get('fin',.2);u=un();T=[(y0,.30,.20,0,-.075),(.8,.265,.165,0,-.055),(1.2,.235,.13,0,-.035),(1.45,.205,.105,0,-.02),(1.53,.11,.08,0,-.02),(1.56,.07,.07,0,-.02)];rx,rz,cx,cz=tab(y,T);B=((np.sqrt(((x-cx)/rx)**2+((z-cz)/rz)**2)-1)*rz).astype(F);B=smin(B,big+.0,.05);a=np.arctan2(x-cx,-(z-cz));ph=piega(a*11+.35*np.sin(a*3)*y*4,sem);f=np.clip((1.5-y)/1.2,0,1)
            D=B-.012-(.034*(.2+.8*f)*(ph-.45)*1.9);D=np.maximum(D,-(B-.012+.03-(.034*(.2+.8*f)*(ph-.45)*1.2)));zc=.05*step(1.35,1.5,y)-.0+q.get('avanti',.0)*step(1.2,.9,y);cut=np.maximum(np.maximum(z-zc-.02*np.sin(y*14+x*6),y0+.03*np.sin(a*4)-y),y-1.5-.02*(np.abs(x)<.12));D=smax(D.astype(F),cut.astype(F),.012);v.D=smin(v.D,D,.003)
            for s in(-1,1): v.path([(s*.185,1.525,-.0),(s*.13,1.50,.07),(s*.06,1.455,.115),(0,1.435,.128)],[.028,.026,.02,.017],.012)
            if q.get('fibbia',1): v.ell((0,1.435,.135),(.024,.024,.012),.003)
        if q['tipo']=='toga':  # drappo dalla spalla sinistra al fianco destro e giu' sul braccio
            s1=(y-1.03)*.80-(xx+.02)*.62;  # alto a sinistra: positivo sopra la linea del bordo
            edge=s1-.055*np.sin(np.clip((xx+.25)*5.5,0,3.14));back=z<-.02;cut=np.where(z>-.02-.0*x,edge,y-1.50+.6*np.maximum(-xx-.02,0));cut=np.maximum(cut,.17+.42*step(.02,.26,-xx)*0+.05*np.sin(x*9)-y)
            r=y*.70-xx*.72+.5*(xx+.05)**2;ph=piega(r*50,sem,.7,2.8);low=step(.98,.62,y);ph2=piega(np.arctan2(x,z)*10+y*3.5-xx*4,sem+2);ph=ph*(1-low)+ph2*low
            mantello(v,big,cut,.022,.020+.012*low,ph)
            P=[(S*.19,1.535,-.06),(S*.15,1.50,.06),(S*.06,1.32,.15),(S*-.05,1.14,.17),(S*-.17,1.0,.10),(S*-.2,.96,-.02)];u=un();u.path(P,[.045,.046,.047,.046,.044,.03],.03);d=(xx*.55+y*.0+(y*.6+xx*-.75)*0);q2=(y*.62-xx*.78);u.D-=(.013*(fold((y*.62-xx*.78)*0+(y*.80-xx*.62)*150+NOI*3,.7)-.45)).astype(F);v.D=smin(v.D,u.D,.008)
            e_,w_=V(*p['el'+('L' if S>0 else 'R')]),V(*p['wr'+('L' if S>0 else 'R')]);m_=e_*.45+w_*.55  # caduta dal braccio
            T=[(.42,.05,.095,m_[0]+S*.02,m_[2]-.05),(m_[1]-.04,.055,.085,m_[0],m_[2]-.04),(m_[1]+.045,.052,.075,m_[0],m_[2]-.03)];D=falda(v,T,5,.022,sem+4);v.D=smin(v.D,D,.012)
        if q['tipo']=='stola':  # due bande che scendono davanti
            for s in(-1,1): 
                f=np.interp(y,[.35,1.0,1.4,1.52],[.13,.085,.085,.055]).astype(F);D=np.maximum(np.maximum(big-.012,np.abs(x-s*f)-.033),np.maximum(.34-y,np.maximum(y-1.52,-z)));v.D=smin(v.D,D.astype(F)-.004,.003);v.D-=(.004*np.exp(-((np.abs(x-s*f)-.027)/.006)**2)*(z>0)*(y>.34)*(y<1.45)*(np.abs(v.D)<.02)).astype(F)
        if q['tipo']=='piviale':  # cappa: aperta davanti, fermaglio al petto
            y0=.12;T=[(y0,.37,.29,0,-.01),(.6,.33,.25,0,-.01),(1.0,.30,.215,0,-.01),(1.3,.255,.17,0,-.01),(1.46,.19,.12,0,-.015),(1.53,.09,.09,0,-.015)];rx,rz,cx,cz=tab(y,T);B=((np.sqrt(((x-cx)/rx)**2+((z-cz)/rz)**2)-1)*rz).astype(F);B=smin(B,big-.004,.05);ph=piega(np.arctan2(x,z)*10+.0*y,sem);f=np.clip((1.45-y)/1.2,0,1);D=B-.010-.034*(.15+.85*f)*(ph-.45)*1.9;D=np.maximum(D,-(B+.026));ap=np.interp(y,[.1,.8,1.15,1.33,1.38],[.17,.125,.10,.045,.0]).astype(F);cut=np.maximum((ap-np.abs(x))*(z>0)-(z<=0),np.maximum(y0-y,y-1.53));D=smax(D.astype(F),cut.astype(F),.01);v.D=smin(v.D,D,.003)
            bd=np.maximum(np.maximum(np.abs(np.abs(x)-ap-.034)-.034,np.abs(B-.022)-.016),np.maximum(y0-y,y-1.42))*1.;v.D=smin(v.D,(np.where(z>0,bd,1)).astype(F),.004);v.bx((0,1.335,.19),(.05,.034,.014),.008,.004);v.ell((0,1.335,.205),(.018,.018,.01),.003)
        if q['tipo']=='cappuccio':  # scapolare e cappuccio calato sulle spalle
            y0=1.26;edge=y0-.10*np.exp(-(x/.12)**2)*(z>0)-y;D=smax(big-.022-(.010*(piega(np.arctan2(x,z)*9,sem)-.45)*1.9),np.maximum(edge,y-1.515).astype(F),.012);v.D=smin(v.D,D.astype(F),.004)
            u=un();u.path([(np.sin(a)*.115,1.515-.03*np.cos(a)*1.+.0,np.cos(a)*.10-.02) for a in np.linspace(-3.14,3.14,18)],[.040]*18,.02);u.ell((0,1.44,-.15),(.09,.12,.05),.05);u.D-=(.012*(fold(y*70+np.abs(x)*30+NOI*3)-.45)).astype(F);v.D=smin(v.D,u.D,.006)
        if q['tipo']=='spalla':  # mantello corto su una spalla sola, passa sul davanti in vita
            y0=q.get('fin',.45);s1=(y-1.02)*.72-(xx-.03)*.70;cut=np.where(z>-.01,s1-.03*np.sin(y*11),np.maximum(y-1.51,-xx-.17+.0*y));cut=np.maximum(cut,np.where(z>.0,(1.0-.55*step(.03,.17,xx))-y,y0-y));r=y*.72-xx*.70;ph=piega(r*62,sem,.7)*(1-step(1.0,.7,y))+piega(np.arctan2(x,z)*12,sem)*step(1.0,.7,y);mantello(v,big,cut,.024,.024,ph)
            v.ell((S*.15,1.50,.045),(.028,.028,.016),.004)
        if q['tipo']=='pelliccia':
            u=un();u.path([(np.sin(a)*.17,1.485+.0*a-.05*max(0,np.cos(a)),np.cos(a)*.115-.02) for a in np.linspace(-3.0,3.0,16)],[.052]*16,.03);r=np.random.default_rng(sem);u.D-=(.011*NOI2+.008*(fold(y*120+x*60+NOI2*9)-.5)).astype(F);v.D=smin(v.D,u.D,.004)
            f=np.interp(y,[.12,.8,1.2,1.42],[.24,.19,.155,.10]).astype(F);d=np.maximum(np.maximum(big-.028-.012*NOI2-.008*(fold(y*120+x*60+NOI2*9)-.5),np.abs(np.abs(x)-f)-.036),np.maximum(np.maximum(.13-y,y-1.46),-z));v.D=smin(v.D,d.astype(F),.012)
        if q['tipo']=='gorgiera':
            a=np.arctan2(x,z+.012);R=np.sqrt(x**2+(z+.012)**2);yc=1.535+.016*np.sin(a*17)*step(.06,.11,R);d=np.maximum(np.abs(y-yc)-.013,np.maximum(R-.128,.03-R));v.D=smin(v.D,(d*.8).astype(F),.003)
        if q['tipo']=='colletto': 
            for s in(-1,1): v.path([(s*.075,1.53,-.03),(s*.06,1.515,.05),(s*.028,1.45,.105)],[.022,.024,.02],.008)
        if q['tipo']=='bande': 
            for s in(-1,1): v.bx((s*.02,1.42,.128),(.016,.07,.008),.004,.003,rot=rot('x',-.12)@rot('z',s*.1))
        if q['tipo']=='grembiule': D=np.maximum(np.maximum(big-.016-.006*(piega(x*70,sem)-.4),np.abs(x)-.13-.05*(1.1-y)),np.maximum(np.maximum(.50-y,y-1.32),-z));v.D=smin(v.D,D.astype(F),.003)
    # ---- oggetti
    for s in'RL':
        o=c.get('mano'+s);w_=V(*p['wr'+s]);d=V(*p['d'+s]);d/=np.linalg.norm(d);M=frame(d,p['p'+s]);q=w_+M@V(0,.07,.045)
        if o=='libro': libro(v,w_+M@V(0,.10,.055),M@rot('z',.3)@rot('x',.08))
        if o=='aperto':
            for g in(-1,1): N=M@rot('y',g*.28);v.bx(w_+M@V(g*.085,.085,.075),(.088,.115,.014),.004,.002,rot=N)
        if o=='rotolo': a=M@V(1,.15,.1);v.cone(q-a*.13,q+a*.13,.0225,.0225,.002);v.D-=0
        if o=='foglio': v.bx(q+M@V(.0,.05,.01),(.075,.12,.006),.003,.003,rot=M@rot('z',.2)@rot('x',.15));v.cone(q+M@V(-.07,.16,.02),q+M@V(.07,.17,.02),.012,.012,.004)
        if o=='bastone': a=V(*c.get('asta',(.1,1,.12)));a/=np.linalg.norm(a);v.cone(q-a*.16,q+a*.30,.0175,.0175,.002)
        if o=='lancia': yb=.06;a=V(.02*(-1 if s=='R' else 1),1,-.05);a/=np.linalg.norm(a);v.cone(q-a*((q[1]-yb)/a[1]),q+a*(1.73-q[1]),.0165,.0165,.002)
        if o=='spada': v.cone(q+V(0,.05,0),(q[0]*1.1,.08,q[2]+.03),.017,.012,.002);v.cone(q+V(-.075,-.055,0),q+V(.075,-.055,0),.013,.013,.003);v.ell(q+V(0,.075,0),(.024,)*3,.003)
        if o=='cannocchiale': a=V(.55,.35,.75)*(1 if s=='R' else 1);a/=np.linalg.norm(a);v.cone(q-a*.18,q+a*.16,.021,.026,.002);v.cone(q+a*.13,q+a*.16,.03,.03,.002)
        if o=='mazzuolo': a=M@V(1,0,0);v.cone(q-a*.05,q+a*.16,.012,.012,.002);v.cone(q+a*.15+M@V(0,-.045,0),q+a*.15+M@V(0,.045,0),.034,.034,.003)
        if o=='violino': v.ell(q+V(0,-.17,.02),(.06,.075,.022),.01);v.ell(q+V(0,-.07,.02),(.047,.05,.022),.02);v.cone(q+V(0,-.03,.02),q+V(0,.17,.01),.012,.010,.003)
    base(v,sem,c.get('appoggio','tronco'),c.get('latoapp',1),p);return v,p
def bake(k,c,h,hf):
    v,p=corpo(c,h);v.D=np.maximum(v.D,(-v.y+.002)[None,:,None]);parti=[finish(v)];del v
    H=head(c,hf);M=rot('y',p['giro'])@rot('x',p['china'])@rot('z',c.get('piega',.06));P,N,T,A=finish(H,.7);kk=1.12;parti.append((P*kk@M.T+V(*p['testa']),N@M.T,T,A))
    for s in'RL':
        o=c.get('mano'+s);tp=c.get('gesto'+s) or {None:'rilassata','libro':'aperta','aperto':'aperta','foglio':'presa'}.get(o,'presa');q=hand(tp,1 if s=='L' else -1,hf);M=frame(V(*p['d'+s]),p['p'+s]);M=M if np.linalg.det(M)>0 else M;P,N,T,A=finish(q,.6);parti.append((P*1.08@M.T+V(*p['wr'+s]),N@M.T,T,A))
    if c.get('manoR')=='lancia' or c.get('manoL')=='lancia':
        s='R' if c.get('manoR')=='lancia' else 'L';w_=V(*p['wr'+s]);d=V(*p['d'+s]);M=frame(d,p['p'+s]);q=w_+M@V(0,.07,.045);a=V(.02*(-1 if s=='R' else 1),1,-.05);a/=np.linalg.norm(a);e=q+a*(1.70-q[1]);u=Vol(e-V(.06,.05,.06),e+V(.06,.45,.06),.006);u.cone(e,e+a*.2,.0165,.016,0);u.ell(e+a*.29,(.034,.105,.011),.01);parti.append(finish(u,.4))
    n=0;PP,NN,TT,AA=[],[],[],[]
    for P,N,T,A in parti: PP.append(P);NN.append(N);TT.append(T+n);AA.append(A);n+=len(P)
    P,N,T,A=[np.concatenate(a) for a in(PP,NN,TT,AA)]
    if c.get('specchio'): P=P*[-1,1,1];N=N*[-1,1,1];T=T[:,::-1]
    return P,N,T,A
def disegna(P,N,T,A,yaws=(0,50,180,-60),s=330,close=False):
    """riprova veloce: punti con profondita', senza scheda grafica"""
    from PIL import Image;ims=[]
    for a in yaws:
        a=np.radians(a);R=np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]]).T;q=P@R.T;n=N@R.T;W,Hh=int(1.2*s),int(2.15*s);t=T.astype(int);b=np.concatenate([(q[t[:,0]]*w0+q[t[:,1]]*w1+q[t[:,2]]*(1-w0-w1)) for w0,w1 in((1,0),(0,1),(.33,.33),(.5,.5),(.5,0),(0,.5))]);bn=np.concatenate([n[t[:,i]] for i in(0,1,2,0,2,1)]);ba=np.concatenate([A[t[:,i]] for i in(0,1,2,0,2,1)])
        if close: b=(b-np.array([0,1.50,0]))*3.1+np.array([0,1.0,0])
        u=((b[:,0]+.6)*s).astype(int);w=((2.1-b[:,1])*s).astype(int);m=(u>=0)&(u<W)&(w>=0)&(w<Hh);o=np.argsort(b[m,2]);L=np.array([-.5,.65,.6]);L/=np.linalg.norm(L);sh=np.clip(bn@L,0,1)*.75+.32*np.clip(bn[:,1]*.5+.6,0,1);occ=np.clip(1.45-ba[:,0]*.7-ba[:,1]*.9,0.15,1.1);sh=sh*occ;I=np.full((Hh,W),.12);I[w[m][o],u[m][o]]=sh[m][o];from scipy.ndimage import median_filter as mf;I=mf(I,3);ims.append(I)
    return Image.fromarray((np.clip(np.hstack(ims),0,1)**.8*255).astype(np.uint8))
C=[
 dict(nome='togato',veste='toga',maniche=('nude','strette'),panni=[dict(tipo='toga')],manoR='rotolo',capelli='corti',posa=dict(elR=(-.29,1.18,.0),wrR=(-.27,1.0,.20),dR=(.15,-.35,.9),wrL=(.10,1.17,.21)),appoggio='libri'),
 dict(nome='poeta',veste='veste',maniche='larghe',panni=[dict(tipo='mantello',fin=.16,avanti=.03),dict(tipo='cappuccio')],manoL='aperto',capo='lauro',capelli='lunghi',posa=dict(wrL=(.14,1.20,.19),dL=(-.45,.30,.8),pL=(-.1,.95,-.4),elR=(-.27,1.2,.02),wrR=(-.08,1.33,.20),dR=(.75,.45,.3),pR=(.2,0,-1),giro=-.3,china=.16),gestoR='aperta',appoggio='tronco'),
 dict(nome='frate',veste='frate',maniche='larghe',panni=[dict(tipo='cappuccio')],manoL='libro',capo='cappuccio',barba='media',capelli='calvo',posa=dict(dL=(-.75,.4,.45),pL=(.1,.0,-1),wrL=(.16,1.18,.20),elR=(-.28,1.19,-.01),wrR=(-.17,1.12,.22),dR=(.6,.2,.6),pR=(.3,.7,-.6),giro=.2,china=.2),gestoR='rilassata',appoggio=None),
 dict(nome='papa',veste='papa',maniche='strette',panni=[dict(tipo='stola'),dict(tipo='piviale')],capo='tiara',barba='corta',capelli='corti',posa=dict(elR=(-.31,1.24,.05),wrR=(-.30,1.47,.21),dR=(.1,1,.15),pR=(.1,-.1,1),wrL=(.15,1.08,.24),dL=(-.5,.1,.8),pL=(-.6,.7,0),giro=-.15),gestoR='benedice',gestoL='presa',manoL='rotolo',appoggio=None),
 dict(nome='guerriero',veste='corazza',maniche='nude',panni=[dict(tipo='mantello',fin=.3)],capo='elmo',capelli='corti',manoR='lancia',appoggio='scudo',latoapp=-1,posa=dict(elR=(-.36,1.28,.03),wrR=(-.37,1.40,.24),dR=(.35,.25,.5),pR=(1,.1,-.4),elL=(.33,1.21,-.10),wrL=(.21,1.02,.03),dL=(-.6,-.5,.3),pL=(-.3,.2,-.9),giro=-.55),gestoL='rilassata'),
 dict(nome='capitano',veste='corazza',maniche='strette',panni=[dict(tipo='spalla',fin=.22),dict(tipo='colletto')],capelli='ricci',manoL='bastone',appoggio='tronco',posa=dict(elR=(-.33,1.20,-.06),wrR=(-.40,.98,.06),dR=(-.05,-1,.35),pR=(1,0,.1),wrL=(.10,1.22,.21),giro=-.6,knL=(.14,.51,.16)),asta=(.9,.25,.35)),
 dict(nome='tricorno',veste='settecento',maniche='polsini',capo='tricorno',capelli='corti',panni=[],appoggio='tronco',posa=dict(elR=(-.31,1.18,-.03),wrR=(-.27,.95,.07),dR=(.25,-.9,.3),pR=(1,.1,0),elL=(.30,1.19,-.08),wrL=(.255,.97,.05),dL=(-.2,-1,.25),pL=(-1,0,0),giro=.5,china=-.03)),
 dict(nome='professore',veste='dotto',maniche='larghe',panni=[dict(tipo='bande')],capelli='parrucca',manoR='foglio',appoggio='libri',posa=dict(wrR=(-.16,1.08,.21),dR=(.3,.35,.8),pR=(.4,.8,-.3),wrL=(.05,1.30,.19),dL=(-.85,.35,.2),pL=(0,0,-1),giro=.25),gestoL='aperta'),
 dict(nome='scienziato',veste='farsetto',maniche='sbuffo',panni=[dict(tipo='mantello',fin=.42,fibbia=0),dict(tipo='gorgiera')],barba='media',capelli='corti',manoR='cannocchiale',appoggio='globo',posa=dict(elR=(-.31,1.20,.02),wrR=(-.19,1.10,.23),dR=(.55,-.1,.6),pR=(.4,.6,.3),elL=(.33,1.23,-.09),wrL=(.22,1.03,.03),dL=(-.6,-.5,.3),pL=(-.3,.2,-.9),giro=.1,china=-.12)),
 dict(nome='senatore',veste='veste',maniche='larghe',panni=[dict(tipo='toga',lato='L')],barba='lunga',capo='berretto',capelli='corti',manoR='rotolo',posa=dict(elR=(-.29,1.17,.0),wrR=(-.24,1.0,.21),dR=(.3,-.3,.8),wrL=(.09,1.25,.20),giro=.4,china=.08),appoggio=None),
 dict(nome='re',veste='corazza',maniche='strette',panni=[dict(tipo='mantello',fin=.12,avanti=.05),dict(tipo='pelliccia')],barba='corta',capo='corona',capelli='lunghi',manoR='bastone',asta=(-.25,1,.35),manoL='spada',appoggio='tronco',posa=dict(elR=(-.33,1.22,.03),wrR=(-.31,1.13,.25),dR=(.2,.1,.8),pR=(1,0,-.2),elL=(.33,1.2,-.02),wrL=(.29,.98,.14),dL=(-.1,-.6,.6),pL=(-1,-.1,0),giro=.3)),
 dict(nome='artista',veste='tunica',maniche='sbuffo',panni=[dict(tipo='spalla',lato='L',fin=.3)],barba='corta',capo='tocco',capelli='lunghi',manoR='mazzuolo',appoggio='busto',posa=dict(elR=(-.31,1.18,-.03),wrR=(-.27,.97,.12),dR=(.2,-.6,.6),pR=(1,0,0),wrL=(.11,1.24,.2),giro=-.35,china=.12)),
]
for k,c in enumerate(C): c['seme']=11+k*7
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);pr='--prova' in sys.argv;vi=[a for a in sys.argv[1:] if a.isdigit()]
    import time
    for k in [int(a) for a in vi] or range(len(C)):
        t=time.time();P,N,T,A=bake(k,C[k],.0125 if pr else .0068,.007 if pr else .0036)
        if not pr: np.savez(f'{OUT}/{k}.npz',P=P.astype(F),N=N.astype(F),T=T.astype(np.uint32),A=A.astype(F));P.astype('<f4').tofile(f'{OUT}/{k}.p');N.astype('<f4').tofile(f'{OUT}/{k}.n');A.astype('<f4').tofile(f'{OUT}/{k}.a');T.astype('<u4').tofile(f'{OUT}/{k}.t')
        disegna(P,N,T,A,s=170 if pr else 330).save(f'{OUT}/{k}.png');print(k,C[k]['nome'],len(P),len(T),round(time.time()-t,1),'s',flush=True)
        if not pr: disegna(P,N,T,A,(-30,20),s=330,close=True).save(f'{OUT}/{k}v.png')
