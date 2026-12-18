#!/bin/sh
# Converts whole capture files into .cache/motion and draws a sheet of each, to choose what to cut from them:
#   scripts/motion/survey.sh 91_33 141_16 ...   (needs Vite on 5377 and Chrome on 9477; see docs/MOTION.md)
BLENDER="${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}"; MOCAP="${MOCAP_DIR:-$HOME/Documents/mocap-cmu/bvh}"
for f in "$@"; do
  "$BLENDER" -b --factory-startup --python scripts/motion/bvh-to-clip.py -- "$MOCAP/$f.bvh" ".cache/motion/$f.json" --name "$f" 2>&1 | grep -E "^CLIP|Error|Traceback|assert"
  env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u http_proxy -u https_proxy -u all_proxy node scripts/motion/shot.mjs "http://127.0.0.1:5377/scripts/fixtures/motion-sheet.html?file=/.cache/motion/$f.json&n=${N:-14}" ".cache/motion/$f.png" 2200 700 | grep -v wrote
done
