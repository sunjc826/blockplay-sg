import { FPS_WEAPONS } from './fps-rules';
import { muzzleSignature } from './weapon-accessories';
import { caseSize, SERVICE_CASE, type CaseSize } from './fps-casings';
import { impactProfile, sanitizeImpactProfile, DEFAULT_IMPACT_PROFILE, type ImpactProfile } from './fps-impact-profile';
import { itemById } from './armory-catalog';
import type { EquippedWeapon } from './armory-state';

/**
 * What a shot looks like, as data. `fps-effects` draws whatever it is handed,
 * so changing how a weapon fires is a matter of declaring a style rather than
 * editing the renderer: a premium rifle flares in its own colour, throws its
 * own brass and draws its own tracer, and nothing in the engine knows why.
 *
 * Resolution runs base -> accent -> registered patch, so the three ways to
 * extend this get weaker as they get more specific and none of them need the
 * others:
 *
 *  1. A weapon's catalog tier picks the base style, so a new Elite variant is
 *     premium-looking the day it is added, with no code at all.
 *  2. Its `accent` — the same colour the armoury already paints its receiver —
 *     is mixed through the flare, the tracer and the sparks, so the shot
 *     matches the weapon in your hands.
 *  3. `registerEffectStyle` patches any part of it by catalog id, for a weapon
 *     or a skin that wants something the first two cannot express.
 *
 * Nothing here imports three.js: colours are strings and the numbers are plain
 * multipliers, so the whole resolution is testable without a renderer.
 */
/** Small shapes the flash throws out with its fire (festive-flash.ts, muzzle-particles.ts). */
export type FlareShape = 'snowflake' | 'peppermint' | 'bow' | 'star' | 'coin' | 'orange' | 'tart' | 'paper' | 'ketupat' | 'lapis' | 'songket' | 'flame' | 'shell' | 'mosaic' | 'vanda' | 'washing' | 'coil' | 'marigold' | 'paisley' | 'feather' | 'grin' | 'skull' | 'bat' | 'petal';
export interface FlareStyle {
  /** The near-white heart of the flash, the petals around it and the cone down the bore. */
  core: string; star: string; cone: string;
  /** Colour of the point lights the flash throws into the viewmodel and the map. */
  light: string;
  /** Multipliers on the flare's size and on how far its light reaches. */
  size: number; reach: number;
  shape?: FlareShape;
}
export interface SparkStyle { hot: string; cold: string; streak: number }
export interface RingStyle { surface: string; target: string }
/** What leaves the port in place of a brass case (festive-casings.ts). */
export type CaseShape = 'candy' | 'gift' | 'bulb' | 'ingot' | 'mandarin' | 'cracker' | 'ketupat' | 'lapis' | 'spool' | 'lamp' | 'rocket' | 'tile' | 'bud' | 'peg' | 'crumb' | 'marigold' | 'bangle' | 'diya' | 'sweet' | 'knuckle' | 'spider' | 'frangipani';
export interface BrassStyle { colour: string; metalness: number; roughness: number; shape?: CaseShape }
/** `stripe` is a second colour the streak is banded with. */
export interface TracerStyle { colour: string; opacity: number; stripe?: string }
/** The rounds seen in a clear magazine: colours of the cases and the tips, taken in turn from the bottom of the stack. */
export interface RoundsStyle { cases: readonly string[]; tips: readonly string[] }

