"""Builds the first-person hands: a gloved hand and a sleeved arm, from the same MakeHuman man as the soldiers.

  BLENDER_USER_RESOURCES=~/Documents/makehuman-assets/blender-profile \
    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/characters/hands.py -- out.glb

Everything is moved, bone by bone, into one plain frame before it is modelled: the right way up for the game's
first-person hands (fps-viewmodel-hand.ts), a flat open left hand, fingers along +y, palm to -z, thumb towards +x, wrist
at the origin and the arm hanging straight down -y. See docs/FIRST-PERSON-BODY.md.
"""
import json, math, os, sys
import bpy, bmesh
import numpy as np
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

out = sys.argv[sys.argv.index("--") + 1:][0]
for obj in list(bpy.data.objects):
    bpy.data.objects.remove(obj, do_unlink=True)
info = HumanService._create_default_human_info_dict()
phenotype = TargetService.get_default_macro_info_dict()
phenotype.update({"gender": 1, "age": .45, "muscle": .7, "weight": .5}); phenotype["race"].update({"asian": .9, "caucasian": .1, "african": 0})
info.update({"phenotype": phenotype, "rig": "game_engine", "skin_mhmat": "young_asian_male.mhmat", "skin_material_type": "GAMEENGINE", "clothes": ["male_casualsuit01.mhclo"], "clothes_material_type": "GAMEENGINE"})
for key in ("eyes", "eyebrows", "eyelashes", "hair", "teeth", "tongue"):
    info[key] = ""
settings = HumanService.get_default_deserialization_settings()
settings.update({"detailed_helpers": True, "subdiv_levels": 0, "override_rig": "game_engine", "material_instances": "NEVER", "feet_on_ground": False})
HumanService.deserialize_from_dict(info, settings)
armature = next(o for o in bpy.data.objects if o.type == "ARMATURE")
bones = armature.data.bones
head = lambda n: np.array(bones[n].head_local); tail = lambda n: np.array(bones[n].tail_local)
FINGERS = ("index", "middle", "ring", "pinky")
unit = lambda v: v / np.linalg.norm(v)

# The hand's own axes: y from the wrist to the middle knuckle, z out of its back, x towards the thumb.
wrist = head("hand_l"); knuckles = {f: head(f + "_01_l") for f in FINGERS}
Y = unit(knuckles["middle"] - wrist); across = knuckles["index"] - knuckles["pinky"]; X = unit(across - Y * (across @ Y)); Z = np.cross(X, Y)
print("AXES", Y.round(2), X.round(2), Z.round(2), "knuckle row", {f: ((p - wrist) @ np.stack([X, Y, Z], 1)).round(4).tolist() for f, p in knuckles.items()})

# Joints in the plain frame. Fingers lie straight and flat; the thumb keeps its own lie.
R = np.stack([X, Y, Z])                       # world to hand
place = lambda p: R @ (np.asarray(p) - wrist)
def frame(y, z):
    y = unit(y); z = unit(z - y * (z @ y)); return np.stack([np.cross(y, z), y, z], 1)
class Joint:
    """A bone as it lies on the man (`at`, `axes`) and as it lies in the plain frame (`to`, `lie`)."""
    def __init__(self, name, parent, at, axes, to, lie, stretch=1.0):
        self.name, self.parent, self.at, self.axes, self.to, self.lie, self.stretch = name, parent, np.asarray(at), axes, np.asarray(to), lie, stretch
    def move(self, p):
        local = (p - self.at) @ self.axes; local[:, 1] *= self.stretch
        return local @ self.lie.T + self.to
joints = {"hand": Joint("hand", None, wrist, np.stack([X, Y, Z], 1), (0, 0, 0), np.eye(3))}
lengths = {}
# Metres from joint to joint as the game's hands bend them (fps-viewmodel.ts), so a grip closes where it was posed to.
SEGMENTS = {"index": (.0326, .0225), "middle": (.036, .0248), "ring": (.0338, .0233), "pinky": (.027, .0186)}
for f in FINGERS:
    base = place(knuckles[f]); base[2] = -.002; y = base[1]
    for i in (1, 2, 3):
        a, b = head(f"{f}_0{i}_l"), tail(f"{f}_0{i}_l"); own = float(np.linalg.norm(b - a)); length = (*SEGMENTS[f], own * 1.06)[i - 1]
        joints[f"{f}_{i}"] = Joint(f"{f}_{i}", "hand" if i == 1 else f"{f}_{i - 1}", a, frame(b - a, Z), (base[0], y, base[2]), np.eye(3), length / own); y += length
        lengths[f"{f}_{i}"] = length
