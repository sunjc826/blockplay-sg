import { expect, it } from 'vitest';
import { itemById } from './armory-catalog';
import { createProfile, expireLoadoutRentals, purchase, resolveLoadout, restoreProfile, spendRentalTime, tickLoadoutRentals } from './armory-state';
import { purchaseLoadoutItem } from './loadout-store';
import { applyRespawnLoadout, selectedRespawnLoadout } from './respawn-loadout';
import { rangeTableWeapons } from './range-armory';
import { RENTAL_HOUR_MS } from './weapon-rentals';

const id = 'm16-service', family = itemById(id)!.family!;
const main = { slot: 'main', family, vehicle: 'car' } as const;

it('rents the M16 with credits, restores the selection, and admits it to the range and deployment locker', () => {
  const base = createProfile();
  expect(base.owned).not.toContain(id);
  expect(restoreProfile(JSON.stringify({ ...base, carry: { main: family } })).carry.main).toBe(0);
  const rented = purchaseLoadoutItem(base, id, '2h', main).profile;
  expect(rented.credits).toBe(base.credits - 216);
  expect(rented.rentals[id]).toBe(2 * RENTAL_HOUR_MS);
  expect(restoreProfile(JSON.stringify(rented))).toEqual(rented);
  const selection = selectedRespawnLoadout(rented);
  expect(applyRespawnLoadout(base, selection)).toBeNull();
  expect(applyRespawnLoadout(rented, selection)?.carry.main).toBe(family);
  expect(rangeTableWeapons(rented).map(item => item.id)).toContain(id);
});

it.each(['main', 'extra'] as const)('removes an expired M16 from the %s slot in the profile and match', slot => {
  const base = purchase(createProfile(), 'slot-extra', '4h').profile;
  const profile = purchaseLoadoutItem(base, id, '1h', { ...main, slot }).profile;
  const playing = tickLoadoutRentals(resolveLoadout(profile), RENTAL_HOUR_MS);
  expect(playing.carriedFamilies).toContain(family);
  expect(expireLoadoutRentals(playing).carriedFamilies).toEqual([0, 2]);
  const expired = spendRentalTime(profile, RENTAL_HOUR_MS);
  expect(expired.carry).toEqual({ main: 0, extra: null });
  expect(restoreProfile(JSON.stringify(expired))).toEqual(expired);
});
