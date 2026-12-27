/**
 * Head-mounted vision devices: image-intensifier tubes (NVG) and thermal
 * cores, after the tiers of S.T.A.L.K.E.R.'s suit night vision. A low tier is
 * not a weaker filter but a worse instrument: a first-generation tube has less
 * gain, so the dark stays dark, and it is noisiest exactly when it works
 * hardest; its image circle is narrow and blurred at the rim, and a lamp blooms
 * into a halo that hides whatever stands under it. A third-generation
 * white-phosphor tube is wide, clean and quick to light.
 *
 * No tube is for daylight. Its brightness control cannot turn the gain down
 * far enough, so the picture blooms to white and its bright-source protection
 * switches it off after a couple of seconds; better tubes hold on a little
 * longer. Switched back on in daylight, it trips again.
 *
 * Thermal sees heat rather than light, so it works the same at noon and at
 * midnight and finds people in shadow, but it cannot read a sign, does not see
 * through glass, and a cheap core is coarse and freezes to recalibrate.
 *
 * IFF (identification friend or foe) goggles change no light at all: a clear
 * combiner over the eye, fed by a camera that reads uniforms and coded IR
 * patches, boxes whoever it can see: red for hostile, green for friendly,
 * white for neutral. It needs line of sight, so walls and smoke still hide
 * people. The top tube carries the same reader over its white phosphor.
 *
 * Everything here is data and bookkeeping; `fps-vision` draws it, and
 * `fps-iff` the boxes.
 */
export type VisionKind = 'nvg' | 'thermal' | 'iff';
export type ThermalPalette = 'white-hot' | 'black-hot' | 'ironbow';

export interface VisionSpec {
  kind: VisionKind;
  /** Generation as sold, shown on the HUD: tubes 1–3, thermal cores 1–2. */
  generation: number;
  /**
   * NVG only: what the tube multiplies the darkest shadows by, in full dark.
   * Its response is logarithmic, so brighter parts of the scene are lifted
   * less and a lamp stays paler than the street round it. Thermal is 1.
   */
  gain: number;
  /** Grain at full gain, 0–1. A tube grows noisier as its gain rises. */
  noise: number;
  /** Image diameter as a fraction of the shorter side for NVGs, longer side for thermal. */
  aperture: number;
  /** Image softness, 0 sharp to 1 smeared. */
  blur: number;
  /** Halo around bright points (NVG) or warm bodies (thermal), 0–1. */
  halo: number;
  /** Colour of a fully lit pixel: the tube's phosphor, or the display's tint. */
  phosphor: string;
  /** Barrel distortion towards the rim, 0–1. */
  distortion: number;
  /** Thermal only: sensor rows, so the picture is this many pixels tall. 0 is full resolution. */
  rows: number;
  /** Thermal only: edge enhancement, 0–1. */
  detail: number;
  /** Thermal only: the palettes the core offers, the first being the default. */
  palettes: readonly ThermalPalette[];
  /** Seconds from switching on to a full picture. */
  warmup: number;
  /** Seconds the picture takes to die once switched off: a phosphor's afterglow, a display folding away. */
  shutdown: number;
  /** Thermal only: a non-uniformity correction that freezes the picture every `every` seconds for `hold`. */
  calibration?: { every: number; hold: number };
  /** Boxes friend, foe and neutral within this many metres in line of sight. */
  iff?: { range: number };
  /** NVG only: seconds of full daylight before the bright-source protection switches the tube off. */
  cutoff?: number;
}

export const PALETTE_LABELS: Record<ThermalPalette, string> = { 'white-hot': 'WHT', 'black-hot': 'BLK', ironbow: 'IRON' };

/**
 * Keyed by catalog id. The catalog owns price, level and weight; this owns
 * what the device does to the picture.
 */
