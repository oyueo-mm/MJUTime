"""강경대 열사 동상을 빚는다. 단위 m. x 앞, y 위, z 그 사람의 오른쪽(찻길 쪽), 원점은 돌 의자 윗면.
얼굴과 손의 바탕은 MakeHuman의 기본 몸과 변형값(CC0)이고, 그 위에 공개 보도 사진을 보며 눈매·입·머리카락을 새긴다. 옷은 거리장으로 빚고 주름은 정면 사진의 화면 자리(FOLDS, LAPEL)에서 겉면에 그어 넣는다. 사진 자체는 저장소에 없다.
바탕 파일은 저장소에 두지 않는다. 한 폴더에 받아 MAKEHUMAN으로 알려 준다:
  https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/ 밑의 3dobjs/base.obj, rigs/default.mhskel, rigs/default_weights.mhw
  pip download --no-deps makehuman==1.3.2 뒤 압축을 풀어 makehuman/data/targets.npz
필요: numpy scipy scikit-image fast-simplification libigl"""
import json, os
from concurrent.futures import ProcessPoolExecutor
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
 'nose/nose-scale-vert-incr':.15,'nose/nose-hump-incr':.25,'nose/nose-width1-incr':.4,'nose/nose-width3-decr':.1,'nose/nose-volume-incr':.2,'nose/nose-nostrils-width-incr':.2,'nose/nose-trans-forward':.1,'nose/nose-base-down':.35,'nose/nose-point-down':.1,'nose/nose-greek-incr':.35,'mouth/mouth-philtrum-volume-decr':.5,
 'mouth/mouth-angles-down':.12,'mouth/mouth-scale-horiz-incr':.75,'mouth/mouth-lowerlip-volume-incr':.2,'mouth/mouth-scale-vert-decr':.15,'mouth/mouth-dimples-in':.5,'mouth/mouth-laugh-lines-in':.2,
 'expression/units/asian/eye-left-closure':.28,'expression/units/asian/eye-right-closure':.28,'expression/units/asian/mouth-corner-puller':.12,'expression/units/asian/eyebrows-left-inner-up':.25,'expression/units/asian/eyebrows-right-inner-up':.25,'eyes/*-eye-scale-incr':.45,'eyes/*-eye-bag-incr':.15,'eyes/*-eye-eyefold-down':.2,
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
    rows=[(y,on(0,y,0)[0]) for y in np.arange(.034,.062,st)]; gap=min(rows[3:-3],key=lambda q:q[1])[0]                # 입술이 맞닿는 높이
    z_=np.linspace(-.027,.027,25); lip=np.polyval(np.polyfit(z_,[(on(z,gap-.0035,0)[0]+on(z,gap+.0035,0)[0])/2 for z in z_],4),z_); line=[(x_,gap+.0003*np.cos(z*260)+.13*max(0,abs(z)-.017),z) for x_,z in zip(lip,z_)]
    H.limb([(x_-.0050,y_,z,.0036) for x_,y_,z in line],.0025); H.limb([(x_-.0012,y_,z,.0007) for x_,y_,z in line[2:-2]],.0015,cut=True)      # 다문 입. 입술 안쪽을 고르게 메우고 얕은 금만 남긴다. 끝이 살짝 올라간다
    for s in (-1,1):
        H.limb(curve([on(s*z,y,r,-r*.45) for z,y,r in ((.0145,.1520,.0012),(.023,.1550,.0026),(.036,.1572,.0028),(.05,.1545,.0022),(.061,.1485,.0010))]),.008)
        H.limb(curve([on(s*z,y,.0006,.0003) for z,y in ((.021,.1322),(.029,.1378),(.038,.1393),(.048,.1368),(.056,.1318))]),.003,cut=True)                      # 쌍꺼풀 없이 얕은 눈두덩 경계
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
    """사진 다섯 장(앞 둘, 양옆, 뒤)의 같은 점들을 한꺼번에 맞춰 얻은 정면 사진의 눈 자리와 방향. 길이는 머리 0.27을 자로 잰 것"""
    f=667.; c=(183.,264.5); eye=np.array([1.531,.55,.136]); a,t=3.234,-.132
    fw=np.array([np.cos(t)*np.cos(a),np.sin(t),np.cos(t)*np.sin(a)]); rt=np.cross(fw,[0,1,0]); rt=rt/np.linalg.norm(rt); up=np.cross(rt,fw)
    def ray(s,u,v): d=s.fw+s.rt*(u-s.c[0])/s.f+s.up*(s.c[1]-v)/s.f; return d/np.linalg.norm(d)
    def uv(s,x,y,z):
        a,b,c=x-s.eye[0],y-s.eye[1],z-s.eye[2]; q=lambda k:a*k[0]+b*k[1]+c*k[2]; w=q(s.fw); return s.c[0]+q(s.rt)/w*s.f, s.c[1]-q(s.up)/w*s.f
