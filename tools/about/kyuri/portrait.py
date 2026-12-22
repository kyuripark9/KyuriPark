# Kyuri as a small character, in the logo's dots: 160 by 200 cells, drawn by hand over her smiling photo
# (one cell is 10 of its pixels), so the photo lies exactly under the dots. Few tones: ink, one grey, one light.
import json,math
import numpy as np
from PIL import Image,ImageDraw
NX,NY,Q=160,200,8
INK=dict(K="#161616",D="#4a4946",S="#77756f",M="#a3a29d",L="#d9d8d3")
def smooth(p,closed=True,n=10):
    P=p if closed else [p[0]]+list(p)+[p[-1]]; N=len(P); out=[]
    for i in (range(N) if closed else range(N-3)):
        a,b,c,d=[np.array(P[(i+j)%N],float) for j in ((-1,0,1,2) if closed else (0,1,2,3))]
        for t in np.linspace(0,1,n,endpoint=False): out.append(tuple(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return out+([] if closed else [tuple(p[-1])])
class Art:
    def __init__(s): s.A=np.full((NY,NX)," ")
    def mask(s,f):
        i=Image.new("L",(NX*Q,NY*Q)); f(ImageDraw.Draw(i)); a=np.asarray(i,float).reshape(NY,Q,NX,Q).mean((1,3)); return a>127
    def poly(s,p,ch,round_=True):
        m=s.mask(lambda d:d.polygon([(x*Q,y*Q) for x,y in (smooth(p) if round_ else p)],fill=255)); s.put(m,ch); return m
    def oval(s,x,y,w,h,ch,rule=None):
        m=s.mask(lambda d:d.ellipse([(x-w/2)*Q,(y-h/2)*Q,(x+w/2)*Q,(y+h/2)*Q],fill=255)); s.put(m if rule is None else m&rule,ch); return m
    def line(s,p,w,ch,only=None):
        q=smooth(p,False)
        def f(d):
            for x,y in (q if len(q)>1 else []): d.ellipse([(x-w/2)*Q,(y-w/2)*Q,(x+w/2)*Q,(y+w/2)*Q],fill=255)
            d.line([(x*Q,y*Q) for x,y in q],fill=255,width=round(w*Q))
        m=s.mask(f); s.put(m if only is None else m&only,ch); return m
    def put(s,m,ch): s.A[m]=ch
yy,xx=np.mgrid[0:NY,0:NX]; CHK=(xx+yy)%2==0; THIN=(xx%2==0)&(yy%2==0)
EYE=["......#####......",
     "...###########...",
     "..#############..",
     ".####.#########..",
     ".##...####   ###.",
     "##....####   #.##",
     "......####   #...",
     "......#########..",
     "......#########..",
     "......## ######..",
     ".......#######...",
     "........#####...."]
def make(shut=False):
    a=Art()
    # hair behind
    a.poly([(39,78),(34,96),(33,112),(35,126),(32,140),(26,153),(40,156),(58,140),(62,110)],"K")
    a.poly([(112,96),(119,108),(124,122),(131,138),(137,151),(126,156),(108,142),(100,118)],"K")
    # neck, and the shade her chin throws
    neck=a.poly([(60,120),(60,146),(82,168),(100,146),(102,120)]," ",False)
    sh=a.mask(lambda d:d.polygon([(x*Q,y*Q) for x,y in smooth([(56,118),(60,138),(80,153),(100,139),(106,118)])],fill=255))
    a.put(neck&sh,"M"); a.put(neck&~sh&CHK,"L")
    # the coat: paper, with little curls of wool; its collar on top
    curls=[(x+(r%2)*4.5+1.4*math.sin(r*2.1+x),y+1.2*math.sin(x*1.3)) for r,y in enumerate(range(130,204,6)) for x in range(-4,166,9)]
    wool=a.mask(lambda d:[d.arc([(x-2)*Q,(y-1.6)*Q,(x+2)*Q,(y+2)*Q],190,20,fill=255,width=Q+2) for x,y in curls])
    body=a.poly([(3,212),(4,188),(9,170),(20,158),(36,150),(60,150),(82,170),(100,150),(124,150),(140,158),(151,170),(156,188),(157,212)],"L")
    a.put(body&wool,"M")
    edge=body&~(np.roll(body,1,0)&np.roll(body,2,0)); edge[:140]=False; a.put(edge,"D")
    a.poly([(66,146),(74,158),(83,167),(79,177),(70,168),(60,152)]," ",False)
    a.line([(66,150),(74,159),(83,167)],1.2,"M")
    for c in ([(56,128),(46,133),(36,148),(30,164),(30,180),(37,194),(46,196),(58,184),(77,176),(70,162),(60,148)],
              [(106,128),(99,140),(92,152),(82,168),(80,175),(92,182),(106,190),(116,190),(122,176),(126,156),(118,140)]):
        m=a.poly(c,"L"); a.put(m&wool,"M"); a.line(smooth(c)+[smooth(c)[0]],1.7,"D")
    a.line([(78,178),(75,188),(76,202)],1.7,"D")
    a.oval(90,193,6,6,"D"); a.oval(90,193,2,2," ")
    # ears
    for s,x in((-1,38.5),(1,120)):
        a.oval(x+s*.6,89,10,19,"D"); a.oval(x+s*.6,89,7,16," "); a.line([(x+s*2,84),(x-s*.5,88),(x+s*1,93)],1.1,"M")
    # her head of hair, and her face in it
    a.poly([(80,14),(98,18),(111,31),(118,48),(121,66),(120,82),(112,88),(46,88),(38,82),(37,64),(40,46),(47,30),(61,19)],"K")
    F=[(80,36),(91,37.5),(101,43.5),(108.5,54),(113,67),(115,80),(115,94),(111.5,109),(104,122),(93,132),(80,136),(67,132),(56,122),(48.5,109),(45,94),(45,80),(47,67),(51.5,54),(59,43.5),(69,37.5)]
    rim=a.poly([(80+(x-80)*1.022,86+(y-86)*1.012) for x,y in F],"D"); a.A[(rim)&(yy<84)]="K"
    face=a.poly(F," ")
    # the parting and a few combed strands
    a.line([(80,18),(80,36)],1.1,"M")
    for s in(-1,1):
        for x0,y0,x1,y1,x2,y2 in((5,25,17,32,27,45),(8,19.5,24,28,33.5,47),(27,40,34,54,37,68)):
            a.line([(80+s*x0,y0),(80+s*x1,y1),(80+s*x2,y2)],1.05,"S",a.A=="K")
    for p in([(38,106),(38,122),(35,140)],[(43,112),(44,126),(39,144)],[(116,116),(123,132),(130,147)],[(112,122),(117,136),(126,148)]): a.line(p,1.05,"S",a.A=="K")
    # a small bow at each ear
    for x in(42,118):
        a.oval(x,104,14,10,"K")
        for y,row in enumerate(["##     ##","###   ###","#### ####","#########","#### ####","###   ###","##     ##"][1:6]):
            for i,ch in enumerate(row):
                if ch=="#": a.A[102+y,x-4+i]=" "
        a.A[104,x]="K"
    # brows
    a.line([(54.5,70.5),(61,68.4),(69.5,69.6)],2.2,"S"); a.line([(90.5,69.6),(99,68.4),(105.5,70.5)],2.2,"S")
    # cheeks
    for x in(55.5,104.5): a.oval(x,99,13,7,"M",CHK)
    # eyes, looking at the words beside her
    for s,x in((-1,63),(1,97)):
        if shut:
            a.line([(x-7,86),(x-4,82.4),(x,81),(x+4,82.4),(x+7,86)],2.4,"K"); continue
        # set cell by cell: a lid, a round iris turned to the right, one light in it
        for y,row in enumerate(EYE):
            for i,ch in enumerate(row): a.A[77+y,x-8+i]="K" if ch=="#" else " "
        for i,y in((8,82),(9,81),(9,82),(10,80),(10,81),(11,79)): a.A[y,x+s*i]="K"
    # nose
    a.line([(78,101.4),(80.5,102.6),(83,101.4)],1.6,"S")
    # her smile
    up=[(67.5,109.6),(73.5,111.7),(80.5,112.3),(87.5,111.7),(93.5,109.6)]
    low=[(67.5,109.6),(70.2,113.8),(74.6,117),(80.5,118.2),(86.4,117),(90.8,113.8),(93.5,109.6)]
    a.poly(smooth(up,False)+smooth(low,False)[::-1]," ",False)
    a.line(low,1.7,"K"); a.line(up,1.7,"K"); a.line([(75.5,120.2),(80.5,121),(85.5,120.2)],1.5,"M")
    a.line([(66,108.6),(67.5,110)],1.7,"K"); a.line([(95,108.6),(93.5,110)],1.7,"K")
    return a.A
def draw(A,c=20,out=20/3):
    i=Image.new("RGB",(NX*c,NY*c),"white"); d=ImageDraw.Draw(i)
    for y,x in zip(*np.nonzero(A!=" ")): d.ellipse([(x+.06)*c,(y+.06)*c,(x+.94)*c,(y+.94)*c],fill=INK[A[y,x]])
    return i.resize((round(NX*out),round(NY*out)),Image.LANCZOS)
if __name__=="__main__":
    A,B=make(),make(True)
    json.dump(dict(cols=NX,rows=NY,inks=INK,cells=["".join(r) for r in A],shut=[[int(x),int(y),str(B[y,x])] for y,x in zip(*np.nonzero(A!=B))]),open("kyuri-portrait.json","w"),separators=(",",":"))
    draw(A).save("kyuri-dots.png",optimize=True)
    t=Image.new("RGB",(2160,900),"white")
    for i,p in enumerate((draw(A,out=4.5),draw(B,out=4.5),Image.open("kyuri-photo.jpg").convert("RGB").resize((720,900)))): t.paste(p,(i*720,0))
    t.save("cute.png")
