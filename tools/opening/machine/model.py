"""The magpie and the persimmon, modelled for Blender (bpy), for stills in other styles than dots.
python model.py style=real|metal what=bird|kam out=x.png [w= h= n= lift=degrees yaw= x= scale=]
One render at a time on this Mac: the lock is the one tools/typelab-hero/set.py holds."""
import fcntl, sys
LOCK = open('/tmp/blender-render.lock', 'a')
fcntl.flock(LOCK, fcntl.LOCK_EX)
import bpy, math, os, random
from mathutils import Vector, Matrix
A = dict(a.split('=') for a in sys.argv[1:]); get = lambda k, d: float(A.get(k, d))
STYLE, WHAT = A.get('style', 'real'), A.get('what', 'bird')
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'METAL'; P.get_devices()
for d in P.devices: d.use = d.type == 'METAL'
sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'GPU'; c.samples = int(get('n', 96)); c.use_denoising = True; c.max_bounces = 12
sc.render.resolution_x, sc.render.resolution_y = int(get('w', 1440)), int(get('h', 900))
sc.render.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = get('ev', 0)


# -- materials
def material(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']


def ramp(n, stops):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (p, v) in zip(e, stops): q.position = p; q.color = (*v, 1)
    return r


def feather(name, dark=True, tips=False):
    """Barbs from the feather's own uv (u across, v along); black ones shine blue to green as they turn."""
    m, n, l, b = material(name)
    uv = n.new('ShaderNodeUVMap'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(uv.outputs[0], sep.inputs[0])
    def math_(op, a, k):
        q = n.new('ShaderNodeMath'); q.operation = op
        for i, v in enumerate((a, k)):
            if hasattr(v, 'links'): l.new(v, q.inputs[i])
            else: q.inputs[i].default_value = v
        return q.outputs[0]
    away = math_('ABSOLUTE', math_('SUBTRACT', sep.outputs[0], .5), 0)
    line = math_('SINE', math_('MULTIPLY', math_('SUBTRACT', sep.outputs[1], math_('MULTIPLY', away, .16)), 620), 0)
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .16; bump.inputs['Distance'].default_value = .004
    l.new(line, bump.inputs['Height']); l.new(bump.outputs[0], b.inputs['Normal'])
    if dark:
        w = n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value = .45
        r = ramp(n, [(0, (.004, .02, .07)), (.35, (.006, .05, .12)), (.6, (.01, .09, .10)), (.85, (.05, .02, .12))]); l.new(w.outputs['Facing'], r.inputs[0])
        b.inputs['Metallic'].default_value = .75; b.inputs['Roughness'].default_value = .34; out = r.outputs[0]
        if tips:                                                             # a primary: white inside, black at its end and edge
            v = math_('ADD', sep.outputs[1], math_('MULTIPLY', away, .30)); k = ramp(n, [(.70, (0, 0, 0)), (.76, (1, 1, 1))]); l.new(v, k.inputs[0])
            x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(k.outputs[0], x.inputs[0]); x.inputs[6].default_value = (.82, .83, .85, 1); l.new(out, x.inputs[7]); out = x.outputs[2]
            l.new(math_('MULTIPLY', k.outputs[0], .75), b.inputs['Metallic'])
        l.new(out, b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = (.82, .83, .85, 1); b.inputs['Roughness'].default_value = .6
    return m


def coat():
    """The body: black, white on the belly and over the shoulder, in fine overlapping plumage."""
    m, n, l, b = material('coat'); at = n.new('ShaderNodeAttribute'); at.attribute_name = 'white'
    co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (7, 34, 34); l.new(co.outputs['Object'], mp.inputs[0])
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.6; t.inputs['Detail'].default_value = 5; l.new(mp.outputs[0], t.inputs['Vector'])
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .5; bump.inputs['Distance'].default_value = .02; l.new(t.outputs[0], bump.inputs['Height']); l.new(bump.outputs[0], b.inputs['Normal'])
    add = n.new('ShaderNodeMath'); add.operation = 'MULTIPLY_ADD'; l.new(t.outputs[0], add.inputs[0]); add.inputs[1].default_value = .75; l.new(at.outputs['Fac'], add.inputs[2])
    k = ramp(n, [(.66, (0, 0, 0)), (.84, (1, 1, 1))]); l.new(add.outputs[0], k.inputs[0])
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; l.new(k.outputs[0], x.inputs[0]); x.inputs[6].default_value = (.004, .007, .014, 1); x.inputs[7].default_value = (.82, .83, .85, 1)
    l.new(x.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5; b.inputs['Sheen Weight'].default_value = .04; b.inputs['Specular IOR Level'].default_value = .3
    return m


def plain(name, rgb, rough=.4, metal=0, **more):
    m, n, l, b = material(name); b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in more.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m


def fruit():
    m, n, l, b = material('fruit'); co = n.new('ShaderNodeTexCoord')
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.7; t.inputs['Detail'].default_value = 7; l.new(co.outputs['Object'], t.inputs['Vector'])
    r = ramp(n, [(.3, (.78, .13, .008)), (.55, (.90, .22, .012)), (.75, (.95, .31, .03))]); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color'])
    f = n.new('ShaderNodeTexNoise'); f.inputs['Scale'].default_value = 60; f.inputs['Detail'].default_value = 4; l.new(co.outputs['Object'], f.inputs['Vector'])
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .05; bump.inputs['Distance'].default_value = .01; l.new(f.outputs[0], bump.inputs['Height']); l.new(bump.outputs[0], b.inputs['Normal'])
    q = ramp(n, [(.35, (.22,) * 3), (.7, (.42,) * 3)]); l.new(t.outputs[0], q.inputs[0]); l.new(q.outputs[0], b.inputs['Roughness'])
    b.inputs['Subsurface Weight'].default_value = .25; b.inputs['Subsurface Radius'].default_value = (.5, .15, .03); b.inputs['Subsurface Scale'].default_value = .12; b.inputs['Coat Weight'].default_value = .3; b.inputs['Coat Roughness'].default_value = .18
    return m


def leafy():
    m, n, l, b = material('leaf'); co = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 7; t.inputs['Detail'].default_value = 8; l.new(co.outputs['Object'], t.inputs['Vector'])
    r = ramp(n, [(.3, (.035, .045, .012)), (.55, (.10, .11, .035)), (.75, (.20, .13, .05))]); l.new(t.outputs[0], r.inputs[0]); l.new(r.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .5; bump.inputs['Distance'].default_value = .03; l.new(t.outputs[0], bump.inputs['Height']); l.new(bump.outputs[0], b.inputs['Normal'])
    return m


if STYLE == 'metal':
    dark = plain('steel', (.50, .51, .54), .13, 1); pale = plain('silver', (.93, .92, .90), .06, 1)
    M = dict(coat=pale, black=dark, tip=pale, white=pale, beak=dark, eye=dark, leaf=plain('leaf', (.80, .78, .74), .12, 1),
             fruit=plain('copper', (.95, .23, .03), .10, 1))
else:
    M = dict(coat=coat(), black=feather('black'), tip=feather('tip', tips=True), white=feather('white', dark=False), beak=plain('beak', (.012, .012, .014), .28, Coat_Weight=.5),
             eye=plain('eye', (.004, .003, .003), .04, Coat_Weight=1.), leaf=leafy(), fruit=fruit())


# -- shapes
def mesh(name, v, f, m, uv=None, parent=None, sub=0, solid=0):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], f); me.materials.append(M[m])
    for q in me.polygons: q.use_smooth = True
    if uv:
        u = me.uv_layers.new(name='UVMap')
        for lp in me.loops: u.data[lp.index].uv = uv[lp.vertex_index]
    o = bpy.data.objects.new(name, me); col.objects.link(o); o.parent = parent
    if solid: s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = solid; s.offset = 0
    if sub: s = o.modifiers.new('d', 'SUBSURF'); s.levels = s.render_levels = sub
    return o


def grid(nu, nv, wrap=False): return [(i * nv + j, i * nv + (j + 1) % nv, (i + 1) * nv + (j + 1) % nv, (i + 1) * nv + j) for i in range(nu - 1) for j in range(nv if wrap else nv - 1)]


def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)


def spline(keys, x):
    """Catmull-Rom through (x, a, b, ...) keys."""
    i = max(0, min(len(keys) - 2, next((i for i in range(len(keys) - 1) if x <= keys[i + 1][0]), len(keys) - 2)))
    p1, p2 = keys[i], keys[i + 1]; p0, p3 = keys[max(0, i - 1)], keys[min(len(keys) - 1, i + 2)]; t = (x - p1[0]) / (p2[0] - p1[0]); out = []
    for k in range(1, len(p1)):
        m1 = (p2[k] - p0[k]) / (p2[0] - p0[0]) * (p2[0] - p1[0]); m2 = (p3[k] - p1[k]) / (p3[0] - p1[0]) * (p2[0] - p1[0])
        out.append((2 * t ** 3 - 3 * t * t + 1) * p1[k] + (t ** 3 - 2 * t * t + t) * m1 + (3 * t * t - 2 * t ** 3) * p2[k] + (t ** 3 - t * t) * m2)
    return out


def blade(name, base, along, side, up, L, w, m, bend=0., sweep=0., parent=None, point=.55):
    """One feather: its quill from base, along; side and up make its plane; bend curls it up, sweep curves it sideways."""
    nu, nv = 22, 7; v, uv = [], []
    for i in range(nu):
        s = i / (nu - 1); half = w / 2 * (smooth(s / .16) * .75 + .25) * (1 - max(0, (s - point) / (1 - point)) ** 2.6) ** .5 if s < 1 else 0
        mid = base + along * (L * s) + side * (sweep * L * s * s) + up * (bend * L * s * s)
        for j in range(nv):
            q = -1 + 2 * j / (nv - 1); lead = .72 if q < 0 else 1.12
            v.append(mid + side * (q * half * lead) + up * (-.10 * half * q * q + .05 * half * (1 - abs(q)))); uv.append(((q + 1) / 2, s))
    return mesh(name, v, grid(nu, nv), m, uv, parent, sub=1, solid=.0035 if STYLE == 'real' else .009)


def magpie(lift):
    root = bpy.data.objects.new('bird', None); col.objects.link(root)
    # the body, tail root to brow: x, middle height, half height, half width
    K = [(-.86, .035, .045, .07), (-.62, .02, .10, .115), (-.30, -.02, .195, .19), (.05, -.045, .262, .235), (.38, -.01, .25, .225), (.62, .055, .185, .172), (.80, .105, .152, .142), (.96, .128, .148, .138), (1.10, .118, .112, .106), (1.19, .098, .064, .060), (1.225, .090, .030, .030)]
    nu, nv = 90, 40; v = []; white = []
    for i in range(nu):
        x = K[0][0] + (K[-1][0] - K[0][0]) * i / (nu - 1); zc, hh, hw = spline(K, x)
        for j in range(nv):
            a = 2 * math.pi * j / nv; y, z = hw * math.sin(a), zc + hh * math.cos(a); v.append((x, y, z))
            belly = min((x + .46) / .12, (.50 - x) / .10, (-.03 - (z - zc) / hh) / .16); shoulder = min((x + .28) / .1, (.42 - x) / .1, ((z - zc) / hh - .30) / .14, (.86 - (z - zc) / hh) / .1)
            white.append(min(1, max(0, max(belly, shoulder))) * .6)
    b = mesh('body', v, grid(nu, nv, True) + [tuple(range(nv))], 'coat', None, root, sub=1)
    at = b.data.attributes.new('white', 'FLOAT', 'POINT'); at.data.foreach_set('value', white)
    # the beak: two halves, the upper hooked a little over
    for up, z0, z1 in ((1, .100, .066), (0, .083, .066)):
        v = []; n1, n2 = 16, 16
        for i in range(n1):
            s = i / (n1 - 1); r = (1 - s) ** .72; x = 1.17 + (.225 if up else .195) * s; z = z0 + (z1 - z0) * s ** 2.2 + (.010 * math.sin(math.pi * s) if up else 0)
            for j in range(n2): a = 2 * math.pi * j / n2; v.append((x, .050 * r * math.sin(a), z + (.050 if up else .032) * r * math.cos(a)))
        mesh('beak', v, grid(n1, n2, True), 'beak', None, root, sub=1)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.021, location=(1.075, s * .098, .150), segments=32, ring_count=16); e = bpy.context.object; e.data.materials.append(M['eye']); e.parent = root
        for q in e.data.polygons: q.use_smooth = True
    # the tail: twelve, the middle ones longest
    X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    for k in range(6):
        for s in (-1, 1):
            a = math.radians(s * (1.2 + 3.1 * k)); al = Vector((-math.cos(a), math.sin(a), .03 - .012 * k)).normalized(); sd = al.cross(Z).normalized()
            blade('tail', Vector((-.70, s * .010 * k, .055 - .012 * k + (.004 if s > 0 else 0))), al, sd, Z, 1.62 - .20 * k, .125, 'black', bend=-.025, parent=root, point=.72)
    # the wings
    for s in (-1, 1):
        e = math.radians(lift + (0 if s < 0 else 7)); sh = Vector((.30, s * .15, .13))
        def frame(extra):                                                    # span, back and the plane's normal, the hand bent past the arm
            q = e + math.radians(extra); span = Vector((.10, s * math.cos(q), math.sin(q))).normalized(); back = -X; nm = span.cross(back).normalized() * (1 if s < 0 else -1)
            back = (back - span * back.dot(span)).normalized(); return span, back, nm
        s1, b1, n1 = frame(0); s2, b2, n2 = frame(-10)
        el, wr = sh + s1 * .42 + X * .02, sh + s1 * .40 + s2 * .36 + X * .10
        def put(name, at, ang, L, w, m, h, S=s2, B=b2, N_=n2, bend=.06, **kw):
            q = math.radians(ang); al = S * math.cos(q) + B * math.sin(q); sd = -S * math.sin(q) + B * math.cos(q)
            blade(name, at + N_ * h, al, sd, N_, L, w, m, bend=bend, parent=root, **kw)
        for k in range(10):                                                  # primaries, the outermost first
            f = k / 9; put('primary', wr + s2 * (.30 * (1 - f)) + b2 * .02 * f, 14 + 62 * f ** .9, (.80, .92, 1.0, 1.02, .99, .94, .88, .82, .77, .73)[k], .135 + .02 * f, 'tip', -.004 * k, sweep=.07, bend=.10, point=.62)
        for k in range(11):                                                  # secondaries, to the body
            f = k / 10; at = wr.lerp(sh, f * .97); put('secondary', at, 80 + 14 * f, .70 - .10 * f, .16, 'black', -.045 - .004 * k, S=s1, B=b1, N_=n1, bend=.05, sweep=.03, point=.75)
        for row, (L, w, h, n_, m) in enumerate(((.40, .13, .012, 15, 'black'), (.26, .11, .024, 17, 'black'), (.16, .09, .034, 19, 'black'))):
            for k in range(n_):                                              # coverts, three rows
                f = k / (n_ - 1); tip = wr + s2 * .30
                at = tip.lerp(wr, f / .3) if f < .3 else wr.lerp(sh, (f - .3) / .7)
                a = 34 + 46 * smooth(f / .4) + 10 * f
                put('covert', at, a, L * (.8 + .3 * math.sin(math.pi * f)), w, m, h - .001 * k, bend=.03, point=.6)
        for k in range(9):
            f = k / 8; al = Vector((-1, s * (.10 + .16 * f), .02)).normalized(); nm = Vector((0, s * .35, 1)).normalized()
            blade('scapular', Vector((.34 - .05 * f, s * (.085 + .10 * f), .185 - .03 * f + .004 * k)), al, al.cross(nm).normalized(), nm, .50 - .12 * abs(f - .4), .13, 'white', bend=-.10, parent=root, point=.55)
        v = []; n_ = 40; q_ = 14                                             # the arm, under the coverts: its leading edge
        for i in range(n_):
            f = i / (n_ - 1); p = sh.lerp(wr, f / .7) if f < .7 else wr.lerp(wr + s2 * .32, (f - .7) / .3); r = .055 * (1 - .75 * f) + .004; r *= 1 if f < .97 else .4
            for j in range(q_): a = 2 * math.pi * j / q_; v.append(p + X * (r * 1.2 * math.cos(a)) + n1 * (r * .8 * math.sin(a) + .008))
        mesh('arm', v, grid(n_, q_, True), 'black', None, root, sub=1)
    return root


def persimmon():
    root = bpy.data.objects.new('kam', None); col.objects.link(root); nu, nv = 120, 160; v = []
    def surf(t, a):
        """t 0 at the top to pi; four soft lobes, a hollow under the leaves, flatter than round."""
        lobe = 1 + .045 * math.cos(4 * a) * math.sin(t) ** 1.5 - .022 * math.exp(-((math.cos(4 * a) + 1) / .22) ** 2) * math.sin(t); r = math.sin(t) ** .86 * lobe if t > 0 else 0
        ct = math.cos(t); z = .73 * math.copysign(abs(ct) ** .84, ct) - .15 * math.exp(-(t / .42) ** 2) + .05 * math.exp(-((math.pi - t) / .3) ** 2)
        return Vector((r * math.cos(a), r * math.sin(a), z))
    for i in range(nu):
        for j in range(nv): v.append(surf(math.pi * min(.9999, max(.0001, i / (nu - 1))), 2 * math.pi * j / nv))
    mesh('fruit', v, grid(nu, nv, True), 'fruit', None, root, sub=1)
    if get('inside', 0):
        l = bpy.data.lights.new('in', 'POINT'); l.energy = get('inside', 9); l.color = (1, .45, .12); l.shadow_soft_size = .16; o = bpy.data.objects.new('in', l); col.objects.link(o); o.parent = root; o.location = (0, 0, -.05)
    rnd = random.Random(4)
    for k in range(4):
        a0 = math.radians(45 + 90 * k + rnd.uniform(-5, 5)); size = rnd.uniform(.94, 1.06); nu_, nv_ = 26, 15; v = []
        for i in range(nu_):
            s = i / (nu_ - 1); half = (.36 * math.sin(math.pi * min(1, .20 + .80 * s) ** 1.25) ** .8) * size if s < 1 else 0
            for j in range(nv_):
                q = -1 + 2 * j / (nv_ - 1); d = .05 + .66 * s * size; x, y = d, q * half
                r = math.hypot(x, y); a = a0 + math.atan2(y, x); t = math.asin(min(.98, r / 1.02) ** (1 / .86)); p = surf(t, a)
                lift = .022 + .13 * s ** 3 + .05 * q * q * s + .010 * math.sin(9 * s + 3 * q + k) - .014 * math.exp(-(q / .10) ** 2)
                v.append(p + Vector((0, 0, lift)) - Vector((math.cos(a), math.sin(a), 0)) * .05 * s ** 4)
        mesh('leaf', v, grid(nu_, nv_), 'leaf', None, root, sub=2, solid=.018)
    v = []
    for i in range(12):
        s = i / 11; r = .062 - .016 * math.sin(math.pi * min(1, s * 1.1)) + .010 * (s > .8)
        for j in range(16): a = 2 * math.pi * j / 16; v.append((r * math.cos(a) + .06 * s * s, r * math.sin(a), .52 + .27 * s))
    mesh('stem', v, grid(12, 16, True) + [tuple(range(176, 192))], 'leaf', None, root, sub=1)
    return root


# -- the light: a dark room, thin lights at the back edges, one soft in front (TypeLab's cover)
def area(loc, to, size, power, rgb=(1, 1, 1), sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = rgb
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new('a', l); col.objects.link(o); o.location = loc; o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
    return o


w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 0, 0, 1)
if STYLE == 'metal':
    n, l = w.node_tree.nodes, w.node_tree.links; co = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); l.new(co.outputs['Generated'], sep.inputs[0])
    m_ = n.new('ShaderNodeMath'); m_.operation = 'MULTIPLY_ADD'; m_.inputs[1].default_value = .5; m_.inputs[2].default_value = .5; l.new(sep.outputs[2], m_.inputs[0])
    r_ = ramp(n, [(0, (.02,) * 3), (.30, (.015, .017, .02)), (.42, (.16, .15, .15)), (.50, (.75, .72, .68)), (.56, (.10, .10, .11)), (.70, (.02, .022, .026)), (.84, (.9, .92, .96)), (1, (.25, .27, .3))])
    l.new(m_.outputs[0], r_.inputs[0]); l.new(r_.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = get('env', 1.0); w.cycles_visibility.camera = False
k = bpy.data.cameras.new('c'); k.lens = 85; cam = bpy.data.objects.new('c', k); col.objects.link(cam); sc.camera = cam; cam.location = (0, -12, 0); cam.rotation_euler = (math.pi / 2, 0, 0)
if WHAT == 'bird':
    r = magpie(get('lift', 62)); size = get('scale', .80); r.scale = (size,) * 3; r.location = (get('x', .1), 0, get('z', -.05)); r.rotation_euler = (math.radians(get('roll', 8)), math.radians(get('pitch', -6)), math.radians(get('yaw', -20)))
    if STYLE == 'real':
        area((-1.5, 5, 4.5), (0, 0, .2), 2.5, 700, (.86, .92, 1)); area((5, 3.2, 1), (0, 0, 0), 1.2, 260, (.8, .88, 1), 5); area((-4, -5, 4), (0, 0, .3), 2.5, get('key', 520), (1, .96, .9)); area((1, -5, -4), (0, 0, 0), 4, 40, (.7, .8, 1))
    else:
        area((-1.5, 4, 4.5), (0, 0, .2), 2, 380); area((5, -1.5, 2.5), (0, 0, 0), .7, 170, (1, .93, .82), 6); area((-5, -3, 1), (0, 0, 0), .6, 170, (.86, .92, 1), 6); area((0, -6, 5), (0, 0, 0), 5, 110, sy=.8)
else:
    r = persimmon(); size = get('scale', .60); r.scale = (size,) * 3; r.location = (0, 0, get('z', .05)); r.rotation_euler = (math.radians(get('tip', 30)), math.radians(get('roll', -7)), math.radians(get('yaw', 20)))
    if STYLE == 'real':
        area((-3.6, -1.5, 4), (0, 0, 0), 1.6, 270, (1, .95, .88)); area((3.5, 3.2, 1.5), (0, 0, 0), .8, 230, (.9, .94, 1), 4); area((-2.5, 4, 1), (0, 0, 0), 1, 120, (1, .8, .6), 3); area((1.5, -5, -1.5), (0, 0, 0), 4, 60, (1, .9, .8)).visible_glossy = False
    else:
        area((-4, -2.5, 3), (0, 0, 0), .7, 120, sy=4); area((3.6, 1, 2), (0, 0, 0), .6, 160, sy=5); area((0, 5, 3), (0, 0, 0), 3, 300, (1, .8, .55)); area((0, 4, -3), (0, 0, 0), 2.5, 120, (1, .5, .2))
# -- the picture
sc.render.filepath = os.path.abspath(A['out']); bpy.ops.render.render(write_still=True)
