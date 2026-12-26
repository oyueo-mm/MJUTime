# 찍은 장면을 줄이고 움직이는 webp로 묶는다. bg/는 art.mjs가 쓰고 out/은 docs/readme/로
from PIL import Image;import glob,subprocess,os,sys
def w(src,dst,size,q,box=None):
    i=Image.open(src).convert('RGB')
    if box:i=i.crop(box)
    i.resize(size,Image.LANCZOS).save(dst,quality=q,method=6)
for k in('day','dusk','night'):
    w(f'st/hero-{k}.jpg',f'bg/hero-{k}.webp',(1920,930),60 if k=='dusk' else 80); w(f'st/herom-{k}.jpg',f'bg/herom-{k}.webp',(960,1120),55 if k=='dusk' else 76)
for k in('spring','summer','autumn','winter'): w(f'st/sea-{k}.jpg',f'bg/sea-{k}.webp',(1760,825),78)
for k in range(1,5): w(f'st/stage-{k}.jpg',f'bg/stage-{k}.webp',(1600,800),74)
for k in('card','route'): w(f'st/ui-{k}.png',f'bg/ui-{k}.webp',(1600,950),80)
w('st/ui-w-n-garden.png','bg/ui-walk.webp',(585,1266),80); w('st/ui-room.png','bg/ui-room.webp',(585,1266),80)
w('st/ui-room.png','bg/roomcard.webp',(780,528),84,(0,828,780,1356))
def anim(pat,out,size,q,fade,a=0,z=None,box=None,first=0):
    fs=sorted(glob.glob(pat))[a:z];ims=[Image.open(f).convert('RGB').resize(size,Image.LANCZOS,box) for f in fs]
    if fade: # 끝 fade장이 처음 fade장으로 녹아들며 이어진다
        n=len(ims)-fade; ims=[Image.blend(ims[n+i],ims[i],(i+1)/(fade+1)) for i in range(fade)]+ims[fade:n]
    ims=ims[first:]+ims[:first]
    d='frm/'+os.path.basename(out)[:-5];os.makedirs(d,exist_ok=True)
    for f in glob.glob(d+'/*'):os.remove(f)
    for i,m in enumerate(ims):m.save(f'{d}/{i:03d}.jpg',quality=95)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','12','-i',d+'/%03d.jpg','-c:v','libwebp_anim','-q:v',str(q),'-compression_level','4','-loop','0','-pix_fmt','yuv420p',out],check=True)
    print(out,len(ims),os.path.getsize(out)//1024,'KB')
anim('fr/w-*.jpg','out/walk.webp',(960,480),60,9)
anim('cl/cat-*.jpg','out/cat.webp',(600,506),72,8,box=(0,70,640,610))
anim('cl/koi-*.jpg','out/koi.webp',(600,506),72,8,box=(0,70,640,610))
anim('cl/pig-*.jpg','out/pigeon.webp',(600,506),72,8,box=(0,70,640,610))
anim('cl/bus-*.jpg','out/shuttle.webp',(600,506),72,0,16,60,(0,70,640,610),18) # 빈 길에서 이어지고, 첫 장에는 버스가 보이게
