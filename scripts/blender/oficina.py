"""Builds the 3D workshop ("A Oficina") the page's <oficina-scene> renders.

Run headless (no Blender UI needed):

    blender --background --factory-startup --python scripts/blender/oficina.py -- \
        [--out assets/3d/oficina] [--size 1024] [--samples 256] [--keep-blend]

or simply `npm run assets:oficina`. Outputs, in --out:

  oficina.glb         the static workshop: one mesh, one primitive per material,
                      flat base colours (no textures), a single UV set laid out
                      for the light map. No normals: the page never lights it.
  oficina-light.webp  the light map, four bakes packed into one RGBA image
                      (see LIGHT CHANNELS below): lossy RGB at quality 90,
                      lossless alpha. ~210 KB instead of ~640 KB lossless;
                      WebP's chroma subsampling bleeds the lamp channels into
                      each other a little, but it keeps luma, so with the
                      tubes on (all one colour) the room renders the same.
  oficina.json        what the page needs to line its own objects up with the
                      model (bench top, lamp positions) and to decode the map.

Why baked: the page must stay cheap on a phone. Real-time lights and shadows
for a whole room would cost every frame; baking the light into a texture
once, here, costs nothing at runtime except one texture lookup.

LIGHT CHANNELS. Each channel is the diffuse light (direct + indirect, no
albedo) of one light group, baked on its own:

  R = tube fixture 0 (left, over the press brake)
  G = tube fixture 1 (centre, over the bench)
  B = tube fixture 2 (right, over the laser table)
  A = ambient (the high windows + a faint sky)

Grey light, not coloured, on purpose: the page tints each channel with the
active theme's colours (Warm Forge / Cold Steel), and switches every lamp on
and off on its own — the "turning the workshop on" sequence — by weighting
its channel. Values are stored as sqrt(light / scale) for precision in the
darks (the page squares them back); `scale` is in oficina.json. Alpha never
reaches 0 (see pack_light) so no encoder or browser may drop the RGB under it.

Coordinates: modelled Z-up in metres (Blender's convention); the glTF export
converts to Y-up, so Blender (x, y, z) is three.js (x, z, -y). The camera
looks from -Y (Blender) toward the back wall at +Y.
"""

import json
import math
import os
import sys

import bpy
import numpy as np

# ---------------------------------------------------------------- arguments

def parse_args():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    opts = {'out': 'assets/3d/oficina', 'size': 1024, 'samples': 256, 'keep_blend': False}
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == '--out':
            opts['out'] = argv[i + 1]; i += 2
        elif a == '--size':
            opts['size'] = int(argv[i + 1]); i += 2
        elif a == '--samples':
            opts['samples'] = int(argv[i + 1]); i += 2
        elif a == '--keep-blend':
            opts['keep_blend'] = True; i += 1
        else:
            raise SystemExit(f'unknown argument: {a}')
    return opts


OPTS = parse_args()
OUT = os.path.abspath(OPTS['out'])
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- materials

MATS = {}


def mat(name, rgb, rough=0.8, metal=0.0, emit=None):
    """A Principled material. Only the base colour reaches the page (as the
    glTF baseColorFactor); roughness/metalness only shape the bake."""
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True  # always on (and deprecated) in Blender 5; required before
    except AttributeError:
        pass
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    if emit is not None:
        bsdf.inputs['Emission Color'].default_value = (*emit, 1.0)
        bsdf.inputs['Emission Strength'].default_value = 0.0
    MATS[name] = m
    return m