L=Lens()
def body(step=.003):
    c=Clay((-.32,-.37,-.36),(.52,.68,.36),step); V=lambda *a:np.array(a,float)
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
        c.f[i]-=(h*np.clip(.5+np.where(ins,d,-d)/415/edge,0,1)).astype(np.float32)
    # 1. 점퍼 덩어리(앞을 연 것)와 속 셔츠. 앞판은 근육처럼 보이지 않게 어깨에서 밑단까지 한 장으로 떨어진다
    c.egg((-.085,.13,0),(.15,.17,.175),.05); c.egg((-.085,.3,0),(.145,.2,.178),.06); c.egg((-.085,.44,0),(.128,.13,.195),.06); c.limb([(-.075,.53,-.06,.055),(-.065,.53,.06,.055)],.06)
    for s in (-1,1):
        c.limb([(-.075,.515,s*.07,.06),(-.07,.46,s*.165,.077)],.05); c.limb([(-.02,.47,s*.105,.066),(-.004,.3,s*.112,.072),(.012,.13,s*.13,.07)],.04)
    vs=np.array([-.1,.05,.085,.125,.18,.24,.3,.36,.43,.5,.56,.62,.8]); zr=np.array([.165,.15,.138,.12,.095,.075,.062,.058,.066,.08,.085,.07,.06]); zl=-np.array([.165,.15,.137,.118,.082,.056,.04,.033,.05,.075,.085,.07,.06])
    x,y,z=np.meshgrid(*c.ax,indexing='ij',sparse=True); a,b=np.interp(y,vs,zr),np.interp(y,vs,zl); gap=np.maximum(np.maximum(z-a,b-z),-.035-x)*.93; k=.005; h=np.clip(.5-.5*(c.f+gap)/k,0,1); c.f=(c.f*(1-h)-gap*h+k*h*(1-h)).astype(np.float32)
    # 밑단: 엉덩이를 도는 도톰한 띠. 위에서 천이 살짝 부풀어 내려앉고 아래는 바지와 떨어진다
    under=.052-y+.10*np.clip(x+.02,0,.2); k=.004; h=np.clip(.5-.5*(c.f-under)/k,0,1); c.f=(c.f*(1-h)+under*h+k*h*(1-h)).astype(np.float32)
    ring=[]
    for s,t in [(1,t) for t in np.linspace(0,1,8)]+[(-1,t) for t in np.linspace(1,0,8)][1:]:
        a=.62+(np.pi-.62)*t; d=V(np.cos(a),0,s*np.sin(a)); o=V(-.07,.078+.012*(1-t),0); r=np.arange(.32,.05,-.002); q=o+r[:,None]*d; e=np.nonzero(smp(q)<0)[0]; ring.append(q[e[0]] if len(e) else o+d*.17)
    ring=np.array(ring); ring=(np.roll(ring,1,0)+2*ring+np.roll(ring,-1,0))/4 if False else ring; c.limb(curve([(*(p-(p-V(-.07,p[1],0))*.05),.0125) for p in ring],4),.012); paint(ring+[0,.020,0],.006,-.006)
    for q,e in ((zr,-1),(zl,1)):                                                            # 도톰한 지퍼 단
        pts=[]; 
        for v in np.linspace(.085,.47,16):
            zz=np.interp(v,vs,q)-e*.009; p=ray((.6,v,zz),(-1,0,0)); pts.append((p[0]-.004,v,zz,.0085))
        X=np.polyval(np.polyfit([p[1] for p in pts],[p[0] for p in pts],4),[p[1] for p in pts]); pts=[(a_+.003,*p[1:3],.0105) for a_,p in zip(X,pts)]
        c.limb(curve(pts,3),.005); paint([(p[0]+.006,p[1],p[2]+e*.02) for p in pts],.007,-.007); paint([(p[0]+.004,p[1],p[2]-e*.014) for p in pts],.006,-.005)
    c.egg((-.05,.38,0),(.08,.22,.12),.002); c.egg((-.045,.2,0),(.093,.15,.14),.03); c.limb([(-.055,.45,0,.072),(-.043,.553,0,.062)],.03)
    # 셔츠 자락: 허리에서 느슨하게 겹쳐 접히고 바지 위로 짧게 덮인다
    for y0,x0,r,sag in ((.158,.034,.017,.012),(.128,.048,.018,.014),(.099,.062,.016,.010)): c.limb(curve([(x0-.022,y0+.012,-.135,.008),(x0-.004,y0,-.07,r),(x0+.004,y0-sag,.004,r),(x0-.004,y0,.07,r),(x0-.022,y0+.012,.135,.008)]),.012)
    shirt=c.f.copy()
    # 2. 다리. 허벅지가 넉넉하게 벌어지고, 다리 사이는 불룩하지 않게 허리에서 의자까지 비스듬히 가라앉는다
    c.limb([(-.02,.05,-.06,.055),(-.02,.05,.06,.055)],.03); c.limb([(.05,.040,-.07,.036),(.05,.040,.07,.036)],.04)
    KR,KL=V(.300,.066,.172),V(.306,.056,-.148); AR,AL=V(.268,-.253,.168),V(.212,-.253,-.055)
    for s,K,A in ((1,KR,AR),(-1,KL,AL)):
        c.limb([(-.06,.082,s*.088,.09),(.1,.078,s*.122,.087),(*(K*.86+V(.1,.078,s*.122)*.14),.078)],.045)
        at=lambda f,dx=0,dy=0,dz=0,r=0:(*(K*(1-f)+A*f+V(dx,dy,dz)),r)
        c.limb(curve([(*(K+V(-.05,.004,0)),.076),(*(K+V(-.006,-.002,0)),.074),at(.2,-.004,0,0,.079),at(.5,-.010,0,0,.076),at(.8,-.012,0,0,.073),at(.96,-.010,0,0,.068)],4),.02)
        # 구두 위에 얹혀 접힌 바짓단: 앞은 눌려 주름지고 뒤는 굽까지 내려온다
        hem=lambda f,r,g:c.limb([at(f+g*(1+np.cos(t))*-.5,-.012+.058*np.cos(t),0,.056*np.sin(t),r) for t in np.linspace(0,2*np.pi,17)],.010)
        hem(1.02,.0125,.10); hem(.90,.011,-.07); hem(.79,.009,.09)
        # 끈 구두
        M=.78; n=V(.95,0,.31) if s>0 else V(1,0,.02); m=V(-n[2],0,n[0]); o=A+V(0,-.05*M,0); w=lambda x,y,z,r=0:(*(o+(n*x+m*z+V(0,y,0))*M),r*M)
        c.limb([w(-.055,.0,0,.05),w(.04,.012,0,.055),w(.115,-.01,0,.053),w(.172,-.02,0,.046)],.016); c.limb([w(-.02,.03,0,.05),w(.06,.035,0,.042)],.016)
        c.limb([w(-.06,-.048,0,.047),w(.05,-.048,0,.049),w(.12,-.05,0,.052),w(.180,-.05,0,.046)],.003,flat=(1,.42))
        def on(x,z,r,up=0.):
            q=w(x,0,z); g=c.f[round((q[0]-c.lo[0])/step),:int((q[1]+.13-c.lo[1])/step),round((q[2]-c.lo[2])/step)]; return (q[0],c.lo[1]+np.nonzero(g<0)[0].max()*step+up,q[2],r)
        rows=[[on(x_,z_,.0046,.002 if z_ else .004) for z_ in (-.026,0,.026)] for x_ in (.082,.099,.116,.133)]; loop=[[on(.079,z_*.006,.005,.006),on(.086,z_*.026,.005,.009),on(.104,z_*.036,.004,.003)] for z_ in (-1,1)]; cap=[on(.166-abs(z_)*9*abs(z_),z_,.003,.001) for z_ in np.linspace(-.044,.044,9)]
        c.limb(curve(cap),.004,cut=True)
        for l in rows+loop: c.limb(curve(l,4),.002)
    # 3. 팔. 겨드랑이 아래로는 몸과 떨어져 있다
    arms=((1,V(-.07,.462,.17),V(-.035,.24,.228),V(.172,.202,.186)),(-1,V(-.07,.462,-.17),V(-.035,.24,-.228),V(.180,.194,-.162)))
    for s,S,E,W in arms:
        c.limb([(*S,.073),(*(S*.7+E*.3),.074)],.03); c.limb([(*(S*.7+E*.3),.074),(*(S*.4+E*.6+V(-.004,0,s*.008)),.074),(*E,.071)],.010); c.limb([(*E,.071),(*(E*.5+W*.5+V(0,.004,s*.008)),.067),(*(W*.70+E*.30),.062),(*(W*.80+E*.20),.053)],.012)
        g=(W-E)/np.linalg.norm(W-E); t1=np.cross(g,V(0,1,0)); t1/=np.linalg.norm(t1); t2=np.cross(t1,g); c.limb([(*(W-g*.03),.0455),(*(W+g*.016),.0435)],.002)                    # 골이 진 소맷부리
        lo,hi=W-.07,W+.07; z_=tuple(slice(max(0,int((lo[i]-c.lo[i])/step)),int((hi[i]-c.lo[i])/step)) for i in range(3)); X,Y,Z_=np.meshgrid(*[c.ax[i][z_[i]] for i in range(3)],indexing='ij'); q=np.stack([X,Y,Z_],-1)-W; u=q@g; th=np.arctan2(q@t2,q@t1); rad=np.hypot(q@t1,q@t2)
        c.f[z_]+=(.0026*np.cos(18*th)*np.clip((u+.03)/.004,0,1)*np.clip((.05-u)/.004,0,1)*(np.abs(rad-.045)<.014)).astype(np.float32)
    # 4. 옷 주름: 사진을 따라 그은 붓 자국
    R=lambda uv,w,h:front(uv,w,h)
    for uv,w,h in FOLDS: front(uv,w,h)
    for s,S,E,W in arms:                                                                       # 팔: 팔꿈치 안쪽에서 모여 바깥으로 퍼지는 주름
        t=lambda f,ang,out=.0:(lambda ax,p,r:p+r*(np.cos(ang)*V(0,0,s)+np.sin(ang)*np.cross(ax,V(0,0,s))*s))(*((lambda a,b,k:((b-a)/np.linalg.norm(b-a),a*(1-k)+b*k,.072 if f<1 else .066))(*((S,E,f) if f<1 else (E,W,f-1)))))
        for path,w,h in (([(.38,1.9),(.52,.9),(.62,-.1),(.66,-.9)],.013,.006),([(.55,2.2),(.72,1.2),(.84,.2),(.88,-.7)],.012,.008),([(.63,2.1),(.78,1.1),(.9,.1)],.008,-.006),([(.8,2.4),(.92,1.4),(1.02,.4),(1.05,-.5)],.012,.009),([(.88,2.3),(.98,1.2),(1.1,.2)],.007,-.007),([(1.12,2.6),(1.2,1.7),(1.26,.7),(1.24,-.3)],.011,.009),([(1.2,2.7),(1.29,1.8),(1.35,.8)],.007,-.006),([(1.36,2.7),(1.44,1.8),(1.5,.8),(1.46,-.2)],.010,.008),([(1.46,2.6),(1.54,1.7),(1.6,.8)],.007,-.006),([(1.58,2.7),(1.66,1.7),(1.70,.7),(1.66,-.3)],.009,.006)):
            c_=[t(*q) for q in path]; e=[q+((lambda g:-g/(np.linalg.norm(g)+1e-9)*smp(q)[0])(np.array([(smp(q+d_)-smp(q-d_))[0] for d_ in np.eye(3)*step*1.5]))) for q in c_]; paint(e,w,h*1.6)
    for s,K in ((1,KR),(-1,KL)):                                                               # 바지: 사타구니에서 무릎으로 뻗고, 오금과 정강이에서 꺾인다
        for xy,w,h in (([(.02,.13),(.1,.12),(.2,.085)],.014,.006),([(.03,.095),(.12,.075),(.23,.06)],.010,-.006),([(.0,.05),(.1,.04),(.2,.05)],.014,.007),([(.2,.005),(.27,-.015),(.33,-.02)],.013,.008),([(.21,-.02),(.28,-.045),(.33,-.05)],.009,-.006),([(.2,-.05),(.26,-.08),(.33,-.09)],.013,.007),([(.21,-.15),(.26,-.175),(.31,-.15)],.012,.011)): side(s,[(a+(0 if s>0 else -.02),b) for a,b in xy],w,h)
    back([(-.15,.47),(-.08,.42),(-.01,.405)],.02,.005); back([(.15,.46),(.09,.4),(.03,.385)],.02,.005); back([(-.15,.34),(-.08,.26),(.0,.225)],.016,.009); back([(.155,.33),(.1,.24),(.03,.2)],.016,.009); back([(-.13,.30),(-.06,.225),(.02,.195)],.010,-.007); back([(-.14,.235),(-.07,.165),(.03,.14)],.014,.010); back([(.15,.235),(.09,.16),(.01,.125)],.014,.009); back([(.14,.275),(.08,.2),(.0,.165)],.010,-.007); back([(-.14,.16),(-.07,.12),(.04,.11)],.011,.007); back([(0,.56),(.004,.42),(0,.3)],.05,-.003)
    # 5. 깃: 뒤로 선 깃과 앞으로 젖힌 넓은 깃, 셔츠 깃
    c.limb(curve([(x_,y_+q_,z_,.010) for q_ in (0,) for x_,y_,z_ in ((.010,.560,-.088),(-.055,.596,-.089),(-.112,.606,-.050),(-.124,.607,0),(-.112,.606,.050),(-.055,.596,.089),(.010,.560,.088))]),.014); c.limb(curve([(.004,.578,-.084,.0085),(-.055,.618,-.084,.0095),(-.106,.630,-.047,.0095),(-.117,.632,0,.0095),(-.106,.630,.047,.0095),(-.055,.618,.084,.0095),(.004,.578,.084,.0085)]),.012)
    for P_ in LAPEL: flap(P_,.014)
    # 셔츠 깃: 목이 보이게 앞을 파고, 목 옆에서 내려와 앞에서 뾰족하게 갈라지는 두 장
    c.egg((.022,.612,0),(.055,.060,.050),.006,cut=True)
    for sgn,tip in ((1,(159,183)),(-1,(200,183))):
        r=march(L.eye,L.ray(*tip))+[.006,0,0]; q=V(.036,.552,sgn*.005); p_=V(-.022,.612,sgn*.060); e=V(.006,.566,sgn*.072); r0=.0052
        c.tri(p_,q,r,r0,.0025); c.tri(p_,r,e,r0,.0025); c.limb(curve([(*(p_+[-.05,.006,0]),.006),(*p_,.0064),(*((p_+q)/2+[.006,-.002,sgn*.004]),.0062),(*q,.0056)],4),.002)
    flap([(174,163),(189,163),(189,202),(174,202)],.0045,.004)
    for v in (172,184,195):
        p=march(L.eye,L.ray(181.5,v)); c.egg(p,(.005,.0062,.0062),.0015)
    # 손으로 빚은 겉의 잔 굴곡
    q=.0011*(np.sin(x*61+2*np.sin(z*37))*np.sin(y*53+2*np.sin(x*29))+np.sin(z*71+2*np.sin(y*43))*np.sin(x*47+1)); c.f+=np.where(y>-.24,q+.0006*np.sin(x*173+2*np.sin(y*97))*np.sin(y*151+2*np.sin(z*113))*np.sin(z*163+x*60),0).astype(np.float32)
    return c