for i in (1, 2, 3):
    a, b = head(f"thumb_0{i}_l"), tail(f"thumb_0{i}_l"); axes = frame(b - a, Z); lengths[f"thumb_{i}"] = float(np.linalg.norm(b - a))
    joints[f"thumb_{i}"] = Joint(f"thumb_{i}", "hand" if i == 1 else f"thumb_{i - 1}", a, axes, place(a), R @ axes)
# The arm is straightened, and drawn out past the elbow so its end stays behind the eye.
ARM = .62
elbow, shoulder = head("lowerarm_l"), head("upperarm_l"); fore = float(np.linalg.norm(wrist - elbow)); upper = float(np.linalg.norm(elbow - shoulder))
joints["arm"] = Joint("arm", "hand", wrist, frame(wrist - elbow, Z), (0, 0, 0), np.eye(3))
upperarm = Joint("arm", None, elbow, frame(elbow - shoulder, Z), (0, -fore, 0), np.eye(3), (ARM + .14 - fore) / upper)
SOURCE = {"hand_l": joints["hand"], "lowerarm_l": joints["arm"], "upperarm_l": upperarm, "clavicle_l": upperarm,
          **{f"{f}_0{i}_l": joints[f"{f}_{i}"] for f in FINGERS + ("thumb",) for i in (1, 2, 3)}}
print("THUMB", {k: (j.to.round(4).tolist(), j.lie[:, 1].round(2).tolist()) for k, j in joints.items() if k.startswith("thumb")})


def taken(obj, keep):
    """The part of a mesh the arm carries, moved into the plain frame, as a bmesh with one deform group a joint."""
    names = {g.index: g.name for g in obj.vertex_groups}; order = list(joints)
    # The man's build is in shape keys over the plain base mesh, so take the mix of them.
    keys = obj.data.shape_keys; source = obj.shape_key_add(name="mix", from_mix=True).data if keys else obj.data.vertices
    points = np.array([obj.matrix_world @ v.co for v in source]); moved = np.zeros_like(points); total = np.zeros(len(points)); shares = [dict() for _ in points]
    for joint_name, joint in {id(j): j for j in SOURCE.values()}.items():
        sources = {n for n, j in SOURCE.items() if j is joint}; w = np.zeros(len(points))
        for v in obj.data.vertices:
            w[v.index] = sum(g.weight for g in v.groups if names[g.group] in sources)
        moved += joint.move(points) * w[:, None]; total += w
        for i in np.nonzero(w > .001)[0]:
            shares[i][joint.name] = shares[i].get(joint.name, 0) + w[i]
    good = (total > .5) & keep(np.divide(moved, np.maximum(total, 1e-6)[:, None]), points, obj)
    moved /= np.maximum(total, 1e-6)[:, None]
    bm = bmesh.new(); bm.from_mesh(obj.data, use_shape_key=False); bm.verts.ensure_lookup_table(); layer = bm.verts.layers.deform.verify()
    for v in bm.verts:
        v[layer].clear()
        for n, w in shares[v.index].items():
            v[layer][order.index(n)] = w / total[v.index]
        v.co = moved[v.index]
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not good[v.index]], context="VERTS")
    return bm


def material(name, color, roughness, image=None, normal=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; tree = m.node_tree; bsdf = tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1); bsdf.inputs["Roughness"].default_value = roughness; m.diffuse_color = (*color, 1)
    if image:
        node = tree.nodes.new("ShaderNodeTexImage"); node.image = image; tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    if normal:
        node = tree.nodes.new("ShaderNodeTexImage"); node.image = normal; normal.colorspace_settings.name = "Non-Color"
        bump = tree.nodes.new("ShaderNodeNormalMap"); tree.links.new(node.outputs["Color"], bump.inputs["Color"]); tree.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


parts = []
def finish(name, bm, m, smooth=True):
    bm.normal_update(); mesh = bpy.data.meshes.new(name); bm.to_mesh(mesh); bm.free()
    obj = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(obj); mesh.materials.append(m)
    for n in joints:
        obj.vertex_groups.new(name=n)
    for poly in mesh.polygons:
        poly.use_smooth = smooth
    parts.append(obj); return obj


