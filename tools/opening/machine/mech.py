"""The magpie and the persimmon as machines, and the opening they play up to its burst.
TIMES=$(cat times.txt) python mech.py out=DIR [only=4,12] [n=40]

The magpie: two meshed gears turn against each other; a pin on each drives a rod, the rod a lever on the wing's
root (a four-bar linkage, solved, not drawn by eye). Every feather is a cut plate on its own pivot: they turn edge-on
as the wing rises and shut as it falls. The persimmon: eight shells hinged at the foot round a lamp in rings."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.argv += ['style=metal', 'what=bird'] + ([] if any(a.startswith('n=') for a in sys.argv) else ['n=40'])
exec(open(HERE + '/model.py').read().split("if WHAT == 'bird':\n    r = magpie")[0])
import bmesh
from mathutils import Euler
SPIN0, TA, TB, SW0, SWL, BURST = [float(v) for v in os.environ['TIMES'].split(',')]
LAND = SPIN0 + TA + TB; X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1)); tau_ = 2 * math.pi; deg = math.radians


def lin(a, b, n): return [a + (b - a) * i / (n - 1) for i in range(n)]


def metal(name, rgb, rough, aniso=0):
    m, n, l, b = material(name); b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Metallic'].default_value = 1; b.inputs['Roughness'].default_value = rough; b.inputs['Anisotropic'].default_value = aniso
    return m


M.update(silver=metal('silver', (.90, .90, .89), .16), satin=metal('satin', (.62, .63, .65), .30, .4), gun=metal('gun', (.10, .105, .12), .26),
         copper=metal('copper', (.95, .27, .05), .24, .3), pin=metal('pin', (1., .30, .05), .16), brass=metal('brass', (.85, .58, .25), .2))
glow, gn, gl, gb = material('glow'); gb.inputs['Base Color'].default_value = (1, .8, .55, 1); gb.inputs['Emission Color'].default_value = (1, .62, .28, 1); M['glow'] = glow


# -- parts, each a mesh made once; where they stand is worked out a frame at a time

def bake(o, bevel=.003, seg=2):
    if bevel:
        q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = seg; q.limit_method = 'ANGLE'; q.angle_limit = deg(35); q.harden_normals = True
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return me


def raw(v, f, m, name='p'):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], f); me.materials.append(M[m]); me.validate()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for q in me.polygons: q.use_smooth = True
    o = bpy.data.objects.new(name, me); col.objects.link(o); return o


def prism(pts, h):
    n = len(pts)
    return [(x, y, -h / 2) for x, y in pts] + [(x, y, h / 2) for x, y in pts], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]


def slab(outline, h, m, holes=(), bevel=.003):
    """A plate cut to an outline, h thick, holes through it."""
    o = raw(*prism(outline, h), m)
    if not holes: return bake(o, bevel)
    v, f = [], []
    for hh in holes:
        a, b = prism(hh, h * 4); k = len(v); v += a; f += [tuple(i + k for i in q) for q in b]
    cut = raw(v, f, m); q = o.modifiers.new('h', 'BOOLEAN'); q.operation = 'DIFFERENCE'; q.object = cut; q.solver = 'EXACT'
    me = bake(o, bevel); bpy.data.objects.remove(cut); return me


def oblong(x0, x1, w, y=0, k=8):
    r = w / 2
    return [(x1 - r + r * math.cos(a), y + r * math.sin(a)) for a in [math.pi * (i / k - .5) for i in range(k + 1)]] + [(x0 + r + r * math.cos(a), y + r * math.sin(a)) for a in [math.pi * (i / k + .5) for i in range(k + 1)]]


def disc(r, k=40, x=0, y=0): return [(x + r * math.cos(tau_ * i / k), y + r * math.sin(tau_ * i / k)) for i in range(k)]


def feather_(w, slots, m, tip=.62):
    """Its length 1, along x: narrow at the pivot, a chisel tip, slots down its middle."""
    n = 26; up, dn = [], []
    for i in range(n):
        s = i / (n - 1); half = w / 2 * (.30 + .70 * smooth(s / .22)) * max(0, 1 - max(0, (s - tip) / (1 - tip)) ** 2.4) ** .6
        up.append((s, half * 1.12)); dn.append((s, -half * .80))
    return slab(dn + up[::-1][1:], .011, m, [oblong(a, b, w * .20, w * .10) for a, b in slots], .0028)


def gear(r, teeth, m, h=.016, spokes=5):
    t = .5 * tau_ * r / teeth; pts = []
    for i in range(teeth):
        for f, q in ((-.30, r - t * .55), (-.17, r + t * .55), (.17, r + t * .55), (.30, r - t * .55)):
            a = tau_ * (i + f) / teeth; pts.append((q * math.cos(a), q * math.sin(a)))
    holes = [disc(r * .20, 20, r * .54 * math.cos(tau_ * i / spokes), r * .54 * math.sin(tau_ * i / spokes)) for i in range(spokes)] if r > .05 else []
    return slab(pts, h, m, holes, .0018)


def rod(r, m, k=20):
    v = [(x, r * math.cos(tau_ * i / k), r * math.sin(tau_ * i / k)) for x in (0, 1) for i in range(k)]
    return bake(raw(v, [tuple(range(k)), tuple(range(k, 2 * k))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)], m), 0)


def drum(r, h, m, bevel=.004): return slab(disc(r), h, m, bevel=bevel)


def sheet(fn, u, v, h, m, bevel=.004):
    """A panel of a curved surface, h thick."""
    nu, nv = len(u), len(v); o = raw([fn(a, b) for a in u for b in v], grid(nu, nv), m)
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = h; s.offset = -1; return bake(o, bevel)


def ring(ry, rz, r, m, k=64, q=10):
    v = [(r * math.cos(tau_ * j / q), (ry + r * math.sin(tau_ * j / q)) * math.sin(tau_ * i / k), (rz + r * math.sin(tau_ * j / q)) * math.cos(tau_ * i / k)) for i in range(k) for j in range(q)]
    return bake(raw(v, [(i * q + j, i * q + (j + 1) % q, ((i + 1) % k) * q + (j + 1) % q, ((i + 1) % k) * q + j) for i in range(k) for j in range(q)], m), 0)


PARTS = {}
def part(key, me):
    o = bpy.data.objects.new(key, me); col.objects.link(o); o.rotation_mode = 'QUATERNION'; PARTS[key] = o


def axes(p, a, b, c_=None, s=(1, 1, 1)):
    c_ = c_ or a.cross(b)
    return Matrix(((a.x * s[0], b.x * s[1], c_.x * s[2], p.x), (a.y * s[0], b.y * s[1], c_.y * s[2], p.y), (a.z * s[0], b.z * s[1], c_.z * s[2], p.z), (0, 0, 0, 1)))


def along(p, q):
    d = q - p; a = d.normalized(); b = (Z if abs(a.z) < .9 else Y).cross(a).normalized(); return axes(p, a, b, s=(d.length, 1, 1))


def facing(p, n):
    """A flat part's plane set square to n."""
    n = n.normalized(); a = (Z if abs(n.z) < .9 else X).cross(n).normalized(); return axes(p, a, n.cross(a), n)


