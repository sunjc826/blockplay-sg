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
import json, math, os, sys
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


def skin_mean(body):
    """The skin texture's average colour (linear), where it is opaque: the game tints skin from it towards a look's own."""
    import numpy as np
    for slot in body.material_slots:
        if not slot.material or not slot.material.use_nodes:
            continue
        for node in slot.material.node_tree.nodes:
            if node.type == "TEX_IMAGE" and node.image and node.image.size[0] > 0:
                px = np.array(node.image.pixels[:], dtype=np.float32).reshape(-1, 4)
                px = px[px[:, 3] > .5][:, :3]
                if len(px):
                    srgb = np.median(px, axis=0)
                    lin = np.where(srgb <= .04045, srgb / 12.92, ((srgb + .055) / 1.055) ** 2.4)
                    # On the object: the glTF exporter keeps an object's custom properties as extras, not a material's.
                    body["figureSkinMean"] = [float(v) for v in lin]
                    return
    print("SKIN_MEAN_MISSING", body.name)


def add_headscarf(body):
    """A headscarf from the body's own head, neck and shoulders, lifted off the skin, with the face left open."""
    import bmesh
    scarf = body.copy(); scarf.data = body.data.copy(); scarf.name = "Human.headscarf"
    bpy.context.collection.objects.link(scarf)
    for mod in list(scarf.modifiers):
        if mod.type != "ARMATURE":
            scarf.modifiers.remove(mod)
    groups = {g.name: g.index for g in scarf.vertex_groups}
    def weight(v, name):
        index = groups.get(name)
        return next((g.weight for g in v.groups if g.group == index), 0.0) if index is not None else 0.0
    head_z = HEAD  # the head bone's height (Blender z is the game's y)
    keep = set()
    for v in scarf.data.vertices:
        x, y, z = v.co
        upper = weight(v, "head") + weight(v, "neck_01")
        shoulders = (weight(v, "spine_03") + weight(v, "clavicle_l") + weight(v, "clavicle_r")) > .3 and z > SHOULDER_Y - .06 and abs(x) < .2
        # The opening: chin to just above the brows, so the scarf frames the face over the forehead.
        face = y < -.035 and head_z - .045 < z < head_z + .112 and abs(x) < .07
        # Only the body itself: the base mesh also carries helper shells (hair, tights, joint cubes) that the mask hides.
        if weight(v, "body") > 0 and (upper > .3 or shoulders) and not face:
            keep.add(v.index)
    bm = bmesh.new(); bm.from_mesh(scarf.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.index not in keep], context="VERTS")
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * .012
    bm.to_mesh(scarf.data); bm.free()
    material = bpy.data.materials.new("headscarf"); material.use_nodes = True
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.3, .3, .3, 1)
    scarf.data.materials.clear(); scarf.data.materials.append(material)
    return scarf