export interface EffectStyle {
  /** Stable, derived from the loadout that resolved it; effects tag spawns with it. */
  id: string;
  name: string;
  flare: FlareStyle;
  tracer: TracerStyle;
  spark: SparkStyle;
  ring: RingStyle;
  dust: string; dustScale: number;
  smoke: string;
  brass: BrassStyle;
  /** Darkness of the crater material; .7 is the neutral authored texture. */
  scorch: number;
  impact: ImpactProfile;
  rounds?: RoundsStyle;
  /** The spent case this weapon throws, sized by its cartridge. */
  casing: CaseSize;
}
/** Every field optional and one level deep, which is as deep as a style goes. */
export type EffectStylePatch = {
  name?: string;
  impact?: Partial<ImpactProfile>;
  flare?: Partial<FlareStyle>; tracer?: Partial<TracerStyle>; spark?: Partial<SparkStyle>;
  ring?: Partial<RingStyle>; brass?: Partial<BrassStyle>;
  dust?: string; dustScale?: number; smoke?: string; scorch?: number; rounds?: RoundsStyle;
};

/** Issued kit: the look every weapon had before styles existed. */
export const ISSUED_STYLE: EffectStyle = Object.freeze({
  id: 'issued', name: 'Issued',
  flare: { core: '#ffe6b4', star: '#ffd489', cone: '#ffbf6a', light: '#ffca7a', size: 1, reach: 1 },
  tracer: { colour: '#ffe8b0', opacity: .7 },
  spark: { hot: '#fff4d2', cold: '#ff5714', streak: 1 },
  ring: { surface: '#ffd7a0', target: '#fff4e2' },
  dust: '#bfb49c', dustScale: 1,
  smoke: '#8d949b',
  brass: { colour: '#c9a656', metalness: .85, roughness: .34 },
  scorch: .7, impact: DEFAULT_IMPACT_PROFILE, casing: SERVICE_CASE,
}) as EffectStyle;

/** Field kit: cleaner powder, so a tighter and slightly whiter flash. */
const FIELD_STYLE: EffectStyle = {
  ...ISSUED_STYLE, id: 'field', name: 'Field',
  flare: { core: '#fff0cf', star: '#ffdc9c', cone: '#ffc978', light: '#ffd493', size: .94, reach: 1.05 },
  tracer: { colour: '#ffeec6', opacity: .74 },
  spark: { hot: '#fff8e2', cold: '#ff6a1e', streak: 1.05 },
  brass: { colour: '#cfae5f', metalness: .88, roughness: .3 },
};
/** Elite kit: a hotter, shorter, brighter flash that carries its accent. */
const ELITE_STYLE: EffectStyle = {
  ...ISSUED_STYLE, id: 'elite', name: 'Elite',
  flare: { core: '#fff6e4', star: '#ffe0a4', cone: '#ffcb72', light: '#ffdca2', size: 1.12, reach: 1.3 },
  tracer: { colour: '#fff1cd', opacity: .82 },
  spark: { hot: '#ffffff', cold: '#ff7a22', streak: 1.2 },
  ring: { surface: '#ffe3ba', target: '#fffaf0' },
  brass: { colour: '#d9bc74', metalness: .92, roughness: .26 },
  scorch: .74,
};
/** Ultra kit: a cold, clean burn, white-blue tracer and nickel brass. */
const ULTRA_STYLE: EffectStyle = {
  ...ELITE_STYLE, id: 'ultra', name: 'Ultra',
  flare: { core: '#f4f8ff', star: '#d8e8ff', cone: '#b9d6ff', light: '#d6e6ff', size: 1.1, reach: 1.3 },
  tracer: { colour: '#d8ecff', opacity: .86 },
  spark: { hot: '#ffffff', cold: '#5aa8ff', streak: 1.25 },
  brass: { colour: '#c9ccd0', metalness: .95, roughness: .2 },
};
/** Legendary kit: a violet edge to the flash and the tracer, darkened brass. */
const LEGENDARY_STYLE: EffectStyle = {
  ...ELITE_STYLE, id: 'legendary', name: 'Legendary',
  flare: { core: '#fbf2ff', star: '#e6c8ff', cone: '#c79bff', light: '#dcc2ff', size: 1.14, reach: 1.35 },
  tracer: { colour: '#e2c4ff', opacity: .9 },
  spark: { hot: '#ffffff', cold: '#a65cff', streak: 1.3 },
  ring: { surface: '#e8d2ff', target: '#fbf5ff' },
  brass: { colour: '#8a7a98', metalness: .9, roughness: .24 },
};
/** Mythic kit: a red-gold flash, a crimson tracer you can follow all the way, polished gold brass. */
const MYTHIC_STYLE: EffectStyle = {
  ...ELITE_STYLE, id: 'mythic', name: 'Mythic',
  flare: { core: '#fff3e6', star: '#ffc0a0', cone: '#ff7a5a', light: '#ffb08a', size: 1.18, reach: 1.45 },
  tracer: { colour: '#ff8a70', opacity: .95 },
  spark: { hot: '#fff2d0', cold: '#ff2a3a', streak: 1.4 },
  ring: { surface: '#ffc8a8', target: '#fff0e0' },
  brass: { colour: '#f0c24a', metalness: .98, roughness: .14 },
  scorch: .78,
};
const TIERS: Record<string, EffectStyle> = { Issued: ISSUED_STYLE, Field: FIELD_STYLE, Elite: ELITE_STYLE, Ultra: ULTRA_STYLE, Legendary: LEGENDARY_STYLE, Ultimate: { ...MYTHIC_STYLE, id: 'ultimate', name: 'Ultimate' }, Mythic: MYTHIC_STYLE };
/** How far each part of the shot is pulled towards the weapon's accent colour. */
const ACCENT_MIX: Record<string, number> = { star: .34, cone: .42, light: .3, core: .1, tracer: .3, sparkCold: .26 };