mat('floor', (0.30, 0.29, 0.28), 0.9)
mat('floor_line', (0.80, 0.58, 0.08), 0.7)
mat('wall', (0.17, 0.18, 0.19), 0.85)
mat('wall_rib', (0.24, 0.25, 0.26), 0.6, 0.3)
mat('steel_dark', (0.10, 0.10, 0.11), 0.5, 0.6)
mat('steel', (0.42, 0.43, 0.45), 0.4, 0.8)
mat('wood', (0.40, 0.26, 0.15), 0.75)
mat('machine', (0.27, 0.30, 0.30), 0.55, 0.2)
mat('hazard_yellow', (0.85, 0.62, 0.06), 0.6)
mat('hazard_black', (0.03, 0.03, 0.03), 0.6)
mat('pegboard', (0.50, 0.40, 0.28), 0.9)
mat('tool_red', (0.55, 0.10, 0.06), 0.5)
mat('cardboard', (0.46, 0.34, 0.21), 0.95)
# Emitters: the page draws these with the theme's colours, not the light map.
# Names starting with EMIT_ tell it so.
for i in range(3):
    mat(f'EMIT_tube_{i}', (0.9, 0.9, 0.9), 0.3, emit=(1.0, 0.97, 0.92))
mat('EMIT_window', (0.5, 0.55, 0.6), 0.3, emit=(0.75, 0.85, 1.0))
mat('EMIT_neon', (0.9, 0.4, 0.2), 0.3, emit=(1.0, 0.45, 0.2))

# ---------------------------------------------------------------- geometry

PARTS = []