def add_helmet(body, style):
    """
    A combat helmet: a smooth ellipsoid sized from the model's cranium with room for its padding, cut along the
    helmet's line (just over the brows, over the tops of the ears, down to the nape), its rim turned out into a brim
    (deeper at the front), given thickness and carried by the head. "round" is the forces' covered helmet; "slab"
    Black Kite's, flat-sided with a taller crown (its ridge is added in the game).
    """
    import bmesh, math
    groups = {g.name: g.index for g in body.vertex_groups}
    def weight(v, name):
        index = groups.get(name)
        return next((g.weight for g in v.groups if g.group == index), 0.0) if index is not None else 0.0
    cranium = [v.co.copy() for v in body.data.vertices if weight(v, "body") > 0 and weight(v, "head") > .5]
    # Widest at the level of the ears, where the shell has to clear the head.
    band = [c for c in cranium if HEAD + .04 < c.z < HEAD + .13]
    cx = (min(c.x for c in band) + max(c.x for c in band)) / 2; cy = (min(c.y for c in band) + max(c.y for c in band)) / 2
    pad = .024
    rx = (max(c.x for c in band) - min(c.x for c in band)) / 2 + pad
    ry = (max(c.y for c in band) - min(c.y for c in band)) / 2 + pad
    cz = HEAD + .06; rz = max(c.z for c in cranium) + pad - cz
    if style == "slab":
        rz *= 1.08; rx *= .94
    def rim(theta):
        # theta 0 straight ahead (-Y), pi behind: the helmet's line falls from over the brows to the nape.
        t = abs(theta) / math.pi
        t = t * t * (3 - 2 * t)
        line = HEAD + .118 - .11 * t
        if style == "highcut":
            # Cut away over the ears (where a headset sits), coming down again behind them.
            ear = math.exp(-((abs(theta) - math.pi * .5) / .42) ** 2)
            line = HEAD + .12 - .07 * t + .03 * ear
        return line
    def point(theta, phi):
        x, y = math.sin(phi) * math.sin(theta), -math.sin(phi) * math.cos(theta)
        if style == "slab":
            # Flat sides: the flanks pushed in towards a slab.
            x = math.copysign(min(abs(x), .62) + max(0, abs(x) - .62) * .1, x)
        return Vector((cx + x * rx, cy + y * ry, cz + math.cos(phi) * rz))
    bm = bmesh.new()
    columns, rows = 56, 18
    crown = bm.verts.new(Vector((cx, cy, cz + rz)))
    grid = []
    for i in range(columns):
        theta = -math.pi + 2 * math.pi * i / columns
        last = math.acos(max(-1, min(1, (rim(theta) - cz) / rz)))
        grid.append([bm.verts.new(point(theta, last * (k + 1) / rows)) for k in range(rows)])
    for i in range(columns):
        a, b = grid[i], grid[(i + 1) % columns]
        bm.faces.new((crown, b[0], a[0]))
        for k in range(rows - 1):
            bm.faces.new((a[k], b[k], b[k + 1], a[k + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # The brim: the rim extruded outward (more at the front, where it shades the eyes) and a little down.
    # A high-cut helmet has none, only a rolled edge.
    made = bmesh.ops.extrude_edge_only(bm, edges=[e for e in bm.edges if e.is_boundary])["geom"]
    lip = .3 if style == "highcut" else 1.0
    for v in [g for g in made if isinstance(g, bmesh.types.BMVert)]:
        out = Vector((v.co.x - cx, v.co.y - cy, 0)).normalized()
        front = max(0.0, -out.y) * (0 if style == "highcut" else 1)
        v.co.x += out.x * (.01 + .016 * front) * lip; v.co.y += out.y * (.01 + .016 * front) * lip; v.co.z -= (.006 + .004 * front) * lip
    bm.normal_update()
    mesh = bpy.data.meshes.new("helmet_" + style); bm.to_mesh(mesh); bm.free()
    shell = bpy.data.objects.new("Human.shell_" + style, mesh); bpy.context.collection.objects.link(shell)
    armature = body.parent if body.parent and body.parent.type == "ARMATURE" else next(o for o in bpy.data.objects if o.type == "ARMATURE")
    shell.parent = armature
    head_group = shell.vertex_groups.new(name="head"); head_group.add(list(range(len(mesh.vertices))), 1.0, "REPLACE")
    shell.modifiers.new("Armature", "ARMATURE").object = armature
    solid = shell.modifiers.new("Helmet shell", "SOLIDIFY"); solid.thickness = .007; solid.offset = -1
    for poly in mesh.polygons:
        poly.use_smooth = True
    # The role band: a strip of the shell's own surface between two heights, lifted 5 mm (closer, the occlusion pass reads it as a crease), coloured in the game.
    band = bmesh.new()
    def at_height(theta, z, lift):
        phi = math.acos(max(-1, min(1, (z - cz) / rz)))
        p = point(theta, phi); centre = Vector((cx, cy, p.z))
        return centre + (p - centre) * (1 + lift / max((p - centre).length, 1e-6))
    low, high = HEAD + .132, HEAD + .158
    ring = [(band.verts.new(at_height(t, low, .005)), band.verts.new(at_height(t, high, .005)))
            for t in [-math.pi + 2 * math.pi * i / columns for i in range(columns)]]
    for i in range(columns):
        (a0, a1), (b0, b1) = ring[i], ring[(i + 1) % columns]
        band.faces.new((a0, b0, b1, a1))
    bmesh.ops.recalc_face_normals(band, faces=band.faces)
    band_mesh = bpy.data.meshes.new("helmetband"); band.to_mesh(band_mesh); band.free()
    # Hair under the shell would poke through it: keep only what shows below the helmet's line.
    for hair in [o for o in bpy.data.objects if o.type == "MESH" and any(k in o.name for k in ("short0", "long0", "ponytail", "braid", "bob0", "afro"))]:
        hb = bmesh.new(); hb.from_mesh(hair.data)
        bmesh.ops.delete(hb, geom=[v for v in hb.verts if v.co.z > rim(math.atan2(v.co.x - cx, -(v.co.y - cy))) - .012], context="VERTS")
        hb.to_mesh(hair.data); hb.free()
    band_obj = bpy.data.objects.new("Human.helmetband", band_mesh); bpy.context.collection.objects.link(band_obj)
    band_obj.parent = armature
    band_obj.vertex_groups.new(name="head").add(list(range(len(band_mesh.vertices))), 1.0, "REPLACE")
    band_obj.modifiers.new("Armature", "ARMATURE").object = armature
    for poly in band_mesh.polygons:
        poly.use_smooth = True
    band_material = bpy.data.materials.new("helmetband"); band_material.use_nodes = True
    band_mesh.materials.append(band_material)
    if style == "highcut":
        add_helmet_fittings(armature, point, rim, cx, cy)
    material = bpy.data.materials.new("helmet_" + style); material.use_nodes = True
    # Grey at the shade the game's recolouring expects for a helmet (figure luminance .14).
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.14, .14, .14, 1)
    material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .75
    mesh.materials.append(material)
    return shell


def rigid_part(name, bm, armature, color, roughness=.6, metallic=0.0):
    """A finished bmesh as an object carried by the head, with a plain material."""
    mesh = bpy.data.meshes.new(name); bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new("Human." + name, mesh); bpy.context.collection.objects.link(obj)
    obj.parent = armature
    obj.vertex_groups.new(name="head").add(list(range(len(mesh.vertices))), 1.0, "REPLACE")
    obj.modifiers.new("Armature", "ARMATURE").object = armature
    for poly in mesh.polygons:
        poly.use_smooth = True
    material = bpy.data.materials.new(name); material.use_nodes = True
    bsdf = material.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1); bsdf.inputs["Roughness"].default_value = roughness; bsdf.inputs["Metallic"].default_value = metallic
    mesh.materials.append(material)
    return obj


def add_box(bm, centre, size, rotation=None):
    import bmesh
    from mathutils import Matrix
    m = Matrix.Translation(centre) @ (rotation.to_4x4() if rotation else Matrix.Identity(4)) @ Matrix.Diagonal((*size, 1))
    bmesh.ops.create_cube(bm, size=1, matrix=m)


OPTICS = False  # set per person: Freedom Force's folded twin optics on the high-cut helmet's mount


def add_helmet_fittings(armature, point, rim, cx, cy):
    """A high-cut helmet's side rails and the night-vision mount on its front (dark polymer, not recoloured)."""
    import bmesh, math
    from mathutils import Euler, Matrix
    bm = bmesh.new()
    for side in (-1, 1):
        # A rail along each side, just above the cut-out, following the shell's slope.
        theta = side * math.pi * .5
        a, b = point(theta - side * .45, 0), point(theta + side * .45, 0)  # direction only
        for k in range(5):
            t = side * (math.pi * .5 + (k - 2) * .16)
            z = rim(t) + .016
            p = point_at_height(point, t, z)
            out = Vector((p.x - cx, p.y - cy, 0)).normalized()
            add_box(bm, p + out * .004, (.006, .024, .014), Euler((0, 0, math.atan2(out.y, out.x) - math.pi * .5)).to_matrix())
    # The mount: a shroud plate high on the front.
    front = point_at_height(point, 0, HEAD + .175)
    add_box(bm, front + Vector((0, -.006, 0)), (.045, .01, .03), Euler((-.35, 0, 0)).to_matrix())
    if OPTICS:
        # Twin night-vision tubes folded up against the shell, on an arm from the mount.
        add_box(bm, front + Vector((0, -.022, .004)), (.05, .022, .016), Euler((-.35, 0, 0)).to_matrix())
        for side in (-1, 1):
            tube = front + Vector((side * .032, -.03, -.004))
            bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=.017, radius2=.019, depth=.075,
                                  matrix=Matrix.Translation(tube) @ Euler((-.5, 0, 0)).to_matrix().to_4x4())
    rigid_part("helmetfittings", bm, armature, (.04, .045, .05), .55)


