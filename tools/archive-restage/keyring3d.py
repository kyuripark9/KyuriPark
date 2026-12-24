# Archive 034's own charms (charms.py), as real things on their wire, in a new light. python keyring3d.py v= wall=#hex gap= dir=npz-folder w= h= n= out=
exec(open(__file__.rsplit("/",1)[0]+"/common.py").read())
import numpy as np
from PIL import Image,ImageFilter
from mathutils.geometry import delaunay_2d_cdt
U=300.;DIR=A['dir'];OUT=A['out'].rsplit('/',1)[0]+'/'
def trace(m):
    m=np.pad(m,1);y,x=np.argwhere(m)[0];st=p=(int(y),int(x));N=[(0,1),(1,1),(1,0),(1,-1),(0,-1),(-1,-1),(-1,0),(-1,1)];d=6;o=[]
    while 1:
        o.append(p)
        for k in range(8):
            q=(d+k)%8;n=(p[0]+N[q][0],p[1]+N[q][1])
            if m[n]:p=n;d=(q+5)%8;break
        if p==st and len(o)>10:break
    c=np.array(o,float)[:,::-1]-.5
    for _ in range(12):c=(np.roll(c,1,0)+2*c+np.roll(c,-1,0))/4
    return c
def pic(name,a,data=False):
    a=np.clip(a,0,1);Image.fromarray((a*255+.5).astype('uint8')).save(OUT+name);i=bpy.data.images.load(OUT+name)
    if data:i.colorspace_settings.name='Non-Color'
    return i
def tex(n,im,W,H,hx,hy):
    c=n.nodes.new('ShaderNodeTexCoord');m=n.nodes.new('ShaderNodeMapping');m.inputs['Scale'].default_value=(U/W,U/H,1);m.inputs['Location'].default_value=(hx/W,1-hy/H,0);t=n.nodes.new('ShaderNodeTexImage');t.image=im;t.interpolation='Cubic';t.extension='EXTEND';n.links.new(c.outputs['Object'],m.inputs[0]);n.links.new(m.outputs[0],t.inputs[0]);return t.outputs[0]
def plate(name,g,m,dep,bev):
    al=g['alpha'];hx,hy=g['hole'];yy,xx=np.mgrid[0:al.shape[0],0:al.shape[1]];sol=(al>.5)|(np.hypot(xx-hx,yy-hy)<24)
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH'
    for ring in(trace(sol)[::3],np.array([(hx+17*math.cos(t),hy+17*math.sin(t)) for t in np.linspace(0,2*math.pi,49)[:-1]])):
        s=cu.splines.new('POLY');s.points.add(len(ring)-1);s.use_cyclic_u=True
        for p,(x,y) in zip(s.points,ring):p.co=((x-hx)/U,(hy-y)/U,0,1)
    cu.extrude=dep/2-bev;cu.bevel_depth=bev;cu.bevel_resolution=6;cu.offset=-bev;return link(name,cu,m)