M=lambda P:[(366-u,v) for u,v in P]
LAPEL=[[(150,140),(138,152),(118,183),(131,190),(146,200),(152,206),(150,190),(146,172),(143,160)],[(215,138),(228,152),(243,176),(231,188),(214,202),(203,214),(208,192),(217,172),(219,155)]]
FOLDS=[ # 앞자락: 어깨에서 내려오는 팔 이음선 하나와 길게 처지는 얕은 주름
 ([(100,186),(108,215),(112,250),(116,288)],.010,-.009),([(122,205),(130,250),(130,300),(126,340)],.022,.005),([(112,300),(122,325),(124,352)],.012,.005),
 ([(256,188),(250,215),(246,250),(242,288)],.010,-.009),([(236,205),(228,250),(232,300),(238,340)],.022,.005),([(250,300),(242,325),(242,352)],.012,.005),
 ([(160,292),(178,302),(198,292)],.016,.003),
 # 바지 앞
 ([(92,470),(116,484),(146,474)],.013,.004),([(278,472),(254,486),(224,476)],.013,.004),([(76,404),(88,418),(92,436)],.010,-.005),([(296,404),(285,418),(282,436)],.010,-.005),
 ([(140,340),(165,354),(190,356),(222,342)],.007,.008),([(136,353),(160,367),(186,370),(214,363),(232,351)],.007,.010),([(138,347),(163,361),(188,363),(224,347)],.0045,-.006),([(138,361),(160,375),(186,378),(212,371),(232,359)],.0055,-.010),([(150,326),(178,340),(208,328)],.010,.005),([(166,388),(146,394),(122,392)],.010,.006),([(200,388),(218,394),(242,392)],.010,.006),([(168,396),(146,406),(120,410)],.008,-.005),([(198,396),(220,406),(246,410)],.008,-.005)]