export const VISION_DEVICES: Readonly<Record<string, VisionSpec>> = {
  'nvg-gen1': { kind: 'nvg', generation: 1, gain: 11, cutoff: 1.6, noise: .42, aperture: .62, blur: .42, halo: .78, phosphor: '#7dff6e', distortion: .38, rows: 0, detail: 0, palettes: [], warmup: 1.4, shutdown: .9 },
  'nvg-gen2': { kind: 'nvg', generation: 2, gain: 17, cutoff: 2.1, noise: .32, aperture: .72, blur: .28, halo: .6, phosphor: '#8dff9a', distortion: .2, rows: 0, detail: 0, palettes: [], warmup: .8, shutdown: .6 },
  'nvg-gen3': { kind: 'nvg', generation: 3, gain: 30, cutoff: 2.6, noise: .13, aperture: .89, blur: .06, halo: .32, phosphor: '#e2f1ff', distortion: .05, rows: 0, detail: 0, palettes: [], warmup: .35, shutdown: .35 },
  'nvg-iff': { kind: 'nvg', generation: 3, gain: 30, cutoff: 2.6, noise: .13, aperture: .89, blur: .06, halo: .32, phosphor: '#e2f1ff', distortion: .05, rows: 0, detail: 0, palettes: [], warmup: .45, shutdown: .35, iff: { range: 120 } },
  'iff-1': { kind: 'iff', generation: 1, gain: 1, noise: 0, aperture: 9, blur: 0, halo: 0, phosphor: '#ffffff', distortion: 0, rows: 0, detail: 0, palettes: [], warmup: .5, shutdown: .2, iff: { range: 80 } },
  'thermal-t1': { kind: 'thermal', generation: 1, gain: 1, noise: .3, aperture: .76, blur: .3, halo: .55, phosphor: '#e3eadf', distortion: .12, rows: 160, detail: .25, palettes: ['white-hot'], warmup: 1.8, shutdown: .55, calibration: { every: 26, hold: .4 } },
  'thermal-t2': { kind: 'thermal', generation: 2, gain: 1, noise: .1, aperture: .98, blur: .08, halo: .3, phosphor: '#ffffff', distortion: 0, rows: 360, detail: .7, palettes: ['white-hot', 'black-hot', 'ironbow'], warmup: .9, shutdown: .45 },
};
export const visionSpec = (id: string | undefined): VisionSpec | undefined => id ? VISION_DEVICES[id] : undefined;
/** Which helmet hardware a device swings down: one model per distinct housing. */
export const visionModelKey = (spec: Pick<VisionSpec, 'kind' | 'generation' | 'iff'>) => `${spec.kind}-${spec.generation}${spec.iff && spec.kind !== 'iff' ? '-iff' : ''}`;
/** Whether the device draws a picture over the world (a tube or a core), rather than only an overlay. */
export const visionHasPicture = (spec: VisionSpec | undefined) => spec?.kind === 'nvg' || spec?.kind === 'thermal';
/** Friend-or-foe boxes are up: the reader is over the eyes, switched on and through its start. */
export const iffActive = (spec: VisionSpec | undefined, state: VisionState) =>
  !!spec?.iff && state.on && state.mount >= 1 && state.warm >= 1;

/**
 * Heat a tagged object adds over the ground it stands on, in the thermal
 * shader's temperature units (the world sits around .3). `object.userData.heat`
 * names one of these; a character rig's flesh counts as `body`.
 */
export const HEAT_SOURCES = { body: .55, engine: .3, target: .36 } as const;
export type HeatSource = keyof typeof HEAT_SOURCES;
export const isHeatSource = (value: unknown): value is HeatSource => typeof value === 'string' && value in HEAT_SOURCES;

/** Seconds to swing a device down over the eyes, or back up onto the helmet. */
export const VISION_MOUNT_SECONDS = .86;