def mixmat(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;return m,m.node_tree,m.node_tree.nodes['Principled BSDF']
def lerp(n,f,a,b,rgba=False):
    x=n.nodes.new('ShaderNodeMix');x.data_type='RGBA' if rgba else 'FLOAT';i=(0,6,7) if rgba else (0,2,3);n.links.new(f,x.inputs[0])
    for k,v in((i[1],a),(i[2],b)):
        if hasattr(v,'links'):n.links.new(v,x.inputs[k])
        else:x.inputs[k].default_value=v
    return x.outputs[2 if rgba else 0]
blur=lambda a,r:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)/255
Dg,Nm,Cl=[dict(np.load(f'{DIR}/{n}.npz')) for n in('dragon','name','cloud')]
nick=lin(A.get('nickel','#8d8f96'))
# the dragon: glossy enamel between raised metal lines
H,W=Dg['alpha'].shape;hx,hy=Dg['hole'];ink=Dg['ink'];lum=ink.max(2);line=np.clip((.42-lum)/.2,0,1);
# (what is filled in black, the eye and the mouth, stays black enamel; only the lines are metal)
im8=lambda a:Image.fromarray((np.clip(a,0,1)*255).astype('uint8'));solid=im8(line).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(13));deep=np.asarray(im8(Dg['alpha']).filter(ImageFilter.MinFilter(51)).filter(ImageFilter.MinFilter(21)))>127
black=np.where(deep,np.asarray(solid)/255.,0);metal=np.maximum(1-np.clip(Dg['keep'],0,1),line*(1-black))
m,n,b=mixmat('enamel');I=tex(n,pic('t-ink.png',np.where(ink<=.0031308,ink*12.92,1.055*np.clip(ink,1e-6,1)**(1/2.4)-.055)),W,H,hx,hy);M=tex(n,pic('t-met.png',metal,1),W,H,hx,hy);Hh=tex(n,pic('t-h.png',blur(metal,2.2),1),W,H,hx,hy)
n.links.new(lerp(n,M,I,nick,True),b.inputs['Base Color']);n.links.new(M,b.inputs['Metallic']);n.links.new(lerp(n,M,.16,.2),b.inputs['Roughness']);b.inputs['Coat Weight'].default_value=.5;b.inputs['Coat Roughness'].default_value=.03
bu=n.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.9;bu.inputs['Distance'].default_value=.03;n.links.new(Hh,bu.inputs['Height']);n.links.new(bu.outputs[0],b.inputs['Normal'])
dragon=plate('dragon',Dg,m,.085,.03)
# the name: worn steel, its letters in black
H,W=Nm['alpha'].shape;hx,hy=Nm['hole'];let=np.clip(Nm['fill'],0,1)*(1-np.clip(Nm['etch'],0,1))
m,n,b=mixmat('steel');L=tex(n,pic('t-let.png',let,1),W,H,hx,hy);no=n.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=9;no.inputs['Detail'].default_value=10;gc=n.nodes.new('ShaderNodeTexCoord');n.links.new(gc.outputs['Object'],no.inputs['Vector']);r=n.nodes.new('ShaderNodeMapRange');r.inputs[1].default_value=.35;r.inputs[2].default_value=.7;r.inputs[3].default_value=.24;r.inputs[4].default_value=.42;n.links.new(no.outputs[0],r.inputs[0])
n.links.new(lerp(n,L,lin('#c9cbce'),lin('#08080a'),True),b.inputs['Base Color']);n.links.new(lerp(n,L,1.,0.),b.inputs['Metallic']);n.links.new(lerp(n,L,r.outputs[0],.14),b.inputs['Roughness'])
bu=n.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.6;bu.inputs['Distance'].default_value=.012;n.links.new(L,bu.inputs['Height']);n.links.new(bu.outputs[0],b.inputs['Normal'])
name=plate('name',Nm,m,.06,.012)
# the cloud: blown up, mirror chrome
chrome=mat('chrome','#e6e7e9',.13,1)
hm=Cl['h'];al=Cl['alpha'];hx,hy=Cl['hole'];yy,xx=np.mgrid[0:al.shape[0],0:al.shape[1]];sol=al>.5
rg=trace(sol|(np.hypot(xx-hx,yy-hy)<24))[::4];q=5.;pts=[]
for j,y in enumerate(np.arange(0,al.shape[0],q*.866)):
    for x in np.arange(q/2*(j%2),al.shape[1],q):
        if sol[int(y),int(x)] and ((rg-[x,y])**2).sum(1).min()>9:pts.append((x,y))
