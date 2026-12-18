# Prints a clip's speed, heading and hand heights by the half second, to choose what to cut: python3 scripts/motion/profile.py clip.json
import sys, json, base64, struct, math
for path in sys.argv[1:]:
    clip = json.load(open(path)); n, stride, fps = clip['frames'], clip['stride'], clip['fps']
    raw = struct.unpack('<%dh' % (n * stride), base64.b64decode(clip['data']))
    row = lambda i: raw[i * stride:(i + 1) * stride]
    print(clip['name'], '%.1f s' % (n / fps))
    half = fps // 2
    for i in range(0, n - half, half):
        a, b = row(i), row(i + half)
        dx, dz = (b[0] - a[0]) / 4000, (b[2] - a[2]) / 4000
        print('  %5.1f s  speed %.2f m/s  heading %4d  at (%5.2f,%5.2f)  hands L %.2f R %.2f  hips %.2f' % (
            i / fps, math.hypot(dx, dz) * 2, round(math.degrees(math.atan2(dx, -dz))), a[0] / 4000, a[2] / 4000, a[24] / 4000, a[30] / 4000, a[1] / 4000))