def turn(a, ax='Z'): return Matrix.Rotation(a, 4, ax)


# -- the magpie's parts

K = [(-.86, .035, .045, .07), (-.62, .02, .10, .115), (-.30, -.02, .195, .19), (.05, -.045, .262, .235), (.38, -.01, .25, .225), (.62, .055, .185, .172), (.80, .105, .152, .142), (.96, .128, .148, .138), (1.10, .118, .112, .106), (1.19, .098, .064, .060), (1.225, .090, .030, .030)]
def hull(x, a, k=1.):
    zc, hh, hw = spline(K, x); return (x, k * hw * math.sin(a), zc + k * hh * math.cos(a))


STILL = []                                                                   # what does not move in the body
def fixed(key, me, mx=None): part(key, me); STILL.append((key, mx or Matrix()))


for i, x in enumerate((-.74, -.60, -.45, -.30, -.15, .0, .15, .45, .58, .70)):
    zc, hh, hw = spline(K, x); fixed(f'rib{i}', ring(hw * .965, hh * .965, .0075, 'satin'), Matrix.Translation((x, 0, zc)))
for i, a in enumerate((62, 100, 140, 220, 260, 298)): fixed(f'long{i}', sheet(lambda x, q: hull(x, deg(a) + q, .965), lin(-.74, .70, 40), lin(-.028, .028, 3), .008, 'gun', .002))
fixed('head', sheet(lambda x, a: hull(x, a), lin(.78, 1.222, 26), lin(-math.pi, math.pi, 49), .012, 'silver'))
fixed('collar', sheet(lambda x, a: hull(x, a, 1.01), lin(.715, .765, 4), lin(-math.pi, math.pi, 49), .012, 'pin'))
fixed('spine', sheet(lambda x, a: hull(x, a), lin(-.70, .69, 44), lin(-deg(30), deg(30), 15), .012, 'silver'))
fixed('keel', sheet(lambda x, a: hull(x, a), lin(-.36, .66, 34), lin(deg(146), deg(214), 17), .012, 'silver'))
fixed('rump', sheet(lambda x, a: hull(x, a), lin(-.86, -.76, 6), lin(-math.pi, math.pi, 41), .010, 'gun'))
screw = drum(.0105, .008, 'gun', .002)
for i, (x, a) in enumerate([(x, a) for x in (-.62, -.30, .02, .34, .62) for a in (-24, 24)] + [(x, a) for x in (-.28, .15, .58) for a in (152, 208)]):
    p = Vector(hull(x, deg(a))); fixed(f'screw{i}', screw, facing(p, Vector((0, p.y, p.z - spline(K, x)[0]))))
