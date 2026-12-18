# Turns a motion capture file into a clip the game's figure can play (src/game/motion-clip.ts).
# Run by Blender, which does the reading: anything it imports as an armature will do, though
# the joint names below are the CMU set's.
#
#   Blender -b --factory-startup --python scripts/motion/bvh-to-clip.py -- in.bvh out.json \
#     --name macho-walk [--from 1.2 --to 4.6] [--face travel|hips|end] [--origin start|end] [--mirror] [--fps 30]
#
# The clip is not the capture's joint angles. The figure has its own proportions and solves its
# own limbs, so what is kept is what its formulas would otherwise make up: where the hips are and
# how the trunk and head are turned, where each hand and foot goes, and which way the elbows and
# knees bend. Lengths are scaled by the figure's leg (or arm) over the performer's, so a planted
# foot stays planted.
import bpy, sys, json, math, base64, struct, os
from mathutils import Matrix, Vector, Quaternion

argv = sys.argv[sys.argv.index('--') + 1:]
source, target = argv[0], argv[1]
def option(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default
clip_name = option('--name', os.path.splitext(os.path.basename(target))[0])
fps = int(option('--fps', '30'))
face = option('--face', 'auto')
origin_at = option('--origin', 'start')
mirror = '--mirror' in argv

# The figure's own measurements (CHARACTER_DIMENSIONS in src/game/character-rig.ts).
D = dict(thigh=.421, shin=.404, ankle=.085, upperArm=.31, forearm=.28, standingHips=.935)

# Which of the capture's joints stands for each of the figure's.
J = dict(hips='Hips', spine='Spine', chest='Spine1', neck='Neck1', head='Head',
         shoulderL='LeftArm', elbowL='LeftForeArm', wristL='LeftHand',
         shoulderR='RightArm', elbowR='RightForeArm', wristR='RightHand',
         hipL='LeftUpLeg', kneeL='LeftLeg', ankleL='LeftFoot', toeL='LeftToeBase',
         hipR='RightUpLeg', kneeR='RightLeg', ankleR='RightFoot', toeR='RightToeBase')

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_anim.bvh(filepath=source, global_scale=1, frame_start=1, use_fps_scale=False,
                        update_scene_fps=False, update_scene_duration=True, rotate_mode='NATIVE',
                        axis_forward='-Z', axis_up='Y')
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
scene = bpy.context.scene
frame_time = 1 / 120
with open(source) as handle:
    for line in handle:
        if line.strip().startswith('Frame Time'):
            frame_time = float(line.split(':')[1]); break
last_frame = int(arm.animation_data.action.frame_range[1])

# Blender's world (z up; the capture's T-pose faces -y, its left hand to +x) to the figure's
# (y up, facing -z, its right hand to +x).
C = Matrix(((-1, 0, 0), (0, 0, 1), (0, 1, 0)))

def read(frame):
    scene.frame_set(frame)
    out = {}
    for key, bone in J.items():
        m = arm.matrix_world @ arm.pose.bones[bone].matrix
        out[key] = (C @ m.translation, m.to_3x3().normalized())
    return out

# Frame one of every file in the set is a T-pose: the performer's neutral, standing square.
T = read(1)
assert T['shoulderL'][0].x < T['shoulderR'][0].x and T['head'][0].y > T['hips'][0].y, 'axes are not the ones expected'
assert T['toeL'][0].z < T['ankleL'][0].z, 'the T-pose does not face the way expected'
length = lambda a, b: (T[a][0] - T[b][0]).length
leg = (D['thigh'] + D['shin']) / (length('hipL', 'kneeL') + length('kneeL', 'ankleL'))
reach = (D['upperArm'] + D['forearm']) / (length('shoulderL', 'elbowL') + length('elbowL', 'wristL'))

def delta(pose, key):
    """How far a joint is turned from its neutral, in the figure's axes."""
    return (C @ pose[key][1] @ T[key][1].inverted() @ C.transposed())

start = max(2, round(float(option('--from', '0')) / frame_time) + 2)
end = min(last_frame, round(float(option('--to', '1e9')) / frame_time) + 2) if option('--to') else last_frame
step = 1 / fps / frame_time
frames = []
k = 0
while start + k * step <= end + 1e-6:
    frames.append(read(round(start + k * step))); k += 1

# The floor is where the ankles are when a foot is down; the capture's own zero is not always it.
ankle_heights = sorted(min(f['ankleL'][0].y, f['ankleR'][0].y) for f in frames)
floor_ankle = ankle_heights[len(ankle_heights) // 20]
standing = floor_ankle + (T['hips'][0].y - min(T['ankleL'][0].y, T['ankleR'][0].y))

def flat(v):
    return Vector((v.x, 0, v.z))
travel = flat(frames[-1]['hips'][0] - frames[0]['hips'][0])
if face == 'auto':
    face = 'travel' if travel.length * leg > .8 else 'hips'
# `end` is for a walk that finishes by turning to the camera: it is the last frame that faces ahead.
ahead = travel.normalized() if face == 'travel' else flat(delta(frames[-1 if face == 'end' else 0], 'hips') @ Vector((0, 0, -1))).normalized()
# Turned so that `ahead` becomes the figure's -z.
yaw = Matrix.Rotation(math.atan2(ahead.x, -ahead.z), 3, 'Y')
assert (yaw @ ahead - Vector((0, 0, -1))).length < 1e-4
origin = flat(frames[-1 if origin_at == 'end' else 0]['hips'][0])

def place(point, base, height):
    p = yaw @ (point - origin)
    return Vector((p.x * leg, height + (point.y - base) * leg, p.z * leg))

last_pole = {}
def bend(pose, a, b, c, frame_of, side):
    """The way the middle joint of a limb sticks out, in the frame the figure solves that limb in."""
    d = pose[c][0] - pose[a][0]
    e = pose[b][0] - pose[a][0]
    perp = e - d * (e.dot(d) / max(1e-9, d.length_squared))
    key = a
    if perp.length < .02 * d.length and key in last_pole:
        return last_pole[key]
    out = (frame_of.inverted() @ perp).normalized() if perp.length > 1e-6 else Vector((side * .3, 0, 1 if 'shoulder' in a else -1)).normalized()
    last_pole[key] = out
    return out

# A foot's turn is read off the line from ankle to toe, against that line's slope when the foot is flat on the floor:
# the capture's neutral has the feet angled, so the joint's own rotation says nothing useful.
def toe_line(pose, side):
    return (yaw @ (pose['toe' + side][0] - pose['ankle' + side][0])).normalized()
planted = sorted(toe_line(f, side).y for f in frames for side in 'LR' if f['ankle' + side][0].y < floor_ankle + .01 / leg)
flat_slope = math.asin(planted[len(planted) // 2]) if planted else 0
def foot_turn(pose, side):
    line = toe_line(pose, side)
    return Matrix.Rotation(math.atan2(-line.x, -line.z), 3, 'Y') @ Matrix.Rotation(math.asin(max(-1, min(1, line.y))) - flat_slope, 3, 'X')

rows = []
for pose in frames:
    hips, spine, chest, neck, head = (delta(pose, key) for key in ('hips', 'spine', 'chest', 'neck', 'head'))
    row = list(place(pose['hips'][0], standing, D['standingHips']))
    for parent, child in ((None, hips), (hips, spine), (spine, chest), (chest, neck), (neck, head)):
        local = yaw @ child if parent is None else parent.inverted() @ child
        row += list(local.to_quaternion())  # w, x, y, z: reordered below
    for side, sign in (('L', -1), ('R', 1)):
        shoulder, wrist = pose['shoulder' + side][0], pose['wrist' + side][0]
        # A shrug moves the capture's shoulder joint; the figure's is fixed, so the hand carries it.
        lift = chest.inverted() @ (shoulder - pose['chest'][0]) - (T['shoulder' + side][0] - T['chest'][0])
        hand = (chest.inverted() @ (wrist - shoulder)) * reach + lift * leg
        row += list(hand) + list(bend(pose, 'shoulder' + side, 'elbow' + side, 'wrist' + side, chest, sign))
    for side, sign in (('L', -1), ('R', 1)):
        row += list(place(pose['ankle' + side][0], floor_ankle, D['ankle']))
        row += list(bend(pose, 'hip' + side, 'knee' + side, 'ankle' + side, hips, sign))
        row += list(foot_turn(pose, side).to_quaternion())
    rows.append(row)

# Layout of a frame; quaternions are x, y, z, w in the file.
QUATS = [3, 7, 11, 15, 19, 41, 51]
UNITS = [26, 32, 38, 48]
STRIDE = 55
for row in rows:
    assert len(row) == STRIDE
    for at in QUATS:
        w, x, y, z = row[at:at + 4]; row[at:at + 4] = [x, y, z, w]
if mirror:
    def swap(row, a, b, n):
        row[a:a + n], row[b:b + n] = row[b:b + n], row[a:a + n]
    for row in rows:
        swap(row, 23, 29, 6); swap(row, 35, 45, 10)
        for at in [0, 23, 26, 29, 32, 35, 38, 45, 48]:
            row[at] = -row[at]
        for at in QUATS:
            row[at + 1] = -row[at + 1]; row[at + 2] = -row[at + 2]
# Neighbouring frames keep to the same side of each rotation, so blending between them is the short way round.
for index in range(1, len(rows)):
    for at in QUATS:
        if sum(rows[index][at + i] * rows[index - 1][at + i] for i in range(4)) < 0:
            for i in range(4): rows[index][at + i] = -rows[index][at + i]

# Sixteen bits a number: lengths to a quarter of a millimetre out to eight metres, directions to one part in 32767.
SCALE = [4000.0] * STRIDE
for at in QUATS:
    SCALE[at:at + 4] = [32767.0] * 4
for at in UNITS:
    SCALE[at:at + 3] = [32767.0] * 3
packed = bytearray()
for row in rows:
    for value, scale in zip(row, SCALE):
        packed += struct.pack('<h', max(-32767, min(32767, round(value * scale))))
clip = dict(name=clip_name, fps=fps, frames=len(rows), stride=STRIDE,
            source=os.path.basename(source), range=[round((start - 2) * frame_time, 3), round((end - 2) * frame_time, 3)],
            mirrored=mirror, travel=[round(rows[-1][0] - rows[0][0], 3), round(rows[-1][2] - rows[0][2], 3)],
            data=base64.b64encode(bytes(packed)).decode('ascii'))
os.makedirs(os.path.dirname(os.path.abspath(target)), exist_ok=True)
with open(target, 'w') as handle:
    json.dump(clip, handle, separators=(',', ':')); handle.write('\n')
print(f"CLIP {clip_name}: {len(rows)} frames at {fps}/s ({len(rows) / fps:.2f} s), leg x{leg:.4f}, arm x{reach:.4f}, "
      f"faces {face}, travel {clip['travel']}, hips {min(r[1] for r in rows):.3f}..{max(r[1] for r in rows):.3f}, "
      f"ankles {min(min(r[36], r[46]) for r in rows):.3f}..{max(max(r[36], r[46]) for r in rows):.3f}, {len(clip['data']) // 1024} KB")
