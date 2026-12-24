"""TypeLab's cover and its last picture: the display's still, and the app's film for its screen.

    python films.py FRAMES SHOT.png MASK.png QUAD.json OUT [first|whole]

FRAMES: a folder capture.mjs (tools/tile-stage) wrote, 0000.jpg on, with ptr.json where a cursor goes on them.
Writes OUT.jpg (the still, frame 0 on its screen) and OUT.mp4 (only the part of it that the screen takes up, so
the page lays it over the still), and prints that part and the screen's corners in it, in per cent, for
styles/typelab.css (.tlab-shot). first: the still alone. whole: the film is the whole picture (Home's tile).
"""
import glob,json,os,subprocess,sys,tempfile
from concurrent.futures import ThreadPoolExecutor
import imageio_ffmpeg
import numpy as np
from PIL import Image,ImageDraw
from glow import finish
FR,SHOT,MASK,QUAD,OUT=sys.argv[1:6]
still=finish(SHOT,MASK);W,H=still.size;q=np.array(json.load(open(QUAD)))*[W,H]
x0,y0=[int(v)//2*2-4 for v in q.min(0)];x1,y1=[(int(v)//2+1)*2+4 for v in q.max(0)]
if 'whole' in sys.argv[6:]:x0,y0,x1,y1=0,0,W,H
box=(x0,y0,x1,y1);w,h=x1-x0,y1-y0
mask=Image.open(MASK).convert('L').resize((W,H),Image.LANCZOS).crop(box)
files=sorted(glob.glob(FR+'/[0-9]*.jpg'));sw,sh=Image.open(files[0]).size
ptr=json.load(open(FR+'/ptr.json')) if os.path.exists(FR+'/ptr.json') else None
def solve(dst,src):
    A=[];b=[]
    for (x,y),(u,v) in zip(dst,src):A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]];b+=[u,v]
    return np.linalg.solve(np.array(A,float),np.array(b,float))
k=1 if 'whole' in sys.argv[6:] else 2;co=solve((q-[x0,y0])*k,[(0,0),(sw,0),(sw,sh),(0,sh)])
# the glass: a faint sheen from the upper left, a little darker away from the eye and at its rim
X,Y=np.meshgrid(np.linspace(0,1,sw),np.linspace(0,1,sh));lit=np.clip(1-(X*.93+Y*.37)/.45,0,1)*.13
e=np.minimum.reduce([X*sw,(1-X)*sw,Y*sh,(1-Y)*sh]);dim=1-.05*np.clip((X-.45)/.55,0,1)-.10*np.clip(1-e/60,0,1)**2
lit,dim=lit[...,None].astype(np.float32),dim[...,None].astype(np.float32)
s=sw/ptr['vw'] if ptr else 1;z=2.6*s;pad=int(3*z);cw,ch=int(13*z)+2*pad,int(20*z)+2*pad
cur=Image.new('RGBA',(cw*2,ch*2));d=ImageDraw.Draw(cur);p=[((a*z+pad)*2,(b*z+pad)*2) for a,b in[(0,0),(0,17),(4,13.2),(6.8,19.4),(9.6,18.2),(6.9,12.2),(12.2,12.2)]]
d.line(p+p[:2],fill='white',width=int(2.6*z),joint='curve');d.polygon(p,fill='#161616');cur=cur.resize((cw,ch),Image.LANCZOS)
base=still.crop(box)
def frame(n):
    im=Image.open(files[n]).convert('RGB')
    if ptr:a=ptr['at'][n];im.paste(cur,(round(a['x']*s-pad),round(a['y']*s-pad)),cur)
    f=np.asarray(im).astype(np.float32)/255*dim;f=Image.fromarray(((f+(1-f)*lit)*255).astype(np.uint8))
    f=f.transform((w*k,h*k),Image.PERSPECTIVE,tuple(co),Image.BICUBIC).resize((w,h),Image.LANCZOS)
    o=base.copy();o.paste(f,(0,0),mask);return o
still.paste(frame(0),box[:2]);still.save(OUT+'.jpg',quality=92,progressive=True,optimize=True)
print(json.dumps({'box':[round(v,3) for v in(100*x0/W,100*y0/H,100*w/W,100*h/H)],'quad':[[round(100*(a-x0)/w,2),round(100*(b-y0)/h,2)] for a,b in q],'size':[w,h]}))
if sys.argv[6:]==['first']:sys.exit()
with tempfile.TemporaryDirectory() as t:
    with ThreadPoolExecutor(8) as ex:list(ex.map(lambda n:frame(n).save(f'{t}/{n:04d}.png',compress_level=1),range(len(files))))
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-loglevel','error','-framerate','30','-i',t+'/%04d.png','-c:v','libx264','-crf','21','-preset','slow','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart',OUT+'.mp4'],check=True)