SIZE=1.362      # 의자 높이 0.47m, 너비 1.4m에 맞춘 크기. 사진 다섯 장에서 의자와 머리의 비를 재면 실제 사람보다 크다
def trunk():
    v,t,n=mesh(body(),1.,.8); m=v[t].mean(1); lo,hi=np.array([-.1,.40,-.17]),np.array([.2,.68,.17]); q=((m>lo)&(m<hi)).all(1); r=((m>lo+.006)&(m<hi-.006)).all(1)
    return [thin(v,t[~r],n,22000),thin(v,t[q],n,12000)]                                     # 깃 둘레만 촘촘하게, 6mm 겹친다
def skull():
    at=lambda c,p:map_coordinates(c.f,((p-c.lo)/c.step).T,order=1,mode='nearest'); H,face,o=head(at=(.022,.89,0),nod=.10); far=face.lo+[(k-1)*face.step for k in face.f.shape]
    v,t,n=mesh(face); m=v[t].mean(1); both=H.f; H.f=H.hair; ok=((m>face.lo+.004)&(m<far-.004)).all(1)&(at(H,m)>-.003); a=thin(v,t[ok],n,12000)
    H.f=both; v,t,n=mesh(H,.5); m=v[t].mean(1); H.f=H.hair; ok=(m[:,1]>-.12)&((m[:,1]>np.where(m[:,0]>0,-.012,.016))|(np.hypot((m[:,0]+.072)/.066,m[:,2]/.07)<1))&~(((m>face.lo+.007)&(m<far-.007)).all(1)&(at(H,m)>.0012)); b=thin(v,t[ok],n,11000)
    return [(v+o,t,n) for v,t,n in (a,b)]
