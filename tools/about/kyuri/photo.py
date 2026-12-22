# The smiling photo (IMG_3379): cropped, black and white, on a plain ground. Her face is untouched.
from PIL import Image,ImageFilter
import numpy as np
f=Image.open("f3.png").convert("RGB"); m=Image.open("fm3b.png").convert("L")
k=f.width/800; box=[round(v*k) for v in (120,45,680,745)]
f=f.crop(box); m=m.crop(box); W,H=f.size
a=np.asarray(f,float)/255; g=a[...,0]*.36+a[...,1]*.52+a[...,2]*.12
M=np.asarray(m.filter(ImageFilter.GaussianBlur(1.2)),float)/255; M=np.clip((M-.35)/.5,0,1)
g=np.clip(g,0,1)**.86; g=g+.10*(g-.5)*(1-abs(2*g-1))          # a little lighter, a little contrast
from PIL import ImageDraw   # the hair's ends, which the cut-out had frayed (in the drawing's cells)
c=W/160; hair=Image.new("L",(W,H)); hd=ImageDraw.Draw(hair)
for p in([(114,108),(119,113),(123,121),(128,129),(133,138),(139,146),(145,151),(128,151),(114,130),(110,120)],[(36,92),(33.6,100),(33.4,112),(35,120),(36,128),(34,136),(30,143),(27.5,151),(34,149),(42,136),(48,126),(44,108)]): hd.polygon([(x*c,y*c) for x,y in p],fill=255)
h=np.asarray(hair.filter(ImageFilter.GaussianBlur(2.2)),float)/255
g=np.where(h>0,g*(1-h)+np.minimum(g,.10+.25*g)*h,g); M=np.maximum(M,h)
yy,xx=np.mgrid[0:H,0:W]; r=np.hypot((xx-W*.5)/W,(yy-H*.42)/H)
bg=.80-.16*np.clip(r/.75,0,1)**1.6
o=np.clip(g,0,1)*M+bg*(1-M)
im=Image.fromarray((o*255).round().astype("uint8")).resize((1600,2000),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,45,2))
im.save("kyuri-photo.jpg",quality=93,subsampling=0); print(W,H)
