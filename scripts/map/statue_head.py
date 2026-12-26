"""강경대 열사 동상의 머리. 단위 m, 원점은 두 눈 사이, x 앞, y 위, z 그 사람의 오른쪽.
여러 각도의 공개 사진에서 특징점과 윤곽을 짚어 찍은 자리를 풀고, MakeHuman 머리(CC0)를 그 점과 윤곽에 맞춘 꼴이 statue_head.npz의 v, f다.
cams와 lens는 그 사진들의 자리와 렌즈. 눈매, 코, 입, 주름, 머릿결은 사진의 화면 자리에서 겉면까지 빛줄기를 쏘아 그은 붓 자국이다. 사진과 그 색은 쓰지 않았고 저장소에도 없다.
HEAD=plain으로 돌리면 이목구비 없는 매끈한 머리가 나온다."""
import os
import numpy as np, igl
from skimage.draw import polygon2mask
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter, label, map_coordinates
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Ro
from clay import Clay, curve

_d=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'statue_head.npz')); V0=_d['v']*1e-5; F0=_d['f'].astype(np.int64); cams=dict(zip(_d['names'].tolist(),_d['cams'].astype(float))); CAM=dict(zip(_d['names'].tolist(),_d['lens'].astype(float).tolist()))
LO,HI,ST=(-.150,-.212,-.118),(.120,.150,.118),.0011
def draw(H,s):
    from statue import mesh
    return mesh(H,s)
