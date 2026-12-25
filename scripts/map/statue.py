"""강경대 열사 동상을 빚는다. 단위 m. x 앞, y 위, z 그 사람의 오른쪽(찻길 쪽), 원점은 돌 의자 윗면.
얼굴과 손의 바탕은 MakeHuman의 기본 몸과 변형값(CC0)이고, 그 위에 공개 보도 사진을 보며 눈매·입·머리카락을 새긴다. 옷은 거리장으로 빚고 주름은 정면 사진의 화면 자리(FOLDS, LAPEL, COLLAR)에서 겉면에 그어 넣는다. 사진 자체는 저장소에 없다.
바탕 파일은 저장소에 두지 않는다. 한 폴더에 받아 MAKEHUMAN으로 알려 준다:
  https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/ 밑의 3dobjs/base.obj, rigs/default.mhskel, rigs/default_weights.mhw
  pip download --no-deps makehuman==1.3.2 뒤 압축을 풀어 makehuman/data/targets.npz
필요: numpy scipy scikit-image fast-simplification libigl"""
import json, os, sys, time
import numpy as np
import igl
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification as fs
from clay import Clay, curve

D = os.environ.get('MAKEHUMAN', '/tmp/makehuman') + '/'
_z=None
def Z():
    global _z
    if _z is None: _z=np.load(D+'targets.npz')
    return _z