allp=np.vstack([rg,pts]);k=len(rg);vv,_,F,*_=delaunay_2d_cdt([Vector(p) for p in allp],[(i,(i+1)%k) for i in range(k)],[list(range(k))],1,1e-4)
hs=blur(hm/hm.max(),2)*hm.max();z=np.array([0 if i<k else hs[min(int(v.y),al.shape[0]-1),min(int(v.x),al.shape[1]-1)] for i,v in enumerate(vv)])/U*float(A.get('puff',.62))
P2=[((v.x-hx)/U,(hy-v.y)/U) for v in vv];me=bpy.data.meshes.new('cloud');nv=len(vv);me.from_pydata([(*p,a) for p,a in zip(P2,z)]+[(*p,-a) for p,a in zip(P2,z)],[],[tuple(f) for f in F]+[tuple(i+nv for i in f[::-1]) for f in F]);
bm=__import__('bmesh').new();bm.from_mesh(me);import bmesh;bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(me)
for p in me.polygons:p.use_smooth=True
cloud=link('cloud',me,chrome);s=cloud.modifiers.new('sm','SMOOTH');s.factor=.5;s.iterations=6;s=cloud.modifiers.new('s','SUBSURF');s.levels=s.render_levels=1
# the wire: a ring of twisted steel, going through one hole after another, each charm a step behind the last
R=float(A.get('R',1.42));C=(0,1.55);at=[math.radians(-90+float(v)) for v in A.get('at','-22,3,42').split(',')];ys=[-.178,.04,.32]
def wy(t):  # its depth on the way round
    y=-.27
    for a,s in zip(at,(.185,.245,.32)):y+=s*(1/(1+math.exp(-(t-a)/.018)))
    t0=at[2]+.35;t1=at[0]-.35+2*math.pi
    if t>t0:y=.48-.75*(lambda u:u*u*(3-2*u))(min(1,(t-t0)/(t1-t0)))
    return y
cu=bpy.data.curves.new('wire','CURVE');cu.dimensions='3D';cu.bevel_depth=.024;cu.bevel_resolution=6;s=cu.splines.new('POLY');N=900;s.points.add(N-1);s.use_cyclic_u=True
t0=at[0]-.35
for i,p in enumerate(s.points):t=t0+2*math.pi*i/N;p.co=(C[0]+R*math.cos(t),wy(t),C[1]+R*math.sin(t),1)
wm=mat('wire','#b9bbbf',.22,1);n=wm.node_tree;wv=n.nodes.new('ShaderNodeTexWave');wv.bands_direction='DIAGONAL';wv.inputs['Scale'].default_value=9;gc=n.nodes.new('ShaderNodeTexCoord');bu=n.nodes.new('ShaderNodeBump');bu.inputs['Distance'].default_value=.01;bu.inputs['Strength'].default_value=.8;n.links.new(gc.outputs['Object'],wv.inputs[0]);n.links.new(wv.outputs['Fac'],bu.inputs['Height']);n.links.new(bu.outputs[0],n.nodes['Principled BSDF'].inputs['Normal']);link('wire',cu,wm)
t=math.radians(20);cy=bpy.data.curves.new('lock','CURVE');cy.dimensions='3D';cy.bevel_depth=.05;cy.use_fill_caps=True;cy.bevel_resolution=8;s=cy.splines.new('POLY');s.points.add(1)
for p,d in zip(s.points,(-.13,.13)):p.co=(C[0]+R*math.cos(t+d),wy(t),C[1]+R*math.sin(t+d),1)
link('lock',cy,mat('lk','#cfd1d4',.18,1))
def oval(c,rot,par=None):
    cu=bpy.data.curves.new('o','CURVE');cu.dimensions='3D';cu.bevel_depth=.03;cu.bevel_resolution=6;s=cu.splines.new('POLY');s.points.add(63);s.use_cyclic_u=True
    for i,p in enumerate(s.points):
        a=2*math.pi*i/64;x,z=.085*math.cos(a),.085*math.sin(a)+(.075 if math.sin(a)>0 else -.075);p.co=(x*math.cos(rot),x*math.sin(rot),z,1)
    o=link('o',cu,chrome);o.location=c;return o
