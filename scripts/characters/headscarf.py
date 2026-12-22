"""A tudung for a MakeHuman figure: a sheet of cloth pinned round the face and let fall over the head, neck and shoulders.

The sheet is a grid, rows running from the face's edge to the hem and columns round it. It is first pulled taut over
the figure, which gives its pattern; then it is cut fuller than that by `slack`, and dropped (position-based dynamics,
numpy only, the same result every run). Cloth with nowhere to go folds, so the folds are the cloth's own.

  "bawal"  the everyday square scarf: a stiffened peak standing over the brow, pinned under the chin, falling in folds
           over the collar and shoulders, tucked in under the vest.
  "sport"  close and smooth, over a bun, tucked in under the vest the same way.

Blender's frame: z up, the face towards -y, the figure's left at +x.
"""
import math
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

STYLES = {
    #        columns, rows, slack round the hem / down the fall, peak over the brow, gather under the chin
    "bawal": dict(columns=176, rows=78, round=1.75, down=1.10, peak=.015, gather=True, bun=.030, set=.8, steps=420),
    "sport": dict(columns=144, rows=60, round=1, down=1, peak=.002, gather=False, bun=.037, set=.5, steps=0),
}


BONES = {"head", "neck_01", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r", "upperarm_l", "upperarm_r"}


def _hull(points):
    """A convex hull as planes (normals, offsets), for pushing points out of it."""
    bm = bmesh.new()
    for p in points:
        bm.verts.new(p)
    out = bmesh.ops.convex_hull(bm, input=bm.verts[:])
    faces = [f for f in out["geom"] if isinstance(f, bmesh.types.BMFace)]
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    bm.normal_update()
    normals = np.array([f.normal[:] for f in faces]); offsets = np.array([f.normal.dot(f.verts[0].co) for f in faces])
    centre = np.mean(np.array([p[:] for p in points]), axis=0)
    flip = (normals @ centre - offsets) > 0
    normals[flip] *= -1; offsets[flip] *= -1
    bm.free()
    return normals, offsets


def _push(X, hull, out):
    normals, offsets = hull
    flat = X.reshape(-1, 3)
    d = flat @ normals.T - offsets
    k = d.argmax(axis=1); depth = d[np.arange(len(flat)), k]
    inside = depth < out
    flat[inside] += normals[k[inside]] * (out - depth[inside])[:, None]
    return inside.reshape(X.shape[:-1])


def add_headscarf(body, style="bawal"):
    S = STYLES[style]
    groups = {g.name: g.index for g in body.vertex_groups}

    def weights(v):
        return {g.group: g.weight for g in v.groups}
    head, neck, torso = [], [], []
    for v in body.data.vertices:
        w = weights(v)
        if groups["body"] not in w:
            continue
        if w.get(groups["head"], 0) > .5:
            head.append(v.co.copy())
        elif w.get(groups["neck_01"], 0) > .35:
            neck.append(v.co.copy())
    eyes = [o.matrix_world @ v.co for o in bpy.data.objects if o.type == "MESH" and "low-poly" in o.name for v in o.data.vertices]
    eye_z = sum(p.z for p in eyes) / len(eyes)
    H = np.array([p[:] for p in head]); front = H[:, 1].min(); back = H[:, 1].max(); top = H[:, 2].max(); cy = (front + back) / 2
    line = H[(np.abs(H[:, 0]) < .014) & (H[:, 1] < cy)]
    lips = line[(line[:, 2] < eye_z - .05)]; chin_y = lips[lips[:, 2] < eye_z - .085][:, 1].min()
    chin_z = line[(line[:, 1] < chin_y + .016)][:, 2].min()
    # The skull: ears pressed flat to it as a scarf does, and without the nose and lips, which it never touches.
    skull_half = np.abs(H[H[:, 2] > eye_z + .045][:, 0]).max()
    K = H.copy()
    K[:, 0] = np.clip(K[:, 0], -skull_half - .002, skull_half + .002)
    K = K[~((np.abs(K[:, 0]) < .032) & (K[:, 1] < cy) & (K[:, 2] > chin_z + .02) & (K[:, 2] < eye_z + .012))]
    skull = _hull([Vector(p) for p in K])
    # Hair gathered at the back of the head: a bun under the scarf.
    bun_r = S["bun"]; bun_c = np.array([0, back - S["bun"] * S["set"], eye_z + .004])
    bun = _hull([Vector(bun_c + np.array([math.sin(a) * math.cos(b) * bun_r * 1.25, math.cos(a) * bun_r, math.sin(a) * math.sin(b) * bun_r * 1.15]))
                 for a in np.linspace(0, math.pi, 9) for b in np.linspace(0, 2 * math.pi, 16, endpoint=False)])
    throat = _hull(neck)
    # What it lies on below the chin (the skin and the shirt), and what it goes in under (the vest; without one, the collar).
    def tree(objects):
        bm = bmesh.new()
        for obj in objects:
            part = bmesh.new(); part.from_mesh(obj.data)
            if obj is body:
                layer = part.verts.layers.deform.active
                gone = [v for v in part.verts if groups["body"] not in v[layer] or v[layer].get(groups["head"], 0) > .4 or v.co.z < 1.2]
            else:
                gone = [v for v in part.verts if v.co.z < 1.15]
            bmesh.ops.delete(part, geom=gone, context="VERTS")
            mesh = bpy.data.meshes.new("tmp"); part.to_mesh(mesh); part.free(); bm.from_mesh(mesh); bpy.data.meshes.remove(mesh)
        bm.normal_update()
        return BVHTree.FromBMesh(bm)
    named = lambda *keys: [o for o in bpy.data.objects if o.type == "MESH" and any(k in o.name for k in keys)]
    shirts, vests = named("casualsuit", "worksuit"), named("vest")
    under_tree = tree([body] + (shirts if vests else []))
    cover_objects = vests or shirts
    cover_tree = tree(cover_objects)

    U, V = S["columns"], S["rows"]
    u = np.arange(U) / U * 2 * math.pi  # 0 over the brow, pi under the chin
    c, s = np.cos(u), np.sin(u)
    # The edge round the face: over the brow, down in front of the ears, under the chin.
    z_top, z_bottom = eye_z + (.052 if style == "bawal" else .046), chin_z + .005
    mid, half = (z_top + z_bottom) / 2, (z_top - z_bottom) / 2
    width = skull_half * (.90 if style == "bawal" else .86) * np.where(c > 0, 1, 1 - .20 * c ** 2)
    edge = np.stack([np.sign(s) * np.abs(s) ** .86 * width, np.zeros(U), mid + half * np.sign(c) * np.abs(c) ** .92], axis=1)
    normals, offsets = skull
    for i in range(U):
        # Where a line from straight in front first meets the skull.
        nx, ny, nz = normals[:, 0], normals[:, 1], normals[:, 2]
        facing = ny < -1e-4
        y = (offsets[facing] - nx[facing] * edge[i, 0] - nz[facing] * edge[i, 2]) / ny[facing]
        edge[i, 1] = max(y.max(), chin_y + .006) if c[i] < -.8 else y.max()
    for _ in range(3):
        edge[:, 1] = (np.roll(edge[:, 1], 1) + edge[:, 1] * 2 + np.roll(edge[:, 1], -1)) / 4
    outward = np.stack([s * .5, -np.ones(U), np.zeros(U)], axis=1); outward /= np.linalg.norm(outward, axis=1)[:, None]
    edge += outward * .004
    # The stiffened peak: the edge over the brow stands forward of it, highest in the middle.
    lift = np.clip((c - .25) / .75, 0, 1) ** 1.4
    edge[:, 1] -= lift * S["peak"]; edge[:, 2] += lift * S["peak"] * .35

    # The neckline: going out from the neck at each angle, where the cover first lies on top; the cloth goes in there.
    down = Vector((0, 0, -1)); axis = np.array([0, -.008])
    ring, hem, met = np.zeros((U, 3)), np.zeros((U, 3)), np.zeros(U, bool)
    for i in range(U):
        way = np.array([s[i], c[i]])  # 0 is the middle of the back, pi the breastbone
        for step in range(30, 190):
            at = axis + way * step * .001
            over = cover_tree.ray_cast(Vector((at[0], at[1], 1.58)), down, .35)[0]
            if over is None:
                continue
            below = under_tree.ray_cast(Vector((at[0], at[1], 1.58)), down, .40)[0]
            if below is not None and over.z > below.z - .004:
                met[i] = True; break
        if not met[i]:
            continue
        lay = lambda q, least: max((under_tree.ray_cast(Vector((q[0], q[1], 1.58)), down, .40)[0] or Vector((0, 0, least))).z, least)
        q = at - way * .003; ring[i] = [q[0], q[1], min(lay(q, over.z - .012) + .003, over.z - .005)]  # below the top of the cover, which may be sunk in the shirt
        q = at + way * .016; ring_z = ring[i, 2]; hem[i] = [q[0], q[1], ring_z - .022]
    # Where a strap is sunk in the shirt and never met, from the angles either side.
    known = np.nonzero(met)[0]
    for line in (ring, hem):
        for k in range(3):
            line[:, k] = np.interp(np.arange(U), known, line[known, k], period=U)
    for _ in range(10):
        ring = (np.roll(ring, 1, 0) + 2 * ring + np.roll(ring, -1, 0)) / 4
        hem = (np.roll(hem, 1, 0) + 2 * hem + np.roll(hem, -1, 0)) / 4
    for i in range(U):
        # The end is laid a little into what is beneath it, so nothing of it shows past the cover.
        loc, n, _, _ = under_tree.find_nearest(Vector(hem[i]), .08)
        if loc is not None:
            hem[i] = loc - n * .005
        for line, below in ((ring, .005), (hem, .009)):
            over = cover_tree.ray_cast(Vector((line[i, 0], line[i, 1], 1.58)), down, .35)[0]
            if over is not None:
                line[i, 2] = min(line[i, 2], over.z - below)
    print("NECKLINE", style, "met", int(met.sum()), "of", U, "chin", round(float(chin_z), 3), [[round(float(v), 3) for v in ring[int(U * k / 8)]] for k in range(8)])

    # The shirt's collar under the scarf is cut away, to a little way in under the cover: it would stand through.
    if vests:
        reach = np.hypot(ring[:, 0] - axis[0], ring[:, 1] - axis[1]); front_low = float(ring[:, 2].min())
        for shirt in shirts:
            bm = bmesh.new(); bm.from_mesh(shirt.data); gone = []
            for v in bm.verts:
                dx, dy = v.co.x - axis[0], v.co.y - axis[1]
                i = int(round(math.atan2(dx, dy) / (2 * math.pi) * U)) % U
                far = math.hypot(dx, dy) - reach[i]
                # And the collar's points, which lie out over the vest's straps.
                if v.co.z > max(front_low, ring[i, 2] - .05) and far < .009 or v.co.z > ring[i, 2] + .012 and far < .03:
                    gone.append(v)
            bmesh.ops.delete(bm, geom=gone, context="VERTS"); bm.to_mesh(shirt.data); bm.free()
        under_tree = tree([body] + shirts)

    # Round the head's middle, then out to the neckline: the sheet's first guess, well clear of the figure.
    def unit(a):
        return a / np.linalg.norm(a, axis=-1, keepdims=True)
    centre = np.array([0, cy + .01, eye_z + .005])
    waist = np.stack([s * 1.0, .30 + .45 * np.clip(c, 0, 1) - .62 * np.clip(-c, 0, 1) ** 2, .95 * np.clip(c, 0, 1) - 1.05 * np.clip(-c, 0, 1)], axis=1)
    X = np.zeros((V, U, 3)); a, b = unit(edge - centre), unit(waist)
    ra = np.linalg.norm(edge - centre, axis=1)
    turn, tucked, flat = int(V * .5), V - 4, V - 9
    # Laid flat for the last centimetre and a half before it goes in, so it does not bulge out over the cover's edge.
    before = ring.copy()
    before[:, 0] -= s * .015; before[:, 1] -= c * .015
    for i in range(U):
        lies = under_tree.ray_cast(Vector((before[i, 0], before[i, 1], 1.58)), down, .40)[0]
        before[i, 2] = max(lies.z if lies is not None else 0, ring[i, 2]) + .004
        over = cover_tree.ray_cast(Vector((before[i, 0], before[i, 1], 1.58)), down, .35)[0]
        if over is not None and over.z > ring[i, 2] - .02:
            before[i, 2] = min(before[i, 2], over.z - .004)
    for j in range(V):
        if j < turn:
            t = j / turn
            X[j] = centre + unit(a * (1 - t) + b * t) * (ra * (1 - t) + .15 * t)[:, None]
        elif j <= flat:
            t = (j - turn) / (flat - turn)
            X[j] = (centre + b * .15) * (1 - t) + before * t
        elif j <= tucked:
            t = (j - flat) / (tucked - flat)
            X[j] = before * (1 - t) + ring * t
        else:
            t = (j - tucked) / (V - 1 - tucked)
            X[j] = ring * (1 - t) + hem * t
    X[0] = edge
    tucked = flat
    inside = X[tucked:].copy()
    pinned = np.zeros((V, U), bool); pinned[0] = True; pinned[tucked:] = True

    def cloth_on_shirt(X, out):
        low = X[..., 2] < chin_z + .01; low[tucked:] = False; low[0] = False
        for j, i in zip(*np.nonzero(low)):
            p = Vector(X[j, i]); loc, n, _, _ = under_tree.find_nearest(p, .06)
            if loc is None or n.dot(Vector((loc.x, loc.y + .008, .05))) < 0:
                continue  # nothing near, or the inside of a collar
            depth = (p - loc).dot(n)
            if depth < out:
                X[j, i] = p + n * (out - depth)

    # Taut: every point the mean of its neighbours, kept outside the figure.
    for step in range(900):
        N = X.copy()
        N[1:-1] = (X[:-2] + X[2:] + np.roll(X, 1, 1)[1:-1] + np.roll(X, -1, 1)[1:-1]) / 4
        N[0] = edge; N[tucked:] = inside
        X = N
        _push(X[1:tucked], skull, .005); _push(X[1:tucked], bun, .005); _push(X[1:tucked], throat, .006)
        if step % 30 == 29 or step > 890:
            cloth_on_shirt(X, .005)
    taut = X.copy()

    # The pattern: the taut sheet, cut fuller towards the hem.
    fall = np.clip((np.arange(V) / (V - 1) - .42) / .4, 0, 1)
    under = np.clip(-c, 0, 1)  # fuller below the chin than behind the head
    full = 1 + (S["round"] - 1) * fall[:, None] * (.30 + .70 * under[None, :] ** .8)
    if S["gather"]:
        full += .5 * np.exp(-((np.arange(V) / V - .16) / .10) ** 2)[:, None] * under[None, :] ** 6
    def length(A, B):
        return np.linalg.norm(A - B, axis=-1)
    rest_u = length(X, np.roll(X, -1, 1)) * full
    rest_v = length(X[:-1], X[1:])  * (1 + (S["down"] - 1) * fall[:-1, None])
    rest_d = np.sqrt(((rest_u[:-1] + rest_u[1:]) / 2) ** 2 + ((rest_v + np.roll(rest_v, -1, 1)) / 2) ** 2)
    rng = np.random.default_rng(7)
    ripple = np.sin(u * 17 + 1.3 * np.sin(u * 3))[None, :] * fall[:, None] * .0025
    X[1:] += rng.normal(0, .0006, X[1:].shape); X[1:] += (unit(X - np.array([0, .01, 0]) * 1.0) * [1, 1, 0] * ripple[..., None])[1:]
    if not S["steps"]:
        X = taut.copy()  # the close one is stretched on, not hung
    pins = X.copy()
    if S["gather"]:
        # The pin: a few centimetres of cloth drawn together under the chin.
        row = int(V * .15); at = np.abs(np.arange(U) - U // 2) <= int(U * .045)
        spot = np.array([0, chin_y + .026, chin_z - .016])
        pins[row, at] = spot + np.stack([np.linspace(-.009, .009, at.sum()), np.where(np.arange(at.sum()) % 4 < 2, -.003, .002), np.zeros(at.sum())], axis=1)
        pinned[row, at] = True
    free = (~pinned).astype(float)

    def solve(A_slice, B_slice, rest, stiffness):
        A, B = X[A_slice], X[B_slice]
        wa, wb = free[A_slice], free[B_slice]
        d = B - A; l = np.linalg.norm(d, axis=-1); total = np.maximum(wa + wb, 1e-9)
        corr = d * ((l - rest) / np.maximum(l, 1e-9) / total * stiffness)[..., None]
        X[A_slice] = A + corr * wa[..., None]; X[B_slice] = B - corr * wb[..., None]
    everything = slice(None)
    even_u, odd_u = np.arange(0, U, 2), np.arange(1, U, 2)
    # A scarf keeps its place on the head: it is held where it lies above the jaw, and hangs free below.
    grip = np.clip((taut[..., 2] - (chin_z + .005)) / .05, 0, 1)[..., None] * (.35 * free[..., None])
    velocity = np.zeros_like(X); dt = 1 / 90
    for step in range(S["steps"]):
        previous = X.copy()
        velocity[..., 2] -= 9.81 * dt
        X += velocity * dt * free[..., None]
        t = min(1, step / 60)
        X[pinned] = taut[pinned] * (1 - t) + pins[pinned] * t
        for _ in range(14):
            for cols in (even_u, odd_u):
                solve((everything, cols), (everything, (cols + 1) % U), rest_u[:, cols], 1)
            for start in (0, 1):
                rows = np.arange(start, V - 1, 2)
                solve((rows, everything), (rows + 1, everything), rest_v[rows], 1)
                # Shear, softly: woven cloth gives on the bias.
                for sign in (1, -1):
                    shifted = (np.arange(U) + sign) % U
                    for cols in (even_u, odd_u):
                        solve((rows[:, None], cols[None, :]), (rows[:, None] + 1, shifted[cols][None, :]), rest_d[rows][:, cols], .25)
        # Bending: a soft pull towards the mean of the neighbours two away, so folds are round and not creases.
        soft = (np.roll(X, 3, 1) + np.roll(X, -3, 1)) / 2
        X += (soft - X) * (.07 * free[..., None])
        X[2:-2] += ((X[:-4] + X[4:]) / 2 - X[2:-2]) * (.05 * free[2:-2][..., None])
        X += (taut - X) * grip
        touching = _push(X[1:tucked], skull, .0045) | _push(X[1:tucked], bun, .0045) | _push(X[1:tucked], throat, .005)
        if step % 4 == 3 or step > S["steps"] - 6:
            cloth_on_shirt(X, .0045)
        velocity = (X - previous) / dt * .965
        velocity[1:tucked][touching] *= .5
        speed = np.linalg.norm(velocity, axis=-1, keepdims=True); velocity *= np.minimum(1, 1.2 / np.maximum(speed, 1e-9))
    for _ in range(4):
        X[1:-1] += ((X[:-2] + X[2:] + np.roll(X, 1, 1)[1:-1] + np.roll(X, -1, 1)[1:-1]) / 4 - X[1:-1]) * (.5 * free[1:-1][..., None])

    # The mesh: every second row and column of the sheet, shaded by the whole of it, its edge turned in to the skin.
    across, along = np.roll(X, -1, 1) - np.roll(X, 1, 1), np.gradient(X, axis=0)
    N = unit(np.cross(across, along) + 1e-12)
    if (N[5:turn] * (X[5:turn] - centre)).sum() < 0:
        N = -N
    lip = edge.copy(); lip[:, 1] += .004; lip[:, 0] *= .985; lip[:, 2] += np.where(c > 0, -.0015, .0015)
    deep = lip.copy(); deep[:, 1] += .014 + lift * S["peak"]; deep[:, 0] *= 1.03; deep[:, 2] += c * .006
    rows = [0, 1] + list(range(3, V, 2)) + ([V - 1] if V % 2 else []); cols = np.arange(0, U, 2)
    sheet = np.concatenate([deep[None, cols], lip[None, cols], X[rows][:, cols]])
    shade = np.concatenate([N[:1, cols], unit(N[:1, cols] + [0, -.8, 0]), N[rows][:, cols]])
    R, C = sheet.shape[:2]
    faces = [(j * C + i, j * C + (i + 1) % C, (j + 1) * C + (i + 1) % C, (j + 1) * C + i) for j in range(R - 1) for i in range(C)]
    a0, a1, a2, _ = (sheet.reshape(-1, 3)[k] for k in faces[C * 6])
    if np.cross(a1 - a0, a2 - a0) @ (a0 - centre) < 0:
        faces = [f[::-1] for f in faces]
    mesh = bpy.data.meshes.new("headscarf"); mesh.from_pydata([tuple(p) for p in sheet.reshape(-1, 3)], [], faces); mesh.update()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.normals_split_custom_set_from_vertices([tuple(n) for n in shade.reshape(-1, 3)])
    scarf = bpy.data.objects.new("Human.headscarf", mesh); bpy.context.collection.objects.link(scarf)
    _weigh(scarf, body, chin_z, cover_objects)
    _hide_under(body, groups, edge, skull, mid, half, width, chin_z)
    material = bpy.data.materials.new("headscarf"); material.use_nodes = True
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (.3, .3, .3, 1); shader.inputs["Roughness"].default_value = .8
    mesh.materials.append(material)
    return scarf


def _weigh(scarf, body, chin_z, covers):
    """It turns with the head above the jaw and with the collar or vest where it goes in under it, eased between."""
    points = [(o, v) for o in covers for v in o.data.vertices if v.co.z > 1.25]
    tree = KDTree(len(points))
    for k, (_, v) in enumerate(points):
        tree.insert(v.co, k)
    tree.balance()
    def ease(t):
        t = min(1, max(0, t)); return t * t * (3 - 2 * t)
    shares = {}
    for v in scarf.data.vertices:
        head = ease((v.co.z - (chin_z - .065)) / .08); throat = (1 - head) * ease((v.co.z - 1.40) / .08) * .6
        mine = {"head": head, "neck_01": throat}
        near = tree.find_n(v.co, 6); total = sum(1 / (d + .004) for _, _, d in near)
        for _, k, d in near:
            obj, w = points[k]; bones = [(obj.vertex_groups[g.group].name, g.weight) for g in w.groups]
            bones = [(n, x) for n, x in bones if n in BONES]; whole = sum(x for _, x in bones) or 1
            for name, x in bones:
                mine[name] = mine.get(name, 0) + (1 - head - throat) * x / whole / (d + .004) / total
        for name, x in mine.items():
            if x > .004:
                shares.setdefault(name, []).append((v.index, x))
    for name, items in shares.items():
        group = scarf.vertex_groups.new(name=name)
        for i, x in items:
            group.add([i], x, "REPLACE")
    armature = body.parent if body.parent and body.parent.type == "ARMATURE" else next(o for o in bpy.data.objects if o.type == "ARMATURE")
    scarf.parent = armature
    mod = scarf.modifiers.new("Armature", "ARMATURE"); mod.object = armature


def _hide_under(body, groups, edge, skull, mid, half, width, chin_z):
    """The skin the scarf covers is taken out of the body, so no ear or neck shows through it."""
    hidden = body.vertex_groups.new(name="Delete.headscarf"); under = []
    reach = float(np.max(width))
    for v in body.data.vertices:
        w = {g.group: g.weight for g in v.groups}
        if groups["body"] not in w:
            continue
        up = w.get(groups["head"], 0) + w.get(groups["neck_01"], 0)
        if up < .3 or v.co.z < 1.47:
            continue
        # Outside the opening by a centimetre and more.
        dz, dx = (v.co.z - mid) / (half + .012), v.co.x / (reach + .006)
        behind = v.co.y > float(np.max(edge[:, 1])) + .012
        if dz * dz + dx * dx > 1 or behind:
            under.append(v.index)
    hidden.add(under, 1.0, "REPLACE")
    hide = body.modifiers.new("Hide under headscarf", "MASK"); hide.vertex_group = hidden.name; hide.invert_vertex_group = True