for s in (-1, 1):
    p = Vector((1.045, s * .118, .150)); n = Vector((.22, s, .16))
    fixed(f'eye{s}', drum(.036, .020, 'gun', .003), facing(p, n)); fixed(f'iris{s}', drum(.024, .030, 'pin', .003), facing(p, n)); fixed(f'pupil{s}', drum(.015, .038, 'gun', .003), facing(p, n))
for up in (0, 1):
    n1, n2 = 14, 16; v = []
    for i in range(n1):
        q = i / (n1 - 1); r = max(.02, (1 - q) ** .72)
        for j in range(n2): a = math.pi * j / (n2 - 1); v.append((1.205 + (.225 if up else .195) * q, .046 * r * math.cos(a), (.098 if up else .090) - .026 * q ** 2 + (1 if up else -1) * (.046 if up else .030) * r * math.sin(a)))
    under = [(i * n2, (i + 1) * n2, (i + 1) * n2 + n2 - 1, i * n2 + n2 - 1) for i in range(n1 - 1)]
    fixed(f'beak{up}', bake(raw(v, grid(n1, n2) + under + [tuple(range(n2)), tuple(range((n1 - 1) * n2, n1 * n2))], 'gun'), .002))

# its drive: the gears' middles off the axis, their size, the pins' throw, the levers, the rods
GC, GR, CR, LV = .072, .070, .040, .066
SH = Vector((.30, .15, .13)); GX, GZ = .30, -.055; RL = math.hypot(SH.y - GC, SH.z - GZ) * .98
part('g1', gear(GR, 22, 'brass')); part('g-1', gear(GR, 22, 'brass')); part('big', gear(.150, 40, 'brass', .018, 6)); part('small', gear(.052, 14, 'satin', .020)); part('mid', gear(.090, 24, 'satin', .014))
fixed('shaft', rod(.010, 'gun'), along(Vector((-.45, 0, -.02)), Vector((.60, 0, -.02))))
for s in (-1, 1): part(f'rod{s}', rod(.0085, 'silver')); part(f'cpin{s}', drum(.017, .034, 'pin')); part(f'lever{s}', rod(.012, 'satin'))


def linkage(th):
    """The lever's angle for the gears' turn: its end is where the rod from the pin can reach."""
    py, pz = GC + CR * math.cos(th), GZ + CR * math.sin(th); dy, dz = py - SH.y, pz - SH.z; d = math.hypot(dy, dz)
    a = math.atan2(dz, dy) + math.acos(max(-1, min(1, (LV ** 2 + d * d - RL ** 2) / (2 * LV * d))))
    return (a + math.pi) % tau_ - math.pi, Vector((GX, py, pz)), Vector((GX, SH.y + LV * math.cos(a), SH.z + LV * math.sin(a)))


