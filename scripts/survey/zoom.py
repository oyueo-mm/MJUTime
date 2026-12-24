# python .preview/zoom.py 이름:x0,y0,x1,y1:배율:출력 ... 눈금 달아 확대
import sys
from PIL import Image, ImageDraw
for a in sys.argv[1:]:
    n,b,k,o=a.split(':');b=tuple(map(int,b.split(',')));k=float(k);im=Image.open(f'.preview/shots/{n}-r.png').convert('RGB').crop(b);im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS);d=ImageDraw.Draw(im);g=50 if k<3 else 25
    for x in range((b[0]//g+1)*g,b[2],g): d.line([((x-b[0])*k,0),((x-b[0])*k,im.height)],fill=(255,0,0,),width=1); d.text(((x-b[0])*k+2,2),str(x),fill=(255,0,0))
    for y in range((b[1]//g+1)*g,b[3],g): d.line([(0,(y-b[1])*k),(im.width,(y-b[1])*k)],fill=(255,0,0),width=1); d.text((2,(y-b[1])*k+1),str(y),fill=(255,0,0))
    im.save(f'.preview/shots/{o}.png')
