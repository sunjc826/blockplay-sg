import { resolveHour, validTimeOfDay, type TimeOfDayId } from './world-lighting';

/** Game atmosphere presets, not live forecasts or measured PSI readings. */
export const WEATHER = {
  sunny: { name: 'Sunny & humid', sky: '#b9dcea', fogNear: 200, fogFar: 850, sun: 1, ambient: 1, rain: 0, wind: 0 },
  cloudy: { name: 'Overcast', sky: '#b4c2c8', fogNear: 130, fogFar: 650, sun: .5, ambient: .85, rain: 0, wind: .8 },
  showers: { name: 'Passing showers', sky: '#91a7b4', fogNear: 80, fogFar: 420, sun: .35, ambient: .8, rain: .4, wind: 1.5 },
  thunderstorm: { name: 'Afternoon thunderstorm', sky: '#607582', fogNear: 45, fogFar: 260, sun: .18, ambient: .6, rain: .85, wind: 3 },
  monsoon: { name: 'Monsoon rain', sky: '#81949e', fogNear: 55, fogFar: 310, sun: .25, ambient: .72, rain: .7, wind: 2 },
  squall: { name: 'Sumatra squall', sky: '#677d86', fogNear: 35, fogFar: 230, sun: .2, ambient: .65, rain: 1, wind: 7 },
  haze: { name: 'Hazy skies', sky: '#c5b89d', fogNear: 20, fogFar: 190, sun: .6, ambient: .85, rain: 0, wind: .3 },
} as const;
export type WeatherId = keyof typeof WEATHER;
export const CELEBRATIONS = {
  none: { name: 'No celebration', colors: ['#ffffff', '#ffffff'], fireworks: false },
  christmas: { name: 'Christmas light-up', colors: ['#ffca66', '#ef5252'], fireworks: false },
  'new-year': { name: 'New Year celebration', colors: ['#ffd66b', '#73e7ff'], fireworks: true },
  'lunar-new-year': { name: 'Lunar New Year', colors: ['#ff5345', '#ffd36b'], fireworks: false },
  'hari-raya': { name: 'Hari Raya Puasa', colors: ['#3fd98a', '#ffc85a'], fireworks: false },
  'national-day': { name: 'National Day', colors: ['#ff5050', '#ffffff'], fireworks: true },
  halloween: { name: 'Halloween', colors: ['#ff8a1e', '#8a4bff'], fireworks: false },
  deepavali: { name: 'Deepavali', colors: ['#ff9a2e', '#d04bff'], fireworks: false },
} as const;
export type CelebrationId = keyof typeof CELEBRATIONS;
/**
 * `timeOfDay` 'auto' follows the clock in Singapore, as the weather and the
 * calendar do. `shadows` is a rendering choice that sits with the others: sun
 * shadows in the FPS modes, which are skipped on a software renderer anyway.
 * `occlusion` is another: ambient occlusion in every 3D mode, likewise skipped.
 */
export interface EnvironmentSettings { weather: WeatherId | 'auto'; celebration: CelebrationId | 'auto'; timeOfDay: TimeOfDayId | 'auto'; reducedEffects: boolean; shadows: boolean; occlusion: boolean }
export const DEFAULT_ENVIRONMENT: Readonly<EnvironmentSettings> = { weather: 'auto', celebration: 'auto', timeOfDay: 'auto', reducedEffects: false, shadows: true, occlusion: true };
export function validWeather(value: unknown): value is WeatherId { return typeof value === 'string' && Object.prototype.hasOwnProperty.call(WEATHER, value); }
export function validCelebration(value: unknown): value is CelebrationId { return typeof value === 'string' && Object.prototype.hasOwnProperty.call(CELEBRATIONS, value); }
export function sanitizeEnvironment(value: unknown): EnvironmentSettings {
  const v = value && typeof value === 'object' ? value as Partial<EnvironmentSettings> : {};
  return { weather: validWeather(v.weather) ? v.weather : 'auto', celebration: validCelebration(v.celebration) ? v.celebration : 'auto',
    timeOfDay: validTimeOfDay(v.timeOfDay) ? v.timeOfDay : 'auto', reducedEffects: v.reducedEffects === true, shadows: v.shadows !== false, occlusion: v.occlusion !== false };
}
/** Singapore has no daylight-saving changes. UTC accessors avoid device timezone. */
export function singaporeDate(now: number) { return new Date(now + 8 * 3600_000); }
// Published UTC+8 calendar dates avoid ICU's one-day discrepancy in 2027.
// Source: https://www.hko.gov.hk/en/Observatorys-Blog/109092/ (Table 1).
// Extend this table as needed; unlisted years remain manually selectable.
export const LUNAR_NEW_YEAR_STARTS: Readonly<Record<number, string>> = {
  2025: '01-29', 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13',
  2030: '02-03', 2031: '01-23', 2032: '02-11', 2033: '01-31', 2034: '02-19',
};
/**
 * Hari Raya Puasa as gazetted by the Ministry of Manpower (https://www.mom.gov.sg/newsroom/press-releases/2026/0618-public-holidays-for-2027).
 * It depends on the moon, so add a year once its holidays are announced; an unlisted year is still there to be chosen by hand.
 */