export interface VisionState {
  on: boolean;
  /** Which view J has selected: a thermal core's palette, or on a tube with a reader, 0 tube + IFF and 1 IFF only. */
  palette: number;
  /** How much of a tube's picture is up, 0–1: a tube with a reader crossfades to the naked eye for IFF only. */
  tube: number;
  /** 0 just switched on, 1 a full picture. Kept after switching off, for the picture that is dying. */
  warm: number;
  /** How far the device is lowered: 0 up on the helmet, 1 in front of the eyes. */
  mount: number;
  /** After switching off, what is left of the picture: 1 the moment the power goes, 0 gone. */
  fading: number;
  /** Seconds until the next calibration freeze, and what is left of the current one. */
  untilCalibration: number; calibrating: number;
  /** How close a tube's bright-source protection is to switching it off, 0–1. Drains while it is dark or off. */
  glare: number;
  /** The tube switched itself off in too much light, and has not been switched on since. */
  tripped: boolean;
}
export const createVisionState = (on = false): VisionState => ({ on, palette: 0, tube: 1, warm: on ? 1 : 0, mount: on ? 1 : 0, fading: 0, untilCalibration: 0, calibrating: 0, glare: 0, tripped: false });

/** How many views J steps through: a core's palettes, a tube with a reader's two modes, otherwise one. */
export const visionViews = (spec: VisionSpec | undefined) =>
  !spec ? 0 : spec.kind === 'thermal' ? spec.palettes.length : spec.kind === 'nvg' && spec.iff ? 2 : 1;
/** A tube with a reader set to IFF only: the tube is off and the view is the naked eye with boxes. */
export const iffOnly = (spec: VisionSpec | undefined, state: Pick<VisionState, 'palette'>) => spec?.kind === 'nvg' && !!spec.iff && state.palette % 2 === 1;
/** Whether the selected view wants a tube picture up. */
const tubeWanted = (spec: VisionSpec | undefined, state: VisionState) => spec?.kind === 'nvg' && !iffOnly(spec, state) ? 1 : 0;
/**
 * Switches the device; returns whether it is now on. A device always comes up
 * from cold, and a picture that was up dies away before the device swings off
 * the eyes (`advanceVision`).
 */
export function toggleVision(state: VisionState, spec: VisionSpec | undefined) {
  const was = state.on;
  state.on = !!spec && !state.on;
  state.fading = was && !state.on && state.mount >= 1 && state.warm > 0 && (spec?.kind !== 'nvg' || state.tube > 0) ? 1 : 0;
  if (state.on) { state.warm = 0; state.tube = tubeWanted(spec, state); }
  state.tripped = false;
  state.calibrating = 0;
  state.untilCalibration = spec?.calibration?.every ?? 0;
  return state.on;
}
/** Next view (J): a core's next palette, or a tube with a reader between tube + IFF and IFF only. Returns whether it changed. */
export function cycleVisionPalette(state: VisionState, spec: VisionSpec | undefined) {
  const views = visionViews(spec);
  if (!spec || !state.on || views < 2) return false;
  state.palette = (state.palette + 1) % views;
  return true;
}
/**
 * One button for a touchscreen: off, on, then each further palette, then off.
 * On a device with one picture it is a plain toggle.
 */
export function stepVisionButton(state: VisionState, spec: VisionSpec | undefined) {
  if (!spec) return false;
  if (!state.on) { state.palette = 0; return toggleVision(state, spec); }
  if (state.palette + 1 < visionViews(spec)) return cycleVisionPalette(state, spec);
  state.palette = 0; return toggleVision(state, spec);
}
/**
 * Fills or drains the bright-source protection by `dt` under `exposure` (0–1);
 * returns whether it has tripped. It drains half as fast as it fills.
 */
function settleGlare(state: VisionState, spec: VisionSpec, dt: number, exposure: number) {
  const cutoff = spec.cutoff ?? 0;
  if (!cutoff) { state.glare = 0; return false; }
  state.glare = exposure > 0 ? Math.min(1, state.glare + dt * exposure / cutoff) : Math.max(0, state.glare - dt / (cutoff * 2));
  return state.glare >= 1;
}
/**
 * Moves the device on by `dt` seconds. Switched on, it swings down and powers
 * once it is in front of the eyes; switched off, its picture dies and then it
 * swings back up. `instant` (reduced motion) skips the swing and the dying.
 * `overload` is `visionOverload` for the hour: a lit tube in too much light
 * switches itself off (`tripped`) once its protection fills.
 */
