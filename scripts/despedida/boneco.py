"""Renders the farewell animation of the contact portrait: the illustration as a
2.5D puppet, skinned to a small skeleton and animated by hand-tuned curves.

Run headless (npm run assets:despedida runs the whole pipeline):

    blender --background --factory-startup --python scripts/despedida/boneco.py -- --build scripts/despedida/.build

Reads, from --build (written by recorte.py):
  figura.png            the cut-out figure (straight alpha), 813x799
  peso-<bone>.png       one soft weight map per bone

Writes --build/quadros/idle_0001.png … and wave_0001.png … (RGBA, transparent
backdrop): two clips of CLIP_S seconds at FPS, which encode.ts lays over the
page's still disc and encodes as video.

Why a puppet and not a 3D model: there is no 3D model of the character, and a
head and curly hair modelled by script would look far cruder than the
illustration. A cut-out rig keeps every pixel of the drawing and still bends
for real: the mesh is a fine grid over the image, each vertex weighted to the
bone of the part it belongs to (the weights blur across a few pixels at each
joint), so the elbow and the wrist *bend* instead of a stiff layer turning.
Rendered offline, at the size the page shows it, the browser only plays the
frames back: nothing is resampled per frame on the visitor's machine.

The motion, both clips CLIP_S long so they line up:
  idle   breathing, a slow drift of the head and of the raised hand; it loops,
         so every curve has the clip's length as its period
  wave   the same idle, plus the gesture: a small anticipation (the hand dips
         back), about three swings of the forearm with the hand trailing a beat
         behind (follow-through), the upper arm lifting a little, the head
         tilting toward the hand; it starts and ends exactly on the idle's
         first frame, so the page can cut from one to the other
"""

import json
import math
import os
import sys

import bpy
import numpy as np

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


BUILD = os.path.abspath(arg("--build", "scripts/despedida/.build"))
SIZE = int(arg("--size", "768"))          # output square, px
SAMPLES = int(arg("--samples", "32"))
LIMIT = int(arg("--frames", "0"))         # render only the first N frames of each clip (previews)
FPS = 30
CLIP_S = 4.0
N = int(FPS * CLIP_S)

# Image space: the source is W x H px, y down. World: 1 unit = 100 px, y up,
# origin at the image centre; the figure lies in the XY plane, the camera looks
# down -Z.
W, H = 813, 799
GRID = 4                                   # px per mesh cell
# The square the page shows: centre and side in source px, decided in
# recorte.py so the still fallback uses the very same framing.
with open(os.path.join(BUILD, "enquadramento.json")) as f:
    FRAME = json.load(f)
VIEW = FRAME["side"]
VIEW_CX, VIEW_CY = FRAME["cx"], FRAME["cy"]


def world(x, y):
    return ((x - W / 2) / 100.0, (H / 2 - y) / 100.0)


# Joints, in source px (see recorte.py for how the parts are cut).
JOINTS = {
    "spine": ((406, 799), (406, 336)),
    "head": ((406, 336), (406, 60)),
    "upperarm": ((250, 452), (186, 560)),
    "forearm": ((186, 560), (150, 392)),
    "hand": ((150, 392), (132, 250)),
}
PARENT = {"head": "spine", "upperarm": "spine", "forearm": "upperarm", "hand": "forearm"}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE"
    sc.eevee.taa_render_samples = SAMPLES
    sc.render.film_transparent = True
    sc.render.filter_size = 0.9            # a touch crisper than the 1.5 px default
    sc.render.resolution_x = sc.render.resolution_y = SIZE
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    # Colours must come out exactly as drawn: no filmic/AgX curve.
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.0
    sc.view_settings.gamma = 1.0
    return sc


def load_gray(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, img.channels)[::-1]  # top row first
    return px[..., 0]


def figure_mesh():
    xs = np.arange(0, W + 1, GRID, dtype=np.float32)
    ys = np.arange(0, H + 1, GRID, dtype=np.float32)
    if xs[-1] != W:
        xs = np.append(xs, W)
    if ys[-1] != H:
        ys = np.append(ys, H)
    nx, ny = len(xs), len(ys)
    gx, gy = np.meshgrid(xs, ys)
    verts = np.stack([(gx - W / 2) / 100.0, (H / 2 - gy) / 100.0, np.zeros_like(gx)], axis=-1).reshape(-1, 3)
    faces = []
    for j in range(ny - 1):
        for i in range(nx - 1):
            a = j * nx + i
            faces.append((a, a + nx, a + nx + 1, a + 1))
    me = bpy.data.meshes.new("figura")
    me.from_pydata(verts.tolist(), [], faces)
    uv = me.uv_layers.new(name="UV")
    u = (gx / W).reshape(-1)
    v = (1.0 - gy / H).reshape(-1)
    loop_vi = np.zeros(len(me.loops), dtype=np.int64)
    me.loops.foreach_get("vertex_index", loop_vi)
    uv.data.foreach_set("uv", np.stack([u[loop_vi], v[loop_vi]], axis=-1).reshape(-1).astype(np.float32))
    ob = bpy.data.objects.new("figura", me)
    bpy.context.scene.collection.objects.link(ob)

    # Weights: sample each bone's map at the vertex.
    px = np.clip(np.round(gx).astype(int), 0, W - 1).reshape(-1)
    py = np.clip(np.round(gy).astype(int), 0, H - 1).reshape(-1)
    for name in JOINTS:
        wmap = load_gray(os.path.join(BUILD, f"peso-{name}.png"))
        wv = wmap[py, px]
        vg = ob.vertex_groups.new(name=name)
        for k in np.nonzero(wv > 0.002)[0]:
            vg.add([int(k)], float(wv[k]), "REPLACE")
    return ob


