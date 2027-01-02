import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import ArmoryShop from './ArmoryShop';
import ArmorySettings from './ArmorySettings';
import { createProfile, equip } from '../game/armory-state';
import { levelSkip, xpForLevel } from '../game/progression';
import { rankSets } from '../game/rank-insignia';
import type { ArmoryStore } from '../game/use-armory';

it('shows maximum-level copy instead of asking level 50 players to keep climbing', () => {
  const profile = createProfile(); profile.xp = xpForLevel(50);
  const store: ArmoryStore = { profile, equipLoadout: vi.fn(), buyLoadout: vi.fn(), bringSupply: vi.fn(), selectCarrySlot: vi.fn(), buy: vi.fn(), buyFromVendor: vi.fn(), buyLevel: vi.fn(), wearRankSet: vi.fn(), setEncikTone: vi.fn(), equipItem: vi.fn(), award: vi.fn(), awardElimination: vi.fn(), consume: vi.fn(), demoTopUp: vi.fn(), discardWeaponRental: vi.fn(), advanceRentalTime: vi.fn(), demoCreditTopUp: vi.fn(), message: '', saveError: false };
  const html = renderToStaticMarkup(<ArmoryShop store={store} onEnterRange={() => {}} />);
  expect(html).toContain('Maximum level reached');
  expect(html).not.toContain('Keep climbing to level 50');
});

const storeFor = (profile: ReturnType<typeof createProfile>): ArmoryStore =>
  ({ profile, equipLoadout: vi.fn(), buyLoadout: vi.fn(), bringSupply: vi.fn(), selectCarrySlot: vi.fn(), buy: vi.fn(), buyFromVendor: vi.fn(), buyLevel: vi.fn(), wearRankSet: vi.fn(), setEncikTone: vi.fn(), equipItem: vi.fn(), award: vi.fn(), awardElimination: vi.fn(), consume: vi.fn(), demoTopUp: vi.fn(), discardWeaponRental: vi.fn(), advanceRentalTime: vi.fn(), demoCreditTopUp: vi.fn(), message: '', saveError: false });

it('lists a premium weapon’s fitted hardware and marks those slots fixed', () => {
  const base = createProfile();
  const owner = equip({ ...base, xp: xpForLevel(8), owned: [...base.owned, 'sar-marksman'] }, 'sar-marksman', 0);
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(owner)} onEnterRange={() => {}} />);
  expect(html).toContain('BUILT FROM');
  // The dossier describes the selected item, which defaults to the Vanguard,
  // and attributes its figures to the hardware responsible for them.
  expect(html).toContain('Match barrel and chamber');
  expect(html).toContain('+14 damage');
  expect(html).toContain('15ms quicker between shots');
  expect(html).toContain('Fitted 1.75x match scope');
  expect(html).toContain('Free-floated barrel and match trigger');
  // The loadout slots it fills are shown fixed, and carry no remove control.
  expect(html).toContain('armory-slot fitted');
  expect(html).not.toContain('Remove optic attachment');
  expect(html).not.toContain('Remove handling attachment');
});
it('shows every platform as fixed and removes the attachment shop', () => {
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(createProfile())} onEnterRange={() => {}} />);
  expect(html).toContain('armory-slot fitted');
  expect(html).not.toContain('shop-tab-attachment');
  expect(html).not.toContain('Remove magazine attachment');
  expect(html).toContain('30-round magazine');
  expect(html).toContain('Buy another weapon variant to change its performance.');
  expect(html).not.toContain('slot stays open');
});

it('offers the next level at the price of the XP still owed, and nothing at the ceiling', () => {
  const recruit = createProfile();
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(recruit)} onEnterRange={() => {}} />);
  expect(html).toContain('Skip to level 2');
  expect(html).toContain(`${levelSkip(recruit.xp).price} TK`);
  // A gated item says what the climb to it costs, now that levels are for sale.
  expect(html).toContain('32 TK of levels');
  // Halfway up the level, the same skip costs half as much.
  const halfway = renderToStaticMarkup(<ArmoryShop store={storeFor({ ...recruit, xp: 150 })} onEnterRange={() => {}} />);
  expect(halfway).toContain('6 TK');
  const capped = renderToStaticMarkup(<ArmoryShop store={storeFor({ ...recruit, xp: xpForLevel(50) })} onEnterRange={() => {}} />);
  expect(capped).not.toContain('Skip to level');
});
it('says how far a short wallet is from the next level rather than offering it', () => {
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor({ ...createProfile(), tokens: 5 })} onEnterRange={() => {}} />);
  expect(html).toContain('7 TK short');
  expect(html).not.toContain('Skip to level 2');
});

