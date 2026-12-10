"""Builds the 14 tools of the AI Workbench's pegboard (<painel-ferramentas>).

Run headless:

    blender --background --factory-startup --python scripts/blender/ferramentas.py -- [--out assets/3d/oficina]

or `npm run assets:ferramentas`. Writes ferramentas.glb to --out.

One object per skill, named `tool_<skill id>` (the ids in src/data/skills.ts).
Every tool is modelled hanging from its hook: the hook point is the origin,
the tool hangs down (-Z), lies flat in the XZ plane and faces -Y (the camera).
The page lays them out on the board and animates them, so they are exported
at the origin, unlit (no bake: they move and turn under real-time light).

Material names are a contract with src/oficina/ferramentas.ts:
  HANDLE  painted parts: recoloured with the skill branch's theme colour
  glass   lens / vial: made transparent there
  others  (steel, steel_dark, brass, wood, face, bristle) kept as exported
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


mat('steel', (0.62, 0.64, 0.67), 0.32, 0.95)
mat('steel_dark', (0.09, 0.09, 0.1), 0.45, 0.6)
mat('brass', (0.78, 0.58, 0.24), 0.35, 1.0)
mat('wood', (0.46, 0.3, 0.17), 0.7)
mat('HANDLE', (0.9, 0.9, 0.9), 0.5)
mat('glass', (0.75, 0.88, 0.95), 0.05)
mat('face', (0.9, 0.88, 0.82), 0.6)
mat('bristle', (0.72, 0.62, 0.44), 0.9)

R90 = math.pi / 2
parts = []


def _finish(o, material, bevel):
    if bevel:
        mod = o.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        mod.limit_method = 'ANGLE'
    o.data.materials.append(MATS[material])
    parts.append(o)
    return o


def box(size, loc, material, rot=(0, 0, 0), bevel=0.003):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, material, bevel if min(size) > bevel * 2.5 else 0)


def cyl(r, depth, loc, material, rot=(0, 0, 0), verts=20, bevel=0.002):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    return _finish(bpy.context.active_object, material, bevel if min(r, depth) > bevel * 2.5 else 0)


def torus(major, minor, loc, material, rot=(R90, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=28, minor_segments=10, location=loc, rotation=rot)
    return _finish(bpy.context.active_object, material, 0)


def tool(skill_id):
    """Joins the parts built since the last call into one object `tool_<id>`."""
    global parts
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.convert(target='MESH')  # applies the bevels
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = f'tool_{skill_id}'
    bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
    parts = []
    return o


# --- IA branch -------------------------------------------------------------

# llm: a cordless drill — the motor of the branch.
box((0.16, 0.06, 0.085), (0.005, 0, -0.06), 'HANDLE', bevel=0.012)
cyl(0.018, 0.05, (0.105, 0, -0.06), 'steel_dark', rot=(0, R90, 0))
cyl(0.0045, 0.075, (0.165, 0, -0.06), 'steel', rot=(0, R90, 0), verts=10)
box((0.045, 0.05, 0.14), (-0.03, 0, -0.16), 'steel_dark', rot=(0, math.radians(-10), 0), bevel=0.01)
box((0.085, 0.066, 0.04), (-0.04, 0, -0.245), 'HANDLE', bevel=0.008)
tool('llm')

# rag: a loupe — retrieval is inspection.
torus(0.05, 0.008, (0, 0, -0.06), 'steel')
cyl(0.045, 0.004, (0, 0, -0.06), 'glass', rot=(R90, 0, 0), verts=32)
cyl(0.007, 0.03, (0, 0, -0.123), 'steel', verts=12)
cyl(0.013, 0.13, (0, 0, -0.2), 'HANDLE', verts=16)
tool('rag')

# agent: an adjustable wrench — adapts to whatever the task needs.
box((0.024, 0.016, 0.04), (-0.03, 0, -0.012), 'steel')
box((0.024, 0.016, 0.03), (0.03, 0, -0.018), 'steel')
box((0.095, 0.017, 0.05), (0, 0, -0.05), 'steel', bevel=0.006)
cyl(0.009, 0.034, (0.0, 0, -0.072), 'brass', rot=(0, R90, 0), verts=12)
box((0.034, 0.012, 0.2), (0, 0, -0.17), 'steel')
box((0.04, 0.018, 0.09), (0, 0, -0.225), 'HANDLE', bevel=0.007)
tool('agent')

# auto: a ratchet — repeats the motion by itself.
cyl(0.03, 0.022, (0, 0, -0.03), 'steel', rot=(R90, 0, 0), verts=24)
box((0.012, 0.03, 0.012), (0, -0.015, -0.03), 'steel_dark', bevel=0)
box((0.012, 0.006, 0.016), (0.018, -0.012, -0.03), 'brass', bevel=0)
box((0.024, 0.014, 0.12), (0, 0, -0.1), 'steel')
box((0.032, 0.022, 0.11), (0, 0, -0.205), 'HANDLE', bevel=0.008)
tool('auto')

# eval: a caliper — measurement, acceptance criteria.
box((0.022, 0.006, 0.3), (0, 0, -0.155), 'steel', bevel=0.0015)
box((0.06, 0.006, 0.016), (0.03, 0, -0.02), 'steel', bevel=0.0015)
box((0.062, 0.006, 0.016), (0.031, 0, -0.09), 'steel', bevel=0.0015)
box((0.036, 0.014, 0.05), (0.002, 0, -0.1), 'steel_dark', bevel=0.003)
cyl(0.006, 0.004, (0.002, -0.009, -0.115), 'HANDLE', rot=(R90, 0, 0), verts=12)
for k in range(10):  # graduations
    box((0.006 if k % 5 else 0.01, 0.0012, 0.0012), (-0.006, -0.0034, -0.14 - k * 0.014), 'steel_dark', bevel=0)
tool('eval')

# --- Web branch ------------------------------------------------------------

# react: a socket set on a rail — small reusable components.
box((0.2, 0.014, 0.022), (0, 0, -0.016), 'HANDLE', bevel=0.004)
for k, (r, h) in enumerate(((0.012, 0.035), (0.014, 0.04), (0.017, 0.045), (0.02, 0.05))):
    x = -0.072 + k * 0.048
    cyl(r, h, (x, 0, -0.027 - h / 2), 'steel', verts=20)
    cyl(r * 0.62, 0.002, (x, 0, -0.027 - h - 0.0005), 'steel_dark', verts=6, bevel=0)
tool('react')

# next: a carpenter's square — structure.
box((0.02, 0.0045, 0.27), (0, 0, -0.135), 'steel', bevel=0.0015)
box((0.15, 0.022, 0.032), (0.065, 0, -0.254), 'HANDLE', bevel=0.005)
for k in range(12):
    box((0.008 if k % 4 else 0.013, 0.001, 0.0012), (-0.004, -0.0028, -0.02 - k * 0.018), 'steel_dark', bevel=0)
tool('next')

# node: a double box-end (ring) wrench — tightens the integrations.
torus(0.019, 0.0075, (0, 0, -0.022), 'steel')
box((0.022, 0.009, 0.2), (0, 0, -0.14), 'steel', bevel=0.003)
torus(0.023, 0.0085, (0, 0, -0.262), 'steel')
box((0.026, 0.012, 0.07), (0, 0, -0.14), 'HANDLE', bevel=0.004)
tool('node')

# ts: a spirit level — types keep things level.
box((0.31, 0.026, 0.046), (0, 0, -0.045), 'HANDLE', bevel=0.004)
box((0.05, 0.028, 0.018), (0, 0, -0.045), 'glass', bevel=0.003)
box((0.012, 0.03, 0.01), (0.006, 0, -0.045), 'face', bevel=0)
for x in (-0.15, 0.15):
    box((0.014, 0.03, 0.05), (x, 0, -0.045), 'steel_dark', bevel=0.003)
cyl(0.008, 0.03, (-0.1, 0, -0.03), 'steel_dark', rot=(R90, 0, 0), verts=12, bevel=0)
tool('ts')

# ux: a paint brush — the finish.
cyl(0.009, 0.13, (0, 0, -0.065), 'HANDLE', verts=16)
box((0.052, 0.015, 0.035), (0, 0, -0.145), 'steel', bevel=0.003)
box((0.048, 0.013, 0.065), (0, 0, -0.195), 'bristle', bevel=0.004)
tool('ux')

# --- Dados branch ----------------------------------------------------------

# sql: pliers — joins.
for s in (-1, 1):
    box((0.016, 0.011, 0.165), (s * 0.016, 0, -0.085), 'HANDLE', rot=(0, s * math.radians(7), 0), bevel=0.005)
cyl(0.012, 0.022, (0, 0, -0.175), 'brass', rot=(R90, 0, 0), verts=16)
box((0.034, 0.013, 0.05), (0, 0, -0.205), 'steel', bevel=0.004)
box((0.022, 0.011, 0.035), (0, 0, -0.245), 'steel', bevel=0.004)
tool('sql')

# pg: a hammer — the main workhorse.
box((0.125, 0.036, 0.036), (0.01, 0, -0.018), 'steel_dark', bevel=0.005)
box((0.04, 0.03, 0.022), (-0.07, 0, -0.03), 'steel_dark', rot=(0, math.radians(-25), 0), bevel=0.004)
box((0.026, 0.022, 0.27), (0, 0, -0.17), 'wood', bevel=0.006)
box((0.032, 0.028, 0.095), (0, 0, -0.255), 'HANDLE', bevel=0.008)
tool('pg')

# docker: a corrugated shipping container — literally.
box((0.18, 0.08, 0.08), (0, 0, -0.06), 'HANDLE', bevel=0.003)
for k in range(13):
    box((0.006, 0.084, 0.072), (-0.084 + k * 0.014, 0, -0.06), 'HANDLE', bevel=0)
for x in (-0.09, 0.09):
    box((0.006, 0.086, 0.086), (x, 0, -0.06), 'steel_dark', bevel=0)
box((0.01, 0.004, 0.06), (0.06, -0.043, -0.06), 'steel', bevel=0)
cyl(0.004, 0.024, (0, 0, -0.012), 'steel', verts=8, bevel=0)
tool('docker')

# dash: a pressure gauge — a dashboard you can hang.
cyl(0.052, 0.03, (0, 0, -0.07), 'steel', rot=(R90, 0, 0), verts=32)
cyl(0.045, 0.002, (0, -0.0155, -0.07), 'face', rot=(R90, 0, 0), verts=32, bevel=0)
box((0.004, 0.002, 0.04), (0.01, -0.017, -0.06), 'HANDLE', rot=(0, math.radians(-35), 0), bevel=0)
cyl(0.005, 0.004, (0, -0.018, -0.07), 'steel_dark', rot=(R90, 0, 0), verts=10, bevel=0)
for k in range(9):  # dial ticks
    a = math.radians(-135 + k * 33.75)
    box((0.0016, 0.001, 0.008), (math.sin(a) * 0.036, -0.0168, -0.07 + math.cos(a) * 0.036), 'steel_dark', rot=(0, -a, 0), bevel=0)
cyl(0.008, 0.035, (0, 0, -0.138), 'brass', verts=12)
cyl(0.015, 0.018, (0, 0, -0.16), 'brass', verts=6)
cyl(0.004, 0.01, (0, 0, -0.016), 'steel', verts=8, bevel=0)
tool('dash')

# ---------------------------------------------------------------- export

bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(
    filepath=os.path.join(OUT, 'ferramentas.glb'),
    export_format='GLB',
    use_selection=True,
    export_yup=True,
    export_texcoords=False,
    export_normals=True,
    export_materials='EXPORT',
    export_apply=True,
    export_extras=False,
    export_cameras=False,
    export_lights=False,
)
tools = [o.name for o in bpy.data.objects if o.name.startswith('tool_')]
tris = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
print(f'[ferramentas] {len(tools)} tools, ~{tris} triangles → {OUT}')