_r = [linkage(tau_ * i / 72)[0] for i in range(72)]; MID, HALF = (max(_r) + min(_r)) / 2, (max(_r) - min(_r)) / 2
print('lever swing', round(math.degrees(HALF) * 2, 1), 'degrees')

# its wings and tail
PRIM = [.80, .92, 1.0, 1.02, .99, .94, .88, .82, .77, .73]
fp, fs = feather_(.125, [(.10, .20), (.23, .33), (.36, .46), (.49, .57)], 'silver'), feather_(.19, [(.14, .30), (.36, .52), (.58, .72)], 'satin', .74)
fc, ft = feather_(.30, [(.24, .58)], 'gun', .6), feather_(.078, [(.08, .20), (.24, .36), (.40, .52), (.56, .66)], 'silver', .8)
hub, big, cap = drum(.013, .040, 'pin', .003), drum(.040, .062, 'satin', .006), drum(.020, .078, 'pin', .004)
for s in (-1, 1):
    for k in range(10): part(f'p{s}.{k}', fp); part(f'ph{s}.{k}', hub); part(f's{s}.{k}', fs); part(f'sh{s}.{k}', hub)
    for k in range(9): part(f'c{s}.{k}', fc)
    for k in range(6): part(f't{s}.{k}', ft)
    for n_ in ('a1', 'a2', 'b1', 'b2', 'h1', 'h2'): part(f'{n_}{s}', rod(.012 if n_[1] == '1' else .008, 'silver' if n_[1] == '1' else 'gun'))
    for n_ in ('J0', 'J1', 'J2'): part(f'{n_}{s}', big); part(f'{n_}c{s}', cap)
part('thub', drum(.045, .05, 'pin'))


