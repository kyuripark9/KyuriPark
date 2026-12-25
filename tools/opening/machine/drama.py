"""The machines of mech.py in a more dramatic cut: python drama.py out=DIR [only=4,12] [n=40] [w=2880 h=1800 | w=1040 h=2250, a phone's]   (TIMES as mech.py)

 0.0  close on the gears, winding up slowly, the wing drawn up with them
 1.0  the wing slams down, and the view flies back to the whole bird
 1.5  two heavy beats across the frame, slow at the top, hard on the way down
 2.4  a breath back, then it folds, spins, and the shells bloom round it
 3.3  they snap shut: a knock
 3.6  the fruit turns in clicks, each sooner than the last, light leaking at every one
 4.7  it draws in, the room goes dark, nothing moves
 5.0  it bursts open, and the lamp is the pop (5.06)"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
_file, __file__ = __file__, HERE + '/mech.py'
exec(open(__file__).read().split('# -- the film')[0]); __file__ = _file
FPS = 24; BURST += 10 / FPS


def track(*keys):
    """Through (time, value) keys, never past them: flat at a turn, straight on elsewhere (monotone cubic)."""
    T, V_ = [k[0] for k in keys], [k[1] for k in keys]; n = len(T); d = [(V_[i + 1] - V_[i]) / (T[i + 1] - T[i]) for i in range(n - 1)]
    m = [0.] + [0. if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]) for i in range(1, n - 1)] + [0.]
    def at(t):
        if t <= T[0]: return V_[0]
        if t >= T[-1]: return V_[-1]
        i = max(j for j in range(n - 1) if T[j] <= t); h = T[i + 1] - T[i]; s = (t - T[i]) / h
        return (2 * s ** 3 - 3 * s * s + 1) * V_[i] + (s ** 3 - 2 * s * s + s) * h * m[i] + (3 * s * s - 2 * s ** 3) * V_[i + 1] + (s ** 3 - s * s) * h * m[i + 1]
    return at


def place(loc, rot, size, order='XYZ'): return Matrix.Translation(loc) @ Euler(rot, order).to_matrix().to_4x4() @ Matrix.Scale(size, 4)
TOP = min((linkage(tau_ * i / 360)[0], tau_ * i / 360) for i in range(360))[1]                                # the gears' turn with the wing highest
turns = track((0, -.46), (.45, -.27), (.92, -.03), (1.0, 0), (1.24, .50), (1.62, .90), (1.80, 1.02), (2.04, 1.50), (2.40, 1.93), (2.52, 2.02), (2.90, 2.3))
bx, bz = track((0, .0), (1.0, .0), (1.24, -.95), (1.42, -.98), (1.80, -.45), (2.04, .22), (2.36, .30), (2.50, .16), (2.72, .0)), track((0, 0), (1.02, 0), (1.24, .10), (1.8, -.06), (2.04, .12), (2.36, .0), (2.72, .10))
broll = track((0, 14), (.95, 20), (1.24, 46), (1.8, 38), (2.04, 48), (2.36, 40), (2.50, 26), (2.72, 330), (2.98, 1130))
bpitch, byaw = track((0, -4), (1.0, -8), (1.24, -14), (1.8, -4), (2.04, -14), (2.5, -6), (2.72, 0)), track((0, -46), (.95, -38), (1.28, -21), (2.5, -21), (2.72, 0))
bfold = track((0, 0), (2.46, 0), (2.72, 1)); bsize = track((0, .65), (2.46, .65), (2.80, .34), (2.96, .001))
lens = track((0, 470), (.80, 400), (.98, 385), (1.30, 82), (1.48, 85), (3.6, 85), (4.60, 100), (4.96, 104), (5.06, 80), (5.3, 70))
aim = track((0, 1), (.98, 1), (1.28, 0))                                      # 1: the camera is on the gears; 0: on the frame's own middle
kcome = track((2.62, .001), (2.94, .74), (3.14, .70)); SHUT = 3.30
kspin = track((2.62, -1100), (2.94, -330), (3.28, 44), (3.40, 33), (3.52, 36.5), (3.62, 36))
CLICK = [3.62, 3.94, 4.18, 4.36, 4.50, 4.60]
dim = track((0, 1), (4.62, 1), (4.80, .16), (4.97, .10), (5.05, 1))


TALL = sc.render.resolution_y > sc.render.resolution_x                         # a phone: nearer the middle, and further back from the gears


def settle(x, k=1.): return 0 if x <= 0 else 1 - math.exp(-9 * x * k) * math.cos(26 * x * k)                 # a click: there at once, a small ring after
def knock(t): return 0 if t < SHUT else math.exp(-11 * (t - SHUT)) * math.sin(58 * (t - SHUT))


def state(t):
    """Every part's place at t; the lamp; the camera."""
    out = {}; cam_ = [0, 0, lens(t) * (1 - .40 * aim(t) if TALL else 1)]
    if t < 2.96:
        b = {}; bird(TOP + tau_ * turns(t), bfold(t), b); R_ = place((bx(t) * (.32 if TALL else 1), 0, bz(t)), (deg(broll(t)), deg(bpitch(t)), deg(byaw(t))), bsize(t))
        for k, m_ in b.items(): out[k] = R_ @ m_
        g = R_ @ Vector((.33, 0, -.02)); cam_[0], cam_[1] = g.x * aim(t), g.z * aim(t)
    if t > 2.62:
        def open_(k):
            c_ = t - SHUT + .010 * (7 - k)
            if t < SHUT + .1: return max(0, track((2.62, .5), (2.90, 1.12), (3.02, 1.05), (SHUT, 0))(t + .010 * (7 - k)))      # opens past full, hangs, then falls shut, quicker and quicker
            leak = max((.10 + .05 * n) * math.exp(-9 * (t - q)) * smooth((t - q) / .05) if t > q else 0 for n, q in enumerate(CLICK)) * (1 - smooth((t - 4.62) / .10))
            return leak + track((4.96, 0), (5.06, .85), (5.26, 1.45))(t)
        yaw_ = 20 + 45 * sum(settle(t - q, 1.25) for q in CLICK) + 14 * smooth((t - 4.96) / .3)
        size = kcome(t) * (1 + .07 * knock(t)) * track((3.4, 1), (4.62, 1.10), (4.84, .84), (4.97, .82), (5.08, 1.12), (5.3, 1.5))(t)
        R_ = place((0, 0, .12 - .05 * knock(t)), (deg(kspin(t)), deg(-7 + 3 * knock(t)), deg(yaw_)), max(1e-4, size), 'ZXY'); q = {}; kam(open_, t * 1.6, q)
        for k, m_ in q.items(): out[k] = R_ @ m_
        flash = max(math.exp(-8 * (t - q)) * smooth((t - q) / .05) * (n + 1) if t > q else 0 for n, q in enumerate(CLICK))
        lamp = (3 + 5 * flash) * (1 - smooth((t - 4.62) / .16)) + 130 * smooth((t - 4.95) / .10); out['*'] = (max(.02, lamp), R_ @ Vector((0, 0, -.05)))
    cam_[0] += .020 * knock(t); cam_[1] += -.030 * knock(t); out['cam'] = cam_; return out


sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 1; sc.render.motion_blur_position = 'START'
back = w.node_tree.nodes['Background']
LIGHTS = [area((-1.5, 4, 4.5), (0, 0, .2), 2, 380), area((5, -1.5, 2.5), (0, 0, 0), .7, 170, (1, .93, .82), 6), area((-5, -3, 1), (0, 0, 0), .6, 190, (.86, .92, 1), 6), area((0, -6, 5), (0, 0, 0), 5, 200, sy=.8), area((1, -5, -4), (0, 0, 0), 3, 110, (1, .9, .8))]
LIGHTS[-1].visible_glossy = False; POWER = [o.data.energy for o in LIGHTS]; cam = sc.camera
frames = [int(v) for v in A['only'].split(',')] if 'only' in A else range(int((BURST + .20) * FPS) + 1); os.makedirs(A['out'], exist_ok=True)
for i in frames:
    f = f"{A['out']}/all-{i:03d}.png"
    if os.path.exists(f): continue
    a, b = state(max(0, i / FPS - .25 / FPS)), state(i / FPS + .25 / FPS)
    for k, o in PARTS.items():
        o.animation_data_clear(); on = k in a and k in b; o.hide_render = not on
        if not on: continue
        q0 = None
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
    if lamp: gb.inputs['Emission Strength'].default_value = lamp[0]; lampl.energy = lamp[0] * 2.2; lo.location = lamp[1]
    sc.frame_set(10); sc.render.filepath = os.path.abspath(f); bpy.ops.render.render(write_still=True)