export function advanceVision(state: VisionState, spec: VisionSpec | undefined, dt: number, instant = false, overload = 0) {
  if (!spec) { state.mount = 0; state.fading = 0; state.glare = 0; return; }
  if (!state.on) {
    settleGlare(state, spec, dt, 0);
    if (instant) { state.fading = 0; state.mount = 0; return; }
    if (state.fading > 0) { state.fading = Math.max(0, state.fading - dt / Math.max(.05, spec.shutdown)); return; }
    state.mount = Math.max(0, state.mount - dt / VISION_MOUNT_SECONDS);
    return;
  }
  state.fading = 0;
  // A tube with a reader crossfades between its picture and the naked eye: up over its warm-up, down over its shutdown.
  const tube = tubeWanted(spec, state);
  if (spec.kind !== 'nvg' || instant) state.tube = tube;
  else if (state.tube < tube) state.tube = Math.min(tube, state.tube + dt / Math.max(.05, spec.warmup));
  else if (state.tube > tube) state.tube = Math.max(tube, state.tube - dt / Math.max(.05, spec.shutdown));
  if (state.mount < 1) {
    // The rest of the frame after the device arrives goes to the tube.
    const needed = instant ? 0 : (1 - state.mount) * VISION_MOUNT_SECONDS;
    state.mount = dt >= needed ? 1 : state.mount + dt / VISION_MOUNT_SECONDS;
    dt -= needed;
    if (dt <= 0) return;
  }
  // The calibration clock starts once the core is up, not partway through the frame that brings it up.
  const warming = state.warm < 1;
  state.warm = Math.min(1, state.warm + dt / Math.max(.05, spec.warmup));
  // A tube still lighting up is not yet taking the full glare.
  if (settleGlare(state, spec, dt, overload * state.tube * state.warm)) { toggleVision(state, spec); state.tripped = true; return; }
  state.calibrating = Math.max(0, state.calibrating - dt);
  if (!spec.calibration || warming) return;
  state.untilCalibration -= dt;
  if (state.untilCalibration <= 0) { state.calibrating = spec.calibration.hold; state.untilCalibration += spec.calibration.every; }
}
export const activePalette = (state: VisionState, spec: VisionSpec | undefined): ThermalPalette | '' =>
  spec?.kind === 'thermal' ? spec.palettes[state.palette % spec.palettes.length] ?? 'white-hot' : '';

const darknessOf = (darkness: number, blackout: number) => Math.max(0, Math.min(1, darkness + blackout * .5));
/** How far the brightness control has the tube open, 0–1: it reins the tube in through twilight and opens fully only once night has fallen. */
const opening = (darkness: number, blackout: number) => darknessOf(darkness, blackout) ** 6;
/**
 * How far the light is beyond what a tube can take, 0–1: none through dawn,
 * dusk and night, all of it from mid-morning to mid-afternoon. Thermal and IFF
 * do not mind daylight.
 */
export function visionOverload(spec: VisionSpec | undefined, darkness: number, blackout = 0) {
  if (spec?.kind !== 'nvg') return 0;
  const t = Math.max(0, Math.min(1, (1 - darknessOf(darkness, blackout) - .25) / .4));
  return t * t * (3 - 2 * t);
}
/**
 * How much the tube amplifies the darkest shadows right now. Its automatic
 * brightness control holds it back through twilight, so the picture stays
 * usable at dawn and dusk, and opens it fully once night has fallen. Daylight
 * is past the end of its range: the gain cannot close below about half its
 * rating there, which is why daylight swamps the tube.
 */
export function visionGain(spec: VisionSpec | undefined, darkness: number, blackout = 0) {
  if (spec?.kind !== 'nvg') return 1;
  return 1 + (spec.gain - 1) * Math.max(opening(darkness, blackout), .45 * visionOverload(spec, darkness, blackout));
}
/** The share of a tube's gain (as a power) that is drawn as real light. */
const LIGHT_SHARE = .7;
/**
 * How the tube's gain is made. Part is real light: the world is drawn brighter
 * by `exposure` before the screen's dark end crushes it, which brings up
 * shadows no curve over the finished picture could recover. The tube's
 * response curve adds `curve` on top. By day there is no light to add, so the
 * gain the brightness control cannot shed is all curve.
 */