def base():
    V=[];F={};g=None
    for l in open(D+'base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l.split()[1]
        elif l.startswith('f '):
            i=[int(t.split('/')[0])-1 for t in l.split()[1:]]
            for k in range(1,len(i)-1): F.setdefault(g,[]).append((i[0],i[k],i[k+1]))
    return np.array(V),{k:np.array(v) for k,v in F.items()}
def shape(V,mix):
    V=V.copy()
    for k,w in mix.items():
        for n in ([k] if '*' not in k else [k.replace('*','l'),k.replace('*','r')]):
            V[Z()['targets/'+n+'.index']]+=Z()['targets/'+n+'.vector']*1e-3*w
    return V

MIX={'macrodetails/asian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1,
 'head/head-square':.55,'head/head-fat-incr':.3,'head/head-scale-horiz-incr':.05,'chin/chin-width-incr':.5,'chin/chin-bones-incr':.3,'cheek/*-cheek-bones-incr':.45,
 'nose/nose-scale-vert-incr':.15,'nose/nose-hump-incr':.25,'nose/nose-width1-incr':.4,'nose/nose-width3-decr':.1,'nose/nose-volume-incr':.2,'nose/nose-nostrils-width-incr':.2,'nose/nose-trans-forward':.1,'nose/nose-base-down':.35,'nose/nose-point-down':.3,'nose/nose-greek-incr':.35,'mouth/mouth-philtrum-volume-decr':.5,
 'mouth/mouth-angles-down':.55,'mouth/mouth-scale-horiz-incr':.75,'mouth/mouth-lowerlip-volume-incr':.2,'mouth/mouth-scale-vert-decr':.15,'mouth/mouth-dimples-in':.5,'mouth/mouth-laugh-lines-in':.2,
 'eyes/*-eye-height2-incr':.55,'eyes/*-eye-height3-incr':.3,'eyes/*-eye-scale-incr':.45,'eyes/*-eye-bag-incr':.4,'eyes/*-eye-eyefold-down':.2,
 'neck/neck-scale-horiz-incr':.6,'neck/neck-scale-depth-incr':.4,'ears/*-ear-wing-decr':.4}
def smooth(v,f,n=2):
    for _ in range(n): v,f=igl.loop(v,f)
    return v,f
def head(at=(.03,.885,0),tall=.27,step=.0019,fine=.00125,nod=.06,seed=3):
    """at: 머리카락 꼭대기의 자리, tall: 꼭대기에서 턱 끝까지"""
    V,F=base(); W=shape(V,MIX); f=np.vstack([F['body'],F['helper-l-eye'],F['helper-r-eye']]); f=f[W[f].min(1)[:,1]>W[:13380,1].max()-3.0]
    u=np.unique(f); m=np.full(len(W),-1); m[u]=np.arange(len(u)); v=W[u]; f=m[f]; v=np.c_[v[:,2],v[:,1],-v[:,0]]
    chin=v[(np.abs(v[:,2])<.12)&(v[:,0]>v[:,0].max()-.55)][:,1].min()          # 턱 끝
    top=v[:,1].max(); s=(tall-.02)/(top-chin); cx=(v[v[:,1]>top-1.2][:,0]).mean(); v=(v-[cx,chin,0])*s; v,f=smooth(v,f.astype(np.int64))
    c,n=np.cos(nod),np.sin(nod); o=np.array(at)-[0,tall,0]; v=np.c_[v[:,0]*c+v[:,1]*n,v[:,1]*c-v[:,0]*n,v[:,2]]
    def skin(lo,hi,st):
        H=Clay(lo,hi,st); g=np.stack(np.meshgrid(*H.ax,indexing='ij'),-1).reshape(-1,3).astype(float)
        d=igl.signed_distance(g,v,f,sign_type=igl.SIGNED_DISTANCE_TYPE_FAST_WINDING_NUMBER)[0]; H.f=d.reshape(H.f.shape).astype(np.float32); return H
    H=skin((-.195,-.13,-.128),(.13,.295,.128),step); H.skin=H.f.copy(); comb(H,seed); face=skin((-.07,-.06,-.105),(.085,.215,.105),fine); features(face)
    return H,face,o                                                              # 머리카락, 앞얼굴(목과 뒤통수는 머리카락 쪽에), 놓을 자리
def features(H):
    """눈썹, 눈꺼풀, 눈동자, 다문 입. 앞에서 본 자리(z, y)를 살갗에 대고 새긴다"""
    st=H.step; X=H.ax[0]
    def on(z,y,r,up=0.):
        i,j=round((y-H.lo[1])/st),round((z-H.lo[2])/st); a=H.f[:,i,j]; k=np.nonzero(a<0)[0].max(); return (X[k]+st*a[k]/(a[k]-a[k+1])+up,y,z,r)
    for y,r in ((.0475,.0044),(.0445,.0036)): H.limb([on(z,y-abs(z)*.10,r,-r*1.05) for z in np.linspace(-.024,.024,9)],.004)      # 입술 사이를 메우고
    L=[on(z,.0468+.0012*np.cos(z*260)-14*z*z*abs(z)*3-.06*abs(z),.0011,.0004) for z in np.linspace(-.027,.027,15)]; H.limb(L,.0025,cut=True)
    for s in (-1,1):
        H.egg(on(s*.0290,.0436,0)[:3],(.0018,.0026,.0024),.004,cut=True)
        brow=[on(s*z,y,r,-r*.35) for z,y,r in ((.0145,.153,.0012),(.022,.1552,.0028),(.036,.1575,.0036),(.05,.1545,.0028),(.061,.148,.0012))]; H.limb(curve(brow),.007)
        lid=[(.0195,.1262),(.026,.1318),(.036,.1343),(.047,.1319),(.056,.1268)]
        a=[on(s*z,y+.0050,.0007,.0002) for z,y in lid]; b=[on(s*z,y+.0004,.0012,-.0002) for z,y in lid]; e=[on(s*z,y-.0014,.0006,.0002) for z,y in lid]
        H.limb(curve(a),.0018,cut=True); H.limb(curve(b),.0014); H.limb(curve(e),.001,cut=True)
        c=on(s*.0365,.1272,0); H.limb([on(s*.0365+.0044*np.cos(t),.1272+.0044*np.sin(t),.0004,.0001) for t in np.linspace(2.7,6.7,13)],.0008,cut=True); H.egg(c[:3],(.0009,.0015,.0015),.0008,cut=True)
def comb(H,seed):
    R=np.random.default_rng(seed); s=lambda p,a:map_coordinates(a,((np.asarray(p)-H.lo)/H.step).T,order=1,mode='nearest'); G=np.gradient(H.skin)
    def nor(p): n=np.stack([s(p,a) for a in G],1); return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
    # 머리카락 덩어리: 두피에서 띄운 껍질. 앞은 이마 위, 옆은 귀 위, 뒤는 목덜미까지
    def line(x,y,z):            # 머리카락 아랫단 높이
        fr=.180-.35*np.maximum(np.abs(z+.005)-.03,0)+.004*np.sin(z*170+.6)+.003*np.sin(z*330); sd=.121+.004*np.sin(x*260); bk=.05+.005*np.sin(z*200)
        a=np.clip((.045-x)/.03,0,1); b=np.clip((-.062-x)/.02,0,1); q=fr*(1-a)+sd*a; return q*(1-b)+bk*b
    H.line=line
    x,y,z=np.meshgrid(*H.ax,indexing='ij',sparse=True); p=[(x+.05)/.121,(y-.146)/.126,z/.1]; shell=(np.sqrt(sum(a*a for a in p))-1)*.115; near=np.maximum(H.skin-.007,np.abs(z)-.08); cut=(line(x,y,z)-y)*.75
    k=.02; h=np.clip(.5+.5*(shell-near)/k,0,1); shell=shell*(1-h)+near*h-k*h*(1-h); k=.005; h=np.clip(.5-.5*(shell-cut)/k,0,1); hair=shell*(1-h)+cut*h+k*h*(1-h)
    part=np.array([[.052,.25,-.03],[.0,.27,-.028],[-.055,.25,-.01]])
    def flow(p):
        d=None;best=1e9
        for a,b in zip(part,part[1:]):
            t=np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1);q=a+t*(b-a);e=p-q
            if np.linalg.norm(e)<best:best=np.linalg.norm(e);d=e
        d=d/(best+1e-6)+np.array([.0,-.75,0]); 
        if p[0]>.03 and p[1]>.17: d=d+np.array([.35,0,.55])       # 앞머리는 그 사람의 오른쪽으로 쓸린다
        return d
    f=hair.copy(); H.f=hair; starts=[]
    raised(R,H,hair,s,nor,flow,line,170,(.04,.075),(.007,.0125),.018,.9,.005)
    raised(R,H,H.f.copy(),s,nor,flow,line,520,(.025,.06),(.0013,.0024),.0075,0,.0022,True)
    H.hair=H.f.copy(); k=.0015; a,b=H.skin,H.f; h=np.clip(.5+.5*(a-b)/k,0,1); H.f=a*(1-h)+b*h-k*h*(1-h)
