# The room, the machine and the camera, for Blender (bpy 5.3): python set.py v=cover|library w= h= n=samples shot=screen.png out=x.png [mask=1]
# Beside x.png it writes x.json: the screen's four corners, in shares of the picture. The light: scene.py.
# One render at a time on this Mac, whichever session starts it: three at once froze the screen and restarted it
# (2026-12-23 and 24). The wait is here, before Blender loads, so a waiting render holds next to no memory.
import fcntl,sys
LOCK=open('/tmp/blender-render.lock','a')
try:fcntl.flock(LOCK,fcntl.LOCK_EX|fcntl.LOCK_NB)
except BlockingIOError:
    print('Another render is running; waiting for it to finish.',file=sys.stderr,flush=True);fcntl.flock(LOCK,fcntl.LOCK_EX)
import bpy,math,os
from mathutils import Vector
A=dict(a.split('=') for a in sys.argv[1:]);W=int(A.get('w',960));Hh=int(A.get('h',600));N=int(A.get('n',64));out=A['out'];HERE=os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;col=sc.collection
P=bpy.context.preferences.addons['cycles'].preferences;P.compute_device_type='METAL';P.get_devices()
for d in P.devices:d.use=d.type=='METAL'
sc.render.engine='CYCLES';c=sc.cycles;c.device='GPU';c.samples=N;c.use_denoising=True;c.max_bounces=8
sc.render.resolution_x=W;sc.render.resolution_y=Hh;sc.render.filepath=os.path.abspath(out);sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='Khronos PBR Neutral';sc.view_settings.exposure=float(A.get('ev',-.22))
def lin(h):
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)];return(*[x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in v],1)
def mat(name,hexc,rough=.5,metal=0,bump=0,scale=40,coat=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=lin(hexc);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat
    if bump:
        t=n.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=scale;t.inputs['Detail'].default_value=8;u=n.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.02
        g=n.nodes.new('ShaderNodeTexCoord');n.links.new(g.outputs['Object'],t.inputs['Vector']);n.links.new(t.outputs['Fac'],u.inputs['Height']);n.links.new(u.outputs['Normal'],b.inputs['Normal'])
    return m
def obj(name,data,m,parent=None):
    o=bpy.data.objects.new(name,data);col.objects.link(o);data.materials.append(m);o.parent=parent;return o
def rrect(name,x0,z0,x1,z1,r,depth,bev,m,parent,y):
    # r: corners tl,tr,br,bl ; a plate in XZ, its front at y
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';s=cu.splines.new('POLY');pts=[]
    for (cx,cz,a0,q) in((x0,z1,90,r[0]),(x1,z1,0,r[1]),(x1,z0,-90,r[2]),(x0,z0,180,r[3])):
        ccx=cx+(q if cx==x0 else -q);ccz=cz+(q if cz==z0 else -q);k=24 if q else 1
        arc=[(ccx+q*math.cos(math.radians(a0+90*i/max(1,k-1))),ccz+q*math.sin(math.radians(a0+90*i/max(1,k-1)))) for i in range(k)]
        pts+=arc[::-1]
    s.points.add(len(pts)-1)
    for p,v in zip(s.points,pts):p.co=(*v,0,1)
    s.use_cyclic_u=True;cu.extrude=depth/2-bev;cu.bevel_depth=bev;cu.bevel_resolution=6;cu.offset=-bev
    o=obj(name,cu,m,parent);o.rotation_euler=(math.pi/2,0,0);o.location=(0,y+depth/2,0);return o
def machine(alu,front,bez,loc=(0,0,0),rot=0):
    root=bpy.data.objects.new('mac',None);col.objects.link(root);root.location=loc;root.rotation_euler=(0,0,math.radians(rot))
    up=bpy.data.objects.new('up',None);col.objects.link(up);up.parent=root;up.location=(0,0,.86);up.rotation_euler=(math.radians(-3),0,0)
    w=2.735;b=.115;chin=.6;sh=(2*w-2*b)*9/16;top=chin+sh+2*b;r=.17
    rrect('body',-w,0,w,top,[r]*4,.115,.012,alu,up,0)
    rrect('chin',-w+.012,.012,w-.012,chin,[0,0,r-.012,r-.012],.01,.002,front,up,-.006)
    rrect('bezel',-w+.012,chin+.006,w-.012,top-.012,[r-.012,r-.012,0,0],.01,.002,bez,up,-.0062)
    me=bpy.data.meshes.new('screen');x=w-b;z0=chin+b;me.from_pydata([(-x,-.0078,z0),(x,-.0078,z0),(x,-.0078,z0+sh),(-x,-.0078,z0+sh)],[],[(0,1,2,3)]);uv=me.uv_layers.new();[setattr(uv.data[i],'uv',v) for i,v in enumerate([(0,0),(1,0),(1,1),(0,1)])]
    m=bpy.data.materials.new('scr');m.use_nodes=True;n=m.node_tree;p=n.nodes['Principled BSDF'];t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath(A['shot']))
    p.inputs['Base Color'].default_value=(.01,.01,.01,1);p.inputs['Roughness'].default_value=.12;n.links.new(t.outputs['Color'],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=float(A.get('emit',1.0));t.interpolation='Cubic'
    s=obj('screen',me,m,up)
    # the stand: one bent sheet
    # (straight down, a true arc, straight along the table: many short steps, so its light runs smoothly)
    fz=.0285;top,C=Vector((.12,2.3)),Vector((.70,fz));u=(top-C).normalized();v=Vector((-1,0));half=math.acos(u.dot(v))/2;R=.28;t=R/math.tan(half)
    p0,p1=C+u*t,C+v*t;O=C+(u+v).normalized()*(R/math.sin(half));a0,a1=[math.atan2(p.y-O.y,p.x-O.x) for p in(p0,p1)]
    prof=[tuple(top.lerp(p0,i/24)) for i in range(24)]+[(O.x+R*math.cos(a0+(a1-a0)*i/40),O.y+R*math.sin(a0+(a1-a0)*i/40)) for i in range(41)]+[(p1.x+(-.82-p1.x)*i/8,fz) for i in range(1,9)]
    me=bpy.data.meshes.new('stand');v=[];f=[];hw=.74
    for y,z in prof:v+=[(-hw,y,z),(hw,y,z)]
    for i in range(len(prof)-1):f.append((2*i,2*i+1,2*i+3,2*i+2))
    me.from_pydata(v,[],f);st=obj('stand',me,mat('foot','#d9d9d7',.42,1),root)
    g=st.vertex_groups.new(name='front');g.add([len(v)-2,len(v)-1],1,'REPLACE');ro=st.modifiers.new('r','BEVEL');ro.affect='VERTICES';ro.limit_method='VGROUP';ro.vertex_group='front';ro.width=.09;ro.segments=10
    so=st.modifiers.new('s','SOLIDIFY');so.thickness=.055;so.offset=0;be=st.modifiers.new('b','BEVEL');be.width=.012;be.segments=4
    for q in me.polygons:q.use_smooth=True
    wn=st.modifiers.new('w','WEIGHTED_NORMAL')
    return root,up,(x,z0,sh)
def area(loc,to,size,power,color=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.size=size;l.color=color
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('a',l);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def world(hexc,s):
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=lin(hexc);w.node_tree.nodes['Background'].inputs[1].default_value=s
def cove(m,back=6,R=2.5,wide=60):
    pr=[(-40,0),(back-R,0)]+[(back-R+R*math.sin(a),R-R*math.cos(a)) for a in [math.pi/2*i/40 for i in range(41)]]+[(back,40)];v=[];f=[]
    for y,z in pr:v+=[(-wide,y,z),(wide,y,z)]
    for i in range(len(pr)-1):f.append((2*i,2*i+1,2*i+3,2*i+2))
    me=bpy.data.meshes.new('cove');me.from_pydata(v,[],f)
    for q in me.polygons:q.use_smooth=True
    return obj('cove',me,m)
def cam(loc,to,lens,sx=0,sy=0,f=0,focus=None):
    k=bpy.data.cameras.new('c');k.lens=lens;k.shift_x=sx;k.shift_y=sy;k.sensor_fit=A.get('fit','HORIZONTAL');o=bpy.data.objects.new('c',k);col.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.camera=o
    if f:k.dof.use_dof=True;k.dof.aperture_fstop=f;k.dof.focus_distance=(Vector(focus or to)-Vector(loc)).length
    return o
alu=mat('alu','#d9d9d7',.3,1);frontalu=mat('front','#dcdcd9',.38,.85);bez=mat('bez','#f3f2ee',.25,coat=.4);dark=mat('dark','#0b0b0c',.2,coat=.5)
exec(open(os.path.join(HERE,'scene.py')).read())
bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as wv
import json
x,z0,sh=GEO;q=[wv(sc,sc.camera,UP.matrix_world@Vector(p)) for p in((-x,-.0078,z0+sh),(x,-.0078,z0+sh),(x,-.0078,z0),(-x,-.0078,z0))]
json.dump([[v.x,1-v.y] for v in q],open(out[:-4]+'.json','w'))
if A.get('mask'):
    def flat(name,v):
        m=bpy.data.materials.new(name);m.use_nodes=True;n=m.node_tree;n.nodes.clear();e=n.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(v,v,v,1);o=n.nodes.new('ShaderNodeOutputMaterial');n.links.new(e.outputs[0],o.inputs[0]);return m
    K,L=flat('k',0),flat('l',1)
    for o in sc.objects:
        if o.type in('MESH','CURVE','FONT'):
            o.data.materials.clear();o.data.materials.append(L if o.name.startswith('screen') else K)
        if o.type=='LIGHT':o.hide_render=True
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=0;c.use_denoising=False;c.samples=24;sc.view_settings.view_transform='Standard';sc.view_settings.exposure=0
bpy.ops.render.render(write_still=True)