class Face(Clay):
    def __init__(s): super().__init__(LO,HI,ST); g=np.stack(np.meshgrid(*s.ax,indexing='ij'),-1).reshape(-1,3).astype(float); s.f=igl.signed_distance(g,V0,F0,sign_type=igl.SIGNED_DISTANCE_TYPE_FAST_WINDING_NUMBER)[0].reshape(s.f.shape).astype(np.float32)
    def at(s,p,a=None): return map_coordinates(s.f if a is None else a,((np.atleast_2d(p)-s.lo)/s.step).T,order=1,mode='nearest')
    def nor(s,p):
        p=np.atleast_2d(p); e=s.step*1.2; g=np.stack([s.at(p+np.eye(3)[i]*e)-s.at(p-np.eye(3)[i]*e) for i in range(3)],1); return g/(np.linalg.norm(g,axis=1,keepdims=True)+1e-9)
    def on(s,view_,uv):
        """사진의 한 점에서 겉면까지 빛줄기를 쏜다"""
        c=cams[view_]; F_,cx,cy=CAM[view_]; R=Ro.from_rotvec(c[:3]).as_matrix(); uv=np.atleast_2d(np.array(uv,float)); k=F_*np.exp(c[6]); d=np.c_[(uv[:,0]-cx)/k,(uv[:,1]-cy)/k,np.ones(len(uv))]@R; d/=np.linalg.norm(d,axis=1,keepdims=True); eye=-R.T@c[3:6]; p=eye+d*(np.linalg.norm(eye-[.06,0,0])-.27)[None]
        for _ in range(230):
            ins=((p>s.lo)&(p<s.lo+s.step*(np.array(s.f.shape)-1))).all(1); q=np.where(ins,s.at(p),.002); p=p+d*np.where(np.abs(q)<1e-4,0,q*.8)[:,None]
        return p
    def line(s,view_,pts,n=8): 
        P=np.array(pts,float); uv=curve([(a,b,0,1) for a,b in P],n)[:,:2]; q=s.on(view_,uv); c=cams[view_]; R=Ro.from_rotvec(c[:3]).as_matrix(); eye=-R.T@c[3:6]
        d=np.linalg.norm(q-eye,axis=1); k=len(d); m=np.array([np.median(d[max(0,i-5):i+6]) for i in range(k)]); d=np.where(np.abs(d-m)>.004,m,d); d=np.convolve(np.pad(d,4,mode='edge'),np.ones(9)/9,'valid'); return eye+(q-eye)/np.linalg.norm(q-eye,axis=1,keepdims=True)*d[:,None]      # 갑자기 깊이가 튀는 곳을 고른다
    def brush(s,c,w,h,end=.18,side=0,pow=2):
        """겉면을 선을 따라 h만큼 부풀리거나 판다. w: 폭(점마다 줄 수 있음). side: 0 양쪽, 1 진행 방향 왼쪽만 넓게"""
        c=np.atleast_2d(c); w=np.broadcast_to(np.interp(np.linspace(0,1,len(c)),np.linspace(0,1,np.size(w)),np.atleast_1d(w)),len(c)).copy(); hh=np.interp(np.linspace(0,1,len(c)),np.linspace(0,1,np.size(h)),np.atleast_1d(h)); t=np.linspace(0,1,len(c))
        if len(c)>1 and end: hh=hh*np.clip(np.minimum(t,1-t)/end,0,1)**.7
        # 촘촘하게
        if len(c)>1: L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]; q=np.linspace(0,L[-1],max(2,int(L[-1]/.0006))); c=np.stack([np.interp(q,L,c[:,i]) for i in range(3)],1); w=np.interp(q,L,w); hh=np.interp(q,L,hh)
        R=w.max()*3.2; lo=np.maximum(0,((c.min(0)-R-s.lo)/s.step).astype(int)); hi=np.minimum(s.f.shape,((c.max(0)+R-s.lo)/s.step).astype(int)+2); sl=tuple(slice(a,b) for a,b in zip(lo,hi)); a=s.f[sl]; m=np.abs(a)<.011; I=np.argwhere(m); 
        if not len(I): return
        p=(I+lo)*s.step+s.lo; d,i=cKDTree(c).query(p,distance_upper_bound=R); ok=np.isfinite(d); v=np.zeros(len(p)); g=np.exp(-.5*(d[ok]/w[i[ok]])**pow)
        if side and len(c)>1:
            T=np.gradient(c,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; N=s.nor(c); B=np.cross(N,T)*side; e=((p[ok]-c[i[ok]])*B[i[ok]]).sum(1); g=np.where(e>0,np.exp(-.5*(d[ok]/w[i[ok]])**2),np.exp(-.5*(d[ok]/(w[i[ok]]*.28))**2))
        v[ok]=g*hh[i[ok]]; a[m]-=v.astype(np.float32); s.f[sl]=a
    def soft(s,c,r,sig):
        """둘레를 문질러 고른다"""
        c=np.atleast_2d(c); lo=np.maximum(0,((c.min(0)-r*1.6-s.lo)/s.step).astype(int)); hi=np.minimum(s.f.shape,((c.max(0)+r*1.6-s.lo)/s.step).astype(int)+1); sl=tuple(slice(a,b) for a,b in zip(lo,hi)); a=s.f[sl]; g=gaussian_filter(a,sig/s.step); I=np.stack(np.meshgrid(*[np.arange(l,h) for l,h in zip(lo,hi)],indexing='ij'),-1)*s.step+s.lo; d=cKDTree(c).query(I.reshape(-1,3))[0].reshape(a.shape); k=np.clip(1.5-d/r,0,1); k=k*k*(3-2*k); s.f[sl]=a*(1-k)+g*k
    def solid(s):
        """입안과 콧속처럼 갇힌 빈 곳을 살로 채운다"""
        out=np.pad(s.f>.0004,1,constant_values=True); n,_=label(out); n=n[1:-1,1:-1,1:-1]==n[0,0,0]; d=edt(~n)*s.step; s.f=np.where(n,s.f,np.minimum(s.f,1.5*s.step-d)).astype(np.float32)
    def mesh(s):
        v,t,n=draw(s,.8); return v,t[:,::1],n
def forms(H):
    """큰 덩어리와 면"""
    mm=.001; H.egg((.045,-.068,0),(.044,.055,.036),.002); H.egg((.055,-.035,0),(.032,.02,.014),.002)
    H.soft(H.line('left',[(375,1310),(448,1335),(600,1325),(760,1265),(850,1195)]),.008,.003); H.soft(H.line('right',[(300,515),(350,545),(420,565),(480,556)]),.008,.003)
    m=H.line('low',[(243,421),(258,421),(293,417),(330,416),(349,416)]); H.limb([(*(p-[.0068,0,0]),.0055) for p in m],.004); H.limb([(*(p-[.0135,0,0]),.0105) for p in m],.004); H.limb([(*(p-[.024,0,0]),.014) for p in m],.004)     # 입안과 콧속을 메운다
    for c in ((273,369),(314,370)): p=H.on('low',[c])[0]; H.egg(p-[.010,-.004,0],(.009,.010,.008),.003)
    H.soft(m,.010,.0026); [H.soft(H.on('low',[c]),.006,.0022) for c in ((240,428),(354,424),(293,384))]; H.soft(H.line('low',[(262,390),(292,392),(322,390)]),.007,.0022);  H.soft(H.line('low',[(270,480),(297,474),(320,480),(297,495)]),.016,.004)
    # 눈: 메이크휴먼 눈을 메우고 새로 판다
    EYE=dict(R=dict(v='right',up=[(431,367),(424,361),(417,358.5),(408,357.5),(398,360),(389,363.5),(379,368)],lo=[(431,369),(420,373.5),(407,374.5),(395,373),(379,369.5)],tail=[(216,289),(206,290.5),(196,294),(185,297)],orb=[(214,247),(232,247),(247,252),(258,262),(265,275),(267,290),(263,302),(258,313)],bag=[(201,298),(214,306),(230,310),(247,306),(259,298)],lid=(229,259),iris=(232,281)),
             L=dict(v='left',up=[(487,822),(500,807),(515,801),(537,804),(560,813),(585,826),(604,837)],lo=[(487,828),(505,833),(525,836),(545,837),(570,840),(604,841)],tail=[(374,286),(384,288),(394,291.5),(405,294)],orb=[(377,244),(360,244),(343,249),(331,258),(323,270),(320,284),(324,297),(333,307)],bag=[(332,299),(344,305),(357,308),(373,305),(389,297)],lid=(357,257),iris=(357,279)))
    for s,e in EYE.items():
        up=H.line(e['v'],e['up']); lo=H.line(e['v'],e['lo']); n=len(up); t=np.linspace(0,1,n); lo=np.stack([np.interp(t,np.linspace(0,1,len(lo)),lo[:,i]) for i in range(3)],1)
        e['c3']=(up,lo)
    for s,e in EYE.items():
        up,lo=e['c3']; mid=(up+lo)/2; hh=np.linalg.norm(up-lo,axis=1)/2; sg=1 if s=='R' else -1; ctr=mid[len(mid)//2]
        front=max(up[:,0].max(),lo[:,0].max()); fill=mid.copy(); a=np.linspace(-1,1,len(mid)); 
        fill[:,0]=np.interp(a,[-1,0,1],[mid[0,0],front,mid[-1,0]])-.0055
        H.limb(curve([(*p,.0058) for p in fill],3),.004); H.soft(mid,.008,.0022)
        e['ctr']=ctr
    for s,e in EYE.items():
        sg=1 if s=='R' else -1
        H.brush(H.on('low',[e['lid']]),8*mm,.9*mm); H.brush(H.line(e['v'],e['up'])+[0,.0024,0],2.4*mm,2.0*mm,end=.12)
        H.brush(H.line('low',e['orb'][:5]),2.6*mm,-.8*mm); H.soft(H.line('low',e['tail']),.0065,.0018); H.brush(H.line('low',e['bag']),1.8*mm,-1.1*mm); 
        H.soft(H.on('low',[e['lid']]),.009,.0018)
    # 눈썹: 두툼한 띠와 그 밑의 골
    H.brush(H.line('low',[(190,251),(198,238),(210,229),(226,227),(243,229),(261,234)]),2.6*mm,[1.4*mm,2.3*mm,2.3*mm]); H.brush(H.line('low',[(399,260),(393,247),(382,234),(366,227),(345,225),(326,229),(312,238)]),2.6*mm,[1.4*mm,2.3*mm,2.3*mm])
    H.brush(H.line('low',[(226,239),(245,244),(260,250),(270,257)]),2.0*mm,-.45*mm); H.brush(H.line('low',[(316,257),(324,250),(336,246)]),2.0*mm,-.4*mm)
    H.brush(H.line('low',[(271,258),(257,248),(241,241),(223,239),(206,244),(194,256)]),2.6*mm,[-1.2*mm,-1.7*mm,-1.7*mm,-.8*mm]); H.brush(H.line('low',[(314,257),(327,248),(344,240),(364,240),(382,247),(395,259)]),2.6*mm,[-1.2*mm,-1.7*mm,-1.7*mm,-.8*mm])
    # 코: 넓고 납작한 콧등과 또렷한 콧방울
    H.brush(H.line('low',[(290,262),(290,290),(290,320),(290,348)]),5.4*mm,[.6*mm,1.9*mm,2.*mm,1.6*mm],end=.06,pow=6)
    H.brush(H.line('low',[(273,268),(271,295),(266,326)]),3.6*mm,[-.7*mm,-1.*mm,-1.7*mm],end=.1); H.brush(H.line('low',[(309,268),(312,295),(321,326)]),3.6*mm,[-.7*mm,-1.*mm,-1.7*mm],end=.1)
    # 팔자 주름
    H.brush(H.line('low',[(256,338),(247,352),(242,370),(239,388),(236,405)]),3.4*mm,[-2.2*mm,-2.2*mm,-.8*mm]); H.brush(H.line('low',[(338,338),(347,352),(353,370),(358,388),(362,405)]),3.4*mm,[-2.2*mm,-2.2*mm,-.8*mm])
    H.brush(H.on('low',[(222,372)]),11*mm,2.2*mm); H.brush(H.on('low',[(376,370)]),11*mm,2.2*mm)
    # 입: 원래 입술을 문질러 없애고 사진 자리에 다시 만든다
    q=H.line('low',[(249,420),(272,418),(293,416),(312,415),(343,415)]); H.limb([(*(p-[.0052,0,0]),.0045) for p in q],.0025); H.soft(q,.0085,.0034); H.soft(q,.0085,.0034)
    H.brush(H.line('low',[(256,460),(275,452),(297,448),(315,451),(330,460)]),3.6*mm,-.8*mm); H.brush(H.line('low',[(270,474),(293,468),(315,474)]),9*mm,2.4*mm,end=0)
    # 턱 옆에 남은 이음 자국을 문지른다
    for v,c in (('low',[(172,440),(185,470),(205,495),(235,508),(262,512)]),('low',[(325,512),(355,508),(390,492),(418,470),(436,440)])): H.soft(H.line(v,c),.013,.0032)
    return EYE
def details(H,EYE):
    """면 위에 새기는 눈, 눈썹 결, 콧방울, 입"""
    mm=.001
    for s,e in EYE.items():
        up=H.line(e['v'],e['up']); lo=H.line(e['v'],e['lo']); t=np.linspace(0,1,len(up)); lo=np.stack([np.interp(t,np.linspace(0,1,len(lo)),lo[:,i]) for i in range(3)],1); up=up*.88+lo*.12; mid=(up+lo)/2; hh=np.maximum(np.linalg.norm(up-lo,axis=1)/2,.0006)
        N=H.nor(mid); c=[(*(p-q*(k*.0022)),r*.96) for k in (0,1,2) for p,q,r in list(zip(mid,N,hh))[::1 if k%2==0 else -1]]; ball=mid[len(mid)//2]-np.array([.0165+.0024,-.0005,0])
        H.limb(c,.0007,cut=True); H.egg(ball,(.0165,.0165,.0185),.0006)
        H.brush(up+[0,.0008,0],1.1*mm,1.3*mm); H.brush(lo,1.*mm,.7*mm); H.brush(H.line('low',e['tail']),1.2*mm,[-2.*mm,-1.6*mm,-.8*mm],end=.12)
        i=H.on('low',[e['iris']])[0]; H.egg(i+[.0004,-.0010,0],(.0034,.0040,.0046),.0006,cut=True); H.egg(i+[-.0026,-.0004,.0008],(.0022,.0014,.0012),.0004); H.egg(i+[-.0030,-.0022,-.0022],(.0018,.0010,.0013),.0004)
    # 눈썹 결
    H.brush(H.line('low',[(190,250),(198,237),(210,228),(226,225),(243,227),(262,232)]),2.4*mm,[.9*mm,1.4*mm,1.5*mm]); H.brush(H.line('low',[(400,259),(393,246),(382,233),(366,225),(345,223),(326,227),(311,236)]),2.4*mm,[.9*mm,1.4*mm,1.5*mm])
    R=np.random.default_rng(5)
    for band in ([(190,251),(198,238),(210,229),(226,226),(243,228),(263,233)],[(400,261),(393,247),(382,234),(366,226),(345,224),(326,228),(311,238)]):
        b=np.array(curve([(a,c,0,1) for a,c in band],14))[:,:2]
        for _ in range(46):
            i=R.integers(4,len(b)-8); t=b[i+4]-b[i-4]; t/=np.linalg.norm(t); n=np.array([t[1],-t[0]]); n*=np.sign(-n[1]); o=b[i]+n*R.uniform(-4,3); d=-t*R.uniform(5,9)+n*R.uniform(1,5); H.brush(H.line('low',[o,o+d*.5,o+d],4),R.uniform(.45,.75)*mm,R.choice([.8,.8,-.7])*R.uniform(.4,.9)*mm,end=.4)
    # 콧방울과 콧구멍. 코끝 밑면은 납작하다
    for c in ((326,386),(333,378),(262,386)): H.brush(H.on('low',[c]),4.5*mm,1.6*mm)
    H.soft(H.on('low',[(326,386),(318,390),(334,378),(262,388)]),.0085,.003)
    for _ in range(2): H.brush(H.line('low',[(278,369),(293,371),(308,369)]),4.4*mm,-2.3*mm,end=0)
    H.soft(H.on('low',[(284,364),(293,362),(302,364),(293,374)]),.006,.002)
    for c in ([(266,333),(257,340),(251,350),(251,361),(257,370)],[(326,333),(334,340),(340,350),(340,361),(334,371)]): H.brush(H.line('low',c),1.9*mm,-1.9*mm)
    for c in ([(266,333),(257,340),(251,350),(251,361)],[(326,333),(334,340),(340,350),(340,361)]): H.soft(H.line('low',c),.003,.0013)
    for c in ((273,369),(314,370)): p=H.on('low',[c])[0]; H.egg(p,(.0035,.0030,.0036),.0015,cut=True)
    H.brush(H.line('low',[(292,386),(292,391),(293,397)]),2.6*mm,-.6*mm,end=0)
    H.soft(H.on('low',[(283,391),(293,391),(303,391),(312,390)]),.0055,.002)
    # 입
    H.soft(H.on('low',[(280,462),(293,460),(306,462),(293,472)]),.010,.0034)
    q=H.line('low',[(252,446),(272,444),(295,444),(316,443),(334,441)]); H.soft(q,.0085,.0034); H.brush(q,4.2*mm,1.5*mm); H.soft(q,.0085,.003); H.brush(q,3.2*mm,-1.3*mm,end=.3); H.soft(H.on('low',[(254,462),(262,456),(332,460),(324,454)]),.008,.003)
    for c in ([(255,342),(247,354),(241,372),(237,390),(234,406)],[(339,342),(347,354),(354,372),(359,390),(363,406)]): H.brush(H.line('low',c),2.8*mm,[-1.5*mm,-1.5*mm,-.6*mm],end=.2)
    H.soft(H.on('low',[(352,404),(344,396),(234,408),(243,398)]),.008,.0026)
    H.brush(H.line('low',[(248,419),(266,412),(282,407),(293,409),(304,407),(323,410),(344,415)]),2.4*mm,.5*mm,end=.08); H.brush(H.line('low',[(256,410),(268,404),(283,399),(293,401.5),(304,398),(322,402),(338,409)]),1.7*mm,.8*mm,end=.15);
    H.brush(H.line('low',[(246,430),(258,428),(276,427),(295,427),(316,426),(334,425),(347,426)]),2.7*mm,[1.5*mm,1.9*mm,1.9*mm,1.9*mm,1.5*mm],end=.04)
    H.brush(H.line('low',[(238,429),(246,423.5),(257,420),(271,417.5),(284,415.5),(293,416.5),(303,415),(316,414.5),(333,416),(345,419),(355,425)]),.95*mm,-1.7*mm,end=.03)
    H.brush(H.line('low',[(246,419),(239,427),(234,440)]),1.6*mm,-1.5*mm,end=.4); H.brush(H.line('low',[(346,415),(354,423),(360,438)]),1.6*mm,-1.5*mm,end=.4)
def planes(H):
    """사진 네 장의 명암에서 꺾이는 면을 재어(각도별 빛을 풀고 남은 차이) 얻은 겉면의 높낮이. statue_head.npz의 at, by, wide"""
    if 'at' in _d: put(H,_d['at']*1e-5,_d['by']*1e-7,_d['wide']*1e-5)
def put(H,C,a,s):
    s=np.broadcast_to(s,len(C)); I=np.argwhere(np.abs(H.f)<.011); p=I*H.step+H.lo; add=np.zeros(len(p))
    for w in np.unique(s):
        m=s==w; T=cKDTree(C[m]); b=np.append(a[m],0)
        for lo in range(0,len(p),200000): d,j=T.query(p[lo:lo+200000],k=40,distance_upper_bound=3.4*w); ok=np.isfinite(d); add[lo:lo+200000]+=np.where(ok,np.exp(-.5*(np.where(ok,d,0)/w)**2)*b[j],0).sum(1)
    H.f[tuple(I.T)]-=add.astype(np.float32)
def sculpt(H): E=forms(H); H.solid(); planes(H); H.solid(); details(H,E); return E
CX=-.008; RAD=.08; PX=.0005
def uw(p): p=np.atleast_2d(p); return np.c_[np.arctan2(p[:,2],p[:,0]-CX)*RAD,p[:,1]]     # 머리를 원통으로 펼친 자리. 앞이 0, 그 사람 오른쪽이 +
HL=[(332,562),(338,556),(343,520),(347,490),(351,520),(356,556),(372,566),(384,574),(392,566),(410,564),(432,569),(452,570),(460,545),(466,498),(471,540),(478,568),(488,576),(505,573),(517,585),(527,590),(535,576),(552,582),(572,592),(588,604),(592,622),(606,612),(620,602),(640,626),(660,652),(685,668),(710,686),(735,703),(760,728),(780,752),(797,782),(806,815),(808,850),(812,890),(816,920),(803,950),(836,940),(870,915),(900,890),(930,868),(955,845),(972,820)]
HR=[(449,262),(440,266),(425,272),(405,279),(385,284),(365,287),(350,292),(338,303),(328,314),(318,327),(309,343),(302,362),(298,382),(296,398),(286,390),(276,372),(262,356)]
def region(H):
    L=uw(H.on('left',HL)); R=uw(H.on('right',HR)); 
    EL,ER=[H.on('left',[(1000,800),(1060,790),(1100,840),(1090,930),(1050,1000)]),H.on('right',[(224,342),(205,336),(190,352),(190,385),(203,420)])]
    def back(sg):    # 귀 뒤를 돌아 목덜미로
        return np.array([(sg*.110,.020),(sg*.135,.012),(sg*.142,-.010),(sg*.146,-.035),(sg*.150,-.060),(sg*.158,-.085),(sg*.166,-.20)])
    poly=np.vstack([R[::-1],L]); poly=np.vstack([back(1)[::-1],poly,back(-1)]); poly=np.vstack([poly,[(-.27,-.20),(-.27,.17),(.27,.17),(.27,-.20)]])
    W=int(.54/PX); hh=int(.37/PX); q=np.c_[(poly[:,1]+.20)/PX,(poly[:,0]+.27)/PX]; im=polygon2mask((hh,W),q)
    d=(edt(im)-edt(~im))*PX; return poly,gaussian_filter(d.astype(np.float32),1.2)
def samp(m,u): return map_coordinates(m,((u[:,1]+.20)/PX,(u[:,0]+.27)/PX),order=1,mode='nearest')
def hair(H,seed=3):
    X=np.stack(np.meshgrid(*H.ax,indexing='ij'),-1); y=X[...,1]; k=np.clip((y-.035)/.02,0,1)*np.clip((.075-X[...,0]+(y-.07).clip(0)*1.2)/.02,0,1); H.f=(H.f*(1-k)+gaussian_filter(np.clip(H.f,-.02,.02),5.)*k).astype(np.float32); H.f=np.where((k>0)&(np.abs(H.f)>.018),np.sign(H.f)*.02,H.f)
    mm=.001; poly,D=region(H); g=np.argwhere(np.abs(H.f)<.013); p=g*H.step+H.lo; r=samp(D,uw(p)); a=np.abs(uw(p)[:,0]); y=p[:,1]
    up=np.clip((y-.045)/.045,0,1); front=np.clip((.115-a)/.05,0,1)*np.clip((y-.005)/.03,0,1)
    side=np.clip((a-.055)/.03,0,1)*np.clip((.035-y)/.03,0,1); T=(1.0+4.4*front*(1-.75*up)*(1-.6*side)+1.2*side)*mm; sd=np.clip((a-.075)/.02,0,1); e=T*(1-np.clip(1-r/.0045,0,1)**2.2)**.6-.0002; k=np.clip(r/.014,0,1); t=np.where(r>0,e*(1-sd)+T*k*k*(3-2*k)*sd,0)
    H.f[tuple(g.T)]-=t.astype(np.float32)
    # 큰 결: 사진에서 따라 그린 골
    G=[('front',[(452,166),(425,164),(385,170),(345,186)],2.4,-1.1),('front',[(440,176),(400,190),(350,206),(318,224)],2.6,-1.2),('front',[(436,186),(395,204),(362,222),(349,238)],2.2,-1.5),('front',[(441,196),(420,214),(411,236)],1.8,-1.3),('front',[(420,150),(390,152),(350,162),(310,184)],2.4,-.7),('front',[(446,190),(432,212),(428,240)],1.6,-.8),('front',[(400,178),(350,194),(300,222),(278,244)],1.9,-.7),('front',[(345,212),(318,228),(296,254)],1.8,-.9),('front',[(320,180),(280,205),(256,240)],2.0,-.6),
       ('front',[(425,190),(395,212),(380,238),(378,258)],1.,-.9),('front',[(432,196),(405,222),(396,258)],.9,-.8),('front',[(330,190),(318,205)],1.2,-.9),('front',[(281,222),(268,246)],1.3,-1.),
       ('left',[(492,273),(455,276),(405,292)],2.,-.8),('left',[(492,342),(440,362),(380,392),(335,400)],2.2,-1.1),('left',[(500,392),(470,410),(447,435)],1.7,-.9),('left',[(372,405),(352,445),(345,500),(338,550)],1.7,-1.6),('left',[(495,430),(472,470),(464,520),(460,562)],1.8,-1.8),
       ('left',[(720,548),(742,600),(780,668)],1.7,-1.5),('left',[(757,525),(790,590),(840,640),(890,652)],1.8,-1.5),('left',[(812,488),(850,545),(890,575),(935,592)],1.6,-1.3),('left',[(700,520),(705,560),(725,610)],1.2,-.9),('left',[(870,480),(910,540),(965,575)],1.3,-.9),('left',[(560,480),(570,530),(590,590)],1.2,-1.),('left',[(520,490),(528,540),(533,580)],1.1,-1.),('left',[(620,560),(650,600),(700,650)],1.2,-1.),
       ('right',[(385,233),(370,248),(352,275)],1.4,-1.2),('right',[(270,235),(245,262),(230,290)],1.4,-1.),('right',[(335,240),(305,275),(285,305)],1.3,-1.),('right',[(300,250),(270,285),(250,320)],1.2,-.9),('right',[(480,205),(462,222),(452,250)],1.4,-1.3),('right',[(430,200),(415,215)],1.2,-1.),('right',[(405,245),(390,268)],1.1,-.9),('right',[(365,262),(335,295),(318,318)],1.2,-1.),
       ('back',[(264,218),(280,172),(300,132),(345,108)],2.,-1.7),('back',[(266,218),(310,190),(355,165),(405,170),(440,195)],2.,-1.5),('back',[(268,224),(318,244),(329,290),(326,350)],1.6,-1.7),('back',[(266,226),(292,248),(306,300)],1.3,-1.3),('back',[(262,226),(240,262),(222,330)],1.6,-1.2),('back',[(258,222),(205,240),(172,262)],1.7,-1.2),('back',[(259,217),(233,180),(205,150)],2.,-1.5),('back',[(270,214),(330,150),(400,130),(470,160)],1.5,-.9),('back',[(272,220),(360,215),(430,235),(470,280)],1.4,-.8)]
    G+=[('front',[(349,222),(347,238),(348,252)],1.7,-4.2),('front',[(410,226),(412,244),(414,264)],1.7,-4.6),('left',[(462,500),(464,530),(462,562)],1.6,-2.5),('left',[(528,560),(532,574),(534,590)],1.2,-2.5),('left',[(588,585),(592,605),(593,622)],1.3,-2.5),('right',[(384,238),(368,256),(352,276)],1.3,-1.4),
        ('low',[(292,135),(297,155),(300,176)],.9,-1.2),('low',[(350,150),(358,172),(362,190)],1.,-1.4),('low',[(372,152),(380,175),(385,196)],1.,-1.4),('low',[(245,150),(225,170),(205,192)],1.1,-1.2),('low',[(220,150),(200,172),(182,200)],1.1,-1.2),
        ]
    for v,c,w,h in G: H.brush(H.line(v,c),w*mm,[h*.6*mm,h*mm,h*mm],end=.2)
    # 잔결: 가마에서 퍼져 나가는 가는 골. 옆과 뒤 아래는 짧고 거칠다
    wh=H.on('back',[(262,220)])[0]; R=np.random.default_rng(seed); v,t,n=H.mesh(); r=samp(D,uw(v)); 
    ear=(np.abs(v[:,2])>.077)&(np.abs(uw(v)[:,0])>.10)&(np.abs(uw(v)[:,0])<.148)&(v[:,1]<.02); ok=(r>.0015)&~ear&(v[:,1]>-.135); I=np.flatnonzero(ok); K=cKDTree(v)
    wf=H.on('front',[(441,166)])[0]; u=uw(v)
    def flow(p,nn):
        ab=wf-wh; o=wh+ab*np.clip((p-wh)@ab/(ab@ab)-.22,0,1); d=p-o; L=np.linalg.norm(d); d=d/(L+1e-6); side=np.clip((np.abs(p[2])-.055)/.03,0,1)*np.clip((.07-p[0])/.03,0,1); d=d+side*np.array([-.65,-.75,0]); d-=nn*(d@nn); return d/(np.linalg.norm(d)+1e-9)
    def trace(p,L,tw):
        c=[p]; q=p
        for _ in range(max(4,int(L/.003))):
            j=K.query(q)[1]; nn=n[j]; d=flow(q,nn); d=d*np.cos(tw)+np.cross(nn,d)*np.sin(tw); q=v[K.query(q+d*.003)[1]]*.5+(q+d*.003)*.5; c.append(q)
        c=np.array(c); c[1:-1]=(c[:-2]+c[1:-1]*2+c[2:])/4; return c
    # 옆과 뒤 아래: 짧은 머리 뭉치. 도톰한 결 옆에 깊은 골
    lowz=np.clip((.050+.012*np.sin(u[:,0]*90)-v[:,1])/.02,0,1)*np.clip((.075-v[:,0])/.03,0,1)*ok; J=np.flatnonzero(lowz>.3)
    for i in J[np.argsort(-v[J,1]+R.normal(0,.02,len(J)))][::max(1,len(J)//1100)][::-1]:
        nape=np.clip((-.03-v[i,1])/.04,0,1); a=lowz[i]*(1-.55*nape); c=trace(v[i],R.uniform(.007,.017),R.normal(0,.28)); 
        if samp(D,uw(c)).min()<-.0015: continue
        w=R.uniform(1.0,1.9); s_=np.cross(n[i],c[-1]-c[0]); s_/=np.linalg.norm(s_)+1e-9; H.brush(c,w*mm,[.2*a*mm,.9*a*mm,1.*a*mm],end=.15); H.brush(c+s_*w*1.25*mm,.75*mm,-1.25*a*mm,end=.3)
    # 윗머리: 길고 가는 결
    J=np.flatnonzero(ok&(lowz<.4))
    for i in R.choice(J,760):
        if v[i,0]>.03 and R.random()<.45: continue
        c=trace(v[i],R.uniform(.025,.055),R.normal(0,.05))
        if samp(D,uw(c)).min()<-.001: continue
        H.brush(c,R.uniform(1.0,2.3)*mm,R.choice([-1,-1,1])*R.uniform(.25,.65)*mm,end=.45)
    # 앞머리 끝: 갈래마다 끊는다
    J=np.flatnonzero((r>.001)&(r<.007)&(v[:,0]>.03))
    for i in R.choice(J,70):
        c=trace(v[i],.010,R.normal(0,.2)); H.brush(c,R.uniform(.8,1.2)*mm,-R.uniform(.8,1.8)*mm,end=.2)
    return D
def tint(H,E,v):
    """깊은 곳과 잔골을 어둡게"""
    ao=1; f=np.clip(H.f,-.012,.012); cav=H.at(v,gaussian_filter(f,1.8))-H.at(v); cv=H.at(v,gaussian_filter(f,4.))-H.at(v); k=np.clip(1-np.maximum(0,-cav-.00003)*1300-np.maximum(0,-cv-.0002)*200,.33,1)*(1+np.clip(cav*500,0,.15)); ao=ao*k
    for e in E.values(): ao=ao*(1-.5*np.exp(-(cKDTree((e['c3'][0]+e['c3'][1])/2-[.003,0,0]).query(v)[0]/.0034)**4))
    return ao
def plain(H):
    """이목구비를 지운 얼굴: 머리 모양만 남긴다"""
    X=np.stack(np.meshgrid(*H.ax,indexing='ij'),-1); H.egg((.045,-.068,0),(.044,.055,.036),.002)
    for s in (-1,1): H.egg((.052,-.002,s*.036),(.024,.022,.026),.01)
    a=np.clip(H.f,-.03,.03)
    for s in (9,9): a=gaussian_filter(a,s)
    a=a-.0022; k=np.clip((X[...,0]-.005)/.03,0,1)*np.clip((.085-X[...,1])/.03,0,1)*np.clip((X[...,1]+.150)/.03,0,1); H.f=(H.f*(1-k)+a*k).astype(np.float32); return {}
def build(bare=os.environ.get('HEAD')=='plain'):
    """점, 면, 방향, 어둡기"""
    H=Face(); E=plain(H) if bare else sculpt(H); hair(H); v,t,n=H.mesh(); return H,E,v,t,n