def raised(R,H,hair,s,nor,flow,line,count,LL,WW,gap,sink,kk,cut=False):
    n=0; starts=[]
    while n<count:
        u=R.normal(size=3); u/=np.linalg.norm(u); p=np.array([-.005,.15,0])+u*.2
        for _ in range(60):
            e=s(p[None],hair)[0]
            if e<.0004: break
            p=p-u*max(e*.8,.0005)
        if p[1]<line(*p)+.008 or any(np.linalg.norm(p-q)<gap for q in starts): 
            if R.random()>.01: continue
        starts.append(p); n+=1; L=R.uniform(*LL); w=R.uniform(*WW); tw=R.normal(0,.35); pts=[]; q=p.copy(); m=9
        for i in range(m):
            t=i/(m-1); lift=.0012*np.sin(np.pi*t)+(.001*t); nn=nor(q[None])[0]
            pts.append((*(q+nn*(lift*(not cut)-w*sink*np.clip((q[1]-line(*q)+.009)/.022,.12,1))),max(.001,w*np.clip((q[1]-line(*q)+.009)/.022,.12,1)*(.45+.9*np.sin(np.pi*min(1,t*.75+.18)))*min(1,(1.12-t)/.6))))
            dd=flow(q); dd=dd-nn*(dd@nn); dd/=np.linalg.norm(dd)+1e-9; side=np.cross(nn,dd); dd=dd+side*tw*(t-.35)*1.3; dd/=np.linalg.norm(dd); q=q+dd*L/(m-1)
            e=s(q[None],hair)[0]
            if q[1]>line(*q)+.004: q=q-nor(q[None])[0]*e*.8
            if q[1]<line(*q)-(.0 if cut else .007): break
        if len(pts)>4: H.limb(pts,kk,cut=cut)
def mesh(H,sigma=.6,soft=0.):
    """겉면을 빽빽하게 뽑고 점마다 거리장의 기울기로 방향을 준다. 솎은 뒤에도 이 방향을 써서 매끈하다"""
    v,t,_,_=marching_cubes(gaussian_filter(np.clip(H.f,-6*H.step,6*H.step),soft) if soft else H.f,0); g=np.gradient(gaussian_filter(np.clip(H.f,-6*H.step,6*H.step),sigma)); n=np.stack([map_coordinates(a,v.T,order=1,mode='nearest') for a in g],1); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    a,b,c=(v[t[:,i]] for i in range(3))
    if (np.cross(b-a,c-a)*n[t[:,0]]).sum()<0: t=t[:,::-1]
    return v*H.step+H.lo,t,n
