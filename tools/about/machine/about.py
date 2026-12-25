"""About's film with the opening's machines: python about.py out=DIR [only=4,12] [n=32] [w=2880 h=1800 | w=1040 h=2250, a phone's, with its own staging]
The machines are tools/opening/machine's; every line of About's story keeps its words and gets one picture.

  0.0  the magpie from the front, close, opening its wings                Hi, I'm Kyuri.
  1.6  the view flies back; others rush past and fall in around it        I grew up in a village full of magpies.
  3.8  it folds into a hub; four leaves click open, the last in copper    Back home, they bring good luck.
  5.8  the clover tips over and is the persimmon's own calyx              Every fall, we left the last persimmons on the tree for them.
  8.9  the shells open on the light; one magpie comes to it               Something sweet, saved for someone else.
 10.8  the cursor selects it and pulls it apart, every part in order      That's how I design.
 12.7  it snaps shut; four works lock in either side                      I'll make your products
 14.35 they go into it, dark, and the lamp is the pop"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); os.environ['TIMES'] = open(HERE + '/../../opening/machine/times.txt').read().strip()
_file, __file__ = __file__, HERE + '/../../opening/machine/mech.py'
exec(open(__file__).read().split('# -- the film')[0]); __file__ = _file
FPS = 24; BURST = 14.35; TALL = sc.render.resolution_y > sc.render.resolution_x


def track(*keys):
    """Through (time, value) keys, never past them (monotone cubic)."""
    T, V_ = [k[0] for k in keys], [k[1] for k in keys]; n = len(T); d = [(V_[i + 1] - V_[i]) / (T[i + 1] - T[i]) for i in range(n - 1)]
    m = [0.] + [0. if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [0.]
    def at(t):
        if t <= T[0]: return V_[0]
        if t >= T[-1]: return V_[-1]
        i = max(j for j in range(n - 1) if T[j] <= t); h = T[i + 1] - T[i]; s = (t - T[i]) / h
        return (2 * s ** 3 - 3 * s * s + 1) * V_[i] + (s ** 3 - 2 * s * s + s) * h * m[i] + (3 * s * s - 2 * s ** 3) * V_[i + 1] + (s ** 3 - s * s) * h * m[i + 1]
    return at


def place(loc, rot, size, order='XYZ'): return Matrix.Translation(loc) @ Euler([deg(v) for v in rot], order).to_matrix().to_4x4() @ Matrix.Scale(max(size, 1e-4), 4)
def settle(x, k=1.): return 0 if x <= 0 else 1 - math.exp(-9 * x * k) * math.cos(26 * x * k)                 # a click: there at once, a small ring after
def knock(t, at): return 0 if t < at else math.exp(-11 * (t - at)) * math.sin(58 * (t - at))


# -- parts of its own: the clover, the four works, the flock

def heart(s, q):
    """A clover's leaf: s from its hinge out, q across; cupped, notched at its end."""
    a = q * deg(41); R = .97 * (1 - .27 * math.exp(-(abs(q) / .24) ** 1.5)) * (1 - .40 * abs(q) ** 7); u = s ** .9 * R
    return Vector((.09 + u * math.cos(a), u * math.sin(a) * (1 - .10 * (1 - s)), .13 * abs(q) ** 1.6 * s - .05 * s * s))


for k in range(4):
    c_ = 'copper' if k == 3 else 'silver'
    for h_ in (-1, 1): part(f'cl{k}.{h_}', sheet(heart, lin(.02, 1, 30), lin(.035, 1, 12) if h_ > 0 else lin(-1, -.035, 12), .022, c_ if k == 3 or h_ > 0 else 'satin', .005))
    part(f'clv{k}', sheet(lambda s, q: heart(s, q * .035) + Z * .012, lin(.05, .93, 20), lin(-1, 1, 3), .020, 'gun', .002)); part(f'clp{k}', rod(.026, 'pin' if k == 3 else 'gun'))
