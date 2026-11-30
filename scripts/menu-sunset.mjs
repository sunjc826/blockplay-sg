// Bake two small transparent loops from the shipped paintings. Run with node scripts/menu-sunset.mjs.
// The promo project's ffmpeg-static install supplies the encoder; the game only loads the active WebP.
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { rename, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../promo/package.json', import.meta.url));
const ffmpeg = require('ffmpeg-static');
const menu = new URL('../public/images/menu/', import.meta.url);
const fps = 16, seconds = 18;
const tau = Math.PI * 2;
const cloudW = 138, cloudH = 28;
const shadeByChannel = [.16, .29, .32];
const glintByChannel = [18, 23, 13];

// Coordinates are source pixels in each JPEG. The water polygons follow the shore,
// foreground trees and the nearer soldier; the displacement fades at their edges.
const paintings = [
  {
    file: 'operations-hub', width: 1536, sun: [347, 448], radius: 11,
    crop: [190, 285, 488, 332], cloudSource: [319, 361, 151, 45], clearGreen: [165, 139],
    water: [
      [[196, 570], [212, 571], [354, 571], [351, 582], [346, 589], [342, 592], [335, 600], [332, 607],
       [323, 606], [317, 602], [307, 601], [298, 596], [288, 594], [282, 598], [272, 598],
       [267, 593], [257, 591], [249, 589], [242, 593], [233, 586], [222, 584], [202, 578], [196, 574]],
      [[478, 564], [663, 561], [661, 574], [656, 582], [653, 587], [644, 585], [637, 590],
       [629, 588], [623, 592], [615, 589], [605, 588], [597, 592], [587, 590], [580, 594],
       [570, 587], [559, 585], [552, 589], [545, 588], [538, 595], [527, 591], [519, 585],
       [511, 582], [504, 585], [497, 589], [488, 587], [481, 593], [478, 591]],
    ],
    raySky: [[234, 286], [536, 286], [536, 392], [452, 399], [452, 421], [414, 425],
      [404, 444], [372, 445], [369, 460], [318, 460], [318, 399], [326, 389], [319, 378], [234, 354]],
    reflectionX: 345, spread: 35,
  },
  {
    file: 'operations-hub-portrait', width: 1024, sun: [447, 275], radius: 12,
    crop: [280, 109, 594, 342], cloudSource: [398, 241, 184, 31], clearGreen: [172, 143],
    water: [
      [[296, 382], [681, 382], [680, 393], [672, 404], [667, 408], [656, 404], [643, 403], [636, 407],
       [619, 408], [600, 409], [583, 413], [564, 418], [553, 417],
       [539, 423], [529, 428], [524, 435], [511, 438], [503, 432], [493, 435], [487, 430],
       [477, 434], [471, 429], [467, 423], [455, 423], [445, 422], [438, 427], [427, 425],
       [420, 419], [406, 421], [392, 416], [380, 415], [371, 411], [358, 412], [345, 407], [331, 406], [308, 393], [296, 389]],
      [[796, 378], [856, 376], [850, 384], [846, 391], [834, 389], [824, 393],
       [814, 391], [804, 397], [794, 398], [790, 390]],
    ],
    raySky: [[319, 110], [643, 110], [643, 230], [600, 239], [600, 257], [559, 254],
      [550, 278], [517, 281], [517, 292], [403, 292], [403, 222], [402, 205], [319, 181]],
    reflectionX: 482, spread: 65,
  },
];

function smooth(low, high, value) {
  const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
}

// Interior distance in pixels gives the mask a soft edge without bleeding onto silhouettes.
function interiorDistance(x, y, polygon) {
  let inside = false, distance = Infinity;
  for (let i = 0, prev = polygon.length - 1; i < polygon.length; prev = i++) {
    const [ax, ay] = polygon[prev], [bx, by] = polygon[i];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    distance = Math.min(distance, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return inside ? distance : 0;
}

function readPainting(painting) {
  const file = ext => fileURLToPath(new URL(painting.file + ext, menu));
  const rgb = execFileSync(ffmpeg, ['-loglevel', 'error', '-i', file('.jpg'), '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], { maxBuffer: 10_000_000 });
  const pixel = (x, y) => 3 * (Math.floor(y) * painting.width + Math.floor(x));
  function sample(x, y, c) {
    const i = pixel(x, y) + c, next = i + painting.width * 3;
    const fx = x - Math.floor(x), fy = y - Math.floor(y);
    return (rgb[i] * (1 - fx) + rgb[i + 3] * fx) * (1 - fy) + (rgb[next] * (1 - fx) + rgb[next + 3] * fx) * fy;
  }

  return { rgb, pixel, sample };
}

function makeCloud(painting, sample) {
  const [sourceX, sourceY, sourceW, sourceH] = painting.cloudSource;
  // Cut a thin bank from the painting's own clouds. Greater density away from the
  // glowing lower edge produces a dark core with small gaps of transmitted sunlight.
  const stamp = new Float32Array(cloudW * cloudH * 4);
  for (let y = 0; y < cloudH; y++) for (let x = 0; x < cloudW; x++) {
    const u = (x + .5) / cloudW, v = (y + .5) / cloudH;
    const sx = sourceX + u * sourceW, sy = sourceY + v * sourceH;
    const r = sample(sx, sy, 0), g = sample(sx, sy, 1), b = sample(sx, sy, 2);
    const clearGreen = painting.clearGreen[0] * (1 - u) + painting.clearGreen[1] * u;
    const density = smooth(4, 43, clearGreen - g);
    const taper = smooth(0, .24, u) * (1 - smooth(.68, 1, u));
    const edge = smooth(0, .23, v) * (1 - smooth(.78, 1, v));
    const i = 4 * (y * cloudW + x);
    stamp[i] = r * .9 + 14;
    stamp[i + 1] = g * .92 + 13;
    stamp[i + 2] = b * .91 + 9;
    stamp[i + 3] = density * edge * taper * .85;
  }
  return stamp;
}

function makeMasks(painting, rgb, pixel) {
  const [left, top, w, h] = painting.crop, [sunX, sunY] = painting.sun;
  const sky = [], water = [], rays = [];
  const shorePoints = painting.water.flat();
  const waterTop = Math.min(...shorePoints.map(([, y]) => y));
  const waterHeight = Math.max(...shorePoints.map(([, y]) => y)) - waterTop;
  for (let y = top; y < top + h; y++) for (let x = left; x < left + w; x++) {
    const i = pixel(x, y), out = 4 * ((y - top) * w + x - left);
    if (Math.abs(y - sunY) < 23) {
      // The red/orange open sky is separated from the darker towers. Exclude the
      // foreground helmet rim as well, which shares the sunset's gold.
      const helmet = painting.width === 1536 && x >= 373 && y >= 449;
      const skyMask = helmet ? 0 : smooth(182, 226, rgb[i]) * smooth(66, 115, rgb[i] - rgb[i + 2]);
      if (skyMask > 0) sky.push({ x, y, out, skyMask, onDisc: (x - sunX) ** 2 + (y - sunY) ** 2 < painting.radius ** 2 });
    }
    // Scattering is visible in open air above the low sun. Fade the fan at
    // the roofline and skyline so structures keep their painted silhouettes.
    const rise = sunY - y, across = x - sunX;
    if (rise > 6 && rise < 158 && across > -rise && across < 1.4 * rise) {
      const edge = interiorDistance(x, y, painting.raySky);
      if (edge > 0) {
        const lobe = (slope, width) => Math.exp(-(((across - slope * rise) / (4 + width * rise)) ** 2));
        const air = smooth(6, 24, rise) * (1 - smooth(53, 158, rise)) * smooth(0, 13, edge);
        const left = air * (.64 * lobe(-.40, .115) + .30 * lobe(-.72, .08));
        const right = air * (lobe(.54, .14) + .52 * lobe(1.03, .10));
        if (left + right > .005) rays.push({out, left, right});
      }
    }
    if (y < waterTop) continue;
    const edge = Math.max(...painting.water.map(poly => interiorDistance(x + .5, y + .5, poly)));
    if (edge <= 0) continue;
    const offset = (x - painting.reflectionX) / painting.spread;
    water.push({ x, y, out, edge, depth: (y - waterTop) / waterHeight, beam: Math.exp(-offset * offset) });
  }

  return { sky, water, rays };
}

function paintCloud(painting, stamp, sky, rgba, progress) {
  const [sunX, sunY] = painting.sun;
  const phase = tau * progress;
  const cloudX = sunX - 165 + 318 * progress - cloudW / 2;
  const cloudY = sunY - cloudH / 2 + 1.8 * Math.sin(phase);
  const envelope = smooth(0, .12, progress) * (1 - smooth(.85, 1, progress));
  let coverLeft = 0, coverRight = 0, discPixels = 0;
  for (const { x, y, out, skyMask, onDisc } of sky) {
    const sx = x - cloudX, sy = y - cloudY;
    if (onDisc) discPixels++;
    if (sx < 0 || sx >= cloudW - 1 || sy < 0 || sy >= cloudH - 1) continue;
    const i = 4 * (Math.floor(sy) * cloudW + Math.floor(sx)), fx = sx % 1, fy = sy % 1, down = i + cloudW * 4;
    const upper = stamp[i + 3] * (1 - fx) + stamp[i + 7] * fx;
    const lower = stamp[down + 3] * (1 - fx) + stamp[down + 7] * fx;
    const alpha = (upper * (1 - fy) + lower * fy) * skyMask * envelope;
    if (onDisc) {
      if (x < sunX) coverLeft += alpha;
      else coverRight += alpha;
    }
    if (alpha < .004) continue;
    for (let c = 0; c < 3; c++) rgba[out + c] = stamp[i + c];
    rgba[out + 3] = Math.round(alpha * 63) * 4;
  }
  return {
    shadow: Math.min(1, 1.8 * (coverLeft + coverRight) / discPixels),
    leftGap: 1 - Math.min(1, 3.6 * coverLeft / discPixels),
    rightGap: 1 - Math.min(1, 3.6 * coverRight / discPixels),
  };
}

// Composite the shafts behind the moving cloud. A partly covered disc lights
// the gaps on either side; both fade when the bank clears or eclipses the sun.
function paintRays(rays, light, rgba) {
  const color = [255, 207, 143];
  for (const {out, left, right} of rays) {
    const alpha = .52 * light.shadow * (left * light.leftGap + right * light.rightGap);
    if (alpha < .002) continue;
    const cloud = rgba[out + 3] / 255, behind = alpha * (1 - cloud);
    const total = cloud + behind;
    for (let c = 0; c < 3; c++) rgba[out + c] = (rgba[out + c] * cloud + color[c] * behind) / total;
    rgba[out + 3] = Math.round(total * 255);
  }
}

// Sample the actual water at slightly different coordinates along each wave.
// More cloud over the disc broadens the reflection and reduces its peak contrast.
function paintWater(water, sample, rgba, progress, shadow) {
  const phase = tau * progress;
  for (const { x, y, out, edge, depth, beam } of water) {
    const wave = Math.sin(y * .96 - phase * 13 + .8 * Math.sin(x * .06 + phase * 2));
    const swell = Math.sin(y * .43 + x * .035 - phase * 7);
    const displacement = (2.7 * wave + 1.65 * swell) * (.52 + .72 * depth);
    const dx = Math.min(edge * .48, Math.max(-edge * .48, displacement));
    const sy = y + Math.min(edge * .25, 1) * (.43 * wave + .38 * swell);
    const spread = Math.min(edge * .46, 5.5), softness = shadow * .76 * beam;
    // The quieter side channels carry sky reflections outside the direct sun path.
    const glint = (wave * .72 + swell * .28) * (.37 + .63 * beam) * (.47 + .53 * depth) * (1 - shadow * .83);
    for (let c = 0; c < 3; c++) {
      const center = sample(x + dx, sy, c);
      const soft = (sample(x - spread, sy - spread * .35, c) + sample(x + spread, sy + spread * .35, c)) / 2;
      const value = (center + (soft - center) * softness) * (1 - shadow * beam * shadeByChannel[c]) + glint * glintByChannel[c];
      rgba[out + c] = Math.min(255, Math.max(0, value));
    }
    rgba[out + 3] = Math.round(255 * smooth(0, 3, edge));
  }
}

function* frames(painting) {
  const { rgb, pixel, sample } = readPainting(painting);
  const cloud = makeCloud(painting, sample);
  const { sky, water, rays } = makeMasks(painting, rgb, pixel);
  const [, , width, height] = painting.crop;
  for (let frame = 0; frame < fps * seconds; frame++) {
    const progress = frame / (fps * seconds);
    const rgba = Buffer.alloc(width * height * 4);
    const light = paintCloud(painting, cloud, sky, rgba, progress);
    paintRays(rays, light, rgba);
    paintWater(water, sample, rgba, progress, light.shadow);
    yield rgba;
  }
}

async function bake(painting) {
  const [, , width, height] = painting.crop;
  const output = fileURLToPath(new URL(painting.file + '-sunset.webp', menu));
  const temporary = output + '.' + process.pid + '.webp';
  const encoder = spawn(ffmpeg, [
    '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba',
    '-video_size', width + 'x' + height, '-framerate', String(fps), '-i', 'pipe:0',
    '-vf', 'scale=iw*0.75:-2:flags=area', '-c:v', 'libwebp_anim', '-quality', '78',
    '-compression_level', '4', '-loop', '0', temporary,
  ], { stdio: ['pipe', 'ignore', 'inherit'] });
  try {
    const [[code]] = await Promise.all([once(encoder, 'close'), pipeline(frames(painting), encoder.stdin)]);
    if (code !== 0) throw Error('Failed to encode ' + painting.file);
    await rename(temporary, output);
  } finally {
    await rm(temporary, { force: true });
  }
}

for (const painting of paintings) await bake(painting);