def point_at_height(point, theta, z):
    """The shell's surface point at angle theta and height z (searching its profile)."""
    lo, hi = 0.0, math.pi
    for _ in range(30):
        mid = (lo + hi) / 2
        if point(theta, mid).z > z:
            lo = mid
        else:
            hi = mid
    return point(theta, (lo + hi) / 2)


def add_headset(body, armature):
    """Comms headset: an ear cup over each ear and a boom microphone from the left one to the mouth."""
    import bmesh, math
    from mathutils import Euler, Matrix
    groups = {g.name: g.index for g in body.vertex_groups}
    def weight(v, name):
        index = groups.get(name)
        return next((g.weight for g in v.groups if g.group == index), 0.0) if index is not None else 0.0
    head = [v.co.copy() for v in body.data.vertices if weight(v, "body") > 0 and weight(v, "head") > .5 and HEAD + .02 < v.co.z < HEAD + .1]
    bm = bmesh.new()
    ears = {}
    for side in (-1, 1):
        rows = [c for c in head if c.x * side > 0]
        outer = max(rows, key=lambda c: c.x * side)
        near = [c for c in rows if abs(c.x - outer.x) < .015]
        centre = Vector((outer.x + side * .016, sum(c.y for c in near) / len(near), sum(c.z for c in near) / len(near)))
        ears[side] = centre
        bmesh.ops.create_cone(bm, cap_ends=True, segments=20, radius1=.032, radius2=.028, depth=.028,
                              matrix=Matrix.Translation(centre) @ Euler((0, math.pi * .5, 0)).to_matrix().to_4x4())
    # The boom: from the left cup, forward and down to the corner of the mouth.
    start = ears[1] + Vector((.0, -.02, -.012)); end = Vector((.035, ears[1].y - .11, HEAD + .005))
    length = (end - start).length; mid = (start + end) / 2
    direction = (end - start).normalized()
    rot = Vector((0, 0, 1)).rotation_difference(direction).to_matrix().to_4x4()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=.004, radius2=.004, depth=length, matrix=Matrix.Translation(mid) @ rot)
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=.009, matrix=Matrix.Translation(end))
    rigid_part("headset", bm, armature, (.035, .037, .04), .5)


