"""Builds MakeHuman people with MPFB in a background Blender and exports each as a GLB.

Run (isolated profile, so the owner's own Blender settings are untouched; see README.md):
  BLENDER_USER_RESOURCES=~/Documents/makehuman-assets/blender-profile \
    /Applications/Blender.app/Contents/MacOS/Blender -b \
    --python scripts/characters/generate.py -- scripts/characters/soldiers.json out_dir game

`game` builds the game's figures: the skeleton put on the rig's rest joints (character-rig.ts), the dressing
simplified, textures as WebP at most 1024 px, and meshopt compression. Without it, full-detail mockups.

people.json: a list of {name, phenotype: {gender, age, muscle, weight, height, proportions, race: {asian, african, caucasian}},
skin, hair, eyebrows, eyelashes, eyes, clothes: [...]}. Asset names are basenames (e.g. "young_asian_male.mhmat").
"""
import json, os, sys
import bpy
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
from bl_ext.user_default.mpfb.services.rigservice import RigService
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index("--") + 1:]
people, out_dir = json.load(open(args[0])), args[1]
GAME = len(args) > 2 and args[2] == "game"

# The game rig's rest joints (character-rig.ts, CHARACTER_DIMENSIONS), in the game's frame: y up, facing -z, left at -x.
# Blender's frame for the same figure (MakeHuman faces -Y, its left at +X): (x, y, z) game -> (-x, z, y).
def B(x, y, z=0.0):
    return Vector((-x, z, y))
HIPS, SPINE, CHEST, NECK, HEAD = .935, 1.035, 1.235, 1.505, 1.585
SHOULDER_X, SHOULDER_Y, ELBOW_Y, WRIST_Y = .172, 1.47, 1.47 - .31, 1.47 - .31 - .28
HIP_X, HIP_Y, KNEE_Y, ANKLE_Y = .1, .905, .905 - .421, .905 - .421 - .404
TARGETS = {  # bone: (head, tail or None to keep its direction and length)
    "pelvis": (B(0, HIPS), B(0, SPINE)), "spine_01": (B(0, SPINE), B(0, (SPINE + CHEST) / 2)),
    "spine_02": (B(0, (SPINE + CHEST) / 2), B(0, CHEST)), "spine_03": (B(0, CHEST), B(0, NECK)),
    "neck_01": (B(0, NECK), B(0, HEAD)), "head": (B(0, HEAD), None),
}
for side, sx in (("l", -1), ("r", 1)):
    TARGETS.update({
        "clavicle_" + side: (B(sx * .02, SHOULDER_Y), B(sx * SHOULDER_X, SHOULDER_Y)),
        "upperarm_" + side: (B(sx * SHOULDER_X, SHOULDER_Y), B(sx * SHOULDER_X, ELBOW_Y)),
        "lowerarm_" + side: (B(sx * SHOULDER_X, ELBOW_Y), B(sx * SHOULDER_X, WRIST_Y)),
        "hand_" + side: (B(sx * SHOULDER_X, WRIST_Y), None),
        "thigh_" + side: (B(sx * HIP_X, HIP_Y), B(sx * HIP_X, KNEE_Y)),
        "calf_" + side: (B(sx * HIP_X, KNEE_Y), B(sx * HIP_X, ANKLE_Y)),
        "foot_" + side: (B(sx * HIP_X, ANKLE_Y), None),
    })


# The torso keeps the pose MakeHuman fitted (a forward lean in the spine and neck): only arms and legs are aimed.
TORSO = {"pelvis", "spine_01", "spine_02", "spine_03", "neck_01", "head", "clavicle_l", "clavicle_r"}


def retarget(armature):
    """Moves every mapped bone onto its game joint (stretching it to the game's limb length), as the new rest pose."""
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode="POSE")
    order = [b.name for b in armature.data.bones]  # parents come before children
    for name in order:
        if name not in TARGETS:
            continue
        pb, rest = armature.pose.bones[name], armature.data.bones[name]
        head, tail = TARGETS[name]
        if name in TORSO:
            # Moved, never turned or stretched: turning the neck upright tipped every face back towards the sky.
            rot, stretch = rest.matrix_local.to_3x3().normalized(), 1.0
        else:
            current = pb.matrix.copy()
            y_axis = (current.to_3x3() @ Vector((0, 1, 0))).normalized()
            length = (pb.tail - pb.head).length
            if tail is None:
                direction, stretch = y_axis, 1.0
            else:
                direction, stretch = (tail - head).normalized(), (tail - head).length / max(length, 1e-6)
            rot = y_axis.rotation_difference(direction).to_matrix() @ current.to_3x3().normalized()
        m = rot.to_4x4() @ Matrix.Diagonal((1.0, stretch, 1.0, 1.0))
        m.translation = head
        pb.matrix = m
        bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")
    RigService.apply_pose_as_rest_pose(armature)