body = next(o for o in bpy.data.objects if o.type == "MESH" and o.name == "Human"); suit = next(o for o in bpy.data.objects if "casualsuit" in o.name)
skin_group = body.vertex_groups["body"].index
is_body = np.array([any(g.group == skin_group for g in v.groups) for v in body.data.vertices])
hand = taken(body, lambda moved, points, obj: is_body & (moved[:, 1] > -.075))

# The glove: the hand one step finer, its nails smoothed away, then the leather's thickness off the skin.
bmesh.ops.subdivide_edges(hand, edges=hand.edges[:], cuts=1, use_grid_fill=True, smooth=1.0)
SM = dict(factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
for _ in range(3):
    bmesh.ops.smooth_vert(hand, verts=[v for v in hand.verts if not v.is_boundary], **SM)
knuckle = {f: joints[f"{f}_1"].to for f in FINGERS}; bend = {f: [joints[f"{f}_{i}"].to[1] for i in (1, 2, 3)] for f in FINGERS}
thumb_at, thumb_lie = joints["thumb_3"].to, joints["thumb_3"].lie
def finger_of(c):
    f = min(FINGERS, key=lambda f: abs(knuckle[f][0] - c.x)); return f if c.y > knuckle[f][1] + .012 else None
def fingertip(c):
    along = float((np.array(c) - thumb_at) @ thumb_lie[:, 1])
    if c.x > .04:
        return along > .004
    f = finger_of(c); return bool(f) and c.y > bend[f][2] + .004
# A gloved fingertip is a plain round end: the nail side is laid back onto one, the pad side kept.
for name in FINGERS + ("thumb",):
    j3 = joints[f"{name}_3"]; lie = j3.lie
    mine = [v for v in hand.verts if (v.co.x > .04 if name == "thumb" else finger_of(v.co) == name and v.co.x < .042)]
    local = {v: (np.array(v.co) - j3.to) @ lie for v in mine}; start = .002; end = max(q[1] for q in local.values()) + .0006
    ring = np.array([q for q in local.values() if abs(q[1] - start) < .003]); mid = (ring.min(0) + ring.max(0)) / 2; half = (ring.max(0) - ring.min(0)) / 2
    for v, q in local.items():
        if q[1] <= start:
            continue
        s = min(1, (q[1] - start) / (end - start)); a = math.atan2((q[2] - mid[2]) / half[2], (q[0] - mid[0]) / half[0]); shrink = (1 - s ** 3.6) ** .5
        rounded = np.array([mid[0] + math.cos(a) * half[0] * shrink, q[1], mid[2] + math.sin(a) * half[2] * shrink])
        keep = min(1, max(0, .5 - math.sin(a) * 1.6)) if name != "thumb" else min(1, max(0, .35 - math.sin(a) * 1.6)); keep *= 1 - max(0, s - .8) * 3
        w = min(1, s / .12) * (1 - max(0, keep)); v.co = Vector(((q * (1 - w) + rounded * w) @ lie.T) + j3.to)
    bmesh.ops.smooth_vert(hand, verts=[v for v, q in local.items() if q[1] > start], **SM)
hand.normal_update()
for v in hand.verts:
    n, c = v.normal, v.co; swell = .0017
    f = finger_of(c)
    if f:
        # Leather bunches where a finger bends: a crease across the palm side, a fold over the back.
        for y in bend[f][1:]:
            swell -= (.0009 if n.z < 0 else .0003) * math.exp(-((c.y - y) / .0026) ** 2)
            swell += .0005 * math.exp(-((abs(c.y - y) - .0055) / .0022) ** 2)
    v.co = c + n * swell
    if c.y < -.034:
        # The cuff goes in under the sleeve.
        tuck = 1 - .2 * min(1, (-.034 - c.y) / .012); v.co.x *= tuck; v.co.z *= tuck
CUFF = -.06
bmesh.ops.bisect_plane(hand, geom=hand.verts[:] + hand.edges[:] + hand.faces[:], plane_co=(0, CUFF, 0), plane_no=(0, 1, 0), clear_inner=True)
hand.normal_update()

tree = BVHTree.FromBMesh(hand); hand.faces.ensure_lookup_table(); hand.verts.ensure_lookup_table(); hand_layer = hand.verts.layers.deform.active
def weights_at(p):
    """The glove's own joint weights at the nearest point of it, so a piece sewn on moves with what it is sewn to."""
    _, _, index, _ = tree.find_nearest(p); total = {}
    for v in hand.faces[index].verts:
        w = 1 / ((v.co - p).length + 1e-5)
        for g, x in v[hand_layer].items():
            total[g] = total.get(g, 0) + w * x
    s = sum(total.values()); return {g: w / s for g, w in total.items() if w / s > .02}

UV = "atlas"
def sheet(name, rows, cols, at, closed=False):
    """A grid of points `at(row, col)`; faces outward along the grid's own order."""
    bm = bmesh.new(); layer = bm.verts.layers.deform.verify(); uv = bm.loops.layers.uv.new(UV)
    grid = [[bm.verts.new(at(r, c)) for c in range(cols)] for r in range(rows)]
    for line in grid:
        for v in line:
            for g, w in weights_at(v.co).items():
                v[layer][g] = w
    for r in range(rows - 1):
        for c in range(cols if closed else cols - 1):
            d = (c + 1) % cols; face = bm.faces.new((grid[r][c], grid[r][d], grid[r + 1][d], grid[r + 1][c]))
            for loop, (i, j) in zip(face.loops, ((r, c), (r, c + 1), (r + 1, c + 1), (r + 1, c))):
                loop[uv].uv = (j / cols, i / rows)
    return bm

def patch(name, box, side, lift, part, corner=.004, bevel=.0014, step=.0022, crown=None):
    """A moulded piece with rounded corners, laid on the back (`side` 1) or the palm (-1) of the glove."""
    x0, x1, y0, y1 = box; cx, cy, hw, hh = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2; corner = min(corner, hw * .95, hh * .95)
    def stops(half):
        n = max(2, round((half - bevel) * 2 / step)); return [-half, -half + bevel * .35] + [(-half + bevel) + (half - bevel) * 2 * i / n for i in range(n + 1)] + [half - bevel * .35, half]
    us, vs = stops(hw), stops(hh)
    def at(r, c):
        v, u = vs[r], us[c]; over = max(0, abs(v) - (hh - corner)); wide = hw - corner + math.sqrt(max(0, corner ** 2 - over ** 2)); x = cx + u * wide / hw; y = cy + v
        hit, normal, _, _ = tree.ray_cast(Vector((x, y, side * .1)), Vector((0, 0, -side)))
        if hit is None:
            hit, normal, _, _ = tree.find_nearest(Vector((x, y, 0)))
        ring = min(r, c, len(vs) - 1 - r, len(us) - 1 - c); height = (-.0008, lift * .62)[ring] if ring < 2 else lift * (1 if ring > 2 else .93)
        if crown and ring >= 2:
            height += crown(x, y)
        return hit + (normal * .5 + Vector((0, 0, side)) * .5).normalized() * height
    bm = sheet(name, len(vs), len(us), at)
    if side < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    add(name, bm, part)

def band(name, y0, y1, lift, part, start=0, sweep=math.tau, rows=7):
    """A strap round the wrist, or part of the way round it, starting at `start` radians from the thumb side towards the back."""
    closed = sweep > 6.2; cols = 56 if closed else max(8, round(56 * sweep / math.tau)); ys = [y0, y0 + .0005] + [y0 + .0014 + (y1 - y0 - .0028) * i / (rows - 5) for i in range(rows - 4)] + [y1 - .0005, y1]
    middle = lambda y: Vector((.001, y, .001))
    def at(r, c):
        a = start + sweep * c / (cols if closed else cols - 1); d = Vector((math.cos(a), 0, math.sin(a)))
        hit, _, _, _ = tree.ray_cast(middle(ys[r]) + d * .1, -d); ring = min(r, len(ys) - 1 - r) if closed else min(r, len(ys) - 1 - r, c, cols - 1 - c)
        return (hit or middle(ys[r]) + d * .028) + d * ((-.0008, lift * .65)[ring] if ring < 2 else lift)
    bm = sheet(name, len(ys), cols, at, closed); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); add(name, bm, part)

