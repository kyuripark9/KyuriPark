"""Light Life in 3D, for what the 2024 renders cannot show (2026-12-24): the lamp in front of a wall, its head
facing you while its base turns its color to the wall; and the watch the app's dial is shown on.

    python room.py lamp DIR [size=920x1150] [n=36] [turns=0,90,180]   # DIR/a-000.exr (room and head), b-000.exr (base)
    python room.py room DIR shots=HEAD:BASE,...  # the same room wide, the head turning too: a- (room), s- (its sunlight), b- (its color)
    python room.py watch OUT.png [size=1360x2496] [n=128]

Needs Python 3.13 with bpy 5.3.1. One render at a time on this Mac (tools/typelab-hero/set.py's lock).
The lamp is the 2024 one: its sizes from A-1.247/1.249/1.260, its window's ribs and light the render's own layers
(assets/prototypes/light-life/lamp/off.webp, base.webp). lamp_turn.py and two_lights.py make the films,
watch_tone.py the watch's picture."""
import fcntl
import math
import os
import sys

LOCK = open("/tmp/blender-render.lock", "a")
fcntl.flock(LOCK, fcntl.LOCK_EX)
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
LAMP = os.path.join(HERE, "../../assets/prototypes/light-life/lamp")
KIND, OUT = sys.argv[1:3]
A = dict(a.split("=") for a in sys.argv[3:])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
P = bpy.context.preferences.addons["cycles"].preferences
P.compute_device_type = "METAL"
P.get_devices()
for d in P.devices:
    d.use = d.type == "METAL"
sc.render.engine = "CYCLES"
sc.cycles.device = "GPU"
sc.cycles.use_denoising = True
sc.cycles.samples = int(A.get("n", 128 if KIND == "watch" else 36))
sc.cycles.max_bounces = 6
sc.render.use_persistent_data = True
W, H = map(int, A.get("size", {"lamp": "920x1150", "room": "2000x1000"}.get(KIND, "1360x2496")).split("x"))
sc.render.resolution_x, sc.render.resolution_y = W, H


def lin(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v], 1)


