# One render at a time on this Mac, whichever session starts it (as tools/typelab-hero/set.py).
import fcntl,sys
LOCK=open('/tmp/blender-render.lock','a');fcntl.flock(LOCK,fcntl.LOCK_EX)
import bpy,math,os
from mathutils import Vector
A=dict(a.split('=',1) for a in sys.argv[1:])
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;col=sc.collection
P=bpy.context.preferences.addons['cycles'].preferences;P.compute_device_type='METAL';P.get_devices()
for d in P.devices:d.use=d.type=='METAL'
sc.render.engine='CYCLES';c=sc.cycles;c.device='GPU';c.samples=int(A.get('n',48));c.use_denoising=True;c.max_bounces=8
sc.render.image_settings.file_format='PNG';sc.render.filepath=os.path.abspath(A['out'])
def lin(h):
    v=[int(h[i:i+2],16)/255 for i in(1,3,5)];return(*[x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4 for x in v],1)
def link(name,data,m=None):
    o=bpy.data.objects.new(name,data);col.objects.link(o)
    if m:data.materials.append(m)
    return o
def mat(name,h,rough=.5,metal=0,coat=0,emit=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'].inputs
    b['Base Color'].default_value=lin(h);b['Roughness'].default_value=rough;b['Metallic'].default_value=metal;b['Coat Weight'].default_value=coat
    if emit:b['Emission Color'].default_value=lin(h);b['Emission Strength'].default_value=emit
    return m
def area(loc,to,size,power,color=(1,1,1),sy=None):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.size=size;l.color=color
    if sy:l.shape='RECTANGLE';l.size_y=sy
    o=link('a',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def cam(loc,to,lens,f=0,focus=None):
    k=bpy.data.cameras.new('c');k.lens=lens;o=link('c',k);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.camera=o
    if f:k.dof.use_dof=True;k.dof.aperture_fstop=f;k.dof.focus_distance=(Vector(focus or to)-Vector(loc)).length
    return o