def figure_material(ob):
    m = bpy.data.materials.new("figura")
    m.use_nodes = True
    m.surface_render_method = "BLENDED"
    nt = m.node_tree
    nt.nodes.clear()
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.join(BUILD, "figura.png"))
    tex.image.colorspace_settings.name = "sRGB"
    tex.image.alpha_mode = "STRAIGHT"
    tex.interpolation = "Linear"
    tex.extension = "CLIP"
    emit = nt.nodes.new("ShaderNodeEmission")
    clear = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    nt.links.new(tex.outputs["Color"], emit.inputs["Color"])
    nt.links.new(tex.outputs["Alpha"], mix.inputs["Fac"])
    nt.links.new(clear.outputs[0], mix.inputs[1])
    nt.links.new(emit.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    ob.data.materials.append(m)


def skeleton(ob):
    arm = bpy.data.armatures.new("esqueleto")
    rig = bpy.data.objects.new("esqueleto", arm)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (a, b) in JOINTS.items():
        eb = arm.edit_bones.new(name)
        eb.head = (*world(*a), 0.0)
        eb.tail = (*world(*b), 0.0)
        eb.roll = 0.0
    for child, parent in PARENT.items():
        eb = arm.edit_bones[child]
        eb.parent = arm.edit_bones[parent]
        # The head and the arm ride on the breathing body without being squashed by it.
        eb.inherit_scale = "NONE"
    bpy.ops.object.mode_set(mode="OBJECT")
    mod = ob.modifiers.new("esqueleto", "ARMATURE")
    mod.object = rig
    mod.use_vertex_groups = True
    ob.parent = rig
    for pb in rig.pose.bones:
        pb.rotation_mode = "XYZ"
    return rig


def camera():
    cam = bpy.data.cameras.new("camera")
    cam.type = "ORTHO"
    cam.ortho_scale = VIEW / 100.0
    ob = bpy.data.objects.new("camera", cam)
    x, y = world(VIEW_CX, VIEW_CY)
    ob.location = (x, y, 10.0)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.scene.camera = ob


# --- motion -------------------------------------------------------------------

TAU = 2 * math.pi


def smooth(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def idle(t):
    """Pose at time t of the loop: rotations (radians, in the image plane, + =
    counter-clockwise on screen) and the body's breathing stretch."""
    p = TAU * t / CLIP_S
    return {
        "spine_scale": 1.0 + 0.0045 * (0.5 - 0.5 * math.cos(p)),
        "spine": 0.004 * math.sin(p + 0.3),
        "head": 0.014 * math.sin(p + 0.6),
        "upperarm": 0.006 * math.sin(p + 1.0),
        "forearm": 0.02 * math.sin(p + 1.3),
        "hand": 0.03 * math.sin(p + 0.5),
    }


SWING_START = 0.32    # s: the swings begin after the anticipation
SWING_HZ = 1.45       # swings per second
SWING_AMP = 0.26      # rad, forearm
LAG = 0.1             # s: how far the hand trails the forearm


def envelope(t):
    """0 → 1 → 0: in quickly, holds, out slowly; zero well before the clip ends."""
    return smooth(0.18, 0.55, t) * (1.0 - smooth(2.35, 3.25, t))


def swing(t):
    if t < SWING_START:
        return 0.0
    return envelope(t) * math.sin(TAU * SWING_HZ * (t - SWING_START))


def wave(t):
    pose = idle(t)
    dip = -0.09 * smooth(0.0, 0.16, t) * (1.0 - smooth(0.16, 0.42, t))   # anticipation
    e = envelope(t)
    pose["forearm"] += dip + SWING_AMP * swing(t)
    pose["hand"] += 0.55 * dip + 0.5 * SWING_AMP * swing(t - LAG) + 0.05 * e
    pose["upperarm"] += 0.06 * e - 0.02 * swing(t)
    pose["head"] += 0.035 * e + 0.008 * swing(t - 0.2)
    pose["spine"] += 0.008 * e
    return pose


def keyframe(rig, frame, pose):
    pbs = rig.pose.bones
    pbs["spine"].scale = (1.0, pose["spine_scale"], 1.0)
    pbs["spine"].keyframe_insert("scale", frame=frame)
    for name in ("spine", "head", "upperarm", "forearm", "hand"):
        pbs[name].rotation_euler = (0.0, 0.0, pose[name])
        pbs[name].keyframe_insert("rotation_euler", frame=frame)


def render_clip(sc, rig, name, fn):
    out = os.path.join(BUILD, "quadros")
    os.makedirs(out, exist_ok=True)
    count = min(N, LIMIT) if LIMIT else N
    for f in range(count):
        keyframe(rig, f + 1, fn(f / FPS))
    for f in range(count):
        sc.frame_set(f + 1)
        sc.render.filepath = os.path.join(out, f"{name}_{f + 1:04d}.png")
        bpy.ops.render.render(write_still=True)
    rig.animation_data_clear()
    print(f"[despedida] {name}: {count} frames")


def main():
    sc = reset()
    ob = figure_mesh()
    figure_material(ob)
    rig = skeleton(ob)
    camera()
    render_clip(sc, rig, "idle", idle)
    render_clip(sc, rig, "wave", wave)


main()