part('clhub', gear(.105, 22, 'gun', .07, 5)); part('clcap', drum(.055, .11, 'pin')); part('clstem', sheet(lambda s, a: Vector((.16 * s * s + (.026 - .008 * s) * math.cos(a), -.06 - 1.12 * s, -.10 * s + (.026 - .008 * s) * math.sin(a))), lin(0, 1, 24), lin(0, tau_, 13), .006, 'satin', 0))


def paint(name, rgb, rough=.28, glowing=0):
    m, n, l, b = material(name); b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = .5 if name == 'cobalt' else 0; b.inputs['Coat Roughness'].default_value = .08
    if glowing: b.inputs['Emission Color'].default_value = (*rgb, 1); b.inputs['Emission Strength'].default_value = glowing
    M[name] = m


paint('cobalt', (.018, .075, .52)); paint('white', (.86, .86, .84)); paint('lime', (.72, .86, .06), .3, .5); paint('red', (.50, .002, .022), .45); paint('sun', (1, .90, .66), .4, 3.2); paint('amber', (.90, .56, .01), .35, .35)


def box_(w, h, r, k=8): return [(sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [deg(a0 + 90 * i / k) for i in range(k + 1)]]


def keycap():
    rings = [(.62, .10, 0), (.62, .10, .05), (.50, .10, .30), (.46, .10, .335), (.40, .09, .325), (.20, .06, .305), (.02, .009, .30)]; v = []; f = []
    for w_, r, z in rings: v += [(x, y + .02 * (z > .2), z) for x, y in box_(w_, w_, r)]
    n = len(box_(1, 1, .1))
    for j in range(len(rings) - 1): f += [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for i in range(n)]
    return bake(raw(v, f + [tuple(range(n))[::-1], tuple(range((len(rings) - 1) * n, len(rings) * n))], 'cobalt'), 0)


def letter(ch, size, h, m):
    cu = bpy.data.curves.new(ch, 'FONT'); cu.body = ch; cu.font = bpy.data.fonts.load(os.path.abspath(A.get('font', HERE + '/../../../site/public/fonts/dm-serif-display-400.woff2'))); cu.size = size; cu.extrude = h / 2; cu.bevel_depth = .006; cu.bevel_resolution = 2; cu.resolution_u = 10
    o = bpy.data.objects.new(ch, cu); col.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
    xs, ys = [q.co.x for q in me.vertices], [q.co.y for q in me.vertices]; mx, my = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
    for q in me.vertices: q.co.x -= mx; q.co.y -= my
    me.materials.clear(); me.materials.append(M[m]); return me, max(xs) - mx, max(ys) - my


GROUPS = {'clack': [], 'R': [], 'lamp_': [], 'poster': []}
def of(g, key, me, mx=None): part(key, me); GROUPS[g].append((key, mx or Matrix()))
of('clack', 'ck', keycap()); of('clack', 'ckc', letter('C', .30, .03, 'white')[0], Matrix.Translation((0, .02, .315)))
r_, rx, ry = letter('R', .98, .12, 'silver'); of('R', 'Rr', r_)
pt = slab(box_(.062, .062, .006, 2), .20, 'lime', bevel=.004)
for i, (x, y) in enumerate(((-1, 1), (-1, -1), (-.12, -1), (.12, 1), (.97, -.93), (.30, -.02))): of('R', f'Rp{i}', pt, Matrix.Translation((x * rx, y * ry, 0)))
of('lamp_', 'lf', slab(box_(.62, .62, .13), .16, 'satin', [disc(.245, 48)], .012)); of('lamp_', 'ld', drum(.243, .13, 'sun', .01))
for i in range(5): of('lamp_', f'lb{i}', slab(oblong(-.30 + .012 * abs(i - 2) ** 2, .30 - .012 * abs(i - 2) ** 2, .038), .24, 'amber', bevel=.006), Matrix.Translation((0, -.365 - .043 * i, 0)))
rays = [[(x * math.cos(a) - y * math.sin(a), .10 + x * math.sin(a) + y * math.cos(a)) for x, y in oblong(.095, .205, .034)] for a in [tau_ * i / 12 for i in range(12)]] + [[(y, -x) for x, y in oblong(.21, .33, .030, -.17 + .085 * i)] for i in range(5)]
of('poster', 'po', slab(box_(.60, .82, .02, 3), .045, 'red', rays, .003)); of('poster', 'pb', slab(box_(.59, .81, .02, 3), .012, 'silver'), Matrix.Translation((0, 0, -.045)))
for k in range(8): PARTS[f'arm{k}'].data.materials[0] = M['satin']
PARTS['foot'].data.materials[0] = M['satin']
FACE = Matrix.Rotation(math.pi / 2, 4, 'X')                                   # a flat thing's face to the camera
WORKS = [('clack', -2.02, .16, (38, 0, -20), 13.02), ('R', -1.26, .16, (0, 0, -16), 12.92), ('lamp_', 1.26, .16, (0, 0, 16), 12.97), ('poster', 2.02, .16, (0, 0, 20), 13.07)]
if TALL: WORKS = [('clack', -.56, 1.20, (38, 0, -14), 12.92), ('R', .56, 1.20, (0, 0, 14), 12.97), ('lamp_', -.56, -.98, (0, 0, -14), 13.02), ('poster', .56, -.98, (0, 0, 14), 13.07)]   # two over two

b0 = {}; bird(0, 0, b0); BIRD = list(b0)
#        x      y     z    beat  comes from the near left or passes the camera
FLOCK = [(-1.95, 2.0, .86, .1), (2.25, 2.6, .84, .55), (-2.35, 3.4, -.30, .75), (2.30, 2.2, -.42, .3), (.75, 9.0, 1.48, .9), (-1.0, 11, 1.62, .4), (4.3, 10, .72, .15), (-4.6, 10.5, .62, .62), (1.7, 10, -1.02, .8), (-1.5, 8.5, -1.05, .25)]
if TALL: FLOCK = [(-.78, 2.0, 1.42, .1), (.72, 2.6, 1.86, .55), (-.70, 3.4, -.72, .75), (.85, 2.2, -1.02, .3), (.95, 9.0, 1.60, .9), (-1.2, 11, 2.60, .4), (1.35, 10, -.62, .15), (-1.5, 10.5, .62, .62), (.35, 10, -2.0, .8), (-1.5, 8.5, -1.95, .25)]
NEAR = [(-5.2, .62, 1.62, .2), (-6.2, .70, 1.90, .6)]                        # these two only pass, close to the lens
PASS = [(1.6, .80, 6.35, .1), (-1.7, .02, 6.75, .5), (2.4, -.30, 7.15, .8), (1.9, 1.05, 7.55, .3), (-1.5, .72, 7.85, .65)]   # past the persimmon: depth, height, when at the middle, beat
if TALL: PASS = [(y, z * 1.7 - .1, at, ph) for y, z, at, ph in PASS]
SETS = max(len(FLOCK) + len(NEAR), len(PASS))
for j in range(SETS):
    for k in BIRD: part(f'{k}@{j}', PARTS[k].data)
part_bird2 = [f'{k}@0' for k in BIRD]

TOP = min((linkage(tau_ * i / 360)[0], tau_ * i / 360) for i in range(360))[1]
SHUT, CLICK4 = 6.50, [4.10, 4.28, 4.46, 4.84]; FRUIT = [6.95, 7.35, 7.75, 8.15, 8.55]; OPEN_, BACK = 11.42, 12.66
turns = track((0, -.55), (.30, -.30), (.62, .02), (.92, .52), (1.35, 1.0), (1.62, 1.5), (2.05, 2.0), (2.5, 2.6), (3.0, 3.25), (3.5, 3.95), (3.8, 4.4))
byaw = track((0, -97), (.62, -84), (1.5, -62), (2.05, -24), (3.5, -21), (3.8, 0)); broll = track((0, -16), (.62, 4), (1.5, 10), (2.05, 46), (2.8, 40), (3.5, 44), (3.70, 20), (4.05, -330))
bpitch = track((0, 10), (.62, -6), (1.5, -4), (2.05, -12), (3.5, -8), (3.8, 0)); bfold = track((0, .55), (.55, 0), (3.52, 0), (3.80, 1)); bsize = track((0, .65), (3.52, .65), (3.80, .36), (3.95, .001))
bz = track((0, .05), (1.5, .10), (2.05, .20), (2.8, .14), (3.5, .20), (3.8, .16)); lens = track((0, 330), (.45, 250), (.62, 235), (1.0, 165), (1.5, 122), (2.05, 85), (5.7, 85), (6.4, 88), (10.7, 90), (11.3, 85), (13.9, 85), (14.25, 97), (BURST, 80), (14.7, 70))
aim = track((0, 1), (.62, 1), (1.5, .25), (2.05, 0))
tilt = track((3.7, 84), (5.62, 78), (6.12, 30), (6.5, 36), (8.75, 34), (9.2, 24), (10.65, 26), (11.0, 34), (11.40, 38), (12.6, 41), (12.80, 34), (14.4, 36))
roll = track((3.7, 0), (5.62, 0), (6.1, -14), (6.5, -7), (10.65, -7), (11.05, 70), (11.5, 76), (12.58, 76), (12.80, -7))
spin = track((3.72, 900), (4.06, 372), (4.30, 360), (4.84, 352), (5.55, 340), (5.80, 250), (6.12, -160), (SHUT - .02, -404), (6.65, -396), (6.8, -395))
size = track((3.70, .001), (3.98, .86), (4.10, .82), (4.84, .82), (5.55, .88), (6.05, .66), (6.4, .74), (SHUT, .71), (8.7, .75), (9.4, .70), (10.65, .70), (11.1, .60), (11.45, .60), (11.86, .55), (12.55, .55), (12.78, .66), (13.86, .66), (14.10, .90), (14.22, .78), (14.31, .76), (14.40, 1.12), (14.65, 1.5))
fz = track((3.7, .16), (5.5, .16), (6.5, .20), (8.8, .18), (10.6, .10), (11.1, .20), (12.6, .20), (12.8, .14), (14.4, .06))
petal = track((SHUT + .02, 0), (8.88, 0), (9.28, .60), (9.46, .54), (10.5, .58), (10.80, 0), (14.26, 0), (14.36, .85), (14.56, 1.45))
apart = track((OPEN_, 0), (11.86, 1.07), (12.02, 1.0), (12.56, 1.02), (BACK, 0))
if TALL:                                                                      # pulled apart upwards, not across
    roll = track((3.7, 0), (5.62, 0), (6.1, -14), (6.5, -7), (10.65, -7), (11.4, -10), (12.58, -10), (12.80, -7))
    tilt = track((3.7, 84), (5.62, 78), (6.12, 30), (6.5, 36), (8.75, 34), (9.2, 24), (10.65, 26), (11.40, 30), (12.6, 33), (12.80, 34), (14.4, 36))
    fz = track((3.7, .16), (5.5, .16), (6.5, .20), (8.8, .14), (9.3, -.12), (10.6, -.10), (11.1, .10), (11.45, .10), (11.86, -.05), (12.55, -.05), (12.8, .10), (14.4, .06)); near = track((0, .72), (.62, .72), (1.5, .88), (2.05, 1))
    size_ = size; size = lambda t: size_(t) * track((3.7, .92), (11.45, .92), (11.86, .98), (12.55, .98), (12.8, .92), (13.86, .92), (14.31, .92), (14.4, 1))(t)
dim = track((0, .02), (.40, .8), (.7, 1), (13.90, 1), (14.10, .16), (14.27, .10), (BURST, 1))
lampe = track((SHUT - .5, 7), (6.8, 3), (8.8, 3), (9.25, 16), (10.4, 16), (10.8, 4), (11.5, 4), (11.9, 9), (12.5, 9), (12.7, 4), (13.85, 5), (14.05, .3), (14.25, .02), (14.36, 130))
heat = track((SHUT, 6), (8.8, 6), (9.25, 60), (10.4, 60), (10.8, 8), (13.85, 10), (14.1, .1), (14.25, .1), (14.36, 280))


def another(j, th, m_, out, fold=0):
    q = {}; bird(th, fold, q)
    for k, v in q.items(): out[f'{k}@{j}'] = m_ @ v


def state(t):
    """Every part's place at t; the lamp; the camera."""
    out = {}; cam_ = [0, 0, lens(t) * (near(t) if TALL else 1)]
    if t < 3.95:
        b = {}; bird(TOP + tau_ * turns(t), bfold(t), b); R_ = place((.10 * smooth((t - 1.4) / .8) * (1 - smooth((t - 3.5) / .3)), 0, bz(t)), (broll(t), bpitch(t), byaw(t)), bsize(t) * (.80 if TALL else 1))
        for k, m_ in b.items(): out[k] = R_ @ m_
        g = R_ @ Vector((.86, 0, .10)); cam_[0], cam_[1] = g.x * aim(t), g.z * aim(t)
    if 1.45 < t < 4.35:                                                       # the village
        for j, (x, y, z, ph) in enumerate(FLOCK):
            go = min(1, max(0, (t - 1.55 - .055 * j) / .75)); go = 1 - (1 - go) ** 3; off = max(0, t - 3.45 - .025 * j)
            far = (12 + y) / 12; X_ = x - (4.2 * far + .8) * (1 - go) + .10 * (t - 2.6) + 14 * off ** 2.2; sz = (.36 if y < 5 else .42) * (.82 if TALL else 1)
            if go > 0 and X_ < 3.6 * far + 1: another(j, tau_ * (ph + (t - 1.5) * (1.55 + .15 * math.sin(j * 2.3))), place((X_, y - 1.6 * (1 - go), z + .05 * math.sin(3 * t + j)), (36 + 8 * math.sin(j * 1.7), -8 + 5 * math.sin(j), -20 + 7 * math.sin(j * 3.1)), sz), out)
        for j, (y, z, at, ph) in enumerate(NEAR):
            X_ = (t - at) * 9.5
            if abs(X_) < 3: another(len(FLOCK) + j, tau_ * (ph + t * 1.3), place((X_, y, z), (44, -8, -16), .62), out)
    if t > 3.72:                                                              # the hub, the clover, the persimmon: one thing on one axis
        clicks = 45 * sum(settle(t - q, 1.25) for q in FRUIT) + 9 * smooth((t - 8.9) / 1.6) * 2 + 40 * smooth((t - 12.7) / 1.6)
        kn = knock(t, SHUT) + .8 * knock(t, BACK + .02) + .5 * knock(t, CLICK4[3])
        R_ = place((0, 0, fz(t) - .05 * kn), (tilt(t) + 3 * kn, roll(t), spin(t) + clicks), size(t) * (1 + .06 * kn), 'ZXY')
        gone = smooth((t - 5.74) / .34)                                       # the clover's leaves draw in as the calyx comes out of them
        if gone < 1:
            C = R_ @ Matrix.Translation((0, 0, .62 * smooth((t - 5.6) / .4)))
            for k, q in enumerate(CLICK4):
                up = settle(t - q + .06, 1.1); m_ = C @ turn(deg((135, 45, 225, 315)[k])) @ Matrix.Translation((.07, 0, 0)) @ turn(-deg(97) * (1 - up) + deg(5), 'Y') @ Matrix.Diagonal((1 - .55 * gone, 1 - .55 * gone, 1, 1)) @ Matrix.Scale(max(1e-3, smooth((t - 3.72) / .2) * (1 - smooth((t - 5.98) / .1))), 4)
                for n_ in ('.-1', '.1'): out[f'cl{k}{n_}'] = m_
                out[f'clv{k}'] = m_; out[f'clp{k}'] = m_ @ Matrix.Translation((0, -.06, 0)) @ turn(math.pi / 2) @ Matrix.Diagonal((.12, 1, 1, 1))
            out['clhub'] = C @ turn(t * 1.5); out['clcap'] = C; st = smooth((t - 4.0) / .3) * (1 - smooth((t - 5.55) / .22))
            if st > .01: out['clstem'] = C @ turn(deg(-8)) @ Matrix.Scale(st, 4)
        if t > 5.80:
            def open_(k):
                if t < SHUT + .1: return max(0, track((5.80, .4), (6.14, 1.12), (6.26, 1.05), (SHUT, 0))(t + .010 * (7 - k)))
                leak = max((.07 + .012 * n) * math.exp(-9 * (t - q)) * smooth((t - q) / .05) if t > q else 0 for n, q in enumerate(FRUIT))
                return petal(t - .016 * k * (8.8 < t < 11)) + leak
            q = {}; kam(open_, t * 1.6, q); e = apart(t); come = smooth((t - 5.80) / .26); grow = smooth((t - 5.84) / .24)
            for k, m_ in q.items():
                if e:
                    s_ = {'stem': 3.0, 'leaf': 2.45, 'vein': 2.45, 'lp': 2.45, 'crow': 1.82, 'shell': 1.12, 'sm': 0, 'ss': 1.12, 'sb': -1.10, 'shelb': -1.10, 'foot': -2.45, 'hinge': -2.0}.get(k if k in ('foot',) else k[:4] if k[:4] in ('stem', 'leaf', 'vein', 'crow') else k.rstrip('0123456789'), 0)
                    if k == 'stemcap': s_ = 3.4
                    if k == 'mast': m_ = Matrix.Translation((0, 0, .15)) @ Matrix.Diagonal((.35, .35, 1 + 3.5 * e, 1)) @ Matrix.Translation((0, 0, -.15)) @ m_
                    if k.startswith('arm'): s_ = -1.68
                    m_ = Matrix.Translation((0, 0, s_ * e)) @ m_
                w_ = grow if k[:4] in ('leaf', 'vein', 'stem') or k.startswith('lp') else come
                out[k] = R_ @ m_ if w_ > .999 else R_ @ Matrix.Translation((0, 0, .5 * (k[:4] in ('leaf', 'vein')))) @ Matrix.Scale(max(1e-3, w_), 4) @ Matrix.Translation((0, 0, -.5 * (k[:4] in ('leaf', 'vein')))) @ m_
            flash = max(math.exp(-8 * (t - q_)) * smooth((t - q_) / .05) * 3 if t > q_ else 0 for q_ in FRUIT)
            out['*'] = (max(.02, lampe(t) + flash), heat(t), R_ @ Vector((0, 0, -.05)))
        cam_[0] += .020 * kn; cam_[1] -= .030 * kn
    if 5.9 < t < 9.6:                                                         # they pass it, before and behind
        for j, (y, z, at, ph) in enumerate(PASS):
            X_ = (t - at) * 2.7 + .25 * math.sin((t - at) * 2)
            if abs(X_) < 4.2: another(j, tau_ * (ph + t * 1.6), place((X_, y, z + .06 * math.sin(4 * t + j)), (40, -8, -20), .30 if TALL else .36), out)
    if 8.75 < t < 11.2:                                                       # the one it is saved for
        j = SETS - 1; come = 1 - (1 - min(1, max(0, (t - 8.8) / .8))) ** 3; go = max(0, t - 10.40)
        another(j, tau_ * (t * 1.75), place((-3.6 + (3.42 if TALL else 2.22) * come + .5 * go + 16 * go ** 2.2, .15 + 1.6 * smooth(go / .3), (1.30 if TALL else .40) + .30 * (1 - come) + .05 * math.sin(5 * t) + 1.3 * go), (30, -12 - 14 * smooth(go / .3), -24), .44), out)
    if 12.85 < t < 14.12:                                                     # the works, each locked in with a click
        for g, x, z, rot, at in WORKS:
            u = settle(t - at, .9); s_ = min(1.15, u) * (.80 if TALL else .92); inn = smooth((t - 13.82) / .24)
            if u <= 0 or inn >= 1: continue
            m_ = Matrix.Translation((x * (1 - inn) * (.80 + .20 * u), -.2 * (1 - inn), z * (1 - inn) + .1 * inn)) @ Euler([deg(v) for v in (0, 0, rot[2] - 110 * (1 - u) + 4 * (t - 13.4))]).to_matrix().to_4x4() @ Matrix.Rotation(deg(-rot[0]) if rot[0] else 0, 4, 'X') @ FACE @ Matrix.Scale(max(1e-3, s_ * (1 - inn)), 4)
            for k, l_ in GROUPS[g]: out[k] = m_ @ l_
    out['cam'] = cam_; return out


sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 1; sc.render.motion_blur_position = 'START'; sc.render.use_persistent_data = True
back = w.node_tree.nodes['Background']
LIGHTS = [area((-1.5, 4, 4.5), (0, 0, .2), 2, 380), area((5, -1.5, 2.5), (0, 0, 0), .7, 170, (1, .93, .82), 6), area((-5, -3, 1), (0, 0, 0), .6, 190, (.86, .92, 1), 6), area((0, -6, 5), (0, 0, 0), 5, 200, sy=.8), area((1, -5, -4), (0, 0, 0), 3, 110, (1, .9, .8)), area((0, 3, 7), (0, 6, 0), 7, 170, (.9, .95, 1), 5)]
LIGHTS[-2].visible_glossy = False; POWER = [o.data.energy for o in LIGHTS]; cam = sc.camera
from bpy_extras.object_utils import world_to_camera_view
frames = [int(v) for v in A['only'].split(',')] if 'only' in A else range(int((BURST + .20) * FPS) + 1); os.makedirs(A['out'], exist_ok=True)
for o in PARTS.values(): o.hide_render = True
was = set()
for i in frames:
    f = f"{A['out']}/all-{i:03d}.png"
    if os.path.exists(f): continue
    a, b = state(max(0, i / FPS - .25 / FPS)), state(i / FPS + .25 / FPS); now = {k for k in PARTS if k in a and k in b}
    for k in was - now: PARTS[k].animation_data_clear(); PARTS[k].hide_render = True
    was = now
    for k in now:
        o = PARTS[k]; o.animation_data_clear(); o.hide_render = False; q0 = None
        for fr, m_ in ((10, a[k]), (11, b[k])):
            l_, q_, s_ = m_.decompose()
            if q0 and q0.dot(q_) < 0: q_.negate()
            q0 = q_; o.location, o.rotation_quaternion, o.scale = l_, q_, s_
            for n_ in ('location', 'rotation_quaternion', 'scale'): o.keyframe_insert(n_, frame=fr)
    cam.animation_data_clear(); cam.data.animation_data_clear()
    for fr, s_ in ((10, a), (11, b)):
        cam.location = (s_['cam'][0], -12, s_['cam'][1]); cam.data.lens = s_['cam'][2]; cam.keyframe_insert('location', frame=fr); cam.data.keyframe_insert('lens', frame=fr)
    lamp = a.get('*'); lo.hide_render = not lamp; d_ = dim(i / FPS); back.inputs[1].default_value = 1.15 * d_
    for o, e in zip(LIGHTS, POWER): o.data.energy = e * d_
    if lamp: gb.inputs['Emission Strength'].default_value = lamp[0]; lampl.energy = lamp[1]; lo.location = lamp[2]
    sc.frame_set(10)
    if 10.4 < i / FPS < 12.95:                                                # where it stands in the frame, for the selection drawn round it
        bpy.context.view_layer.update(); P2 = [world_to_camera_view(sc, cam, o.matrix_world @ Vector(c)) for k, o in PARTS.items() if k in now and '@' not in k and k != 'mast' for c in o.bound_box]
        json.dump([min(p.x for p in P2), 1 - max(p.y for p in P2), max(p.x for p in P2), 1 - min(p.y for p in P2)], open(f"{A['out']}/box-{i:03d}.json", 'w'))
    sc.render.filepath = os.path.abspath(f); bpy.ops.render.render(write_still=True)