export const HARI_RAYA_PUASA: Readonly<Record<number, string>> = { 2027: '03-10' };
/** Deepavali, from the same list. It goes by the moon too, so it is added a year at a time as well. */
export const DEEPAVALI: Readonly<Record<number, string>> = { 2027: '10-28' };
/** The year whose Lunar New Year is on, or is the next to come: past its fifteen days, people are getting ready for the one after. */
export function lunarYear(now: number) {
  const year = singaporeDate(now).getUTCFullYear(), start = LUNAR_NEW_YEAR_STARTS[year];
  return start && now >= Date.parse(`${year}-${start}T00:00:00+08:00`) + 15 * 86400_000 ? year + 1 : year;
}
/** What is on at `now`. Only Little India differs from the rest, and only while Halloween and Deepavali meet. */
export function seasonalCelebration(now: number, district?: string): CelebrationId {
  const local = singaporeDate(now), month = local.getUTCMonth() + 1, day = local.getUTCDate();
  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) return 'new-year';
  if (month === 12) return 'christmas';
  if (month === 8) return 'national-day';
  const year = local.getUTCFullYear(), lunarStart = LUNAR_NEW_YEAR_STARTS[year];
  if (lunarStart) {
    const start = Date.parse(`${year}-${lunarStart}T00:00:00+08:00`);
    if (now >= start && now < start + 15 * 86400_000) return 'lunar-new-year';
  }
  // The lights are up through the fasting month, from when Lunar New Year's come down, and for a fortnight after the day.
  const raya = HARI_RAYA_PUASA[year], day0 = raya ? Date.parse(`${year}-${raya}T00:00:00+08:00`) : NaN;
  if (now >= day0 - 17 * 86400_000 && now < day0 + 15 * 86400_000) return 'hari-raya';
  // Up from five weeks before Deepavali, as Serangoon Road's are, until a fortnight after it. Halloween never takes the day itself: when Deepavali
  // falls in Halloween's week, Halloween waits for the day after and runs for ten days, and Deepavali comes down for good, everywhere but in Little India.
  const lamps = DEEPAVALI[year], day1 = lamps ? Date.parse(`${year}-${lamps}T00:00:00+08:00`) : NaN, eve = Date.parse(`${year}-10-24T00:00:00+08:00`), clash = day1 >= eve && day1 < eve + 9 * 86400_000;
  const spooks = clash ? day1 + 86400_000 : eve, over = clash ? spooks + 10 * 86400_000 : eve + 9 * 86400_000;
  if (now >= day1 - 35 * 86400_000 && now < (clash && district !== 'little-india' ? spooks : day1 + 15 * 86400_000)) return 'deepavali';
  if (now >= spooks && now < over) return 'halloween';
  return 'none';
}
/**
 * Whether the national flag may go up as a decoration. The National Heritage Board allows it from July to September without asking
 * (https://www.nhb.gov.sg/what-we-do/our-work/community-engagement/education/resources/national-symbols/national-flag); National Day
 * chosen by hand at any other time has plain red and white in its place.
 */
export function flagSeason(now: number) { const month = singaporeDate(now).getUTCMonth() + 1; return month >= 7 && month <= 9; }
export const WEATHER_PERIOD_MS = 10 * 60_000;
/** Shared UTC slots keep weather continuous across district changes; no API calls. */
export function automaticWeather(now: number): WeatherId {
  const local = singaporeDate(now), month = local.getUTCMonth() + 1, hour = local.getUTCHours();
  const wet = month >= 11 || month <= 1;
  const choices: WeatherId[] = ['sunny', 'sunny', 'cloudy', 'cloudy', 'showers', 'showers', wet ? 'monsoon' : 'sunny'];
  if (hour >= 12 && hour <= 19) choices.push('thunderstorm', 'showers');
  if (hour >= 3 && hour <= 10 && month >= 4 && month <= 11) choices.push('squall');
  if (month >= 7 && month <= 10) choices.push('haze');
  const slot = Math.floor(now / WEATHER_PERIOD_MS);
  const hash = Math.imul(slot ^ (slot >>> 16), 0x45d9f3b) >>> 0;
  return choices[hash % choices.length];
}
export function resolveEnvironment(settings: EnvironmentSettings, now = Date.now(), district?: string) {
  const celebration = settings.celebration === 'auto' ? seasonalCelebration(now, district) : settings.celebration;
  // National Day's lights stay up all of August, but the last shells go up on the day itself. Chosen by hand, it always has them.
  const over = settings.celebration === 'auto' && celebration === 'national-day' && singaporeDate(now).getUTCDate() > 9;
  return { weather: settings.weather === 'auto' ? automaticWeather(now) : settings.weather, celebration, fireworks: CELEBRATIONS[celebration].fireworks && !over,
    hour: resolveHour(settings.timeOfDay ?? 'auto', now),
    reducedEffects: settings.reducedEffects, shadows: settings.shadows !== false, occlusion: settings.occlusion !== false };
}