def add_load_vest(body):
    """A light load-bearing vest (the forces' kind, not a plate carrier): front and back panels with
    shoulder straps, open under the arms but for a belt round the waist, cut from the body's own torso and
    lifted clear of the shirt; three magazine pouches low on the front, a utility pouch on the chest, a
    hydration pack on the back. Every pouch follows the vest where it sits."""
    import bmesh
    from mathutils import kdtree
    vest = body.copy(); vest.data = body.data.copy(); vest.name = "Human.load_vest"
    bpy.context.collection.objects.link(vest)
    for mod in list(vest.modifiers):
        if mod.type != "ARMATURE":
            vest.modifiers.remove(mod)
    groups = {g.name: g.index for g in vest.vertex_groups}
    def weight(v, name):
        index = groups.get(name)
        return next((g.weight for g in v.groups if g.group == index), 0.0) if index is not None else 0.0
    arms = [n for n in groups if n.startswith(("upperarm", "lowerarm", "hand", "thigh"))]
    necks = [n for n in groups if n.startswith(("neck", "head"))]
    bm = bmesh.new(); bm.from_mesh(vest.data)
    deform = bm.verts.layers.deform.active
    body_index = groups["body"]
    # Only the torso of the body itself (the base mesh also holds helper shells), arms and legs left out.
    def torso(v):
        d = v[deform]
        if body_index not in d:
            return False
        if sum(d.get(groups[n], 0.0) for n in arms) > .35 or sum(d.get(groups[n], 0.0) for n in necks) > .7:
            return False
        return .9 < v.co.z < SHOULDER_Y + .1
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not torso(v)], context="VERTS")
    # Straight hems: cut the mesh along every edge of the vest's outline before taking the faces outside it away.
    BELT, BELT_TOP, FRONT_TOP, BACK_TOP, PANEL, STRAP_IN, STRAP_OUT = .985, 1.085, 1.445, 1.46, .118, .052, .102
    cuts = [((0, 0, z), (0, 0, 1)) for z in (BELT, BELT_TOP, FRONT_TOP, BACK_TOP, 1.36)]
    BACK_PANEL = .104
    cuts += [((x, 0, 0), (1, 0, 0)) for x in (-PANEL, PANEL, -BACK_PANEL, BACK_PANEL, -STRAP_IN, STRAP_IN, -STRAP_OUT, STRAP_OUT)]
    for co, no in cuts:
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=no)
    def inside(c):
        x, y, z = abs(c.x), c.y, c.z
        if BELT < z < BELT_TOP:
            return True  # the belt, all the way round
        front = y < 0
        top = FRONT_TOP if front else BACK_TOP
        # The back panel a little narrower, clear of the arms hanging beside it.
        if BELT_TOP <= z < 1.36:
            return x < (PANEL if front else BACK_PANEL)
        if 1.36 <= z < top:
            return x < BACK_PANEL if not front else (x < STRAP_OUT)  # the front narrows to the straps under the collarbones
        return z >= top and STRAP_IN < x < STRAP_OUT  # straps over the shoulders
    # A vest presses the shirt beneath it to the body: pull the shirt in wherever the vest (or the band just
    # round it) covers it, so its folds never show through.
    from mathutils.bvhtree import BVHTree
    skin = BVHTree.FromBMesh(bm)
    def covered(c):
        return any(inside(c + Vector((dx, 0, dz))) for dx, dz in ((0, 0), (.018, 0), (-.018, 0), (0, .018), (0, -.018)))
    for suit in [o for o in bpy.data.objects if o.type == "MESH" and ("casualsuit" in o.name or "worksuit" in o.name)]:
        limbs = {g.index for g in suit.vertex_groups if g.name.startswith(("upperarm", "lowerarm", "hand", "thigh", "calf"))}
        for v in suit.data.vertices:
            # Sleeves and trouser legs stay as they are: only cloth that follows the torso.
            if sum(g.weight for g in v.groups if g.group in limbs) > .5:
                continue
            loc, normal, _, _ = skin.find_nearest(v.co, .06)
            if loc is None or not covered(loc):
                continue
            d = (v.co - loc).dot(normal)
            if .011 < d < .06:
                v.co -= normal * (d - .011)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not inside(f.calc_center_median())], context="FACES")
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    for v in bm.verts:
        v.co += v.normal * .023
    # Thickness, the cloth's edge showing at every hem.
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=-.008)
    bm.normal_update()
    bm.to_mesh(vest.data)
    material = bpy.data.materials.new("load_vest"); material.use_nodes = True
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.32, .32, .32, 1)
    material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .85
    vest.data.materials.clear(); vest.data.materials.append(material)
    # Pouches, each a rounded box on the vest's surface where it sits.
    shell = [(vest.matrix_world @ v.co) for v in vest.data.vertices]
    tree = kdtree.KDTree(len(shell))
    for i, c in enumerate(shell):
        tree.insert(c, i)
    tree.balance()
    def surface(x, z, front):
        near = [c for c in shell if abs(c.x - x) < .025 and abs(c.z - z) < .025 and (c.y < 0) == front]
        return min(c.y for c in near) if front else max(c.y for c in near)
    pouches = bmesh.new()
    def pouch(x, z, w, h, d, front=True, tilt=0.0):
        from mathutils import Euler, Matrix
        y = surface(x, z, front)
        centre = Vector((x, y - d / 2 + .002 if front else y + d / 2 - .002, z))
        made = bmesh.ops.create_cube(pouches, size=1, matrix=Matrix.Translation(centre) @ Euler((tilt, 0, 0)).to_matrix().to_4x4() @ Matrix.Diagonal((w, d, h, 1)))
        verts = made["verts"]
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(pouches, geom=verts + edges, offset=min(w, h, d) * .22, segments=2, affect="EDGES")
        # A flap over the top of each pouch.
        flap = bmesh.ops.create_cube(pouches, size=1, matrix=Matrix.Translation(centre + Vector((0, -d * .06 if front else d * .06, h / 2 - .008))) @ Matrix.Diagonal((w * 1.04, d * 1.1, .018, 1)))
        bmesh.ops.bevel(pouches, geom=flap["verts"] + list({e for v in flap["verts"] for e in v.link_edges}), offset=.004, segments=1, affect="EDGES")
    for x in (-.075, 0, .075):
        pouch(x, 1.15, .066, .115, .042)
    pouch(.07, 1.33, .07, .07, .03)
    pouch(0, 1.24, .2, .3, .05, front=False)
    pouch_obj = bpy.data.objects.new("Human.load_vest_pouches", bpy.data.meshes.new("load_vest_pouches"))
    pouches.to_mesh(pouch_obj.data); pouches.free()
    bpy.context.collection.objects.link(pouch_obj)
    pouch_obj.parent = vest.parent
    # Each pouch vertex follows the nearest point of the vest.
    names = [g.name for g in vest.vertex_groups]
    for name in names:
        pouch_obj.vertex_groups.new(name=name)
    source = vest.data.vertices
    for v in pouch_obj.data.vertices:
        _, index, _ = tree.find(v.co)
        for g in source[index].groups:
            pouch_obj.vertex_groups[names[g.group]].add([v.index], g.weight, "REPLACE")
    pouch_obj.modifiers.new("Armature", "ARMATURE").object = vest.parent
    for poly in pouch_obj.data.polygons:
        poly.use_smooth = True
    pmat = bpy.data.materials.new("load_vest_pouch"); pmat.use_nodes = True
    pmat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.27, .27, .27, 1)
    pmat.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .88
    pouch_obj.data.materials.append(pmat)
    bm.free()
    return vest


