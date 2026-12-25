# The self-checkout by a window, from above and to the side: the sun crosses its screen, a yogurt on the scanner.
# python checkout.py shot= (the light, the window and the camera as in README.md) n=128 w=2048 h=1536 out=
exec(open(__file__.rsplit("/",1)[0]+"/common.py").read())
V=lambda k,d:Vector([float(x) for x in A.get(k,d).split(",")])
def rr(w,h,r,dep,bev,m,parent=None,loc=(0,0,0)):
    cu=bpy.data.curves.new('p','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';s=cu.splines.new('POLY');pts=[]
    for cx,cy,a0 in((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):pts+=[(cx+r*math.cos(math.radians(a0+90*i/20)),cy+r*math.sin(math.radians(a0+90*i/20))) for i in range(21)]
    s.points.add(len(pts)-1)
    for p,v in zip(s.points,pts):p.co=(*v,0,1)
    s.use_cyclic_u=True;cu.extrude=dep/2-bev;cu.bevel_depth=bev;cu.bevel_resolution=6;cu.offset=-bev;o=link('p',cu,m);o.parent=parent;o.location=loc;return o
def lathe(prof,m,loc,n=128):
    v=[];f=[];k=len(prof)
    for i in range(n):
        a=2*math.pi*i/n;v+=[(r*math.cos(a),r*math.sin(a),z) for r,z in prof]
    for i in range(n):
        for j in range(k-1):f.append((i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1))
    me=bpy.data.meshes.new('l');me.from_pydata(v,[],f)
    for p in me.polygons:p.use_smooth=True
    o=link('l',me,m);o.location=loc;b=o.modifiers.new('e','EDGE_SPLIT');b.split_angle=math.radians(35);return o
case=mat('case','#141416',.34,.3,.2);glass=mat('glass','#050506',.05,0,1)
root=bpy.data.objects.new('tab',None);col.objects.link(root);w=3.6;sw=w*.95;sh=sw*347/485;h=sh+w*.05
rr(w,h,.12,.16,.03,case,root,(0,0,-.08));rr(w-.03,h-.03,.105,.012,.003,glass,root,(0,0,.003))
me=bpy.data.meshes.new('s');me.from_pydata([(-sw/2,-sh/2,.0105),(sw/2,-sh/2,.0105),(sw/2,sh/2,.0105),(-sw/2,sh/2,.0105)],[],[(0,1,2,3)]);u=me.uv_layers.new()
for i,v in enumerate(((0,0),(1,0),(1,1),(0,1))):u.data[i].uv=v
m=bpy.data.materials.new('scr');m.use_nodes=True;n=m.node_tree;p=n.nodes['Principled BSDF'];t=n.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(A['shot']);t.interpolation='Cubic';n.links.new(t.outputs[0],p.inputs['Emission Color']);p.inputs['Emission Strength'].default_value=float(A.get('emit',.42));n.links.new(t.outputs[0],p.inputs['Base Color']);p.inputs['Specular IOR Level'].default_value=.3;p.inputs['Roughness'].default_value=.12;link('s',me,m).parent=root
root.location=(0,0,.62+h/2);root.rotation_euler=(math.radians(90-12),0,0)
# its foot: a post and a round plate
lathe([(.13,.03),(.13,1.6)],case,(0,.42,0));lathe([(0,.075),(.78,.075),(.80,.055),(.80,0)],case,(0,.42,0))
# the scanner, let into the counter, its red line
sx,sy=float(A.get('sx',0)),float(A.get('sy',-1.75))
rr(2.1,1.35,.10,.05,.012,mat('rim','#2a2a2c',.3,.8),None,(sx,sy,.005));rr(1.94,1.19,.05,.05,.004,glass,None,(sx,sy,.012))
red=mat('red','#ff1a2e',.4,0,0,14)
for a in(0,):
    o=rr(1.6,.016,.007,.004,.001,red,None,(sx,sy-.18,.041))
l=bpy.data.lights.new('r','AREA');l.shape='RECTANGLE';l.size=1.5;l.size_y=.05;l.energy=float(A.get('red',2.2));l.color=(1,.04,.08);o=link('r',l);o.location=(sx,sy-.18,.06);o.rotation_euler=(math.radians(180-24),0,0)
# yogurt: a white cup with a foil lid
cup=mat('cup','#f3f1ec',.32,0,.15);foil=mat('foil','#d5d6d8',.24,1)
n=foil.node_tree;no=n.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=7;no.inputs['Detail'].default_value=3;bu=n.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=float(A.get('crinkle',.35));bu.inputs['Distance'].default_value=.02;n.links.new(no.outputs[0],bu.inputs['Height']);n.links.new(bu.outputs[0],n.nodes['Principled BSDF'].inputs['Normal'])
def yog(x,y,z=0):
    lathe([(0,.02),(.225,.02),(.245,0),(.265,.02),(.325,.62),(.325,.66),(.372,.665),(.375,.685),(.372,.70)],cup,(x,y,z))
    lathe([(0,.703),(.32,.703),(.325,.708),(.375,.708),(.382,.700),(.380,.675)],foil,(x,y,z))
yog(sx+float(A.get('yx',.36)),sy+.12,.04);
for q in A.get('cups','2.2,-.55;2.62,-1.25').split(';'):
    if q:yog(*[float(x) for x in q.split(',')])
# the counter and the wall, one stone
st=mat('stone',A.get('wall','#cbc8c4'),.8);n=st.node_tree;no=n.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=5;no.inputs['Detail'].default_value=12;no.inputs['Roughness'].default_value=.65;gc=n.nodes.new('ShaderNodeTexCoord');bu=n.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.16;bu.inputs['Distance'].default_value=.04;n.links.new(gc.outputs['Object'],no.inputs[0]);n.links.new(no.outputs[0],bu.inputs['Height']);n.links.new(bu.outputs[0],n.nodes['Principled BSDF'].inputs['Normal'])
G=2.6
for v in([(-40,-40,0),(40,-40,0),(40,G,0),(-40,G,0)],[(-40,G,0),(40,G,0),(40,G,40),(-40,G,40)]):
    me=bpy.data.meshes.new('g');me.from_pydata(v,[],[(0,1,2,3)]);link('g',me,st)
wl=bpy.data.worlds.new('w');sc.world=wl;wl.use_nodes=True;wl.node_tree.nodes['Background'].inputs[0].default_value=lin(A.get('air','#e6d6c4'));wl.node_tree.nodes['Background'].inputs[1].default_value=float(A.get('sky',.42))
l=bpy.data.lights.new('sun','SUN');l.energy=float(A.get('sun',3.4));l.angle=math.radians(.6);l.color=V('suncol','1,.93,.84');o=link('sun',l);d=V('sundir','1,.95,-.95').normalized();o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
if A.get('win'):
    q=d.to_track_quat('-Z','Y');X,Y=q@Vector((1,0,0)),q@Vector((0,1,0));C=V('winat','0,-.6,1.4')-d*9;bl=mat('card','#000000',1);W,H2,nx,bar=[float(x) for x in A['win'].split(',')];B=40
    def card(x0,x1,y0,y1):
        me=bpy.data.meshes.new('k');me.from_pydata([C+X*x+Y*y for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))],[],[(0,1,2,3)]);k=link('k',me,bl);k.visible_camera=False;k.visible_glossy=False;k.visible_diffuse=False
    card(-B,-W,-B,B);card(W,B,-B,B);card(-W,W,H2,B);card(-W,W,-B,-H2);card(-W,W,-bar,bar)
    for i in range(1,int(nx)):
        x=-W+2*W*i/nx;card(x-bar,x+bar,-H2,H2)
cam(V('at','0,-19,6'),V('to','0,0,1.5'),float(A.get('lens',60)),float(A.get('f',0)),V('focus','0,0,2'))
sc.render.resolution_x=int(A.get('w',900));sc.render.resolution_y=int(A.get('h',675))
sc.view_settings.view_transform='Khronos PBR Neutral';sc.view_settings.exposure=float(A.get('ev',0))
bpy.ops.render.render(write_still=True)
