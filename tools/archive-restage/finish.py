# The lens and the film: light spilling a little round what is bright, and a fine grain. python finish.py in.png out.jpg bloom grain
import sys,numpy as np
from PIL import Image,ImageFilter
i,o,b,g=sys.argv[1:5];im=Image.open(i).convert('RGB');a=np.asarray(im).astype('float32')/255;W=im.width
br=Image.fromarray((np.clip((a-.45)/.55,0,1)*a*255).astype('uint8'));s=0
for r,k in((.006,.35),(.02,.35),(.06,.45)):s=s+k*np.asarray(br.filter(ImageFilter.GaussianBlur(W*r))).astype('float32')/255
a=1-(1-a)*(1-np.clip(s*float(b),0,1))
n=np.random.default_rng(7).normal(0,1,a.shape[:2]).astype('float32');n=np.asarray(Image.fromarray(n).filter(ImageFilter.GaussianBlur(.7))) if False else n
L=a.mean(2);a=a+(n*float(g)*(.35+1.3*L*(1-L)*2))[...,None]
Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8')).save(o,quality=92,subsampling=0)