def palms():
    P=[]
    for side,args in ((True,(hand([(.62,.42,.22),(.70,.46,.24),(.78,.50,.26),(.88,.52,.28)],(-.15,-.45,.15,.25),(-.06,-.01,.05,.11),scale=.101),(.176,.226,.186),(1,-.30,.02),(.3,1,.02))),(False,(hand([(.80,.62,.35),(.86,.70,.35),(.92,.74,.35),(1.0,.76,.4)],(.25,-.1,.3,.35),(-.06,-.01,.05,.11),scale=.101),(.184,.212,-.164),(1,-.34,.06),(.3,1,-.05)))):
        v,t=place(*args,side); t=np.array(t); n=igl.per_vertex_normals(v,t); sign=np.sign(((v-v.mean(0))*n).sum()); P.append(thin(v,t if sign>0 else t[:,::-1],n*sign,4000))
    for r,y,x in (((.047,.0026,.066),.0145,0),((.047,.0026,.066),-.0145,0),((.0462,.012,.0652),0,-.0003)): v,t=board(r,(x,y,0),(.232,.187,.176),.1,-.12); P.append((v,t,igl.per_vertex_normals(v,t)))      # 책: 두 표지와 속장
    return P
def figure():
    """몸, 머리, 두 손과 책. 점, 방향, 면"""
    with ProcessPoolExecutor(3) as pool: P=sum((job.result() for job in [pool.submit(f) for f in (trunk,skull,palms)]),[])
    V=[];F=[];N=[];k=0
    for v,t,n in P: V.append(v); F.append(np.asarray(t)+k); N.append(n); k+=len(v)
    return np.vstack(V).astype(float)*SIZE,np.vstack(N).astype(float),np.vstack(F).astype(np.int64)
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
def shade(V,N,F,rays=96):
    """둘레에 가려 하늘이 덜 보이는 만큼 어둡게. 돌 의자도 가린다"""
    seat=np.array([[-.28,0,-.84],[.2,0,-.84],[.2,0,.56],[-.28,0,.56]]); W=np.vstack([V,seat]); G=np.vstack([F,len(V)+np.array([[0,1,2],[0,2,3]])])
    return .13+.87*(1-igl.ambient_occlusion(W,G,V+N*.0012,N,rays))**1.5