def add(name, bm, part):
    obj = finish(name, bm, blank); shade = obj.data.attributes.new("part", "FLOAT", "POINT")
    for d in shade.data:
        d.value = part

blank = material("glove", (.2, .2, .16), .8)
GLOVE, ARMOUR, GRIP, STRAP = 0, 1, 2, 3
# Each knuckle has its own moulded cap, on one plate that follows the row.
row = {f: knuckle[f][1] - .004 for f in FINGERS}
for f in FINGERS:
    x, y = knuckle[f][0], row[f]; half = .0092 if f != "pinky" else .0086
    patch(f"cap_{f}", (x - half, x + half, y - .0135, y + .0095), 1, .0022, ARMOUR, .0055, .0018, crown=lambda px, py, x=x, y=y: .0026 * max(0, 1 - ((px - x) / .0085) ** 2 - ((py - y) / .0125) ** 2))
    (y1, y2, y3), tip = bend[f], bend[f][2] + lengths[f"{f}_3"]
    a, b = y1 + .0148, y2 - .0052
    if b - a > .0075:
        patch(f"plate_{f}_0", (x - .0056, x + .0056, a, b), 1, .0014, ARMOUR, .003, .001, .0018)
    patch(f"plate_{f}_1", (x - .0053, x + .0053, y2 + .0052, y3 - .0036), 1, .0013, ARMOUR, .003, .001, .0018)
    patch(f"pad_{f}", (x - .0058, x + .0058, y3 + .0035, tip - .0035), -1, .0006, GRIP, .0045, .0008, .002)
