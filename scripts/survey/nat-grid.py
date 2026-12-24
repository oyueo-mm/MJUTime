# python .preview/grid.py 이름 h|n x0 z0 x1 z1 px/m : 항공사진 조각을 우리 좌표 격자와 함께 크게 본다(확인용)
import sys
from PIL import Image,ImageDraw,ImageFont
T={'h':{'a1':(-380,230),'a2':(-220,230),'a3':(-380,390),'a4':(-220,390)},'n':{'ntb9':(70,-350),'b1':(-60,-240),'b2':(100,-240),'b3':(240,-150),'b4':(-60,-80),'b5':(100,-80),'b6':(230,0),'b7':(-130,70),'b8':(60,90)}}
n,c=sys.argv[1:3];x0,z0,x1,z1,s=map(float,sys.argv[3:8]);k=s/4;out=Image.new('RGB',(int((x1-x0)*s),int((z1-z0)*s)))
for a,(cx,cz) in T[c].items():
    i=Image.open(f'.preview/shots/{a}.png' if a[:2]=='nt' else f'.preview/aer/{a}.png').convert('RGB').crop((405,55,1445,885));i=i.crop((0,0,1040,770));i=i.resize((int(i.width*k),int(i.height*k)),Image.BICUBIC)
    out.paste(i,(round((cx-136.5-x0)*s),round((cz-5-98.75-z0)*s)))
d=ImageDraw.Draw(out);F=ImageFont.truetype('arialbd.ttf',14)
for v in range(int(x0//10*10),int(x1)+1,10):
    X=(v-x0)*s;d.line((X,0,X,out.height),fill='#ffffff' if v%50==0 else '#ffd54a',width=1);d.text((X+2,2),str(v),fill='#fff',font=F,stroke_width=2,stroke_fill='#000')
for v in range(int(z0//10*10),int(z1)+1,10):
    Y=(v-z0)*s;d.line((0,Y,out.width,Y),fill='#ffffff' if v%50==0 else '#ffd54a',width=1);d.text((2,Y+1),str(v),fill='#fff',font=F,stroke_width=2,stroke_fill='#000')
out.save(f'.preview/shots/{n}.png')
