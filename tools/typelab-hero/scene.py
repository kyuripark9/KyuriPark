# One display in a dark room (the user's choices, 2026-12-23: "조명이 특정 부분만 비추어서 데스크탑 부분은 어두워보이는
# 건", then between the draft that lit the screen alone and the one that drew its edges): its screen the
# light of the room, a thin line of light down one side and along the top, the stand hardly there.
# v: cover (turned to the right, lit from the left) | library (the page's last picture: the other way round)
v=A.get('v','cover');tall=Hh>W;d=1 if v=='cover' else -1
cove(mat('set','#1b1c1e',.8 if tall else .46,bump=.05,scale=16),back=7,R=2.6)
A['emit']='1.9'
def worn(m,lo,hi):
    n=m.node_tree;b=n.nodes['Principled BSDF'];t=n.nodes.new('ShaderNodeTexNoise');t.inputs['Scale'].default_value=7;t.inputs['Detail'].default_value=10;g=n.nodes.new('ShaderNodeTexCoord');r=n.nodes.new('ShaderNodeMapRange');r.inputs['To Min'].default_value=lo;r.inputs['To Max'].default_value=hi;n.links.new(g.outputs['Object'],t.inputs['Vector']);n.links.new(t.outputs['Fac'],r.inputs['Value']);n.links.new(r.outputs['Result'],b.inputs['Roughness'])
worn(alu,.3,.35);worn(frontalu,.38,.43)
R,UP,GEO=machine(alu,frontalu,mat('bz','#050506',.16,coat=.6),(.12*d,.2,0),17*d)
world('#cfd8ea',.012)
only=bpy.data.collections.new('machine');head=bpy.data.collections.new('head')
for o in sc.objects:
    p=o
    while p.parent:p=p.parent
    if p==R and o.type!='EMPTY':
        only.objects.link(o)
        if not o.name.startswith('stand'):head.objects.link(o)
def edge(*a,on=None,**k):
    o=area(*a,**k);o.light_linking.receiver_collection=on or only;return o
edge((-7*d,3.0,3.6),(0,.2,2.6),.8,190,(.94,.97,1),sy=6)
edge((-1.0*d,.22,8.5),(-.5*d,.22,4),4,190,(.95,.97,1),sy=.5,on=head)
if tall:cam((0,-24,4.0),(0,0,1.75),150)
elif v=='cover':cam((0,-17,3.3),(0,0,2.38),float(A.get('lens',52.5)))
else:cam((0,-17,3.3),(0,0,2.36),50.5)