patch("heel", (-.032, .006, .008, .036), -1, .0012, GRIP, .009, .0016)
patch("palm", (-.036, .030, .070, .089), -1, .001, GRIP, .007, .0014)
band("strap", -.031, -.008, .0016, STRAP)
band("tab", -.0275, -.0115, .0034, ARMOUR, .62, 1.75)
add("glove", hand, GLOVE)

# The sleeve, drawn back up the arm so the strap shows, its hem turned in.
BACK = .05
sleeve = taken(suit, lambda moved, points, obj: moved[:, 1] > -ARM - .12)
bmesh.ops.subdivide_edges(sleeve, edges=sleeve.edges[:], cuts=1, use_grid_fill=True, smooth=1.0)
for v in sleeve.verts:
    v.co.y -= BACK
bmesh.ops.bisect_plane(sleeve, geom=sleeve.verts[:] + sleeve.edges[:] + sleeve.faces[:], plane_co=(0, -ARM, 0), plane_no=(0, 1, 0), clear_inner=True)
hem = [e for e in sleeve.edges if e.is_boundary and min(v.co.y for v in e.verts) > -.12]
turned = bmesh.ops.extrude_edge_only(sleeve, edges=hem)["geom"]
for v in [g for g in turned if isinstance(g, bmesh.types.BMVert)]:
    v.co = Vector((v.co.x * .9, v.co.y - .0015, v.co.z * .9)); 
diffuse, normal = (next(i for i in bpy.data.images if key in i.name) for key in ("casualsuit01_diffuse", "casualsuit01_normal"))
cloth = finish("sleeve", sleeve, material("sleeve", (.5, .5, .5), .9))

# One glove, one sleeve, each on a texture of its own.
def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[-1]; bpy.ops.object.join(); objs[-1].name = name; return objs[-1]
def unwrap(obj, source, margin):
    """Lays the atlas out: `source` faces keep the lie MakeHuman gave them, everything packed at one scale."""
    mesh = obj.data; atlas = mesh.uv_layers.get(UV) or mesh.uv_layers.new(name=UV)
    if source:
        old = mesh.uv_layers[source]; body_faces = [p for p in mesh.polygons if any(old.data[l].uv.length > 0 for l in p.loop_indices)]
        for poly in body_faces:
            for l in poly.loop_indices:
                atlas.data[l].uv = old.data[l].uv
    mesh.uv_layers.active = atlas; atlas.active_render = True
    bpy.ops.object.select_all(action="DESELECT"); obj.select_set(True); bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(margin=margin); bpy.ops.object.mode_set(mode="OBJECT")
glove = join([o for o in parts if o is not cloth], "glove"); parts[:] = [glove, cloth]
body_uv = next(l.name for l in glove.data.uv_layers if l.name != UV); suit_uv = cloth.data.uv_layers[0].name
unwrap(glove, body_uv, .008); unwrap(cloth, suit_uv, .01)

scene = bpy.context.scene; scene.render.engine = "CYCLES"; scene.cycles.device = "CPU"; scene.render.bake.margin = 8
if not scene.world:
    scene.world = bpy.data.worlds.new("w")