def mat(name, color, rough=.5, metal=0, coat=0, grain=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    b = t.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = lin(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if grain:
        n, u = t.nodes.new("ShaderNodeTexNoise"), t.nodes.new("ShaderNodeBump")
        n.inputs["Scale"].default_value = 60
        u.inputs["Strength"].default_value = grain
        u.inputs["Distance"].default_value = .01
        t.links.new(n.outputs["Fac"], u.inputs["Height"])
        t.links.new(u.outputs["Normal"], b.inputs["Normal"])
    return m


def obj(name, data, m=None, parent=None, loc=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, data)
    sc.collection.objects.link(o)
    if m:
        data.materials.append(m)
    o.parent, o.location, o.rotation_euler = parent, loc, rot
    return o


def outline(w, h, r, k=20):
    """A rounded rectangle's points, about the middle."""
    pts = []
    for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(k + 1):
            a = math.radians(a0 + 90 * i / k)
            pts.append((sx * (w / 2 - r) + r * math.cos(a), sy * (h / 2 - r) + r * math.sin(a)))
    return pts


def plate(name, w, h, r, depth, bevel, m, parent=None, y=0, z=0, x=0, hole=0):
    """A rounded rectangle standing in XZ, its front at y, going back by depth; hole: a tube of this thickness."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.fill_mode = "2D", "BOTH"
    rings = [(w - 2 * bevel, h - 2 * bevel, r - bevel)]
    if hole:
        rings.append((w - 2 * hole + 2 * bevel, h - 2 * hole + 2 * bevel, r - hole + bevel))
    for q in rings:
        pts = outline(*q)
        s = cu.splines.new("POLY")
        s.points.add(len(pts) - 1)
        for p, v in zip(s.points, pts):
            p.co = (*v, 0, 1)
        s.use_cyclic_u = True
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = depth / 2 - bevel, bevel, 8
    return obj(name, cu, m, parent, (x, y + depth / 2, z), (math.pi / 2, 0, 0))


def area(name, loc, to, size, power, color=(1, 1, 1), sy=None, parent=None, spread=180):
    l = bpy.data.lights.new(name, "AREA")
    l.energy, l.size, l.color, l.spread = power, size, color, math.radians(spread)
    if sy:
        l.shape, l.size_y = "RECTANGLE", sy
    return obj(name, l, None, parent, loc, (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler())


def camera(loc, to, lens, ortho=None):
    k = bpy.data.cameras.new("c")
    k.lens = lens
    if ortho:
        k.type, k.ortho_scale = "ORTHO", ortho
    sc.camera = obj("c", k, None, None, loc, (Vector(to) - Vector(loc)).to_track_quat("-Z", "Y").to_euler())


def world(color, s):
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    b = w.node_tree.nodes["Background"]
    b.inputs[0].default_value, b.inputs[1].default_value = lin(color), s
    return b.inputs[1]


def picture(m, file, crop):
    """A picture of the lamp's own front, laid on a plate by where it stands: crop in the picture's shares."""
    t = m.node_tree
    im, c, mp = t.nodes.new("ShaderNodeTexImage"), t.nodes.new("ShaderNodeTexCoord"), t.nodes.new("ShaderNodeMapping")
    im.image = bpy.data.images.load(os.path.abspath(os.path.join(LAMP, file)))
    im.extension = "EXTEND"
    (x0, y0, x1, y1), (w, h) = crop
    mp.inputs["Scale"].default_value = ((x1 - x0) / w, (y1 - y0) / h, 1)
    mp.inputs["Location"].default_value = ((x0 + x1) / 2, 1 - (y0 + y1) / 2, 0)
    t.links.new(c.outputs["Object"], mp.inputs["Vector"])
    t.links.new(mp.outputs["Vector"], im.inputs["Vector"])
    return t, im


def ball(head):
    """The sun in the head: a globe half out of the plate (2026-12-24, the user: "입체 구 느낌이어야해"). It lights
    the room evenly; the eye sees it bright in the middle, dimmer as it turns away."""
    glow = bpy.data.materials.new("glow")
    glow.use_nodes = True
    t = glow.node_tree
    t.nodes.clear()

    def node(kind, *inputs, op=None):
        n = t.nodes.new("ShaderNode" + kind)
        if op:
            n.operation = op
        for i, v in enumerate(inputs):
            if isinstance(v, bpy.types.NodeSocket):
                t.links.new(v, n.inputs[i])
            elif v is not None:
                n.inputs[i].default_value = v
        return n

    def calc(op, *inputs):
        return node("Math", *inputs, op=op).outputs[0]

    path, geo = node("LightPath"), node("NewGeometry")
    away = node("LayerWeight", .5).outputs["Facing"]  # 0 where it faces the eye, 1 at its edge
    toward = calc("SUBTRACT", 1, away)
    seen = calc("ADD", .24, calc("MULTIPLY", .76, calc("POWER", toward, 2)))
    eye = path.outputs["Is Camera Ray"]
    power = node("Value").outputs[0]
    shade = calc("ADD", calc("MULTIPLY", eye, seen), calc("SUBTRACT", 1, eye))
    light = node("Emission", (1, .985, .95, 1), calc("MULTIPLY", power, shade))
    out = node("MixShader", geo.outputs["Backfacing"], light.outputs[0], node("BsdfTransparent").outputs[0])
    t.links.new(out.outputs[0], node("OutputMaterial").inputs[0])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=.87)
    o = bpy.context.object
    o.parent = head
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.materials.append(glow)
    return power


def lamp():
    silver = mat("silver", "#a9a8a5", .34, 1, grain=.04)
    inside = mat("inside", "#bdbdbd", .42, .9)
    rim = mat("rim", "#2a2a2a", .3, .8)
    wall = mat("wall", "#efebe3", .95, grain=.05)
    # the room: a wall close behind, meeting the table in a soft curve
    back, R = 2.35, .5
    prof = [(-14, 0), (back - R, 0)] + [(back - R + R * math.sin(a), R - R * math.cos(a)) for a in (math.pi / 2 * i / 24 for i in range(25))] + [(back, 14)]
    me = bpy.data.meshes.new("room")
    me.from_pydata([(x, y, z) for y, z in prof for x in (-14, 14)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)])
    for f in me.polygons:
        f.use_smooth = True
    obj("room", me, wall)

    turn = math.radians(-27)
    head = obj("head", None, None, None, (0, 0, .73 + 1.0), (0, 0, turn))
    plate("tube", 2, 2, .36, 1.9, .012, silver, head, -.95, hole=.035)
    plate("lip", 2, 2, .36, .012, .004, rim, head, -.953, hole=.02)
    plate("plate", 1.95, 1.95, .34, .05, .01, inside, head, .02)
    plate("shut", 1.95, 1.95, .34, .03, .01, silver, head, .915)
    e = ball(head)

    base = obj("base", None, None, None, (0, 0, .365), (0, 0, turn))
    plate("pill", 2, .73, .365, 1.9, .012, silver, base, -.95, hole=.035)
    plate("lip2", 2, .73, .365, .012, .004, rim, base, -.953, hole=.02)
    plate("shut2", 1.95, .68, .34, .03, .01, silver, base, .915)
    window = mat("window", "#0c0b0a", .16, coat=.6)
    box = ((542 / 2000, 1101 / 1648, 1458 / 2000, 1434 / 1648), (2, .73))
    t, dark = picture(window, "off.webp", box)
    b = t.nodes["Principled BSDF"]
    t.links.new(dark.outputs["Color"], b.inputs["Base Color"])
    _, light = picture(window, "base.webp", box)
    t.links.new(light.outputs["Alpha"], b.inputs["Emission Strength"])
    b.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    boost = t.nodes.new("ShaderNodeMath")
    boost.operation = "MULTIPLY"
    core = t.nodes.new("ShaderNodeMath")  # the bright middle over the faint ribs, as in the render
    core.operation = "POWER"
    core.inputs[1].default_value = 1.9
    t.links.new(light.outputs["Alpha"], core.inputs[0])
    t.links.new(core.outputs[0], boost.inputs[0])
    t.links.new(boost.outputs[0], b.inputs["Emission Strength"])
    plate("window", 1.93, .66, .33, .03, .008, window, base, -.93)
    throw = area("throw", (0, -.97, .05), (0, -5, 1.5), 1.6, 1, sy=.4, parent=base)
    throw.visible_camera = throw.visible_glossy = False

    key = area("key", (-5, -6, 7), (0, 0, 1), 5, 1, (1, .97, .93))
    side = area("side", (6, -2, 4), (0, 0, 1.2), 3, 1, (.93, .96, 1))
    sky = world("#eef1f6", 1)
    camera((-.15, -11.5, 2.25), (.12, 0, 1.62), 74)
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "16"
    os.makedirs(OUT, exist_ok=True)
    if KIND == "room":
        # the lamp stands right of the middle, the wall free on its left
        camera((-1.75, -11.5, 2.25), (-1.75, 0, 1.8), float(A.get("lens", 40)))
        for shot in A["shots"].split(","):
            h, at = map(float, shot.split(":"))
            head.rotation_euler[2], base.rotation_euler[2] = math.radians(h), turn + math.radians(at)
            for part in "asb":
                file = os.path.join(os.path.abspath(OUT), f"{part}-{round(h * 10)}-{round(at * 10)}.exr")
                if os.path.exists(file) or (part == "b" and at == 0 and h != -10):
                    continue
                key.data.energy, side.data.energy, sky.default_value = (330, 90, .40) if part == "a" else (0, 0, 0)
                e.default_value = 2.2 if part == "s" else 0
                throw.data.energy, boost.inputs[1].default_value = (150, 3.2) if part == "b" else (0, 0)
                sc.render.filepath = file
                bpy.ops.render.render(write_still=True)
        return
    for at in map(float, A["turns"].split(",")):
        base.rotation_euler[2] = turn + math.radians(at)
        for part in "ab":
            on = part == "a"
            file = os.path.join(os.path.abspath(OUT), f"{part}-{round(at * 10):04d}.exr")
            if os.path.exists(file):
                continue
            key.data.energy, side.data.energy, sky.default_value = (330, 90, .40) if on else (0, 0, 0)
            e.default_value = 2.2 if on else 0
            throw.data.energy = 0 if on else 150
            boost.inputs[1].default_value = 0 if on else 3.2
            sc.render.filepath = file
            bpy.ops.render.render(write_still=True)


def watch():
    case = mat("case", "#b3ada4", .3, 1, grain=.02)
    glass = mat("glass", "#020202", .04, coat=1)
    band = mat("band", "#111112", .68, grain=.03)
    button = mat("button", "#7d7972", .32, 1)
    w, h = 2, 2.36
    plate("case", w, h, .62, .62, .26, case)
    plate("seam", w - .15, h - .15, .56, .05, .02, mat("seam", "#050505", .4), y=-.012)
    plate("glass", w - .17, h - .17, .55, .12, .055, glass, y=-.055)
    # the crown, its ridges, and the button under it
    cr = bpy.data.meshes.new("crown")
    n, v, f = 72, [], []
    for x, r in ((0, .19), (.02, .2), (.15, .2), (.17, .18)):
        for i in range(n):
            q = r - (.012 if i % 2 and .01 < x < .16 else 0)
            a = 2 * math.pi * i / n
            v.append((x, q * math.cos(a), q * math.sin(a)))
    for k in range(3):
        f += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    f.append(tuple(3 * n + i for i in range(n)))
    cr.from_pydata(v, [], f)
    obj("crown", cr, button, None, (w / 2 - .02, .31, .42))
    plate("button", .06, .56, .028, .16, .02, button, y=.23, x=w / 2 + .005, z=-.42)
    # the band: up and down from the case, bending away as round a wrist
    for s in (1, -1):
        me = bpy.data.meshes.new("band")
        v, N, M = [], 48, 12
        for i in range(N + 1):
            a = math.pi * .56 * i / N
            z, y = 1.0 + 1.75 * math.sin(a), .34 + 2.2 * (1 - math.cos(a))
            half = .80 - .13 * min(1, i / 22) ** .7
            for j in range(M + 1):
                q = 2 * j / M - 1
                v.append((half * q, y + .05 * q ** 4, s * z))
        fs = [(i * (M + 1) + j, i * (M + 1) + j + 1, (i + 1) * (M + 1) + j + 1, (i + 1) * (M + 1) + j) for i in range(N) for j in range(M)]
        me.from_pydata(v, [], fs)
        for q in me.polygons:
            q.use_smooth = True
        o = obj("band", me, band)
        so = o.modifiers.new("s", "SOLIDIFY")
        so.thickness, so.offset = .15, 0
        be = o.modifiers.new("b", "BEVEL")
        be.width, be.segments, be.limit_method = .05, 5, "ANGLE"
    world("#8b9098", .10)
    area("left", (-4.5, -1.2, 2.2), (0, .2, 0), 1.6, 420, (1, .97, .93), sy=6)
    area("right", (4.8, -.6, .8), (0, .2, 0), 1.2, 260, (.92, .95, 1), sy=6)
    area("top", (0, -2.5, 6), (0, .3, .8), 3, 260, sy=1)
    area("low", (0, -2.5, -6), (0, .3, -.8), 3, 150, sy=1)
    camera((0, -20, 0), (0, 0, 0), 50, ortho=2 / .62 * H / W)
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.abspath(OUT)
    bpy.ops.render.render(write_still=True)
    # on black, as the phones' pictures beside it; the band goes into the dark above and below
    from PIL import Image
    import numpy as np
    a = np.asarray(Image.open(OUT).convert("RGBA")).astype(np.float32)
    v = np.abs(np.linspace(-1, 1, a.shape[0]))[:, None, None]
    t = np.clip((v - .44) / .48, 0, 1)
    rgb = a[..., :3] * a[..., 3:] / 255 * (1 - t * t * (3 - 2 * t))
    Image.fromarray((rgb + .5).clip(0, 255).astype(np.uint8)).save(OUT)


{"lamp": lamp, "room": lamp, "watch": watch}[KIND]()
