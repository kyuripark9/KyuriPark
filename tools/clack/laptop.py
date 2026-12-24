# laptop.py FRAMES OUT: staged frames cropped to the panel (1400 x 812) and looped, 15 frames dissolved, 2800 x 1624
import glob,subprocess,sys,imageio_ffmpeg
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
f=sorted(glob.glob(sys.argv[1]+'/*/*.jpg'),key=lambda p:p[-8:]);N=len(f);K=15;assert N==690,N
W,H=2800,1624;w=2815;h=round(w*H/W);x=(3096-w)//2;y=round((1845+3361)/2-h/2)
# the machine darker than the stage lights it, its screen as it was (the user's ask, 2026-12-24): dim parts at .42, the lit edges at .65
LUT=[round(v*(.42+.23*v/255)) for v in range(256)]*3;SCREEN=(435,1891,2661,3180)
def dim(m):
    d=m.point(LUT);d.paste(m.crop(SCREEN),SCREEN[:2]);return d
def get(i): return dim(Image.open(f[i]).convert('RGB')).crop((x,y,x+w,y+h)).resize((W,H),Image.LANCZOS)
def one(i):
    m=get(i)
    if i>=N-K:
        a=(i-(N-K)+1)/(K+1);m=Image.blend(m,get(i-(N-K)),a*a*(3-2*a))
    return m
p=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart','-an',sys.argv[2]+'.mp4'],stdin=subprocess.PIPE)
with ThreadPoolExecutor(6) as ex:
    for s in range(K,N,24):
        for m in ex.map(one,range(s,min(s+24,N))): p.stdin.write(m.tobytes())
p.stdin.close();assert p.wait()==0
one(K+60).save(sys.argv[2]+'.jpg',quality=88);print(N,'ok')