def bird(th, fold, out):
    """Every part's place in the body, at the gears' turn th; fold 0..1 shuts the wings and tail for the change."""
    for key, mx in STILL: out[key] = mx
    a, cp, lp = linkage(th); wv = (a - MID) / HALF; v = (linkage(th + .05)[0] - a) / .05 / HALF                # -1..1, where the lever stands; how it moves
    lift = (16 - 44 * wv) * (1 - fold) + 6 * fold; rise = smooth(.5 - .6 * v)                                  # the wing swings a little wider than its lever
    for s in (-1, 1):
        out[f'g{s}'] = axes(Vector((GX, s * GC, GZ)), Y, Z, X) @ turn(th if s > 0 else math.pi - th + math.pi / 22)
        c_, l_ = Vector((GX + .022, s * cp.y, cp.z)), Vector((GX + .022, s * lp.y, lp.z))
        out[f'rod{s}'] = along(c_, l_); out[f'cpin{s}'] = facing(c_, X); out[f'lever{s}'] = along(l_, Vector((GX, s * SH.y, SH.z)))
    side = lambda x, z: axes(Vector((x, 0, z)), X, Z, -Y)
    out['big'] = side(.0, -.02) @ turn(th * .5); out['small'] = side(.202, -.02) @ turn(-th * .5 * 40 / 14 + .2); out['mid'] = side(-.24, -.02) @ turn(-th * .5 * 40 / 24 + .1)
    for s in (-1, 1):
        sh = Vector((SH.x, s * SH.y, SH.z)); hand = -6 - 30 * rise - 20 * fold
        def frame(extra):
            q = deg(lift + extra); span = Vector((.10, s * math.cos(q), math.sin(q))).normalized(); nm = span.cross(-X).normalized() * (1 if s < 0 else -1)
            back = (-X + span * span.x).normalized(); return span, back, nm
        s1, b1, n1 = frame(0); s2, b2, n2 = frame(hand); shut = 1 - .85 * fold
        el = sh + s1 * .42 + X * .02; wr = el + s2 * .36 * (1 - .7 * fold) + X * .08; ti = wr + s2 * .32 * (1 - .7 * fold)
        for n_, p, q, b in (('a', sh, el, b1), ('b', el, wr, b2), ('h', wr, ti, b2)):
            out[f'{n_}1{s}'] = along(p, q); out[f'{n_}2{s}'] = along(p + b * .034, q + b * (.034 if n_ != 'h' else .012))
        for n_, p, nn in (('J0', sh, n1), ('J1', el, n2), ('J2', wr, n2)): out[f'{n_}{s}'] = facing(p, nn); out[f'{n_}c{s}'] = facing(p, nn)
        def put(key, at, ang, L, S, B, N_, h, tw, hubkey=None):
            q = deg(ang); al = S * math.cos(q) + B * math.sin(q); sd = -S * math.sin(q) + B * math.cos(q)
            out[key] = axes(at + N_ * h, al, sd, N_, (L, L, 1)) @ turn(deg(tw), 'X')
            if hubkey: out[hubkey] = facing(at, N_)
        slat = -s * 34 * rise * (1 - fold)                                   # edge-on as the wing rises
        root = lambda f, end: wr.lerp(el, f / .45) if f < .45 else el.lerp(sh, (f - .45) / .55 * end)
        for k in range(10):
            f = k / 9; put(f'p{s}.{k}', wr.lerp(ti, 1 - f), (14 + 62 * f ** .9) * shut + 88 * (1 - shut), PRIM[k], s2, b2, n2, -.016 - .004 * k, slat, f'ph{s}.{k}')
            put(f's{s}.{k}', root(f, .88), 80 + 14 * f, .70 - .10 * f, s1, b1, n1, -.055 - .003 * k, slat * .8, f'sh{s}.{k}')
        for k in range(9): f = k / 8; put(f'c{s}.{k}', root(f, .86) + b1 * .03, 76 + 16 * f, .30, s1, b1, n1, .020 - .002 * k, slat * .5)
        fan = (3.6 + 1.2 * rise) * (1 - .8 * fold)
        for k in range(6):
            q = deg(s * (1.4 + fan * k)); al = Vector((-math.cos(q), math.sin(q), .02)).normalized(); L = 1.62 - .20 * k
            out[f't{s}.{k}'] = axes(Vector((-.80, 0, .045 - .011 * k + (.004 if s > 0 else 0))), al, Z.cross(al).normalized(), None, (L, L, 1))
    out['thub'] = Matrix.Translation((-.80, 0, .035))


# -- the persimmon's parts

def surf(t, a):
    lobe = 1 + .045 * math.cos(4 * a) * math.sin(t) ** 1.5 - .022 * math.exp(-((math.cos(4 * a) + 1) / .22) ** 2) * math.sin(t); r = math.sin(t) ** .86 * lobe
    ct = math.cos(t); return Vector((r * math.cos(a), r * math.sin(a), .73 * math.copysign(abs(ct) ** .84, ct) - .15 * math.exp(-(t / .42) ** 2) + .05 * math.exp(-((math.pi - t) / .3) ** 2)))


T0, T1, HA = .34, 2.72, tau_ / 8
for k in range(8):
    a0 = HA * k; q = HA / 2 - .017
    part(f'shell{k}', sheet(lambda t, a: surf(t, a0 + a), lin(T0, 1.86, 30), lin(-q, q, 17), .034, 'copper', .007))
    part(f'shelb{k}', sheet(lambda t, a: surf(t, a0 + a), lin(1.90, T1, 20), lin(-q, q, 17), .034, 'copper', .007))
    part(f'arm{k}', sheet(lambda t, a: surf(t, a0 + a / max(.2, math.sin(t))) * .925, lin(.7, T1 + .1, 30), lin(-.035, .035, 3), .022, 'gun', .004))
    part(f'hinge{k}', drum(.032, .11, 'silver')); part(f'ss{k}', drum(.021, .018, 'silver', .004)); part(f'sb{k}', drum(.021, .018, 'silver', .004)); part(f'sm{k}', drum(.021, .018, 'silver', .004))
