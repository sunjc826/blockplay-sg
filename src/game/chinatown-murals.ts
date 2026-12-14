/** Wall paintings for Chinatown's blank row ends: original scenes on themes the real district paints on its walls
 * (an opera stage, a letter writer, Samsui women, a coffee shop). None copies an existing mural. Each painter fills
 * a canvas `w` by `h` pixels; a headless copy of the district shows the flat ground colour instead. */
type Ctx = CanvasRenderingContext2D;
export interface MuralPainter { id: string; name: string; ground: string; draw(ctx: Ctx, w: number, h: number): void }

const rect = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
const disc = (c: Ctx, color: string, x: number, y: number, r: number) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
/** A standing figure, feet at `y`, `s` pixels tall. */
function figure(c: Ctx, x: number, y: number, s: number, tunic: string, legs: string, hat?: (c: Ctx, hx: number, hy: number, r: number) => void) {
  const r = s * .09;
  rect(c, legs, x - s * .09, y - s * .42, s * .07, s * .42); rect(c, legs, x + s * .02, y - s * .42, s * .07, s * .42);
  rect(c, tunic, x - s * .13, y - s * .8, s * .26, s * .42);
  disc(c, '#d9a57e', x, y - s * .88, r);
  hat?.(c, x, y - s * .88, r);
}
const lantern = (c: Ctx, x: number, y: number, r: number) => { rect(c, '#3a2a22', x - 1, y - r * 1.8, 2, r); disc(c, '#c8342c', x, y, r); rect(c, '#e0b040', x - r * .5, y - r * 1.05, r, r * .22); rect(c, '#e0b040', x - r * .5, y + r * .85, r, r * .22); };

