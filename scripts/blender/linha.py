"""Builds the conveyor of the Salomão Select screening line (<triagem-linha>):
a conveyor belt and the inspection gate the résumés pass through.

Run headless:

    blender --background --factory-startup --python scripts/blender/linha.py -- [--out assets/3d/oficina]

or `npm run assets:linha`. Writes linha.glb to --out.

Units are metres. The belt runs along X, its top surface at Z = 0 and its
centre line at Y = 0; the camera looks from -Y. The gate stands at X = 0:
parts enter it as blueprints and leave it as solids (that split is drawn in
three.js, with clipping planes at the gate). Exported at the origin and lit
in real time, like the pegboard's tools.

Object names are a contract with src/oficina/triagem.ts:
  belt      the belt's top surface; has UVs (U along the belt, 1 unit per
            metre) so the page can scroll a texture to make it run
  frame     rails, legs, rollers' ends: static
  gate      the inspection arch
Material names: ACCENT (recoloured with the theme accent), EMIT_scan (the
scanner's light strip, drawn glowing), BELT, steel, steel_dark, rubber.
"""

import math
import os
import sys

import bpy

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[argv.index('--out') + 1] if '--out' in argv else 'assets/3d/oficina')
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}


def mat(name, rgb, rough, metal=0.0):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except AttributeError:
        pass
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*rgb, 1.0)
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Metallic'].default_value = metal
    MATS[name] = m


mat('steel', (0.6, 0.62, 0.65), 0.35, 0.9)
mat('steel_dark', (0.07, 0.075, 0.08), 0.5, 0.5)
mat('rubber', (0.03, 0.03, 0.03), 0.85)
mat('BELT', (0.05, 0.05, 0.055), 0.9)
mat('ACCENT', (0.9, 0.45, 0.15), 0.45, 0.2)
mat('EMIT_scan', (1.0, 1.0, 1.0), 0.5)

R90 = math.pi / 2
LENGTH = 12.0      # longer than any view: both ends stay off screen
WIDTH = 0.8        # belt width
RAIL_Y = WIDTH / 2 + 0.04
parts = []


def finish(o, material, bevel=0.0):
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = 'ANGLE'
    o.data.materials.append(MATS[material])
    parts.append(o)
    return o


def box(size, loc, material, bevel=0.006):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(o, material, bevel if min(size) > bevel * 2.5 else 0)


def cyl(r, depth, loc, material, rot=(0, 0, 0), verts=24, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    return finish(bpy.context.active_object, material, bevel)


def join(name):
    global parts
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    parts = []
    return o


# ---------------------------------------------------------------- belt
# One quad, UVs in metres along X so a texture repeat of 1 = one metre.
mesh = bpy.data.meshes.new('belt')
h = LENGTH / 2
w = WIDTH / 2
mesh.from_pydata([(-h, -w, 0), (h, -w, 0), (h, w, 0), (-h, w, 0)], [], [(0, 1, 2, 3)])
uv = mesh.uv_layers.new(name='UVMap')
for loop, (u, v) in zip(mesh.loops, [(0, 0), (LENGTH, 0), (LENGTH, 1), (0, 1)]):
    uv.data[loop.index].uv = (u, v)
belt = bpy.data.objects.new('belt', mesh)
bpy.context.collection.objects.link(belt)
belt.data.materials.append(MATS['BELT'])

# ---------------------------------------------------------------- frame
# Side rails: a C-channel read as a box with a lip.
for s in (-1, 1):
    box((LENGTH, 0.05, 0.14), (0, s * RAIL_Y, -0.05), 'steel_dark')
    box((LENGTH, 0.07, 0.012), (0, s * (RAIL_Y + 0.01), 0.022), 'steel', bevel=0.003)
# Body under the belt (the return run), so the gaps don't show the page.
box((LENGTH, WIDTH, 0.1), (0, 0, -0.07), 'rubber', bevel=0)
# Roller ends along the rails, every 0.5 m.
x = -h + 0.25
while x < h:
    for s in (-1, 1):
        cyl(0.018, 0.012, (x, s * (RAIL_Y + 0.028), -0.03), 'steel', rot=(R90, 0, 0), verts=10)
    x += 0.5
# Legs every 1.5 m, with a foot and a brace.
x = -h + 0.75
while x < h:
    for s in (-1, 1):
        box((0.05, 0.05, 0.8), (x, s * RAIL_Y, -0.52), 'steel_dark')
        box((0.12, 0.1, 0.02), (x, s * RAIL_Y, -0.92), 'steel', bevel=0.003)
    box((0.04, RAIL_Y * 2, 0.04), (x, 0, -0.62), 'steel_dark')
    x += 1.5
join('frame')

# ---------------------------------------------------------------- gate
GY = RAIL_Y + 0.1
GH = 0.62
for s in (-1, 1):
    box((0.11, 0.11, GH + 0.2), (0, s * GY, GH / 2 - 0.1), 'ACCENT', bevel=0.012)
    box((0.2, 0.2, 0.03), (0, s * GY, -0.12), 'steel_dark')
    # a hazard collar at the base of each pillar
    box((0.13, 0.13, 0.05), (0, s * GY, 0.03), 'steel_dark', bevel=0.004)
box((0.16, GY * 2 + 0.11, 0.12), (0, 0, GH + 0.04), 'ACCENT', bevel=0.014)
# Under the beam, the housing of the scanner; its strip glows on the page.
box((0.08, GY * 2 - 0.12, 0.05), (0, 0, GH - 0.045), 'steel_dark', bevel=0.006)
box((0.02, GY * 2 - 0.16, 0.012), (0, 0, GH - 0.075), 'EMIT_scan', bevel=0)
# A small control box on the near pillar.
box((0.12, 0.07, 0.16), (0.1, -GY - 0.02, 0.34), 'steel_dark', bevel=0.008)
box((0.08, 0.004, 0.05), (0.1, -GY - 0.057, 0.37), 'EMIT_scan', bevel=0)
cyl(0.012, 0.012, (0.1, -GY - 0.058, 0.3), 'ACCENT', rot=(R90, 0, 0), verts=14)
join('gate')

# ---------------------------------------------------------------- export
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'linha.glb'),
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_texcoords=True,
    export_normals=True,
    export_materials='EXPORT',
    export_apply=True,
    export_extras=False,
    export_cameras=False,
    export_lights=False,
)
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print(f'[linha] belt, frame, gate, ~{tris} triangles -> {OUT}')
