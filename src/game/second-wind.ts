/** Only the portion of a hit mitigated by a worn impact pad can leave pale HP. */
export const SECOND_WIND = { share: .5, cap: 25, delay: 4, rate: 4 } as const;
export interface SecondWind { recoverable: number; delay: number }
interface Vitals { health: number; secondWind?: SecondWind }

export function validSecondWind(value: unknown): value is SecondWind {
  if (!value || typeof value !== 'object') return false;
  const { recoverable, delay } = value as SecondWind;
  return Number.isFinite(recoverable) && recoverable > 0 && recoverable <= SECOND_WIND.cap &&
    Number.isFinite(delay) && delay >= 0 && delay <= SECOND_WIND.delay;
}

/** A bypass hit contributes zero but still interrupts a recovery already in progress. */
export function hitSecondWind(vitals: Vitals, maximum: number, eligibleLoss: number) {
  const recoverable = Math.min(SECOND_WIND.cap, maximum - vitals.health,
    (vitals.secondWind?.recoverable ?? 0) + Math.max(0, eligibleLoss) * SECOND_WIND.share);
  if (vitals.health > 0 && recoverable > 0) vitals.secondWind = { recoverable, delay: SECOND_WIND.delay };
  else delete vitals.secondWind;
}

/** Apply after ordinary healing. Unbanked damage can heal normally; both sources share the HP cap. */
export function advanceSecondWind(vitals: Vitals, maximum: number, dt: number) {
  const bank = vitals.secondWind;
  if (!bank) return;
  const available = Math.min(bank.recoverable, maximum - vitals.health);
  if (vitals.health <= 0 || available <= 0) { delete vitals.secondWind; return; }
  const healed = Math.min(available, Math.max(0, dt - bank.delay) * SECOND_WIND.rate);
  vitals.health += healed;
  if (available > healed) vitals.secondWind = { recoverable: available - healed, delay: Math.max(0, bank.delay - dt) };
  else delete vitals.secondWind;
}