def add_mask(body, style):
    """
    A face fully covered, for the black-ops sides. A balaclava made from the model's own head and neck lifted off
    the skin (no hair beneath it), and over the eyes either "goggles" (Freedom Force: a smoked lens wrapped round
    the eyes on a strap) or "visor" (the Collective: a continuous dark visor from brow to below the nose and a
    jaw guard under it to the chin). The eyes, brows and lashes are taken away: nothing of the face shows.
    """
    import bmesh, math
    armature = body.parent if body.parent and body.parent.type == "ARMATURE" else next(o for o in bpy.data.objects if o.type == "ARMATURE")
    eyes = [o for o in bpy.data.objects if o.type == "MESH" and ("low-poly" in o.name or "high-poly" in o.name)]
    eye_points = [(o.matrix_world @ v.co) for o in eyes for v in o.data.vertices]
    eye_z = sum(c.z for c in eye_points) / len(eye_points) if eye_points else HEAD + .065
    for o in [o for o in bpy.data.objects if o.type == "MESH" and any(k in o.name for k in ("low-poly", "high-poly", "eyebrow", "eyelash"))]:
        bpy.data.objects.remove(o, do_unlink=True)
    groups = {g.name: g.index for g in body.vertex_groups}
    def weight(v, name):
        index = groups.get(name)
        return next((g.weight for g in v.groups if g.group == index), 0.0) if index is not None else 0.0
    head = [v.co.copy() for v in body.data.vertices if weight(v, "body") > 0 and weight(v, "head") > .5]
    lowest = min(c.z for c in head)
    def ring(z, half=.008):
        z = max(z, lowest + .02)  # below the chin, the chin's own section
        row = []
        while len(row) < 8:
            row = [c for c in head if abs(c.z - z) < half]; half *= 1.5
        xs, ys = [c.x for c in row], [c.y for c in row]
        return (max(xs) - min(xs)) / 2, (min(ys) + max(ys)) / 2, min(ys), max(ys)
    _, centre_y, _, _ = ring(eye_z)
    centre = Vector((0, centre_y, eye_z - .02))
    # The balaclava: head and neck, every vertex that faces out (the mouth's inside faces in, and is left out).
    mask = body.copy(); mask.data = body.data.copy(); mask.name = "Human.balaclava"
    bpy.context.collection.objects.link(mask)
    for mod in list(mask.modifiers):
        if mod.type != "ARMATURE":
            mask.modifiers.remove(mod)
    bm = bmesh.new(); bm.from_mesh(mask.data)
    deform = bm.verts.layers.deform.active
    bm.normal_update()
    def covered(v):
        d = v[deform]
        if groups["body"] not in d:
            return False
        upper = d.get(groups["head"], 0.0) + d.get(groups.get("neck_01", -1), 0.0)
        # Down the neck and into the shirt's open front, like a high-necked undershirt: no skin between the two.
        base = d.get(groups.get("spine_03", -1), 0.0) > .2 and abs(v.co.x) < .12 and v.co.z > NECK - .3
        # Facing out from the head's centre: the mouth's inside faces in, and is left out (only the head has one).
        outward = d.get(groups["head"], 0.0) < .5 or (v.co - centre).dot(v.normal) > 0
        return (upper > .3 and v.co.z > NECK - .1 or base) and outward
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not covered(v)], context="VERTS")
    bm.normal_update()
    from mathutils.bvhtree import BVHTree
    skin = BVHTree.FromBMesh(bm)
    for v in bm.verts:
        v.co += v.normal * .007
    # Cloth over the face: smoothed across the lips, nostrils, eye sockets and ears, then pushed back out
    # wherever the smoothing sank it under the skin, so nothing of the face pokes through.
    inner = [v for v in bm.verts if not v.is_boundary]
    for _ in range(4):
        for _ in range(30):
            bmesh.ops.smooth_vert(bm, verts=inner, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        for v in bm.verts:
            loc, normal, _, _ = skin.find_nearest(v.co, .1)
            if loc is not None:
                d = (v.co - loc).dot(normal)
                if d < .006:
                    v.co += normal * (.006 - d)
    bm.normal_update()
    bm.to_mesh(mask.data); bm.free()
    for poly in mask.data.polygons:
        poly.use_smooth = True
    # The skin beneath is taken out of the body (as each garment masks what it covers), so no ear or cheek shows
    # through; a band is kept just above the balaclava's lower edge.
    hidden = body.vertex_groups.new(name="Delete.balaclava")
    body_index = groups["body"]
    under = [v.index for v in body.data.vertices if any(g.group == body_index for g in v.groups)
             and weight(v, "head") + weight(v, "neck_01") > .3 and v.co.z > NECK - .07]
    hidden.add(under, 1.0, "REPLACE")
    hide = body.modifiers.new("Hide under balaclava", "MASK"); hide.vertex_group = hidden.name; hide.invert_vertex_group = True
    material = bpy.data.materials.new("balaclava"); material.use_nodes = True
    material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.3, .3, .3, 1)
    material.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = .95
    mask.data.materials.clear(); mask.data.materials.append(material)

    def band(z0, z1, out, t_max, rows=6, columns=36, taper=0.0, bulge=0.0):
        """A smooth strip round the face between heights z0 and z1, `out` metres clear of the head's widest and
        foremost points at each height, from angle -t_max to t_max (0 straight ahead)."""
        bmb = bmesh.new(); grid = []
        for k in range(rows + 1):
            z = z0 + (z1 - z0) * k / rows
            a, cy, front, _ = ring(min(z, eye_z + .06), .012)
            # The foremost point over the whole strip (the nose), so it clears the face everywhere.
            fronts = [ring(z0 + (z1 - z0) * j / 6, .012)[2] for j in range(7)]
            front = min(fronts)
            shrink = 1 - taper * (1 - k / rows)
            mid = 1 + bulge * (1 - (2 * k / rows - 1) ** 2)
            ra, rb = (a + out) * shrink * mid, (cy - front + out) * shrink * mid
            row = []
            for i in range(columns + 1):
                t = -t_max + 2 * t_max * i / columns
                row.append(bmb.verts.new(Vector((ra * math.sin(t), cy - rb * math.cos(t), z))))
            grid.append(row)
        for k in range(rows):
            for i in range(columns):
                bmb.faces.new((grid[k][i], grid[k][i + 1], grid[k + 1][i + 1], grid[k + 1][i]))
        bmesh.ops.recalc_face_normals(bmb, faces=bmb.faces)
        if sum((f.calc_center_median() - Vector((0, centre_y, f.calc_center_median().z))).dot(f.normal) for f in bmb.faces) < 0:
            bmesh.ops.reverse_faces(bmb, faces=bmb.faces)
        bmesh.ops.solidify(bmb, geom=bmb.faces[:], thickness=.004)
        return bmb
    if style == "goggles":
        rigid_part("goggle_glasses", band(eye_z - .024, eye_z + .02, .016, 1.15, bulge=.03), armature, (.05, .055, .06), .15, .6)
        rigid_part("goggle_strap", band(eye_z - .012, eye_z + .01, .012, math.pi), armature, (.06, .058, .052), .85)
    else:
        rigid_part("visor_glasses", band(eye_z - .036, eye_z + .042, .026, 1.2, rows=8, bulge=.03), armature, (.05, .055, .06), .1, .6)
        # The jaw guard narrows to the chin, under the visor's lower edge.
        jaw = band(eye_z - .125, eye_z - .032, .024, 1.15, rows=8, taper=.3, bulge=.04)
        obj = rigid_part("helmet_jaw", jaw, armature, (.14, .14, .14), .7)