it('offers every registered insignia set, previewed at the level you are', () => {
  const veteran = { ...createProfile(), xp: xpForLevel(12), rankSet: 'military' };
  const html = renderToStaticMarkup(<ArmorySettings store={storeFor(veteran)} tab="profile" />);
  for (const set of rankSets()) expect(html).toContain(`data-set="${set.id}"`);
  // The strip wears the chosen set, and each choice previews this same level.
  expect(html).toContain('Corporal III');
  expect(html).toContain('Veteran');
  expect(html).toContain('>12</text>');
});
it('says what each part puts on the model, and labels the same hardware on the preview', () => {
  // The shop opens on the Vanguard, so that is the build both panels describe.
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(createProfile())} onEnterRange={() => {}} />);
  expect(html).toContain('On the model: a noticeably thicker barrel with a machined chamber collar.');
  expect(html).toContain('On the model: a longer magazine on an extended baseplate.');
  expect(html).toContain('On the model: a buffer pad on the butt.');
  expect(html).toContain('Hardware fitted to this weapon');
  expect(html).toContain('<li>Heavy barrel</li>');
  expect(html).toContain('<li>Buffer pad</li>');
});

it('lets a high rank keep the recorded shouting, and samples both tones in their own words', () => {
  const legend = { ...createProfile(), xp: xpForLevel(35), rankSet: 'military' };
  const html = renderToStaticMarkup(<ArmorySettings store={storeFor(legend)} tab="profile" />);
  expect(html).toContain('data-tone="rank"'); expect(html).toContain('data-tone="recruit"');
  // The deferential sample is in this player's own rank, and the recruit
  // sample is the line the recorded pack actually says.
  expect(html).toContain('Textbook, Captain.');
  expect(html).toContain('One down. Good shot, carry on!');
  expect(html).toContain('Not voiced yet, so he subtitles.');
  const rude = renderToStaticMarkup(<ArmorySettings store={storeFor({ ...legend, encikTone: 'recruit' })} tab="profile" />);
  expect(rude).toContain('Recorded pack, every level.');
  expect(rude).not.toContain('Not voiced yet');
});

it('draws the spray pattern beside the falloff curve on a weapon', () => {
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(createProfile())} onEnterRange={() => {}} />);
  // Both dossier charts, and the anchor that makes a pattern mean something:
  // the target it is laid over, at the ranges the drill actually uses.
  expect(html).toContain('Damage against range');
  expect(html).toContain('Spray pattern');
  expect(html).toContain('target at 12 / 20 / 30 m');
  // A screen reader gets the count as a table, not only as a picture.
  expect(html).toContain('on target');
});

it('docks the selected item’s action and every way into play', () => {
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(createProfile())} deployments={[
    { id: 'training', label: 'Training', detail: 'Tampines', onDeploy: () => {} },
    { id: 'world', label: 'Open World', detail: 'Bishan', onDeploy: () => {} },
  ]} />);
  const dock = html.slice(html.indexOf('armory-dock'));
  // The dock repeats the dossier's action, so neither needs a scroll to reach.
  expect(html).toContain('data-testid="shop-action"');
  expect(dock).toContain('data-testid="dock-action"');
  expect(dock).toContain('data-deploy="training"');
  expect(dock).toContain('Tampines');
  expect(dock).toContain('data-deploy="world"');
  expect(dock).toContain('Bishan');
  // The purchase sits above the stat charts in the dossier, not after them.
  expect(html.indexOf('data-testid="shop-action"')).toBeLessThan(html.indexOf('Damage against range'));
});

