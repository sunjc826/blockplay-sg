#!/bin/sh
# Screenshots a fixture page: scripts/motion/sheet.sh '<path and query under scripts/fixtures/>' out.png [width height]
# Needs Vite on 5377 and Chrome with remote debugging on 9477 (docs/MOTION.md).
exec env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u http_proxy -u https_proxy -u all_proxy NODE_NO_WARNINGS=1 node scripts/motion/shot.mjs "http://127.0.0.1:5377/scripts/fixtures/$1" "$2" "${3:-1800}" "${4:-760}"