os.makedirs(out_dir, exist_ok=True)


def clear():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for block in (bpy.data.meshes, bpy.data.armatures, bpy.data.materials, bpy.data.images):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


for person in people:
    clear()
    info = HumanService._create_default_human_info_dict()
    phenotype = TargetService.get_default_macro_info_dict()
    phenotype.update({k: v for k, v in person.get("phenotype", {}).items() if k != "race"})
    phenotype["race"].update(person.get("phenotype", {}).get("race", {}))
    info["phenotype"] = phenotype
    info["rig"] = "game_engine"
    info["skin_mhmat"] = person.get("skin", "")
    info["skin_material_type"] = "GAMEENGINE"
    info["eyes_material_type"] = "MAKESKIN"
    for key in ("eyes", "eyebrows", "eyelashes", "hair", "teeth", "tongue"):
        info[key] = person.get(key, "")
    info["clothes"] = person.get("clothes", [])
    info["clothes_material_type"] = "GAMEENGINE"
    settings = HumanService.get_default_deserialization_settings()
    # MPFB lifts the mesh onto the ground after fitting the rig, leaving the skeleton a metre low: build at the origin, lift both after.
    settings.update({"detailed_helpers": True, "subdiv_levels": 0, "override_rig": "game_engine", "material_instances": "NEVER", "feet_on_ground": False})
    basemesh = HumanService.deserialize_from_dict(info, settings)
    # Arms down from the A pose (a little out from the sides and forward), applied as the rest pose,
    # so the game's rig, which rests with its arms hanging, can take the mesh as it is.
    armature = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode="POSE")
    for side, sx in (("l", 1), ("r", -1)):
        pb = armature.pose.bones["upperarm_" + side]
        head = pb.head.copy()
        turn = (pb.tail - pb.head).normalized().rotation_difference(Vector((sx * .16, -.04, -1)).normalized())
        pb.matrix = Matrix.Translation(head) @ turn.to_matrix().to_4x4() @ Matrix.Translation(-head) @ pb.matrix
        bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode="OBJECT")
    RigService.apply_pose_as_rest_pose(armature)
    if GAME:
        retarget(armature)
    body = next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human")
    lowest = min((body.matrix_world @ v.co).z for v in body.data.vertices if body.vertex_groups.get("body") and any(g.group == body.vertex_groups["body"].index for g in v.groups))
    print("LOWEST", person["name"], round(lowest, 4))
    if not GAME:
        armature.location.z -= lowest
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    print("PERSON", person["name"], "objects", [(o.name, len(o.data.polygons), [m.type for m in o.modifiers]) for o in meshes])
    if GAME:
        # Game budget: simplify the dressing (weights follow the collapse), keep the face, halve big textures.
        ratios = {"Human": .55, "casualsuit": .25, "worksuit": .25, "tactical_vest": .12, "helmet": .12, "shoes": .4, "short0": .6}
        for obj in [o for o in bpy.data.objects if o.type == "MESH"]:
            ratio = ratios["Human"] if obj.name == "Human" else next((r for key, r in ratios.items() if key != "Human" and key in obj.name), None)
            if ratio:
                mod = obj.modifiers.new("Game decimate", "DECIMATE"); mod.ratio = ratio
            for slot in obj.material_slots:
                mat = slot.material
                if mat is None:
                    continue
        for image in bpy.data.images:
            w, h = image.size
            name = image.name.lower()
            limit = 256 if "shoes" in name else 512 if any(k in name for k in ("normal", "nrm", "casualsuit", "worksuit", "short0", "eye")) else 1024
            if max(w, h) > limit:
                f = limit / max(w, h); image.scale(int(w * f), int(h * f))
    path = os.path.join(out_dir, person["name"] + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=False, export_apply=True, export_skins=True,
                              export_yup=True, export_animations=False, export_image_format="WEBP" if GAME else "JPEG", export_jpeg_quality=85, export_image_quality=82,
                              **({"export_meshopt_compression_enable": True} if GAME else {}))
    print("WROTE", path, os.path.getsize(path))