def box(name, size, loc, material, bevel=0.012, rot=(0, 0, 0)):
    """An axis-aligned box, `size` = full extents (x, y, z), `loc` = centre."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel and min(size) > bevel * 2.5:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 1
        mod.limit_method = 'ANGLE'
    o.data.materials.append(MATS[material])
    PARTS.append(o)
    return o


def cyl(name, radius, depth, loc, material, rot=(0, 0, 0), verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(MATS[material])
    PARTS.append(o)
    return o


R90 = math.pi / 2

# Room ---------------------------------------------------------------------
FLOOR_Y = (-5.5, 3.6)
box('floor', (15, FLOOR_Y[1] - FLOOR_Y[0], 0.1), (0, sum(FLOOR_Y) / 2, -0.05), 'floor', bevel=0)
box('wall', (15, 0.2, 5.6), (0, 3.7, 2.8), 'wall', bevel=0)
for k in range(-12, 13):  # corrugated steel ribs on the back wall
    box(f'rib_{k}', (0.06, 0.06, 5.6), (k * 0.6, 3.58, 2.8), 'wall_rib', bevel=0)
box('wall_l', (0.2, 9.1, 5.6), (-7.5, -0.95, 2.8), 'wall', bevel=0)
box('wall_r', (0.2, 9.1, 5.6), (7.5, -0.95, 2.8), 'wall', bevel=0)
box('ceiling', (15, 9.1, 0.1), (0, -0.95, 5.65), 'wall', bevel=0)
for k, x in enumerate((-5.4, -1.8, 1.8, 5.4)):  # steel I-beams across the ceiling
    box(f'beam_{k}', (0.18, 9.1, 0.36), (x, -0.95, 5.4), 'steel_dark', bevel=0)

# Safety lines on the floor: a walkway in front of the bench.
box('line_front', (11, 0.08, 0.004), (0, -1.6, 0.002), 'floor_line', bevel=0)
box('line_l', (0.08, 4.6, 0.004), (-5.5, 0.7, 0.002), 'floor_line', bevel=0)
box('line_r', (0.08, 4.6, 0.004), (5.5, 0.7, 0.002), 'floor_line', bevel=0)

# High windows (cold ambient when the workshop is "off").
for k in range(5):
    x = -4.8 + k * 2.4
    box(f'window_{k}', (1.8, 0.04, 0.7), (x, 3.57, 4.45), 'EMIT_window', bevel=0)
    box(f'window_frame_{k}', (1.9, 0.06, 0.06), (x, 3.55, 4.08), 'steel_dark', bevel=0)

# Workbench (centre) ---------------------------------------------------------
BENCH_TOP = 0.9
box('bench_top', (2.6, 1.3, 0.07), (0, 0, BENCH_TOP - 0.035), 'wood')
box('bench_apron', (2.5, 1.2, 0.12), (0, 0, BENCH_TOP - 0.13), 'steel_dark')
for sx in (-1, 1):
    for sy in (-1, 1):
        box(f'bench_leg_{sx}_{sy}', (0.08, 0.08, BENCH_TOP - 0.07), (sx * 1.2, sy * 0.55, (BENCH_TOP - 0.07) / 2), 'steel_dark')
box('bench_shelf', (2.4, 1.1, 0.04), (0, 0, 0.22), 'steel')
box('bench_box_a', (0.5, 0.35, 0.28), (-0.7, 0.1, 0.38), 'cardboard')
box('bench_box_b', (0.4, 0.3, 0.2), (0.6, -0.1, 0.34), 'tool_red')
# Vise on the right end
box('vise_base', (0.22, 0.3, 0.08), (1.1, -0.35, BENCH_TOP + 0.04), 'steel')
box('vise_jaw_a', (0.2, 0.06, 0.16), (1.1, -0.45, BENCH_TOP + 0.16), 'steel')
box('vise_jaw_b', (0.2, 0.06, 0.16), (1.1, -0.27, BENCH_TOP + 0.16), 'steel')
cyl('vise_screw', 0.015, 0.32, (1.1, -0.62, BENCH_TOP + 0.15), 'steel_dark', rot=(R90, 0, 0), verts=8)

# Pegboard with tools, on the wall behind the bench
box('pegboard', (3.0, 0.04, 1.4), (0, 3.45, 1.85), 'pegboard', bevel=0.005)
box('tool_wrench_a', (0.05, 0.02, 0.55), (-1.1, 3.42, 1.9), 'steel', bevel=0)
box('tool_wrench_b', (0.05, 0.02, 0.45), (-0.95, 3.42, 1.85), 'steel', bevel=0)
box('tool_hammer_h', (0.05, 0.02, 0.5), (-0.6, 3.42, 1.8), 'wood', bevel=0)
box('tool_hammer_k', (0.2, 0.03, 0.07), (-0.6, 3.41, 2.07), 'steel_dark', bevel=0)
box('tool_saw', (0.6, 0.02, 0.16), (0.2, 3.42, 2.25), 'steel', bevel=0)
box('tool_saw_h', (0.14, 0.03, 0.16), (-0.15, 3.41, 2.25), 'tool_red', bevel=0)
box('tool_square_a', (0.04, 0.02, 0.5), (0.75, 3.42, 1.65), 'steel', bevel=0)
box('tool_square_b', (0.3, 0.02, 0.04), (0.88, 3.42, 1.42), 'steel', bevel=0)
cyl('tool_tape', 0.08, 0.04, (1.15, 3.41, 2.0), 'hazard_yellow', rot=(R90, 0, 0))
box('tool_pliers', (0.06, 0.02, 0.32), (0.25, 3.42, 1.55), 'tool_red', bevel=0)

# Neon sign above the pegboard: the workshop's name.
bpy.ops.object.text_add(location=(0, 3.44, 3.05), rotation=(R90, 0, 0))
sign = bpy.context.active_object
sign.name = 'neon_sign'
sign.data.body = 'OFICINA DIGITAL'
sign.data.align_x = 'CENTER'
sign.data.size = 0.36
sign.data.extrude = 0.012
bpy.ops.object.convert(target='MESH')
sign = bpy.context.active_object
sign.data.materials.clear()
sign.data.materials.append(MATS['EMIT_neon'])
PARTS.append(sign)
box('sign_backplate', (3.7, 0.03, 0.62), (0, 3.47, 3.12), 'steel_dark', bevel=0.005)

# Press brake ("dobradeira", left): the machine that bends sheet metal.
PB_X, PB_Y = -4.2, 1.4
for sx in (-1, 1):
    box(f'pb_frame_{sx}', (0.35, 1.1, 2.5), (PB_X + sx * 1.55, PB_Y, 1.25), 'machine')
box('pb_bed', (3.1, 0.45, 0.85), (PB_X, PB_Y - 0.1, 0.425), 'machine')
box('pb_die', (2.9, 0.12, 0.1), (PB_X, PB_Y - 0.1, 0.9), 'steel')
box('pb_ram', (3.1, 0.4, 0.75), (PB_X, PB_Y - 0.1, 1.75), 'machine')
box('pb_punch', (2.9, 0.06, 0.16), (PB_X, PB_Y - 0.1, 1.3), 'steel')
box('pb_top', (3.5, 1.1, 0.25), (PB_X, PB_Y, 2.6), 'machine')
# Hazard band on the ram's front face: a yellow strip crossed by black
# diagonal bars (each bar's rotated extent stays inside the strip's height).
box('pb_band', (2.95, 0.01, 0.16), (PB_X, PB_Y - 0.303, 1.95), 'hazard_yellow', bevel=0)
for k in range(23):
    box(f'pb_stripe_{k}', (0.04, 0.01, 0.18), (PB_X - 1.38 + k * 0.125, PB_Y - 0.309, 1.95),
        'hazard_black', bevel=0, rot=(0, math.radians(45), 0))
box('pb_panel', (0.4, 0.18, 0.6), (PB_X + 2.05, PB_Y - 0.4, 1.4), 'steel_dark')
box('pb_pedal', (0.3, 0.4, 0.12), (PB_X + 0.4, PB_Y - 0.8, 0.06), 'hazard_yellow')

# Laser cutting table ("corte", right): bed + gantry.
LT_X, LT_Y = 4.3, 1.2
box('lt_bed', (2.6, 1.8, 0.8), (LT_X, LT_Y, 0.4), 'machine')
box('lt_slats', (2.4, 1.6, 0.04), (LT_X, LT_Y, 0.82), 'steel_dark', bevel=0)
for sx in (-1, 1):
    box(f'lt_rail_{sx}', (0.12, 1.9, 0.12), (LT_X + sx * 1.25, LT_Y, 0.9), 'steel')
box('lt_gantry', (2.7, 0.22, 0.24), (LT_X, LT_Y - 0.2, 1.15), 'hazard_yellow')
box('lt_head', (0.2, 0.26, 0.4), (LT_X + 0.3, LT_Y - 0.33, 1.0), 'steel_dark')
box('lt_cabinet', (0.6, 0.6, 1.5), (LT_X + 1.75, LT_Y + 0.4, 0.75), 'machine')

# Shelving with stock sheets (back left and right corners).
for side, x in (('l', -6.4), ('r', 6.4)):
    for sx in (-1, 1):
        box(f'rack_{side}_post_{sx}', (0.06, 0.6, 2.6), (x + sx * 0.6, 2.9, 1.3), 'steel_dark', bevel=0)
    for k in range(4):
        box(f'rack_{side}_shelf_{k}', (1.3, 0.6, 0.04), (x, 2.9, 0.3 + k * 0.7), 'steel', bevel=0)
    for k in range(3):
        box(f'rack_{side}_stock_{k}', (1.1, 0.5, 0.06 + 0.04 * k), (x, 2.9, 0.36 + k * 0.7 + 0.03 * k), 'steel', bevel=0.004)
box('crate', (0.8, 0.8, 0.6), (-6.2, -0.6, 0.3), 'cardboard')
box('crate_b', (0.6, 0.6, 0.45), (-6.3, -0.6, 0.83), 'cardboard')
box('drum', (0.01, 0.01, 0.01), (0, 0, -1), 'steel', bevel=0)  # placeholder replaced below
bpy.data.objects.remove(PARTS.pop(), do_unlink=True)
cyl('drum', 0.3, 0.9, (6.4, -0.8, 0.45), 'tool_red', verts=20)

# Tube fixtures: housing + emissive tube, hung from the ceiling.
LAMPS_X = (-4.2, 0.0, 4.3)
LAMP_Z = 3.4
for i, x in enumerate(LAMPS_X):
    box(f'lamp_housing_{i}', (1.6, 0.26, 0.06), (x, 0.2, LAMP_Z + 0.06), 'steel_dark', bevel=0)
    box(f'lamp_tube_{i}', (1.5, 0.12, 0.04), (x, 0.2, LAMP_Z), f'EMIT_tube_{i}', bevel=0)
    for sx in (-1, 1):
        cyl(f'lamp_cable_{i}_{sx}', 0.006, 5.6 - LAMP_Z, (x + sx * 0.7, 0.2, (5.6 + LAMP_Z) / 2), 'steel_dark', verts=4)

# ---------------------------------------------------------------- lights

def area(name, size, loc, energy, rot=(0, 0, 0), color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.shape = 'RECTANGLE'
    ld.size, ld.size_y = size
    ld.energy = energy
    ld.color = color
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    o.rotation_euler = rot
    scene.collection.objects.link(o)
    return o


LAMP_LIGHTS = [area(f'L_tube_{i}', (1.5, 0.2), (x, 0.2, LAMP_Z - 0.04), 420) for i, x in enumerate(LAMPS_X)]
AMBIENT_LIGHTS = [area('L_windows', (11, 0.8), (0, 3.4, 4.45), 260, rot=(-R90, 0, 0), color=(0.8, 0.88, 1.0))]

world = bpy.data.worlds.new('world')
scene.world = world
try:
    world.use_nodes = True
except AttributeError:
    pass
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.02, 0.022, 0.026, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0

# ---------------------------------------------------------------- join + UV

bpy.ops.object.select_all(action='DESELECT')
for o in PARTS:
    o.select_set(True)
bpy.context.view_layer.objects.active = PARTS[0]
bpy.ops.object.convert(target='MESH')  # applies the bevel modifiers
bpy.ops.object.join()
room = bpy.context.active_object
room.name = 'oficina'
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.004, area_weight=0.0, scale_to_bounds=False)
bpy.ops.uv.pack_islands(margin=0.004, rotate=True)
bpy.ops.object.mode_set(mode='OBJECT')

# ---------------------------------------------------------------- bake

SIZE = OPTS['size']
scene.render.engine = 'CYCLES'
scene.cycles.samples = OPTS['samples']
scene.cycles.use_denoising = False
try:  # use a GPU when one is configured; CPU otherwise
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for backend in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try:
            prefs.compute_device_type = backend
            prefs.get_devices()
            if any(d.type == backend for d in prefs.devices):
                for d in prefs.devices:
                    d.use = d.type == backend
                scene.cycles.device = 'GPU'
                print(f'[oficina] baking on GPU ({backend})')
                break
        except TypeError:
            continue
except Exception as exc:  # noqa: BLE001 - any failure just means CPU
    print(f'[oficina] GPU unavailable ({exc}); baking on CPU')

bake_img = bpy.data.images.new('bake', SIZE, SIZE, alpha=False, float_buffer=True)
bake_img.colorspace_settings.name = 'Non-Color'
for m in room.data.materials:
    nt = m.node_tree
    node = nt.nodes.new('ShaderNodeTexImage')
    node.image = bake_img
    nt.nodes.active = node


def set_emitters(tubes_on, window_on):
    for i in range(3):
        MATS[f'EMIT_tube_{i}'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 12.0 if i in tubes_on else 0.0
    MATS['EMIT_window'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 1.5 if window_on else 0.0


def bake(lamps_on, ambient_on):
    for i, o in enumerate(LAMP_LIGHTS):
        o.hide_render = i not in lamps_on
    for o in AMBIENT_LIGHTS:
        o.hide_render = not ambient_on
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0 if ambient_on else 0.0
    set_emitters(lamps_on, ambient_on)
    bpy.ops.object.select_all(action='DESELECT')
    room.select_set(True)
    bpy.context.view_layer.objects.active = room
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6, use_clear=True)
    px = np.empty(SIZE * SIZE * 4, dtype=np.float32)
    bake_img.pixels.foreach_get(px)
    return px.reshape(SIZE, SIZE, 4)[:, :, 0].copy()  # grey light: R == G == B


def soften(img, mask, sigma=0.9):
    """Mask-aware Gaussian blur: smooths the bake's sampling noise without
    bleeding light from the (empty) gutters between UV islands."""
    r = max(1, int(math.ceil(sigma * 3)))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()

    def blur(a):
        a = np.apply_along_axis(lambda v: np.convolve(v, k, mode='same'), 0, a)
        return np.apply_along_axis(lambda v: np.convolve(v, k, mode='same'), 1, a)

    num, den = blur(img * mask), blur(mask)
    return np.where(den > 1e-4, num / np.maximum(den, 1e-4), img)


print('[oficina] baking 4 light groups…')
maps = [bake({i}, False) for i in range(3)] + [bake(set(), True)]
coverage = (np.maximum.reduce(maps) > 0).astype(np.float32)
maps = [soften(m, coverage) for m in maps]

# One scale for all four channels keeps their relative brightness physical.
scale = float(max(np.percentile(m[coverage > 0], 99.7) for m in maps)) or 1.0


LIGHT_QUALITY = 90


def pack_light(path):
    enc = [np.sqrt(np.clip(m / scale, 0.0, 1.0)) for m in maps]
    # Alpha (ambient) mapped to [1/255, 1] so it never hits 0: WebP encoders
    # and browsers may discard or premultiply away RGB under alpha 0.
    enc[3] = 1.0 / 255.0 + enc[3] * (254.0 / 255.0)
    rgba = np.stack(enc, axis=-1).astype(np.float32)
    out = bpy.data.images.new('light_packed', SIZE, SIZE, alpha=True, float_buffer=False)
    out.colorspace_settings.name = 'Non-Color'
    out.alpha_mode = 'STRAIGHT'
    out.pixels.foreach_set(rgba.ravel())
    out.filepath_raw = path
    out.file_format = 'WEBP'
    # Below 100 Blender's WebP writer goes lossy (alpha stays lossless).
    scene.render.image_settings.quality = LIGHT_QUALITY
    out.save(filepath=path, quality=LIGHT_QUALITY)


pack_light(os.path.join(OUT, 'oficina-light.webp'))

# ---------------------------------------------------------------- export

# The bake-target image nodes must not end up as textures in the glTF.
for m in room.data.materials:
    nt = m.node_tree
    for n in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
        nt.nodes.remove(n)

bpy.ops.object.select_all(action='DESELECT')
room.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'oficina.glb'),
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=False,
    export_materials='EXPORT',
    export_apply=True,
    export_extras=False,
    export_cameras=False,
    export_lights=False,
)


def to_three(x, y, z):
    return [round(x, 4), round(z, 4), round(-y, 4)]


manifest = {
    'generatedBy': 'scripts/blender/oficina.py',
    'blender': bpy.app.version_string,
    'lightMap': {'file': 'oficina-light.webp', 'size': SIZE, 'scale': round(scale, 6),
                 'encoding': 'sqrt; RGB = tubes 0..2, A = ambient (1/255 offset)'},
    'benchTop': to_three(0, 0, BENCH_TOP),
    'benchSize': [2.6, 1.3],
    'lamps': [to_three(x, 0.2, LAMP_Z) for x in LAMPS_X],
    'laserTable': to_three(LT_X, LT_Y, 0.84),
    'pressBrake': to_three(PB_X, PB_Y, 0.9),
    'sign': to_three(0, 3.44, 3.12),
}
with open(os.path.join(OUT, 'oficina.json'), 'w', encoding='utf-8') as f:
    json.dump(manifest, f, indent=2)
    f.write('\n')

if OPTS['keep_blend']:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'oficina.blend'))

tris = sum(len(p.vertices) - 2 for p in room.data.polygons)
print(f'[oficina] done: ~{tris} triangles, light scale {scale:.4f} → {OUT}')
