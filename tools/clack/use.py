import glob,subprocess,sys,imageio_ffmpeg
from PIL import Image
# use.py NAME START: the take's end dissolved into its start, the loop begun START s in, with Clack open
n,start=sys.argv[1],round(float(sys.argv[2])*30);A='draft/assets/images/clack/';K=int(sys.argv[3]) if len(sys.argv)>3 else 15
f=sorted(glob.glob(f'use-{n}/*.jpg'));N=len(f);get=lambda i:Image.open(f[i]).convert('RGB');W,H=get(0).size
p=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','23','-pix_fmt','yuv420p','-movflags','+faststart','-an',A+f'use-{n}.mp4'],stdin=subprocess.PIPE)
for i in [*range(start,N),*range(K,start)]:
    im=get(i)
    if i>=N-K:
        a=(i-(N-K)+1)/(K+1);im=Image.blend(im,get(i-(N-K)),a*a*(3-2*a))
    p.stdin.write(im.tobytes())
p.stdin.close();assert p.wait()==0
get(start).save(A+f'use-{n}.jpg',quality=88);print(n,N,W,H)