const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const parseHex = (hex: string): [number, number, number] | null => {
  const body = hex.trim().replace(/^#/, '');
  const full = body.length === 3 ? body.replace(/./g, c => c + c) : body;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const value = parseInt(full, 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};
/**
 * Blends two colours in sRGB, which is not physically right but is what makes
 * a gold accent read as gold rather than washing out through a linear midpoint.
 * An unparseable colour returns `a`, so a bad catalog entry cannot blank a flare.
 */
export function mixHex(a: string, b: string, t: number): string {
  const from = parseHex(a), to = parseHex(b);
  if (!from || !to) return a;
  const amount = Math.max(0, Math.min(1, t));
  return '#' + from.map((channel, i) => byte(channel + (to[i] - channel) * amount).toString(16).padStart(2, '0')).join('');
}

/** Mixes a weapon's accent through the parts of a style that should carry it. */
export function tintStyle(style: EffectStyle, accent: string): EffectStyle {
  if (!parseHex(accent)) return style;
  return {
    ...style,
    flare: {
      ...style.flare,
      // The core stays near-white whatever the accent: a flash that is entirely
      // its accent colour stops reading as ignition and starts reading as a bulb.
      core: mixHex(style.flare.core, accent, ACCENT_MIX.core),
      star: mixHex(style.flare.star, accent, ACCENT_MIX.star),
      cone: mixHex(style.flare.cone, accent, ACCENT_MIX.cone),
      light: mixHex(style.flare.light, accent, ACCENT_MIX.light),
    },
    tracer: { ...style.tracer, colour: mixHex(style.tracer.colour, accent, ACCENT_MIX.tracer) },
    spark: { ...style.spark, cold: mixHex(style.spark.cold, accent, ACCENT_MIX.sparkCold) },
  };
}

/** Lays a patch over a style, one level deep; anything the patch omits is kept. */
export function patchStyle(style: EffectStyle, patch?: EffectStylePatch): EffectStyle {
  if (!patch) return style;
  return {
    ...style, impact: sanitizeImpactProfile({ ...style.impact, ...patch.impact }), ...(patch.name ? { name: patch.name } : {}),
    flare: { ...style.flare, ...patch.flare },
    tracer: { ...style.tracer, ...patch.tracer },
    spark: { ...style.spark, ...patch.spark },
    ring: { ...style.ring, ...patch.ring },
    brass: { ...style.brass, ...patch.brass },
    dust: patch.dust ?? style.dust, dustScale: patch.dustScale ?? style.dustScale,
    smoke: patch.smoke ?? style.smoke, scorch: patch.scorch ?? style.scorch, ...(patch.rounds ?? style.rounds ? { rounds: patch.rounds ?? style.rounds } : {}),
  };
}

/**
 * What the Christmas skins change about a shot. A skin says only what it wants its own way, and the rest stays the weapon's:
 * the jumper keeps its brass, the gift wrap its tracer. Looks only: no flash is larger, no tracer more solid, no case falls differently.
 */
export const FESTIVE_SHOTS: Record<string, EffectStylePatch> = {
  'skin-jumper': { flare: { shape: 'snowflake', core: '#f4fbff', star: '#a9dcff', cone: '#8fd0ff', light: '#cfeaff' }, tracer: { colour: '#a9dcff' } },
  'skin-candy': { flare: { shape: 'peppermint', core: '#fff2f0', star: '#ff9a94', cone: '#ff6a68', light: '#ffc2b8' }, tracer: { colour: '#ff3a44', stripe: '#fff4ec' }, brass: { shape: 'candy' }, rounds: { cases: ['#c8202e', '#f8f1e6'], tips: ['#f8f1e6', '#c8202e'] } },
  'skin-giftwrap': { flare: { shape: 'bow', core: '#fff3d2', star: '#ffcf70', cone: '#ffb63e', light: '#ffd08a' }, brass: { shape: 'gift' } },
  'skin-lightup': { flare: { shape: 'star', core: '#fff8e6', star: '#ffd070', cone: '#ffb84a', light: '#ffd48c' }, tracer: { colour: '#ffc85a', stripe: '#5a3a10' }, brass: { shape: 'bulb' }, rounds: { cases: ['#24305c'], tips: ['#ffd36e'] } },
  // Lunar New Year's. The tart keeps its brass, which is much the colour of pastry already.
  'skin-redpacket': { flare: { shape: 'coin', core: '#fff3d2', star: '#ffc75a', cone: '#ff9a3c', light: '#ffcf86' }, tracer: { colour: '#ffcf5e' }, brass: { shape: 'ingot' } },
  'skin-mandarin': { flare: { shape: 'orange', core: '#fff2d8', star: '#ffb04a', cone: '#ff8a24', light: '#ffc07a' }, tracer: { colour: '#ff9a2e' }, brass: { shape: 'mandarin' }, rounds: { cases: ['#f08a1c'], tips: ['#3f9a3c'] } },
  'skin-tart': { flare: { shape: 'tart', core: '#fff4da', star: '#ffd27a', cone: '#ffb64e', light: '#ffd79a' } },
  'skin-firecracker': { flare: { shape: 'paper', core: '#fff6e0', star: '#ff8a5a', cone: '#ff4a34', light: '#ffb092' }, tracer: { colour: '#ff4436', stripe: '#ffd36e' }, brass: { shape: 'cracker' }, rounds: { cases: ['#c8161e'], tips: ['#f0bd48'] } },
  // Hari Raya's.
  'skin-ketupat': { flare: { shape: 'ketupat', core: '#fbffe0', star: '#e6e86a', cone: '#b8d63e', light: '#e2ec9a' }, tracer: { colour: '#c8e050' }, brass: { shape: 'ketupat' }, rounds: { cases: ['#6f9e2c'], tips: ['#e4e08a'] } },
  'skin-lapis': { flare: { shape: 'lapis', core: '#fff2f4', star: '#ffa0bc', cone: '#ff6f98', light: '#ffc4d2' }, tracer: { colour: '#ff5a8c', stripe: '#7ee08c' }, brass: { shape: 'lapis' }, rounds: { cases: ['#d8386e', '#f4ead8'], tips: ['#3fa45c', '#f0b43c'] } },
  'skin-songket': { flare: { shape: 'songket', core: '#fff6d8', star: '#ffd468', cone: '#f0b040', light: '#ffdc94' }, tracer: { colour: '#ffd060', stripe: '#1f7a5c' }, brass: { shape: 'spool' }, rounds: { cases: ['#14604a'], tips: ['#f0c85c'] } },
  'skin-pelita': { flare: { shape: 'flame', core: '#fff4d4', star: '#ffb04a', cone: '#ff8424', light: '#ffbe78' }, tracer: { colour: '#ff9a38' }, brass: { shape: 'lamp' } },
  // National Day's.
  'skin-flats': { flare: { shape: 'washing', core: '#fff6e4', star: '#ffc27a', cone: '#ff9a5c', light: '#ffd4a0' }, brass: { shape: 'peg' }, rounds: { cases: ['#c96a42', '#3f8a84'], tips: ['#f3ead8'] } },
  'skin-playground': { flare: { shape: 'mosaic', core: '#fff4da', star: '#ffb04a', cone: '#ff7a34', light: '#ffc48a' }, tracer: { colour: '#ff8a3c', stripe: '#3fa8b0' }, brass: { shape: 'tile' }, rounds: { cases: ['#d8541e'], tips: ['#2f7f86', '#f2c14e'] } },
  'skin-vanda': { flare: { shape: 'vanda', core: '#fff4fd', star: '#eaa0e6', cone: '#c968c6', light: '#efc0ec' }, tracer: { colour: '#e07ad8' }, brass: { shape: 'bud' }, rounds: { cases: ['#2f7a44'], tips: ['#c964c0'] } },
  'skin-fireworks': { flare: { shape: 'shell', core: '#fff8ea', star: '#ff8a5a', cone: '#ff4a3c', light: '#ffc0a0' }, tracer: { colour: '#ff5a48', stripe: '#ffd878' }, brass: { shape: 'rocket' }, rounds: { cases: ['#1a2452'], tips: ['#ff5348', '#ffd06a'] } },
  // Halloween's.
  'skin-lantern': { flare: { shape: 'grin', core: '#fff2c8', star: '#ffb23a', cone: '#ff7a14', light: '#ffb868' }, tracer: { colour: '#ff8a1e', stripe: '#8a4bff' }, brass: { shape: 'sweet' }, rounds: { cases: ['#e0600c'], tips: ['#4c8a24'] } },
  'skin-bones': { flare: { shape: 'skull', core: '#f6ffe8', star: '#b8f0a8', cone: '#58c878', light: '#c0f0c0' }, tracer: { colour: '#8affa4' }, brass: { shape: 'knuckle' }, rounds: { cases: ['#e8e0c4'], tips: ['#1c241e'] } },
  'skin-widow': { flare: { shape: 'bat', core: '#f4e8ff', star: '#b48aff', cone: '#7a3cf0', light: '#c8a8ff' }, tracer: { colour: '#9a5cff', stripe: '#ff2a22' }, brass: { shape: 'spider' }, rounds: { cases: ['#241238'], tips: ['#ff2a22'] } },
  'skin-pontianak': { flare: { shape: 'petal', core: '#ffffff', star: '#e4f4e8', cone: '#a8d8c0', light: '#e0f4ec' }, tracer: { colour: '#e8fff4', stripe: '#e01a1a' }, brass: { shape: 'frangipani' }, rounds: { cases: ['#eef2ea'], tips: ['#c01414'] } },
  // Deepavali's.
  'skin-murukku': { flare: { shape: 'coil', core: '#fff4da', star: '#ffcf78', cone: '#f0a040', light: '#ffd698' }, brass: { shape: 'crumb' }, rounds: { cases: ['#d8963c'], tips: ['#3c7a2c'] } },
  'skin-marigold': { flare: { shape: 'marigold', core: '#fff6dc', star: '#ffb63a', cone: '#ff8418', light: '#ffc67a' }, tracer: { colour: '#ff9a24', stripe: '#fff2d8' }, brass: { shape: 'marigold' }, rounds: { cases: ['#f07a14', '#f6b41e'], tips: ['#fff6e0'] } },
  'skin-saree': { flare: { shape: 'paisley', core: '#fff4e2', star: '#ffc85c', cone: '#f04a94', light: '#ffc0b0' }, tracer: { colour: '#ff4a9c', stripe: '#ffd060' }, brass: { shape: 'bangle' }, rounds: { cases: ['#b01462'], tips: ['#f0c04e'] } },
  'skin-peacock': { flare: { shape: 'feather', core: '#eefcff', star: '#5cdcd0', cone: '#2aa8c8', light: '#a8ecec' }, tracer: { colour: '#38d0c8', stripe: '#3a58ff' }, brass: { shape: 'diya' }, rounds: { cases: ['#0f6a66'], tips: ['#2a48c8', '#e6a42a'] } },
};
const registry = new Map<string, EffectStylePatch>(Object.entries(FESTIVE_SHOTS));
/**
 * Registers a patch against a catalog id — a weapon variant or a skin. It is
 * laid over whatever the tier and accent resolved, so a caller that only wants
 * a different tracer says only that.
 */
export function registerEffectStyle(id: string, patch: EffectStylePatch) { registry.set(id, patch); }
export function unregisterEffectStyle(id: string) { registry.delete(id); }
export function registeredEffectStyles(): string[] { return [...registry.keys()]; }

export interface EffectStyleRequest { variant?: string; skin?: string; accent?: string; caliberMm?: number; damage?: number }
/**
 * Resolves the look of one weapon's shots. The `id` is derived from the request
 * rather than invented, so two calls for the same loadout agree and the
 * renderer can tag brass and scorches with it and still find the style that
 * made them once the player has switched weapons.
 */
export function resolveEffectStyle(request: EffectStyleRequest): EffectStyle {
  const variant = request.variant ?? '', skin = request.skin ?? '';
  const base = TIERS[itemById(variant)?.tier ?? ''] ?? ISSUED_STYLE;
  const accent = request.accent ?? itemById(variant)?.accent;
  const item = itemById(variant), platform = FPS_WEAPONS[item?.family ?? 0];
  const damage = request.damage ?? platform.damage + (item?.build ?? []).reduce((sum, part) => sum + (part.damage ?? 0), 0);
  const caliber = request.caliberMm ?? (item?.build ?? []).reduce((bore, part) => part.caliberMm ?? bore, platform.caliberMm);
  let style = { ...(accent ? tintStyle(base, accent) : base), impact: impactProfile(caliber, damage), casing: caseSize(caliber) };
  // A skin is bought for how it looks, so it has the last word over the weapon.
  style = patchStyle(patchStyle(style, registry.get(variant)), registry.get(skin));
  // A skin decides the flash's colour, but what is on the muzzle decides how much flash there is.
  const muzzle = item?.fitted?.find(part => part.accessories?.muzzle)?.accessories?.muzzle;
  if (muzzle) {
    const signature = muzzleSignature(muzzle);
    style = { ...style, flare: { ...style.flare, size: style.flare.size * signature.flare, reach: style.flare.reach * signature.light } };
  }
  return { ...style, id: [base.id, variant, skin].filter(Boolean).join(':') };
}
/** The style for a resolved loadout entry, which is what the engine holds. */
export const effectStyleForWeapon = (weapon?: Pick<EquippedWeapon, 'equipment' | 'accent'> & Partial<Pick<EquippedWeapon, 'caliberMm' | 'damage'>>): EffectStyle =>
  resolveEffectStyle({ variant: weapon?.equipment.variant, skin: weapon?.equipment.skin, accent: weapon?.accent, caliberMm: weapon?.caliberMm, damage: weapon?.damage });