def bake(obj, size, wire, kind="EMIT", samples=1):
    """Renders what `wire(tree)` gives into the object's atlas, as a (size, size, 3) array."""
    image = bpy.data.images.new("bake", size, size, float_buffer=True, is_data=True); m = bpy.data.materials.new("bake"); m.use_nodes = True; tree = m.node_tree
    out_node = tree.nodes["Material Output"]; result = wire(tree)
    if kind == "EMIT":
        glow = tree.nodes.new("ShaderNodeEmission"); tree.links.new(result, glow.inputs["Color"]); tree.links.new(glow.outputs[0], out_node.inputs["Surface"])
    target = tree.nodes.new("ShaderNodeTexImage"); target.image = image; tree.nodes.active = target
    kept = list(obj.data.materials); obj.data.materials.clear(); obj.data.materials.append(m)
    bpy.ops.object.select_all(action="DESELECT"); obj.select_set(True); bpy.context.view_layer.objects.active = obj; scene.cycles.samples = samples
    bpy.ops.object.bake(type=kind, use_clear=True, **({"normal_space": "TANGENT"} if kind == "NORMAL" else {}))
    pixels = np.empty(size * size * 4, np.float32); image.pixels.foreach_get(pixels); obj.data.materials.clear()
    for k in kept:
        obj.data.materials.append(k)
    return pixels.reshape(size, size, 4)[..., :3].astype(np.float64)
def node(kind, output, **settings):
    def wire(tree):
        n = tree.nodes.new(kind)
        for k, v in settings.items():
            if k == "distance":
                n.inputs["Distance"].default_value = v
            else:
                setattr(n, k, v)
        return n.outputs[output]
    return wire
def picture(name, pixels, data=False):
    """An sRGB (or plain data) image from an array."""
    h, w = pixels.shape[:2]; image = bpy.data.images.new(name, w, h, is_data=data)
    flat = np.ones((h, w, 4), np.float32); flat[..., :3] = np.clip(pixels, 0, 1); image.pixels.foreach_set(flat.ravel()); image.pack(); return image
def bumped(height, depth, under=None):
    """Tangent normals of a height picture (metres are `depth` a unit), over a normal map in the mesh's first UVs if given."""
    def wire(tree):
        bsdf = tree.nodes["Principled BSDF"]; tex = tree.nodes.new("ShaderNodeTexImage"); tex.image = height; uv = tree.nodes.new("ShaderNodeUVMap"); uv.uv_map = UV
        tree.links.new(uv.outputs[0], tex.inputs[0]); bump = tree.nodes.new("ShaderNodeBump"); bump.inputs["Distance"].default_value = depth; bump.inputs["Strength"].default_value = 1
        tree.links.new(tex.outputs[0], bump.inputs["Height"]); tree.links.new(bump.outputs[0], bsdf.inputs["Normal"])
        if under:
            old = tree.nodes.new("ShaderNodeTexImage"); old.image = under[0]; under[0].colorspace_settings.name = "Non-Color"; ouv = tree.nodes.new("ShaderNodeUVMap"); ouv.uv_map = under[1]
            tree.links.new(ouv.outputs[0], old.inputs[0]); nm = tree.nodes.new("ShaderNodeNormalMap"); nm.uv_map = under[1]
            tree.links.new(old.outputs[0], nm.inputs["Color"]); tree.links.new(nm.outputs[0], bump.inputs["Normal"])
        return None
    return wire
rng = np.random.default_rng(7); LATTICE = rng.random((32, 32, 32))
def noise(P, size):
    """Smooth 3D value noise with features `size` metres across, 0 to 1."""
    q = P / size + 100; i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); total = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = np.abs(1 - dx - f[..., 0]) * np.abs(1 - dy - f[..., 1]) * np.abs(1 - dz - f[..., 2])
                total = total + w * LATTICE[(i[..., 0] + dx) % 32, (i[..., 1] + dy) % 32, (i[..., 2] + dz) % 32]
    return total
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
mix = lambda a, b, t: np.asarray(a) * (1 - t[..., None]) + np.asarray(b) * t[..., None]
line = lambda d, w: np.exp(-(d / w) ** 2)