def mathutils_vector(t):
    return Vector(t)


def cut_shorts(hem):
    """Trousers cut off at `hem` (metres up from the soles) with a turned-up cuff, and the legs below shown again."""
    import bmesh
    body = next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human")
    for suit in [o for o in bpy.data.objects if o.type == "MESH" and ("casualsuit" in o.name or "worksuit" in o.name)]:
        bm = bmesh.new(); bm.from_mesh(suit.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < hem], context="VERTS")
        # The cut leaves an open edge round each leg: turn it up into a cuff a centimetre and a half deep.
        edge = [e for e in bm.edges if e.is_boundary and all(v.co.z < hem + .03 for v in e.verts)]
        if edge:
            made = bmesh.ops.extrude_edge_only(bm, edges=edge)["geom"]
            for v in [g for g in made if isinstance(g, bmesh.types.BMVert)]:
                v.co.z += .015
                v.co.x *= .985; v.co.y *= .985
        bm.to_mesh(suit.data); bm.free()
    # The body under the clothes is masked by each item's delete group: take the legs between the hem and the
    # boots out of all of them (the boots keep their own).
    # Up to 6 cm above the hem, under the shorts, so a bent knee never opens a gap between hem and leg.
    legs = [v.index for v in body.data.vertices if v.co.z < hem + .06]
    for group in body.vertex_groups:
        if group.name.startswith("Delete.") and "shoes" not in group.name:
            group.remove(legs)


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
    OPTICS = bool(person.get("optics"))
    if person.get("helmet"):
        add_helmet(next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human"), person["helmet"])
    if person.get("headset"):
        body = next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human")
        add_headset(body, body.parent if body.parent and body.parent.type == "ARMATURE" else next(o for o in bpy.data.objects if o.type == "ARMATURE"))
    if person.get("shorts"):
        cut_shorts(person["shorts"])
    if person.get("mask"):
        add_mask(next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human"), person["mask"])
    if person.get("vest") == "load":
        add_load_vest(next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human"))
    if person.get("headscarf"):
        add_headscarf(next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human"))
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
        skin_mean(next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human"))
        ratios = {"Human": .55, "headscarf": 1.0, "patrol_cap": .3, "fishing_hat": .3, "casualsuit": .25, "worksuit": .25, "tactical_vest": .12, "kz45": .12, "shoes": .4, "short0": .6}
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
                              export_yup=True, export_animations=False, export_extras=True, export_image_format="WEBP" if GAME else "JPEG", export_jpeg_quality=85, export_image_quality=82,
                              **({"export_meshopt_compression_enable": True} if GAME else {}))
    print("WROTE", path, os.path.getsize(path))
    if GAME:
        # The far model, drawn past a few dozen metres: every part simplified hard (from the full mesh, by the
        # ratio below), brows and lashes left out, textures at most 256 px. Parts not listed keep their own.
        far_ratios = [("load_vest_pouches", .5), ("load_vest", .12), ("balaclava", .2), ("headscarf", .25), ("Human.shell_", .2),
                      ("goggle", .5), ("visor", .5), ("helmet_jaw", .5), ("casualsuit", .07), ("worksuit", .07), ("tactical_vest", .045),
                      ("shoes", .12), ("patrol_cap", .12), ("fishing_hat", .12), ("short0", .35)]
        for obj in [o for o in bpy.data.objects if o.type == "MESH"]:
            if any(k in obj.name for k in ("eyebrow", "eyelash")):
                bpy.data.objects.remove(obj, do_unlink=True); continue
            ratio = .11 if obj.name == "Human" else next((r for key, r in far_ratios if key in obj.name), None)
            if ratio is None:
                continue
            mod = obj.modifiers.get("Game decimate") or obj.modifiers.new("Game decimate", "DECIMATE")
            mod.ratio = ratio
        for image in bpy.data.images:
            w, h = image.size
            if max(w, h) > 256:
                f = 256 / max(w, h); image.scale(max(1, int(w * f)), max(1, int(h * f)))
        far = os.path.join(out_dir, person["name"] + "-far.glb")
        bpy.ops.export_scene.gltf(filepath=far, export_format="GLB", use_selection=False, export_apply=True, export_skins=True,
                                  export_yup=True, export_animations=False, export_extras=True, export_image_format="WEBP", export_image_quality=80,
                                  export_meshopt_compression_enable=True)
        print("WROTE", far, os.path.getsize(far))