export function tubeGain(spec: VisionSpec | undefined, darkness: number, blackout = 0) {
  if (spec?.kind !== 'nvg') return { exposure: 1, curve: 1 };
  const exposure = 1 + (spec.gain ** LIGHT_SHARE - 1) * opening(darkness, blackout);
  return { exposure, curve: Math.max(1, visionGain(spec, darkness, blackout) / exposure) };
}
/** How hard the tube is working, 0–1, which is how noisy its picture is. */
export const visionStrain = (spec: VisionSpec | undefined, gain: number) =>
  spec?.kind === 'nvg' && spec.gain > 1 ? Math.max(0, Math.min(1, (gain - 1) / (spec.gain - 1))) : spec?.kind === 'thermal' ? .5 : 0;
/** NV-compatible aiming response starts only once an intensifier is over the eyes. */
export const nvgAimingActive = (spec: VisionSpec | undefined, state: VisionState) =>
  spec?.kind === 'nvg' && state.on && state.mount >= 1 && state.tube >= .5;
/** How much of a smoke or gas cloud the view shows, 0–.9: a thermal core sees through most of it. Where the cloud is `drawn` as a volume the world is hidden already, and only a little is laid over the gun. */
export const cloudOpacity = (amount: number, thermal: boolean, drawn = false) => Math.min(.9, .25 + amount * .7) * (thermal ? .3 : drawn ? .22 : 1);
/** The control-guide name for a worn device's key. */
export const visionKeyLabel = (spec: VisionSpec) => spec.kind === 'iff' ? 'IFF goggles' : spec.kind === 'nvg' ? spec.iff ? 'Night vision + IFF · J IFF only' : 'Night vision' : spec.palettes.length > 1 ? 'Thermal · J palette' : 'Thermal';
/** A dual housing presents one fused image through two closely aligned eyepieces. */
export const binocularVision = (spec: Pick<VisionSpec, 'kind' | 'generation'>) =>
  spec.kind === 'nvg' && spec.generation === 3;

/** Eyepiece geometry in framebuffer pixels, shared by the phosphor and IFF masks. */
export function visionFootprint(spec: VisionSpec, width: number, height: number) {
  const binocular = binocularVision(spec);
  const radius = spec.aperture * .5 * (spec.kind === 'nvg' ? Math.min(width, height) : Math.max(width, height));
  return { radius, offset: spec.kind === 'nvg' && !binocular ? radius * .23 : 0, separation: binocular ? radius * .12 : 0 };
}

/** Fraction of a display covered by the intensified image, including the overlap only once. */
export function visibleShare(spec: VisionSpec, aspect = 16 / 9) {
  const { radius, offset, separation } = visionFootprint(spec, aspect, 1);
  let inside = 0; const n = 96;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = ((i + .5) / n - .5) * aspect - offset, y = (j + .5) / n - .5;
    if (Math.hypot(Math.abs(x) - separation, y) <= radius) inside++;
  }
  return inside / (n * n);
}
/**
 * The dossier's figures for a device, or for the naked eye (`undefined`), so a
 * tube is compared with what it costs you as well as what it gives.
 */
export function visionFigures(spec: VisionSpec | undefined) {
  return { gain: spec?.kind === 'nvg' ? spec.gain : 1, view: spec ? Math.round(visibleShare(spec) * 100) : 100, grain: Math.round((spec?.noise ?? 0) * 100),
    sharpness: Math.round((1 - (spec?.blur ?? 0)) * 100), halo: Math.round((spec?.kind === 'nvg' ? spec.halo : 0) * 100),
    lines: spec?.kind === 'thermal' ? spec.rows : 0, palettes: spec?.palettes.length ?? 0, warmup: spec?.warmup ?? 0, iffRange: spec?.iff?.range ?? 0 };
}
