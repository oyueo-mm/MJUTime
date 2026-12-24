import sys
from PIL import Image
cols=int(sys.argv[1]);w=int(sys.argv[2]);ims=[Image.open(f'.preview/shots/{n}.png').convert('RGB') for n in sys.argv[3:]]
h=round(ims[0].height*w/ims[0].width);rows=-(-len(ims)//cols);o=Image.new('RGB',(cols*w,rows*h))
for i,m in enumerate(ims):o.paste(m.resize((w,h)),(i%cols*w,i//cols*h))
o.save('.preview/shots/join.jpg',quality=88)