part('crown', gear(.36, 48, 'satin', .035, 8)); part('foot', drum(.30, .05, 'gun')); part('mast', rod(.030, 'satin')); part('stem', gear(.060, 20, 'gun', .17)); part('stemcap', drum(.040, .20, 'silver'))
bpy.ops.mesh.primitive_uv_sphere_add(radius=.20, segments=48, ring_count=24); o = bpy.context.object; me = o.data; me.materials.append(glow)
for q in me.polygons: q.use_smooth = True
bpy.data.objects.remove(o); part('lamp', me)
for k in range(3): part(f'gim{k}', ring(.31 + .055 * k, .31 + .055 * k, .013, ('silver', 'brass', 'satin')[k]))


def leaf(s, q):
    x = .02 + .66 * s; half = .34 * math.sin(math.pi * min(1, .20 + .80 * s) ** 1.25) ** .8 if s < 1 else .004; y = q * half
    p = surf(math.asin(min(.98, math.hypot(x, y) / 1.02) ** (1 / .86)), math.atan2(y, x)); return Vector((x, y, p.z + .055 + .10 * s ** 3 + .05 * abs(q) * s))


_l = sheet(leaf, lin(0, 1, 26), lin(-1, 1, 13), .016, 'silver', .004); _v = sheet(lambda s, q: leaf(s, q * .055) + Z * .014, lin(.05, .93, 22), lin(-1, 1, 3), .012, 'gun', .002)
for k in range(4): part(f'leaf{k}', _l); part(f'vein{k}', _v); part(f'lp{k}', drum(.030, .16, 'pin'))
lampl = bpy.data.lights.new('in', 'POINT'); lampl.color = (1, .55, .22); lampl.shadow_soft_size = .2; lo = bpy.data.objects.new('in', lampl); col.objects.link(lo)


def kam(open_, t, out):
    for k in range(8):
        a = HA * k; h = surf(T1, a) * .97; ax = Vector((-math.sin(a), math.cos(a), 0)); R_ = Matrix.Translation(h) @ Matrix.Rotation(deg(58) * open_(k), 4, ax) @ Matrix.Translation(-h)
        out[f'shell{k}'] = R_; out[f'shelb{k}'] = R_; out[f'arm{k}'] = R_; out[f'hinge{k}'] = facing(h + Vector((0, 0, .02)), ax)
        for n_, t_ in (('ss', 1.74), ('sm', 2.02), ('sb', T1 - .28)):
            p = surf(t_, a); nn = (surf(t_ + .02, a) - surf(t_ - .02, a)).cross(surf(t_, a + .02) - surf(t_, a - .02)); out[f'{n_}{k}'] = R_ @ facing(p, nn if nn.dot(p) > 0 else -nn)
    m_ = open_(0); up = Matrix.Translation((0, 0, .10 * m_)); foot = Vector((0, 0, -.66))
    out['crown'] = Matrix.Translation((0, 0, .50 + .10 * m_)) @ turn(m_ * 2.4); out['foot'] = Matrix.Translation(foot); out['mast'] = along(foot, Vector((0, 0, .52 + .10 * m_)))
    out['stem'] = up @ Matrix.Translation((0, 0, .66)); out['stemcap'] = up @ Matrix.Translation((0, 0, .68)); out['lamp'] = Matrix.Translation((0, 0, -.05))
    for k in range(3): out[f'gim{k}'] = Matrix.Translation((0, 0, -.05)) @ Matrix.Rotation(t * (2.2, -1.7, 1.3)[k] + k, 4, 'XYZ'[k]) @ Matrix.Rotation(1.57 * (k == 2), 4, 'Y')
    for k in range(4):
        L = up @ turn(math.pi / 4 + math.pi / 2 * k); h = Vector((.10, 0, .60)); R_ = L @ Matrix.Translation(h) @ Matrix.Rotation(-deg(46) * m_, 4, 'Y') @ Matrix.Translation(-h)
        out[f'leaf{k}'] = R_; out[f'vein{k}'] = R_; out[f'lp{k}'] = L @ facing(Vector((.13, 0, .60)), Y)


# -- the film

def back_out(x, s=1.1): x = min(1, max(0, x)); return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2
def place(loc, rot, size, order='XYZ'): return Matrix.Translation(loc) @ Euler(rot, order).to_matrix().to_4x4() @ Matrix.Scale(size, 4)
SWAP = SPIN0 + TA


