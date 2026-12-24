import sys;sys.path.insert(0,'.preview')
import numpy as np
from tri import Pose
class M:
    """G: [(축값,높이)...] 땅 높이. key(x,z)로 축값을 고른다. ref: 0으로 볼 높이"""
    def __init__(s,name,G,ref=0,key=lambda x,z:z): s.P=Pose(name);s.G=sorted(G);s.ref=ref;s.key=key
    def g(s,x,z): return float(np.interp(s.key(x,z),[a for a,_ in s.G],[b for _,b in s.G]))
    def gr(s,c,u,w,up=0):
        o,d=s.P.ray(c,u,w);lo=None
        for t in np.arange(1.5,90,.1):
            p=o+d*t
            if p[1]<=s.g(p[0],p[2])+up: return round(float(p[0]),1),round(float(p[2]),1),round(float(p[1])-s.ref,2)
        return None
    def show(s,t,c,*uv,up=0): print(t,c,' '.join(str(s.gr(c,u,w,up)) for u,w in uv))
    def two(s,t,c1,uv1,c2,uv2):
        o1,d1=s.P.ray(c1,*uv1);o2,d2=s.P.ray(c2,*uv2)
        A=np.array([[d1[0],-d2[0]],[d1[2],-d2[2]]]);a,b=np.linalg.solve(A,[o2[0]-o1[0],o2[2]-o1[2]])
        p=o1+a*d1;q=o2+b*d2;print(t,'x %.1f z %.1f y %.2f / %.2f'%(p[0],p[2],p[1]-s.ref,q[1]-s.ref));return p
    def up(s,t,c,x,z,*uv): print(t,c,[round(float(s.P.up(c,u,w,x,z))-s.ref,2) for u,w in uv],'땅 %.2f'%(s.g(x,z)-s.ref))
    def cut(s,t,c,a,b,*uv):
        r=[]
        for u,w in uv: x,z,y=s.P.cut(c,u,w,a,b);r.append((round(float(x),1),round(float(z),1),round(float(y)-s.ref,2)))
        print(t,c,*r)