def rot(a,t):
    a=a/np.linalg.norm(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def hand(curl,thumb,spread=(0,0,0,0),scale=.112,cut=.55):
    """왼손. curl: 손가락 넷의 (첫, 둘, 셋째 마디 굽힘), thumb: 엄지 (안으로, 둘째, 셋째). 손목이 원점, x 손끝, y 손등, z 엄지 반대쪽"""
    SK=json.load(open(D+'default.mhskel')); WT=json.load(open(D+'default_weights.mhw'))['weights']; V,F=base(); W=shape(V,{'macrodetails/asian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':1}); J=lambda b,e='head':W[SK['joints'][b+'.L____'+e]].mean(0)
    wr=J('wrist'); mid=J('finger3-1'); idx=J('finger2-1'); pk=J('finger5-1'); X=mid-wr; X/=np.linalg.norm(X); Y=np.cross(idx-wr,pk-wr); Y/=np.linalg.norm(Y)
    Y=Y if (W[SK['joints']['finger1-3.L____tail']].mean(0)-wr)@Y<0 else -Y; Zz=np.cross(X,Y)
    M=np.vstack([X,Y,Zz]); bones=list(SK['bones']); G={}
    def glob(b):
        if b in G: return G[b]
        p=SK['bones'][b]['parent']; A=glob(p) if p else np.eye(4); L=np.eye(4)
        if b.startswith('finger') and b.endswith('.L'):
            i,j=int(b[6]),int(b[8]); h=J(b[:-2]); d=J(b[:-2],'tail')-h; d/=np.linalg.norm(d)
            if i==1:
                R=rot(X,thumb[0])@rot(Y,thumb[1]) if j==1 else rot(np.cross(d,Y),-thumb[j])
            else:
                ax=np.cross(d,Y); t=-curl[i-2][j-1]
                if j==1: R0=rot(Y,spread[i-2])
            if i>1: R=rot(ax,t)
            if i>1 and j==1: R=R0@R
            L[:3,:3]=R; L[:3,3]=h-R@h
        G[b]=A@L; return G[b]
    P=np.zeros_like(W); S=np.zeros(len(W)); H=np.c_[W,np.ones(len(W))]
    for b in bones:
        for i,w in [(a[0],a[1]) for a in WT.get(b,[])]:
            P[i]+=w*(glob(b)@H[i])[:3]; S[i]+=w
    P=np.where(S[:,None]>0,P/np.maximum(S,1e-9)[:,None],W); rest=(W-wr)@M.T; f=F['body']; f=f[(rest[f][:,:,0].min(1)>-cut)&(np.abs(rest[f]).max((1,2))<2.5)]
    u=np.unique(f); m=np.full(len(W),-1); m[u]=np.arange(len(u)); v=(P[u]-wr)@M.T*scale; v,f=smooth(v,m[f].astype(np.int64),1)
    return v,f
def place(vf,at,fwd,up,mirror=False):
    v,f=vf; v=v.copy(); 
    if mirror: v[:,2]*=-1; f=f[:,::-1]
    x=np.array(fwd,float); x/=np.linalg.norm(x); y=np.array(up,float); y-=x*(x@y); y/=np.linalg.norm(y); z=np.cross(x,y); return v@np.vstack([x,y,z])+np.array(at),f

# 정면 사진의 렌즈: 화면 (u, v)를 조각 앞면에 댄다
class Lens:
    f=685.; c=(183.,264.); eye=np.array([1.65,.72,0.]); t=np.arctan((264-95)/685)
    fw=np.array([-np.cos(t),-np.sin(t),0]); up=np.array([-np.sin(t),np.cos(t),0]); rt=np.array([0,0,-1.])
    def ray(s,u,v): d=s.fw+s.rt*(u-s.c[0])/s.f+s.up*(s.c[1]-v)/s.f; return d/np.linalg.norm(d)
    def uv(s,x,y,z):
        a,b=x-s.eye[0],y-s.eye[1]; w=a*s.fw[0]+b*s.fw[1]; return s.c[0]-z/w*s.f, s.c[1]-(a*s.up[0]+b*s.up[1])/w*s.f
L=Lens()
def body(step=.003):
    c=Clay((-.36,-.52,-.4),(.72,.72,.4),step); V=lambda *a:np.array(a,float)
    smp=lambda p:map_coordinates(c.f,((np.atleast_2d(p)-c.lo)/step).T,order=1,mode='nearest',cval=9)
    def march(o,d,a=.6,b=2.6):
        t=np.arange(a,b,.003); k=np.nonzero(smp(o+t[:,None]*d)<0)[0]; return None if not len(k) else o+d*t[k[0]]
    def paint(pts,w,h,keen=0.):
        """겉에 그은 붓 자국: h만큼 돋우거나(+) 판다(-). 끝으로 갈수록 사라진다"""
        P=np.array(pts,float); P=curve(np.c_[P,np.full(len(P),1.)],5)[:,:3]; n=len(P)-1; lo,hi=P.min(0)-3*w,P.max(0)+3*w
        s=tuple(slice(max(0,int((lo[i]-c.lo[i])/step)),max(0,int((hi[i]-c.lo[i])/step)+2)) for i in range(3)); x,y,z=np.meshgrid(*[c.ax[i][s[i]] for i in range(3)],indexing='ij',sparse=True); best=None; at=None
        for i in range(n):
            a,u=P[i],P[i+1]-P[i]; q=u@u+1e-12; t=np.clip(((x-a[0])*u[0]+(y-a[1])*u[1]+(z-a[2])*u[2])/q,0,1); e=(x-a[0]-t*u[0])**2+(y-a[1]-t*u[1])**2+(z-a[2]-t*u[2])**2; k=(i+t)/n
            if best is None: best,at=e,k
            else: m=e<best; best=np.where(m,e,best); at=np.where(m,k,at)
        c.f[s]-=(h*np.exp(-best/w**2)*np.clip(4.2*at*(1-at),0,1)**.8).astype(np.float32)
    def front(uv,w,h):
        p=[march(L.eye,L.ray(*q)) for q in uv]; p=[q for q in p if q is not None]
        if len(p)>1: paint(p,w,h)
    def ray(o,d): return march(V(*o),V(*d)/np.linalg.norm(d),0,1.2)
    def back(zy,w,h): paint([q for q in (ray((-.8,y,z),(1,0,0)) for z,y in zy) if q is not None],w,h)
    def side(s,xy,w,h): w*=1.15; h*=.62; paint([q for q in (ray((x,y,s*.7),(0,0,-s)) for x,y in xy) if q is not None],w,h)
    def flap(poly,h,edge=.007,x0=-.02):
        """사진에서 본 윤곽대로 도톰하게 올린 천"""
        x,y,z=np.meshgrid(*c.ax,indexing='ij',sparse=True); u,v=np.broadcast_arrays(*L.uv(x,y,z)); P=np.array(poly,float); lo,hi=P.min(0)-4,P.max(0)+4; m=(u>lo[0])&(u<hi[0])&(v>lo[1])&(v<hi[1])&(x>x0)&(np.abs(c.f)<.03); i=np.nonzero(m); U,W=u[i],v[i]; d=np.full(len(U),1e9); ins=np.zeros(len(U),bool)
        for a,b in zip(P,np.roll(P,-1,0)):
            e=b-a; t=np.clip(((U-a[0])*e[0]+(W-a[1])*e[1])/(e@e),0,1); d=np.minimum(d,np.hypot(U-a[0]-t*e[0],W-a[1]-t*e[1])); q=((a[1]>W)!=(b[1]>W)); ins^=q&(U<(b[0]-a[0])*(W-a[1])/np.where(b[1]==a[1],1e-9,b[1]-a[1])+a[0])
        c.f[i]-=(h*np.clip(.5+np.where(ins,d,-d)/428/edge,0,1)).astype(np.float32)
    # 1. 점퍼 덩어리(앞을 연 것)와 속 셔츠
    c.egg((-.075,.12,0),(.165,.15,.2),.05); c.egg((-.075,.3,0),(.158,.2,.195),.06); c.egg((-.075,.455,0),(.14,.15,.215),.06); c.limb([(-.07,.565,-.06,.055),(-.06,.565,.06,.055)],.06)
    for s in (-1,1):
        c.limb([(-.07,.545,s*.07,.06),(-.065,.487,s*.172,.08)],.05); c.egg((.0,.40,s*.105),(.088,.13,.075),.04); c.egg((.015,.2,s*.13),(.09,.13,.07),.04)
    vs=np.array([-.1,.05,.085,.125,.18,.24,.3,.36,.43,.5,.56,.62,.8]); zr=np.array([.17,.145,.132,.12,.095,.075,.062,.058,.066,.08,.085,.07,.06]); zl=-np.array([.175,.15,.137,.118,.082,.056,.04,.033,.05,.075,.085,.07,.06])
    x,y,z=np.meshgrid(*c.ax,indexing='ij',sparse=True); a,b=np.interp(y,vs,zr),np.interp(y,vs,zl); gap=np.maximum(np.maximum(z-a,b-z),-.035-x)*.93; k=.006; h=np.clip(.5-.5*(c.f+gap)/k,0,1); c.f=(c.f*(1-h)-gap*h+k*h*(1-h)).astype(np.float32)
    for q,e in ((zr,-1),(zl,1)):                                                            # 도톰한 지퍼 단
        pts=[]; 
        for v in np.linspace(.075,.5,16):
            zz=np.interp(v,vs,q)-e*.009; p=ray((.6,v,zz),(-1,0,0)); pts.append((p[0]-.004,v,zz,.0085))
        X=np.polyval(np.polyfit([p[1] for p in pts],[p[0] for p in pts],4),[p[1] for p in pts]); pts=[(a_+.003,*p[1:3],.0105) for a_,p in zip(X,pts)]
        c.limb(curve(pts,3),.005); paint([(p[0]+.006,p[1],p[2]+e*.02) for p in pts],.007,-.007); paint([(p[0]+.004,p[1],p[2]-e*.014) for p in pts],.006,-.005)
    jacket=c.f.copy()
    c.egg((-.044,.40,0),(.082,.24,.13),.002); c.egg((-.032,.22,0),(.098,.15,.15),.03); c.egg((.035,.1,0),(.088,.06,.14),.03); c.limb([(-.045,.5,0,.075),(-.02,.615,0,.07)],.03)
    # 2. 다리
    c.egg((.12,.05,0),(.13,.075,.11),.05)
    KR,KL=V(.42,.082,.15),V(.425,.082,-.15); AR,AL=V(.475,-.35,.135),V(.375,-.35,-.055)
    for s,K,A in ((1,KR,AR),(-1,KL,AL)):
        c.limb([(-.05,.09,s*.095,.105),(.16,.088,s*.12,.1),(*(K-V(.035,0,0)),.091)],.035); c.egg(K+V(-.03,-.008,0),(.094,.088,.09),.04)
        at=lambda f,dx=0,dy=0,dz=0,r=0:(*(K*(1-f)+A*f+V(dx,dy,dz)),r)
        c.limb([at(0,-.02,-.01,0,.088),at(.3,-.022,0,0,.09),at(.65,-.018,0,0,.084),at(.9,-.01,0,0,.086)],.03)
        c.limb([at(.9,.02,.01,-.05,.022),at(.92,.05,.0,0,.022),at(.9,.02,.01,.05,.022),at(.94,-.05,0,.045,.02),at(.95,-.08,0,0,.02),at(.94,-.05,0,-.045,.02),at(.9,.02,.01,-.05,.022)],.02)
        # 끈 구두
        n=V(.95,0,.31) if s>0 else V(1,0,.02); m=V(-n[2],0,n[0]); o=A+V(0,-.05,0); w=lambda x,y,z,r=0:(*(o+n*x+m*z+V(0,y,0)),r)
        c.limb([w(-.055,.0,0,.05),w(.04,.012,0,.055),w(.115,-.01,0,.053),w(.172,-.02,0,.046)],.02); c.limb([w(-.02,.03,0,.05),w(.06,.035,0,.042)],.02)
        c.limb([w(-.06,-.048,0,.047),w(.05,-.048,0,.049),w(.12,-.05,0,.057),w(.182,-.05,0,.049)],.004,flat=(1,.42))
        def on(x,z,r,up=0.):
            q=w(x,0,z); g=c.f[round((q[0]-c.lo[0])/step),:int((q[1]+.13-c.lo[1])/step),round((q[2]-c.lo[2])/step)]; return (q[0],c.lo[1]+np.nonzero(g<0)[0].max()*step+up,q[2],r)
        rows=[[on(x_,z_,.0055,.003 if z_ else .006) for z_ in (-.026,0,.026)] for x_ in (.082,.099,.116,.133)]; loop=[[on(.079,z_*.006,.006,.008),on(.086,z_*.026,.0065,.012),on(.104,z_*.036,.005,.004)] for z_ in (-1,1)]; cap=[on(.166-abs(z_)*9*abs(z_),z_,.003,.001) for z_ in np.linspace(-.044,.044,9)]
        c.limb(curve(cap),.004,cut=True)
        for l in rows+loop: c.limb(curve(l,4),.002)
    # 3. 팔
    arms=((1,V(-.065,.49,.178),V(-.02,.262,.24),V(.215,.2,.185)),(-1,V(-.065,.49,-.178),V(-.02,.262,-.24),V(.25,.2,-.18)))
    for s,S,E,W in arms:
        c.limb([(*S,.078),(*(S*.5+E*.5+V(-.004,0,s*.012)),.079),(*E,.076)],.03); c.limb([(*E,.076),(*(E*.5+W*.5+V(0,.006,s*.01)),.072),(*(W*.8+E*.2),.06)],.02)
        g=(W-E)/np.linalg.norm(W-E); c.limb([(*(W-g*.03),.048),(*(W+g*.018),.044)],.007)                                  # 소맷부리
        t1=np.cross(g,V(0,1,0)); t1/=np.linalg.norm(t1); t2=np.cross(t1,g)
        for i in range(18): h_=t1*np.cos(i*.349)+t2*np.sin(i*.349); c.limb([(*(W-g*.008+h_*.0475),.0024),(*(W+g*.018+h_*.045),.0024)],.003,cut=True)
    # 4. 옷 주름: 사진을 따라 그은 붓 자국
    R=lambda uv,w,h:front(uv,w,h)
    for uv,w,h in FOLDS: front(uv,w,h)
    for s in (-1,1):
        side(s,[(-.14,.46),(-.06,.40),(.02,.385)],.014,.008); side(s,[(-.12,.36),(-.05,.325),(.03,.33)],.013,.009); side(s,[(-.10,.29),(-.03,.262),(.04,.29)],.014,.011); side(s,[(-.085,.22),(-.01,.225),(.05,.27)],.013,.009); side(s,[(-.1,.325),(-.04,.293),(.03,.305)],.009,-.007); side(s,[(-.03,.19),(.05,.2),(.09,.255)],.013,.009); side(s,[(.03,.17),(.1,.185),(.14,.24)],.012,.009); side(s,[(.0,.18),(.075,.19),(.115,.25)],.009,-.007); side(s,[(-.12,.42),(-.05,.36),(.03,.355)],.01,-.007)
        side(s,[(-.05,.13),(.1,.15),(.22,.125)],.016,.008); side(s,[(-.02,.06),(.12,.1),(.3,.12)],.016,.009); side(s,[(.1,.03),(.22,.06),(.36,.1)],.014,-.008); side(s,[(.33,.02),(.4,-.03),(.47,-.02)],.014,.009); side(s,[(.35,-.06),(.42,-.1),(.49,-.08)],.013,-.007); side(s,[(.37,-.16),(.42,-.24),(.44,-.3)],.015,.009); side(s,[(.34,-.27),(.4,-.3),(.47,-.27)],.012,.009)
    back([(-.17,.5),(-.09,.44),(-.02,.42)],.02,.007); back([(.17,.49),(.1,.42),(.03,.4)],.02,.007); back([(-.16,.38),(-.08,.29),(.0,.25)],.018,.011); back([(.17,.37),(.11,.27),(.03,.22)],.018,.011); back([(-.14,.34),(-.06,.25),(.02,.215)],.012,-.008); back([(-.15,.27),(-.07,.19),(.03,.155)],.015,.012); back([(.16,.27),(.1,.18),(.01,.14)],.015,.011); back([(.15,.31),(.08,.225),(.0,.185)],.012,-.008); back([(-.17,.17),(-.08,.125),(.04,.115)],.012,.01); back([(.17,.18),(.09,.12),(-.01,.1)],.012,.009); back([(0,.6),(.004,.45),(0,.3)],.05,-.004)
    back([(-.19,.055),(-.09,.04),(0,.045),(.09,.04),(.19,.055)],.012,-.012);
    # 5. 깃: 뒤로 선 깃과 앞으로 젖힌 넓은 깃, 셔츠 깃
    c.limb(curve([(.012,.588,-.092,.012),(-.055,.622,-.092,.0145),(-.118,.63,-.045,.015),(-.125,.63,0,.015),(-.118,.63,.045,.015),(-.055,.622,.092,.0145),(.012,.588,.092,.012)]),.012)
    for P_ in LAPEL: flap(P_,.014)
    for P_ in COLLAR: flap(P_,.008,.005)
    c.limb(curve([(.040,.547,0,.004),(.028,.58,.043,.006),(-.02,.606,.066,.008)]),.004); c.limb(curve([(.040,.547,0,.004),(.028,.58,-.043,.006),(-.02,.606,-.066,.008)]),.004)
    flap([(174,163),(189,163),(189,202),(174,202)],.0045,.004)
    for v in (172,184,195):
        p=march(L.eye,L.ray(181.5,v)); c.egg(p,(.005,.0062,.0062),.0015)
    # 손으로 빚은 겉의 잔 굴곡
    q=.0009*(np.sin(x*61+2*np.sin(z*37))*np.sin(y*53+2*np.sin(x*29))+np.sin(z*71+2*np.sin(y*43))*np.sin(x*47+1)); c.f+=np.where(y>-.4,q,0).astype(np.float32)
    return c
M=lambda P:[(366-u,v) for u,v in P]
LAPEL=[[(150,140),(138,152),(118,183),(131,190),(146,200),(152,206),(150,190),(146,172),(143,160)],[(215,138),(228,152),(243,176),(231,188),(214,202),(203,214),(208,192),(217,172),(219,155)]]
COLLAR=[[(150,146),(144,157),(147,170),(160,182),(166,167),(178,162),(164,155)],[(213,146),(215,157),(210,170),(199,182),(192,167),(181,162),(200,155)]]
FOLDS=[ # 셔츠 배
 ([(134,350),(156,362),(183,367),(212,361),(234,350)],.009,.010),([(138,359),(160,370),(183,375),(210,369),(230,359)],.006,-.007),([(152,336),(172,348),(204,340)],.010,.007),([(152,344),(180,352),(205,340)],.008,-.006),([(160,300),(178,312),(196,300)],.016,.004),
 # 사진 왼쪽 앞자락과 어깨
 ([(108,205),(112,240),(118,290)],.013,-.010),([(98,212),(103,250),(110,285)],.013,.007),([(128,215),(140,245),(145,285)],.02,.007),([(120,300),(130,325),(128,350)],.013,.008),([(112,215),(128,228),(142,226)],.012,.006),
 # 오른쪽 앞자락
 ([(250,205),(247,240),(243,290)],.013,-.010),([(262,212),(258,250),(252,290)],.013,.007),([(232,212),(220,240),(214,280)],.02,.007),([(240,300),(232,325),(236,350)],.013,.008),([(250,222),(232,238),(214,240)],.012,.006),
 # 소매
 ([(62,255),(82,262),(104,250)],.011,.007),([(54,278),(78,290),(104,276)],.011,.009),([(56,268),(80,276),(102,264)],.008,-.006),([(50,300),(74,312),(104,296)],.011,.010),([(52,290),(76,301),(104,287)],.008,-.006),([(56,322),(78,330),(106,314)],.010,.009),([(54,312),(78,321),(105,306)],.007,-.006),
 ([(296,250),(276,262),(256,252)],.011,.007),([(306,276),(280,290),(256,276)],.011,.009),([(302,264),(278,276),(256,264)],.008,-.006),([(308,298),(284,312),(254,298)],.011,.010),([(307,288),(282,301),(254,288)],.008,-.006),([(304,320),(284,330),(256,318)],.010,.009),([(305,310),(283,321),(255,308)],.007,-.006),
 # 바지
 ([(150,392),(125,400),(98,412)],.012,.008),([(152,402),(130,415),(110,432)],.010,-.007),([(212,392),(238,402),(262,412)],.012,.008),([(214,403),(235,418),(250,434)],.010,-.007),
 ([(50,430),(75,445),(105,448)],.013,.008),([(60,462),(85,470),(118,462)],.012,-.007),([(70,480),(95,492),(125,484)],.014,.010),([(300,430),(278,446),(250,448)],.013,.008),([(290,460),(262,468),(236,458)],.012,-.007),([(280,482),(250,492),(225,482)],.014,.010),([(82,510),(105,522),(130,512)],.012,.008),([(265,512),(240,522),(212,510)],.012,.008)]

TALL=.035       # 사진의 렌즈로 맞춰 보니 윗몸이 이만큼 더 길다
def figure():
    """몸, 머리카락, 앞얼굴, 두 손, 책. 점, 방향, 면"""
    ease=lambda y:np.clip((y-.1)/.36,0,1)**2*(3-2*np.clip((y-.1)/.36,0,1)); P=[]; at=lambda c,p:map_coordinates(c.f,((p-c.lo)/c.step).T,order=1,mode='nearest')
    v,t,n=mesh(body(),1.,.8); v[:,1]+=TALL*ease(v[:,1]); m=v[t].mean(1); lo,hi=np.array([-.07,.44,-.19]),np.array([.2,.72,.19]); q=((m>lo)&(m<hi)).all(1); r=((m>lo+.006)&(m<hi-.006)).all(1)
    P+=[thin(v,t[~r],n,16000),thin(v,t[q],n,15000)]                                     # 깃 둘레만 촘촘하게, 6mm 겹친다
    H,face,o=head(at=(.035,.885+TALL,0)); far=face.lo+[(k-1)*face.step for k in face.f.shape]
    v,t,n=mesh(face); m=v[t].mean(1); both=H.f; H.f=H.hair; ok=((m>face.lo+.004)&(m<far-.004)).all(1)&(at(H,m)>-.003); v,t,n=thin(v,t[ok],n,12000); P.append((v+o,t,n))
    H.f=both; v,t,n=mesh(H,.5); m=v[t].mean(1); H.f=H.hair; ok=(m[:,1]>-.05)&~(((m>face.lo+.007)&(m<far-.007)).all(1)&(at(H,m)>.0012)); v,t,n=thin(v,t[ok],n,11000); P.append((v+o,t,n))
    for side,args in ((True,(hand([(.62,.62,.35),(.66,.64,.35),(.72,.66,.35),(.8,.7,.35)],(.55,.1,.3,.3),(-.08,0,.08,.15),scale=.108),(.222,.243,.18),(1,-.42,-.1),(.4,1,.05))),(False,(hand([(.72,.8,.4),(.76,.85,.4),(.8,.88,.4),(.88,.9,.45)],(.55,.15,.35,.4),(-.08,0,.08,.15),scale=.108),(.256,.23,-.178),(1,-.45,.14),(.4,1,-.1)))):
        v,t=place(*args,side); t=np.array(t); n=igl.per_vertex_normals(v,t); sign=np.sign(((v-v.mean(0))*n).sum()); P.append(thin(v,t if sign>0 else t[:,::-1],n*sign,2600))
    for r,y,x in (((.052,.0028,.075),.0165,0),((.052,.0028,.075),-.0165,0),((.049,.014,.072),0,-.002)): v,t=board(r,(x,y,0),(.292,.182,.178),.1,-.1); P.append((v,t,igl.per_vertex_normals(v,t)))      # 책: 두 표지와 속장
    V=[];F=[];N=[];k=0
    for v,t,n in P: V.append(v); F.append(np.asarray(t)+k); N.append(n); k+=len(v)
    return np.vstack(V).astype(float),np.vstack(N).astype(float),np.vstack(F).astype(np.int64)
def thin(v,f,n,count):
    """모양을 지키며 솎는다. 방향은 솎기 전 가까운 점들에서 가져온다"""
    tree=cKDTree(v); a,b=v.astype(np.float32),f.astype(np.int32); u,i=np.unique(b,return_inverse=True); a,b=a[u],i.reshape(-1,3).astype(np.int32)
    for agg in (2,3,5,7):
        if len(b)>count*1.03: a,b=fs.simplify(a,b,target_count=count,agg=agg)
    way=n[tree.query(a,k=9)[1]].mean(1); way/=np.linalg.norm(way,axis=1,keepdims=True)+1e-9; own=igl.per_vertex_normals(a.astype(float),b.astype(np.int64)); own=np.nan_to_num(own); own*=np.sign((own*way).sum()); way=way+own   # 골짜기에서 튀지 않게 솎은 모양의 방향과 반씩
    return a,b,way/(np.linalg.norm(way,axis=1,keepdims=True)+1e-9)
def board(r,at,to,yaw,tilt):
    """모난 상자. 면마다 점을 따로 둔다"""
    v=[];f=[]
    for a in range(3):
        for s in (-1,1):
            u,w=(a+1)%3,(a+2)%3; n=len(v)
            for p,q in ((-1,-1),(1,-1),(1,1),(-1,1)): c=np.zeros(3); c[a]=s; c[u]=p; c[w]=q; v.append(c*r+at)
            f+=[(n,n+1,n+2),(n,n+2,n+3)] if s>0 else [(n,n+2,n+1),(n,n+3,n+2)]
    return np.array(v)@(rot(np.array([0,1.,0]),yaw)@rot(np.array([0,0,1.]),tilt)).T+np.array(to),np.array(f)
def shade(V,N,F,rays=128):
    """둘레에 가려 하늘이 덜 보이는 만큼 어둡게. 돌 의자도 가린다"""
    seat=np.array([[-.43,0,-.9],[.17,0,-.9],[.17,0,.5],[-.43,0,.5]]); W=np.vstack([V,seat]); G=np.vstack([F,len(V)+np.array([[0,1,2],[0,2,3]])])
    return .13+.87*(1-igl.ambient_occlusion(W,G,V+N*.0012,N,rays))**1.5
