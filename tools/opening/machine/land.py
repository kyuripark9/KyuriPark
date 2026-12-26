"""The opening's machine magpie by itself, on nothing, one beat of its wings: it comes out of the pop and lands as the logo.
python land.py out=DIR [only=0,8] [n=32] [w=1200 h=900]   Needs Python with bpy; one render at a time (model.py holds the lock)."""
import os
M = os.path.dirname(os.path.abspath(__file__))
_file, __file__ = __file__, M + '/mech.py'
os.environ.setdefault('TIMES', open(M + '/times.txt').read().strip())
exec(open(__file__).read().split('# -- the film')[0]); __file__ = _file
FPS, N = 60, 54
def place(loc, rot, size): return Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(size, 4)
def mix(a, b, x): return a + (b - a) * smooth(x)
TOP = min((linkage(tau_ * i / 360)[0], tau_ * i / 360) for i in range(360))[1]


def state(t):
    x = t * FPS / N; b = {}; bird(TOP + tau_ * .93 * (x * .75 + .25 * smooth(x)), 0, b)   # one beat
    R_ = place((.12, 0, 0), (deg(mix(34, 24, x)), deg(mix(-8, -4, x)), deg(mix(-14, -6, x))), .62)
    return {k: R_ @ m for k, m in b.items()}


sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'
sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 1; sc.render.motion_blur_position = 'START'
w.node_tree.nodes['Background'].inputs[1].default_value = 1.15
area((-1.5, 4, 4.5), (0, 0, .2), 2, 380); area((5, -1.5, 2.5), (0, 0, 0), .7, 170, (1, .93, .82), 6); area((-5, -3, 1), (0, 0, 0), .6, 190, (.86, .92, 1), 6)
area((0, -6, 5), (0, 0, 0), 5, 200, sy=.8); area((1, -5, -4), (0, 0, 0), 3, 110, (1, .9, .8)).visible_glossy = False
cam = sc.camera; cam.location = (0, -12, 0); cam.data.lens = get('lens', 85); lo.hide_render = True
os.makedirs(A['out'], exist_ok=True)
for i in ([int(v) for v in A['only'].split(',')] if 'only' in A else range(N)):
    f = f"{A['out']}/{i:03d}.png"
    if os.path.exists(f): continue
    a, b = state(max(0, i / FPS - .2 / FPS)), state(i / FPS + .2 / FPS)
    for k, o in PARTS.items():
        o.animation_data_clear(); on = k in a and k in b; o.hide_render = not on
        if not on: continue
        q0 = None
        for fr, m_ in ((10, a[k]), (11, b[k])):
            l_, q_, s_ = m_.decompose()
            if q0 and q0.dot(q_) < 0: q_.negate()
            q0 = q_; o.location, o.rotation_quaternion, o.scale = l_, q_, s_
            for n_ in ('location', 'rotation_quaternion', 'scale'): o.keyframe_insert(n_, frame=fr)
    sc.frame_set(10); sc.render.filepath = os.path.abspath(f); bpy.ops.render.render(write_still=True)