SIZE = 1024
P = bake(glove, SIZE, node("ShaderNodeNewGeometry", "Position")); N = bake(glove, SIZE, node("ShaderNodeNewGeometry", "Normal"))
part = bake(glove, SIZE, node("ShaderNodeAttribute", "Fac", attribute_name="part"))[..., 0]
shade = bake(glove, SIZE, node("ShaderNodeAmbientOcclusion", "AO", distance=.02), samples=48)[..., 0]
x, y, z = P[..., 0], P[..., 1], P[..., 2]
is_glove, is_armour, is_grip, is_strap = (np.abs(part - k) < .5 for k in (GLOVE, ARMOUR, GRIP, STRAP))
# The palm's leather and the back's cloth meet along the sides, on the thumb in its own lie.
along = (P - joints["thumb_1"].to) @ joints["thumb_2"].lie[:, 1]; on_thumb = smooth(.012, .03, along) * smooth(.034, .044, x)
facing = N[..., 2] * (1 - on_thumb) + (N @ joints["thumb_2"].lie[:, 2]) * on_thumb
seam = facing + .12; palm = 1 - smooth(-.05, .05, seam); wristed = smooth(-.008, 0, y)
stitch = line(seam - .16, .035) * (np.sin((x + y + z) * math.tau / .0026) > -.2) * wristed
groove = line(seam, .05) * wristed
# Two darts run from the knuckles to the wrist on the back; ribs let the fingers bend.
darts = np.maximum(line(x - .0125 - (y - .05) * .06, .0006), line(x + .0135 - (y - .05) * -.1, .0006)) * smooth(.012, .02, y) * (1 - smooth(.078, .083, y)) * smooth(.3, .5, facing) * is_glove
rib = np.zeros_like(x); crease = np.zeros_like(x)
for f in FINGERS:
    mine = (np.abs(x - knuckle[f][0]) < .0102) & (y > knuckle[f][1] + .008)
    for at in bend[f][1:]:
        rib = np.maximum(rib, mine * line(y - at, .0046) * smooth(.15, .4, facing)); crease = np.maximum(crease, mine * line(y - at, .0007) * palm)
for k in ("thumb_2", "thumb_3"):
    d = (P - joints[k].to) @ joints[k].lie[:, 1]; rib = np.maximum(rib, line(d, .005) * smooth(.2, .45, facing) * on_thumb)
ribs = .5 + .5 * np.sin(y * math.tau / .0021)
grain, fine, broad = noise(P, .0014), noise(P, .0006), noise(P, .013)
weave = .5 + .25 * np.sin((x + y) * math.tau / .0013) + .25 * np.sin((x - y) * math.tau / .0013)
cloth_back = mix((.058, .06, .04), (.088, .088, .06), .55 * broad + .45 * weave); leather_palm = mix((.03, .028, .022), (.052, .047, .037), .6 * broad + .4 * grain)
color = mix(cloth_back, leather_palm, palm); color = mix(color, (.035, .036, .028), rib * .7); color = color * (1 - .55 * groove - .5 * darts - .35 * crease)[..., None]
color = mix(color, (.15, .145, .105), stitch * is_glove * .6)
armour_color = mix((.014, .0155, .014), (.026, .028, .025), .5 * grain + .5 * broad); grip_color = mix((.018, .017, .014), (.034, .031, .026), grain)
strap_color = mix((.02, .022, .018), (.034, .036, .029), .5 + .5 * np.sin(y * math.tau / .0018))
for mask, tone in ((is_armour, armour_color), (is_grip, grip_color), (is_strap, strap_color)):
    color = np.where(mask[..., None], tone, color)
color = color * (.38 + .62 * smooth(.15, .95, shade))[..., None] * (.9 + .2 * noise(P, .03))[..., None]
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
height = .5 + is_glove * (.16 * (grain - .5) * palm + .1 * (weave - .5) * (1 - palm) + .3 * rib * (ribs - .5) - .3 * groove - .28 * darts + .12 * stitch - .25 * crease) \
    + is_grip * .22 * (np.maximum(np.sin((x + y) * math.tau / .0024), np.sin((x - y) * math.tau / .0024)) - .5) + is_armour * .05 * (fine - .5) + is_strap * .12 * np.sin(y * math.tau / .0018)