export const CHINATOWN_MURALS: readonly MuralPainter[] = [
  { id: 'opera', name: 'Opera night', ground: '#27304a', draw(c, w, h) {
    rect(c, '#6b4a2e', 0, h * .78, w, h * .22); rect(c, '#8a623c', 0, h * .78, w, h * .04);
    // Curtains drawn back to each side, and a valance of gold scallops.
    for (const side of [0, 1]) { c.fillStyle = '#a5281f'; c.beginPath(); const x = side ? w : 0, d = side ? -1 : 1; c.moveTo(x, 0); c.lineTo(x + d * w * .24, 0); c.quadraticCurveTo(x + d * w * .2, h * .4, x + d * w * .07, h * .78); c.lineTo(x, h * .78); c.fill(); }
    rect(c, '#a5281f', 0, 0, w, h * .1); for (let x = w * .04; x < w; x += w * .08) disc(c, '#e0b040', x, h * .1, w * .03);
    disc(c, '#f3e6b0', w * .5, h * .3, h * .13);
    const crown = (color: string) => (k: Ctx, x: number, y: number, r: number) => { rect(k, color, x - r * 1.2, y - r * 1.9, r * 2.4, r); for (const dx of [-1, 0, 1]) disc(k, '#e0b040', x + dx * r * .9, y - r * 2.1, r * .35); rect(k, '#f4efe6', x - r * .7, y - r * .5, r * 1.4, r * 1.1); disc(k, '#d4556a', x - r * .45, y + r * .1, r * .28); disc(k, '#d4556a', x + r * .45, y + r * .1, r * .28); };
    figure(c, w * .38, h * .82, h * .5, '#d9a531', '#7c2a52', crown('#2f6b52')); figure(c, w * .62, h * .82, h * .5, '#3f8a8c', '#a5281f', crown('#7c2a52'));
    // Long water sleeves and a row of heads watching from below.
    c.strokeStyle = '#f4efe6'; c.lineWidth = h * .035; c.beginPath(); c.moveTo(w * .41, h * .5); c.quadraticCurveTo(w * .5, h * .42, w * .59, h * .5); c.stroke();
    for (let x = w * .08; x < w; x += w * .12) disc(c, '#1b1f2e', x, h * .98, h * .07);
  } },
  { id: 'letters', name: 'The letter writer', ground: '#d8c8a2', draw(c, w, h) {
    rect(c, '#b7a67e', 0, h * .8, w, h * .2);
    // A shuttered window, a desk under an oil lamp, and a customer on a stool.
    rect(c, '#2f6b52', w * .08, h * .1, w * .2, h * .36); for (let y = h * .13; y < h * .45; y += h * .05) rect(c, '#24523f', w * .09, y, w * .18, h * .015);
    rect(c, '#3a2a22', w * .62, 0, 3, h * .2); disc(c, '#f1d36b', w * .62, h * .24, h * .06); c.globalAlpha = .25; disc(c, '#f1d36b', w * .62, h * .24, h * .2); c.globalAlpha = 1;
    rect(c, '#6b4a2e', w * .42, h * .56, w * .36, h * .05); rect(c, '#553a24', w * .45, h * .61, w * .03, h * .22); rect(c, '#553a24', w * .72, h * .61, w * .03, h * .22);
    rect(c, '#f4efe6', w * .5, h * .53, w * .12, h * .03); rect(c, '#1d1d1d', w * .64, h * .5, w * .03, h * .06); rect(c, '#a5281f', w * .7, h * .49, w * .05, h * .07);
    figure(c, w * .84, h * .84, h * .56, '#f4efe6', '#3d4654', (k, x, y, r) => { rect(k, '#1d1d1d', x - r * 1.1, y - r * .3, r * .9, r * .5); rect(k, '#1d1d1d', x + r * .2, y - r * .3, r * .9, r * .5); });
    rect(c, '#553a24', w * .28, h * .7, w * .1, h * .03); rect(c, '#553a24', w * .3, h * .73, w * .02, h * .1); rect(c, '#553a24', w * .35, h * .73, w * .02, h * .1);
    figure(c, w * .33, h * .72, h * .44, '#7d8fa3', '#3d4654', (k, x, y, r) => rect(k, '#4a4a4a', x - r, y - r * 1.2, r * 2, r * .7));
    // Red couplets pasted beside the desk.
    for (const x of [.44, .93]) { rect(c, '#b8342c', w * x, h * .12, w * .045, h * .34); for (let y = h * .16; y < h * .44; y += h * .07) rect(c, '#1d1d1d', w * x + w * .012, y, w * .02, h * .035); }
  } },
  { id: 'samsui', name: 'Samsui women', ground: '#e7d9b8', draw(c, w, h) {
    rect(c, '#c9b48a', 0, h * .82, w, h * .18);
    // Bamboo scaffolding behind, three women carrying loads on shoulder poles.
    c.strokeStyle = '#a98f4e'; c.lineWidth = h * .02; for (let x = w * .06; x < w; x += w * .16) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h * .82); c.stroke(); } for (const y of [.18, .42, .64]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); }
    const headdress = (k: Ctx, x: number, y: number, r: number) => { rect(k, '#c8342c', x - r * 1.7, y - r * 1.6, r * 3.4, r * .9); rect(k, '#c8342c', x - r * 1.1, y - r * 1, r * 2.2, r * .5); };
    [.24, .5, .76].forEach((at, i) => {
      const x = w * at, s = h * (.56 + (i % 2) * .04);
      figure(c, x, h * .86, s, '#2e4a6b', '#1f2f45', headdress);
      rect(c, '#6b4a2e', x - s * .34, h * .86 - s * .76, s * .68, s * .03);
      for (const d of [-1, 1]) { rect(c, '#3a2a22', x + d * s * .32 - 1, h * .86 - s * .74, 2, s * .3); rect(c, '#8d8d86', x + d * s * .32 - s * .08, h * .86 - s * .44, s * .16, s * .14); }
    });
  } },
  { id: 'kopitiam', name: 'Morning coffee', ground: '#cfe0d6', draw(c, w, h) {
    // A chequered floor, a round marble table, two drinkers, a kettle on the stove and a songbird overhead.
    for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) rect(c, (i + j) % 2 ? '#3f6f5c' : '#f4efe6', i * w / 12, h * (.8 + j * .1), w / 12, h * .1);
    rect(c, '#8a623c', 0, h * .46, w, h * .04); for (let x = w * .05; x < w * .5; x += w * .09) rect(c, ['#a5281f', '#e0b040', '#2f6b52'][Math.round(x) % 3], x, h * .3, w * .05, h * .16);
    c.fillStyle = '#f4efe6'; c.beginPath(); c.ellipse(w * .5, h * .66, w * .15, h * .045, 0, 0, Math.PI * 2); c.fill(); rect(c, '#553a24', w * .49, h * .68, w * .02, h * .16);
    for (const x of [.44, .55]) { rect(c, '#f4efe6', w * x, h * .6, w * .035, h * .05); rect(c, '#5b3a22', w * x + 2, h * .605, w * .035 - 4, h * .012); }
    figure(c, w * .3, h * .86, h * .5, '#f4efe6', '#6b7a8c', (k, x, y, r) => rect(k, '#d8d8d8', x - r, y - r * 1.15, r * 2, r * .55));
    figure(c, w * .7, h * .86, h * .5, '#b8342c', '#2b2b2b', (k, x, y, r) => disc(k, '#1d1d1d', x, y - r * .9, r * .75));
    rect(c, '#4a4a4a', w * .84, h * .56, w * .12, h * .26); disc(c, '#b07a3c', w * .9, h * .5, h * .06); rect(c, '#b07a3c', w * .93, h * .47, w * .04, h * .015);
    rect(c, '#3a2a22', w * .16 - 1, 0, 2, h * .08); c.strokeStyle = '#6b4a2e'; c.lineWidth = 2; c.strokeRect(w * .12, h * .08, w * .08, h * .16); for (let x = w * .135; x < w * .2; x += w * .015) { c.beginPath(); c.moveTo(x, h * .08); c.lineTo(x, h * .24); c.stroke(); } disc(c, '#e0b040', w * .16, h * .18, h * .025);
    lantern(c, w * .62, h * .16, h * .06); lantern(c, w * .76, h * .14, h * .05);
  } },
];