it('keeps profile settings out of the store', () => {
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(createProfile())} onEnterRange={() => {}} />);
  expect(html).not.toContain('data-set=');
  expect(html).not.toContain('data-tone=');
  // The level and the demo top-up share the header row rather than a band each.
  const header = html.slice(html.indexOf('armory-header'), html.indexOf('armory-navigation'));
  expect(header).toContain('armory-progression');
  expect(header).toContain('+250 demo tokens');
  expect(header).toContain('+1,000 demo credits');
});

it('offers only play-time weapon rentals and no permanent weapon purchase', () => {
  const profile = { ...createProfile(), xp: xpForLevel(8) };
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(profile)} />);
  for (const term of ['1h', '2h', '4h']) expect(html).toContain(`data-rental-term="${term}"`);
  expect(html).not.toContain('data-rental-term="permanent"');
  expect(html).toContain('TIMED RENTAL'); expect(html).toContain('24 TK');
  expect(html).toContain('44 TK'); expect(html).toContain('77 TK');
  expect(html).toContain('Save 4 TK'); expect(html).toContain('Save 19 TK');
  expect(html).toContain('only during active play'); expect(html).toContain('No automatic charges');
});

it('shows rental expiry and renewal alongside equipping, without calling a rental permanent', () => {
  const profile = { ...createProfile(), xp: xpForLevel(8), rentals: { 'sar-vanguard': 3600000 } };
  const html = renderToStaticMarkup(<ArmoryShop store={storeFor(profile)} />);
  expect(html).toContain('RENTAL ACTIVE');
  expect(html).toContain('shop-renew'); expect(html).toContain('data-discard-rental');
  expect(html).toContain('Equip on SAR');
  expect(html).toContain('Remaining play time');
  expect(html).not.toContain('PERMANENT UNLOCK');
});

it('sorts settings into gameplay, video, audio and profile tabs', () => {
  const store = storeFor(createProfile());
  const panel = (tab: 'gameplay' | 'video' | 'audio' | 'profile' | 'advanced') => renderToStaticMarkup(<ArmorySettings store={store} tab={tab} />);
  const gameplay = panel('gameplay');
  expect(gameplay).toContain('aria-selected="true" aria-controls="settings-panel-gameplay"');
  for (const heading of ['Controller and vibration', 'Aim assist', 'HUD hints', 'Reload animation']) expect(gameplay).toContain(heading);
  expect(gameplay).not.toContain('<h2>Graphics</h2>');
  expect(panel('video')).toContain('<h2>Graphics</h2>');
  // Experimental switches stay out of the everyday tabs.
  expect(panel('video')).not.toContain('Background simulation');
  for (const heading of ['Raw mouse input', 'Background simulation']) expect(panel('advanced')).toContain(`<h2>${heading}</h2>`);
  expect(panel('advanced')).toContain('data-raw-mouse="off" aria-pressed="true"');
  const audio = panel('audio');
  for (const heading of ['Sound effects', 'Voice']) expect(audio).toContain(heading);
  expect(audio).not.toContain('Rank insignia');
  expect(panel('profile')).toContain('Rank insignia');
});

it('uses the shared cards, picker and Owned filter, and leaves the dossier to the standalone shop', () => {
  const store = storeFor(createProfile());
  const embedded = (ownedOnly: boolean) => renderToStaticMarkup(<ArmoryShop store={store} nav={<></>} ownedOnly={ownedOnly} onOwnedOnlyChange={() => {}} onInspectItem={() => {}} />);
  const all = embedded(false), owned = embedded(true);
  expect(all).toContain('data-item="sar-vanguard"'); expect(owned).not.toContain('data-item="sar-vanguard"');
  expect(owned).toContain('data-item="sar-issued"'); expect(owned).toContain('data-owned-filter="true" aria-pressed="true"');
  expect(all).toContain('equipment-card'); expect(all).toContain('aria-label="Weapon platform" role="tablist"');
  expect(all).toContain('Level 3 required'); expect(all).not.toMatch(/(CR|TK) \/ hour/);
  expect(all).not.toContain('EQUIPMENT DOSSIER');
  const standalone = renderToStaticMarkup(<ArmoryShop store={store} onEnterRange={() => {}} />);
  expect(standalone).toContain('EQUIPMENT DOSSIER'); expect(standalone).toContain('equipment-card');
});