rough = np.where(is_armour, .5 + .12 * grain, np.where(is_grip, .78, .86 - .16 * palm * (1 - grain * .4)))
glove_color = picture("glove_color", srgb(color)); glove_rough = picture("glove_rough", np.stack([np.ones_like(rough), rough, np.zeros_like(rough)], -1), True)
glove_normal = picture("glove_normal", bake(glove, SIZE, bumped(picture("height", height[..., None].repeat(3, -1), True), .0022), "NORMAL", 4), True)

CP = bake(cloth, SIZE, node("ShaderNodeNewGeometry", "Position")); cloth_shade = bake(cloth, SIZE, node("ShaderNodeAmbientOcclusion", "AO", distance=.05), samples=48)[..., 0]
def old_picture(tree):
    n = tree.nodes.new("ShaderNodeTexImage"); n.image = diffuse; uv = tree.nodes.new("ShaderNodeUVMap"); uv.uv_map = suit_uv; tree.links.new(uv.outputs[0], n.inputs[0]); return n.outputs[0]
worn = bake(cloth, SIZE, old_picture).mean(-1); worn = np.clip(worn / max(1e-3, float(np.median(worn[worn > .001]))), .6, 1.3)
rip = np.maximum(line((CP[..., 0] + 1) % .006 - .003, .00045), line((CP[..., 1] + 1) % .006 - .003, .00045))
hemline = line(CP[..., 1] + .046, .0007)
tone = (.62 + .38 * smooth(.2, 1, cloth_shade)) * (.75 + .25 * worn) * (.94 + .12 * noise(CP, .02)) * (1 - .3 * hemline)
cloth_height = .5 + .12 * rip + .14 * (noise(CP, .0012) - .5) - .3 * hemline
sleeve_color = picture("sleeve_color", tone[..., None].repeat(3, -1))
sleeve_normal = picture("sleeve_normal", bake(cloth, SIZE, bumped(picture("cloth_height", cloth_height[..., None].repeat(3, -1), True), .002, (normal, suit_uv)), "NORMAL", 4), True)

def dressed(name, color, bump, rough=None):
    m = material(name, (1, 1, 1), .9, color, bump); tree = m.node_tree
    if rough:
        n = tree.nodes.new("ShaderNodeTexImage"); n.image = rough; split = tree.nodes.new("ShaderNodeSeparateColor"); tree.links.new(n.outputs[0], split.inputs[0]); tree.links.new(split.outputs[1], tree.nodes["Principled BSDF"].inputs["Roughness"])
    return m
for obj, m in ((glove, dressed("glove", glove_color, glove_normal, glove_rough)), (cloth, dressed("sleeve", sleeve_color, sleeve_normal))):
    obj.data.materials.clear(); obj.data.materials.append(m)
    for poly in obj.data.polygons:
        poly.material_index = 0
    for layer in [l.name for l in obj.data.uv_layers if l.name != UV]:
        obj.data.uv_layers.remove(obj.data.uv_layers[layer])
    for a in [a.name for a in obj.data.attributes if a.name == "part" or a.data_type in ("FLOAT_COLOR", "BYTE_COLOR")]:
        obj.data.attributes.remove(obj.data.attributes[a])

# A skeleton of the plain joints.
rig = bpy.data.armatures.new("hand_rig"); holder = bpy.data.objects.new("hand_rig", rig); bpy.context.collection.objects.link(holder)
bpy.context.view_layer.objects.active = holder; bpy.ops.object.mode_set(mode="EDIT")
for n, j in joints.items():
    b = rig.edit_bones.new(n); b.head = Vector(j.to); b.tail = Vector(j.to + j.lie[:, 1] * .02); b.align_roll(Vector(j.lie[:, 2]))
    if j.parent:
        b.parent = rig.edit_bones[j.parent]
bpy.ops.object.mode_set(mode="OBJECT")
for obj in parts:
    obj.parent = holder; obj.modifiers.new("Armature", "ARMATURE").object = holder
for o in list(bpy.data.objects):
    if o not in parts and o is not holder:
        bpy.data.objects.remove(o, do_unlink=True)
print("PARTS", sum(len(p.vertices) - 2 for o in parts for p in o.data.polygons), {o.name: len(o.data.polygons) for o in parts})
if os.environ.get("BLEND"):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ["BLEND"])
bpy.ops.object.select_all(action="DESELECT")
for o in parts + [holder]:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_yup=False, export_animations=False, export_morph=False, export_image_format="WEBP", export_image_quality=82, export_meshopt_compression_enable=True)
print("SIZE", os.path.getsize(out))