def state(t):
    """Every part's place at t, and how bright the lamp is."""
    out = {}; go = 1 - (1 - min(1, t / 1.30)) ** 3; f = min(1, max(0, (t - SPIN0) / TA)); fold = smooth(f / .85)
    if t < SWAP + .10:
        b = {}; bird(tau_ * (min(t, SPIN0 + .2) / .66) + 2.2, fold, b); size = .65 * (1 - .55 * smooth(f)) * (1 - smooth((t - SWAP) / .10))
        R_ = place(((-2.35 * (1 - go) + .13) * (1 - fold), 0, .02 + .10 * (1 - go) + .02 * math.sin(t * 7.85) + .08 * fold), (deg(44 + 540 * f ** 2.2), deg(-10) * (1 - fold), deg(-21) * (1 - fold)), max(size, 1e-4))
        for k, m_ in b.items(): out[k] = R_ @ m_
    if t > SPIN0 + TA * .45:
        home = back_out((t - SWAP) / TB); come = smooth((t - SPIN0 - TA * .45) / (TA * .60)); v = min(1, max(0, (t - SW0) / SWL))
        def open_(k):
            shut = 1 - smooth((t - SWAP + .06 - .012 * k) / (TB * .85)); beat = max(0, math.sin(tau_ * (.9 * v + 2.1 * v ** 2.2))) ** 2 * .16 * v ** .5
            return max(shut * .80, beat + .95 * smooth((v - .72) / .28) ** 1.6)
        u = max(0, t - LAND + .4); q = {}; kam(open_, t, q); spun = 36 - 400 * (1 - home) if t >= SWAP else -364 - 900 * (SWAP - t)
        R_ = place((0, 0, .12), (deg(spun), deg(-7), deg(20 + 34 * u * u / (u + .5))), max(1e-4, .70 * come * (1 + .10 * v ** 2)), 'ZXY')
        for k, m_ in q.items(): out[k] = R_ @ m_
        out['*'] = (2.2 + 3 * (1 - smooth((t - SWAP) / .4)) + 5 * v ** 2 + 90 * smooth((v - .70) / .30) ** 2, R_ @ Vector((0, 0, -.05)))
    return out


k = sc.camera.data; k.lens = get('lens', 85); sc.camera.location.x, sc.camera.location.z = get('cx', 0), get('cz', 0)
sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 1; sc.render.motion_blur_position = 'START'
w.node_tree.nodes['Background'].inputs[1].default_value = 1.15
area((-1.5, 4, 4.5), (0, 0, .2), 2, 380); area((5, -1.5, 2.5), (0, 0, 0), .7, 170, (1, .93, .82), 6); area((-5, -3, 1), (0, 0, 0), .6, 190, (.86, .92, 1), 6)
area((0, -6, 5), (0, 0, 0), 5, 200, sy=.8); area((1, -5, -4), (0, 0, 0), 3, 110, (1, .9, .8)).visible_glossy = False
frames = [int(v) for v in A['only'].split(',')] if 'only' in A else range(int(BURST * 24) + 4); os.makedirs(A['out'], exist_ok=True)
for i in frames:
    f = f"{A['out']}/all-{i:03d}.png"
    if os.path.exists(f): continue
    a, b = state(max(0, i / 24 - .25 / 24)), state(i / 24 + .25 / 24)
    for k, o in PARTS.items():
        o.animation_data_clear(); on = k in a and k in b; o.hide_render = not on
        if not on: continue
        q0 = None
        for fr, m_ in ((10, a[k]), (11, b[k])):
            l_, q_, s_ = m_.decompose()
            if q0 and q0.dot(q_) < 0: q_.negate()
            q0 = q_; o.location, o.rotation_quaternion, o.scale = l_, q_, s_
            for n_ in ('location', 'rotation_quaternion', 'scale'): o.keyframe_insert(n_, frame=fr)
    lamp = a.get('*'); lo.hide_render = not lamp
    if lamp: gb.inputs['Emission Strength'].default_value = lamp[0]; lampl.energy = lamp[0] * 2.2; lo.location = lamp[1]
    sc.frame_set(10); sc.render.filepath = os.path.abspath(f); bpy.ops.render.render(write_still=True)