def hang(o,i,turn,dx=0,dz=-.012):
    a=at[i];o.location=(C[0]+R*math.cos(a)+dx,ys[i],C[1]+R*math.sin(a)+dz);o.rotation_mode='YXZ';o.rotation_euler=(math.radians(90),math.radians(0),0);import mathutils
    o.rotation_mode='QUATERNION';o.rotation_quaternion=mathutils.Quaternion((0,1,0),math.radians(turn))@mathutils.Quaternion((1,0,0),math.radians(90))
tr=[float(v) for v in A.get('turns','20,82,-6').split(',')]
hang(dragon,0,tr[0]);hang(name,1,tr[1])
a=at[2];x,zz=C[0]+R*math.cos(a),C[1]+R*math.sin(a)
for i in range(3):oval((x,ys[2]+.01,zz-.125-i*.25),(math.pi/2 if i%2==0 else .35))
hang(cloud,2,tr[2],0,-.125-2*.25-.13)
# the place
G=float(A.get('gap',.9));wallh=A.get('wall','#d9d0c2')
w=mat('wall',wallh,.85);n=w.node_tree;no=n.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=float(A.get('grain',5));no.inputs['Detail'].default_value=12;no.inputs['Roughness'].default_value=.65;gc=n.nodes.new('ShaderNodeTexCoord');bu=n.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=float(A.get('rough',.25));bu.inputs['Distance'].default_value=.05;n.links.new(gc.outputs['Object'],no.inputs[0]);n.links.new(no.outputs[0],bu.inputs['Height']);n.links.new(bu.outputs[0],n.nodes['Principled BSDF'].inputs['Normal'])
me=bpy.data.meshes.new('w');me.from_pydata([(-30,G,-30),(30,G,-30),(30,G,30),(-30,G,30)],[],[(0,1,2,3)]);link('wall',me,w)
wl=bpy.data.worlds.new('w');sc.world=wl;wl.use_nodes=True;n=wl.node_tree;tc=n.nodes.new('ShaderNodeTexCoord');sx=n.nodes.new('ShaderNodeSeparateXYZ');rp=n.nodes.new('ShaderNodeValToRGB');mr=n.nodes.new('ShaderNodeMapRange');mr.inputs[1].default_value=-1;n.links.new(tc.outputs['Generated'],sx.inputs[0]);n.links.new(sx.outputs['Z'],mr.inputs[0]);n.links.new(mr.outputs[0],rp.inputs[0]);n.links.new(rp.outputs[0],n.nodes['Background'].inputs[0]);n.nodes['Background'].inputs[1].default_value=float(A.get('sky',.5))
e=rp.color_ramp.elements;e[0].position=.35;e[0].color=lin('#4a4a48');e[1].position=.8;e[1].color=lin('#dfe8f2');e.new(.47).color=lin('#8e9092');e.new(.53).color=lin('#d9dad8')
l=bpy.data.lights.new('sun','SUN');l.energy=float(A.get('sun',4));l.angle=math.radians(float(A.get('soft',.5)));l.color=(1,.92,.8);o=link('sun',l);d=Vector([float(v) for v in A.get('ray','1,1.05,-.95').split(',')]);o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
fr=area((0,-20,1),(0,0,0),14,float(A.get('front',700)));rc=bpy.data.collections.new('metal');rc.objects.link(name);rc.objects.link(cloud);fr.light_linking.receiver_collection=rc
sc.render.resolution_x=int(A.get('w',600));sc.render.resolution_y=int(A.get('h',750))
z0=float(A.get('cz',-.6));x0=float(A.get('cx',-.2));cam((x0,-15,z0),(x0,0,z0),float(A.get('lens',49)));sc.camera.data.sensor_fit='VERTICAL'
sc.view_settings.view_transform='Khronos PBR Neutral';sc.view_settings.exposure=float(A.get('ev',-.2))
bpy.ops.render.render(write_still=True)
