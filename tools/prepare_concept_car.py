"""Build Harbor City's unbranded web derivative of Khronos Car Concept.

Run inside Blender's Python runtime (cloud build workstation only):
blender -b -t 2 -P tools/prepare_concept_car.py -- source.glb output.glb
Source asset attribution and license: public/assets/harbor/SOURCES.md.
We deliberately strip the original textures, variant materials and trademarks.
"""
import bpy
import json
import math
import os
import struct
import sys
import tempfile
from mathutils import Vector, Matrix

source, output = sys.argv[sys.argv.index("--") + 1:]
source, output = os.path.abspath(source), os.path.abspath(output)

# Import geometry without requiring the source's KTX2/BasisU decoder.
# All original images (including logo/plate texture) are unused and never exported.
with open(source, "rb") as f:
    raw = f.read()
json_length = struct.unpack_from("<I", raw, 12)[0]
doc = json.loads(raw[20:20 + json_length])
assert not any(v.get("extensions") for v in doc["bufferViews"]), "Unexpected compressed buffers"
for m in doc["materials"]:
    name = m.get("name") or "DarkTrim"
    m.clear()
    m.update(name=name, pbrMetallicRoughness={"baseColorFactor": [0.4, 0.4, 0.4, 1]})
for mesh in doc["meshes"]:
    for primitive in mesh["primitives"]:
        primitive.pop("extensions", None)
for field in ("textures", "images", "samplers", "extensions", "extensionsUsed", "extensionsRequired"):
    doc.pop(field, None)
encoded = json.dumps(doc, separators=(",", ":")).encode()
encoded += b" " * (-len(encoded) % 4)
rest = raw[20 + json_length:]

bpy.ops.wm.read_factory_settings(use_empty=True)
with tempfile.NamedTemporaryFile(suffix=".glb") as tmp:
    tmp.write(struct.pack("<4sII", b"glTF", 2, 20 + len(encoded) + len(rest)))
    tmp.write(struct.pack("<II", len(encoded), 0x4E4F534A) + encoded + rest)
    tmp.flush()
    bpy.ops.import_scene.gltf(filepath=tmp.name)

# Material names are the runtime contract; base values make the model usable
# even outside Harbor City. Use no external textures and no stamped logos.
finishes = {
    "HarborPaint": ((0.32, 0.045, 0.018, 1), 0.62, 0.25),
    "HarborDarkPaint": ((0.018, 0.021, 0.025, 1), 0.48, 0.30),
    "HarborTrim": ((0.018, 0.021, 0.026, 1), 0.14, 0.58),
    "HarborGlass": ((0.045, 0.075, 0.100, 0.63), 0.20, 0.20),
    "HarborMetal": ((0.38, 0.42, 0.46, 1), 0.75, 0.25),
    "HarborLeather": ((0.12, 0.052, 0.024, 1), 0.0, 0.72),
    "HarborHeadlamp": ((0.85, 0.94, 1, 1), 0.06, 0.26),
    "HarborTaillamp": ((0.55, 0.018, 0.012, 1), 0.04, 0.23),
    "HarborSignal": ((0.32, 0.08, 0.005, 1), 0.02, 0.25),
    "HarborDashboard": ((0.029, 0.046, 0.057, 1), 0.05, 0.45),
}
materials = {}
for name, (color, metal, roughness) in finishes.items():
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = roughness
    if name == "HarborGlass":
        bsdf.inputs["Alpha"].default_value = color[3]
        mat.surface_render_method = "BLENDED"
    materials[name] = mat

def finish(name):
    if name.startswith("Paint 1"): return "HarborPaint"
    if name.startswith("Paint 2"): return "HarborDarkPaint"
    if name == "Glass": return "HarborGlass"
    if name in ("Hardware", "Mirror"): return "HarborMetal"
    if name.startswith("Interior 3"): return "HarborLeather"
    if name == "Headlight": return "HarborHeadlamp"
    if name == "Brakelight": return "HarborTaillamp"
    if name == "Signallight": return "HarborSignal"
    if name == "Dashboard": return "HarborDashboard"
    return "HarborTrim"

def has_wheel_parent(o):
    return o.name.startswith("Wheel") or (o.parent and has_wheel_parent(o.parent))

# Drop hidden mechanical components, tiny footwell bits, source license plate,
# emblem, and wheel assembly. Our own separate animated wheel assemblies replace
# the source's posed front wheels; all other exterior geometry is retained.
discard = {"License Plate", "InteriorSteeringEmblem", "Engine", "Axles",
           "BodyHoodInterior01", "BodyHoodInterior02", "InteriorFloor",
           "InteriorFloormats", "InteriorSeatsFrame2", "InteriorPedalAccel",
           "InteriorPedalAccelArm", "InteriorPedalBrake", "InteriorPedalBrakeArm"}
objects = list(bpy.context.scene.objects)
meshes = [o for o in objects if o.type == "MESH" and o.name not in discard
          and not has_wheel_parent(o)]
# Bake existing world transforms into local vertex positions. Source Blender
# front is -Y, which glTF exports to +Z. Keep the exact game footprint.
world_x = 0.87
world_y = 4.4 / (2.417 + 1.940)
center_y = (-2.417 + 1.940) / 2
# Wheels of radius .36 meet the road with axle center at .36; source axle .384.
world_z = 1.0
shift_z = 0.36 - 0.383759
transform = Matrix.Translation((0, -center_y * world_y, shift_z)) @ Matrix.Diagonal((world_x, world_y, world_z, 1.0))
batches = {}
# Apply safe polygon reductions on each panel, with a stricter budget on hidden
# and tiny details, to avoid one draw call per imported mesh.
for old in meshes:
    mesh = old.data.copy()
    mesh.transform(transform @ old.matrix_world)
    o = bpy.data.objects.new(old.name + "_optimized", mesh)
    bpy.context.collection.objects.link(o)
    for idx, material in enumerate(mesh.materials):
        mesh.materials[idx] = materials[finish(material.name if material else "")]
    name = old.name
    mesh.calc_loop_triangles()
    triangles = len(mesh.loop_triangles)
    target = 0.21 if name.startswith("Body") else 0.15
    if name in ("BodyHood", "BodyRearPanelsColor1", "BodyPillars", "BodyPanelsColor2"):
        target = 0.27
    if name == "BodyWindshieldWipers": target = 0.035
    if triangles > 300:
        mod = o.modifiers.new("Web geometry budget", "DECIMATE")
        mod.ratio = max(target, 100 / triangles)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    # Preserve hard/smooth normals from the source through the modifier.
    # One material per node is the common case, join per finish to batch.
    if len(mesh.materials) == 1:
        batches.setdefault(mesh.materials[0].name, []).append(o)
    else:
        # A multi-material node has a small number of primitives already.
        batches.setdefault(o.name, []).append(o)

for old in reversed(objects):
    bpy.data.objects.remove(old, do_unlink=True)
for name, objects in batches.items():
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects: o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    bpy.context.object.name = name

bpy.ops.object.select_all(action="DESELECT")
for o in bpy.context.scene.objects:
    if o.type == "MESH":
        o.select_set(True)
bpy.ops.export_scene.gltf(filepath=output, export_format="GLB", use_selection=True,
                          export_texcoords=False, export_normals=True, export_materials="EXPORT",
                          export_cameras=False, export_lights=False)
print("Exported", output)
