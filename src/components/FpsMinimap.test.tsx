import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import FpsMinimap from './FpsMinimap';
import { getWorldZone, WORLD_GATEWAYS, WORLD_ZONES } from '../game/world-zones';
import { exitHeading, exitLabels, exitMarker } from '../game/minimap';
import { getRegion, REGIONS } from '../game/regions';
import { sectorAt, zoneSectors } from '../game/zone-sectors';

it('keeps announced offshore landing craft visible at the map edge, with their faction and sector', () => {
  for (const expanded of [false, true]) {
    const html = renderToStaticMarkup(<FpsMinimap zone="sentosa" player={{ x: 0, z: 0, yaw: 0 }} mode="expedition" expanded={expanded} markers={[
      { id: 'boat-1', kind: 'boat', side: 'ally', label: 'Friendly landing craft · Southern beach west · ETA 17s', x: -155, z: 330 },
    ]} />);
    expect(html).toContain('data-minimap-marker="boat-1" data-marker-kind="boat" data-edge="true"');
    expect(html).toContain('fill="#70cfff"'); expect(html).toContain('Southern beach west');
  }
});

it('uses each district map and clips distant loot while keeping distant checkpoint directions', () => {
  for (const zone of WORLD_ZONES) {
    const player = zone.spawn;
    const html = renderToStaticMarkup(<FpsMinimap zone={zone.id} player={player} mode="expedition" markers={[
      { id: 'near', kind: 'loot', label: 'Medical supplies', x: player.x + 10, z: player.z },
      { id: 'npc', kind: 'npc', label: 'Kopi stall', x: player.x + 12, z: player.z },
      { id: 'distant-loot', kind: 'loot', label: 'Distant loot', x: player.x + 500, z: player.z },
      { id: 'exit', kind: 'checkpoint', label: 'Next district', x: player.x + 500, z: player.z, active: true },
    ]} />);
    expect(html).toContain(`data-map-zone="${zone.id}"`);
    expect(html).toContain('data-minimap-marker="near"');
    expect(html).toContain('data-minimap-marker="npc" data-marker-kind="npc"');
    expect(html).not.toContain('distant-loot');
    expect(html).toContain('data-minimap-marker="exit" data-marker-kind="checkpoint" data-edge="true" data-active="true"');
    expect(html).toContain('data-minimap-player');
    expect(html).toContain('<polyline');
    expect(html).not.toContain('<canvas');
  }
});

it('renders the player, roads and nearby static landmarks without inventing combatants', () => {
  const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode="arena" />);
  expect(html).toContain('data-minimap-player');
  expect(html).not.toMatch(/data-marker-kind="(?:ally|enemy|scent)"/);
  expect(html).toContain('data-marker-kind="landmark"');
});

it('opens to the whole district with sector names, so distant loot is on it', () => {
  for (const zone of WORLD_ZONES) {
    const player = zone.spawn;
    const bounds = REGIONS.find(region => region.id === zone.id)!.bounds;
    const html = renderToStaticMarkup(<FpsMinimap zone={zone.id} player={player} mode="expedition" expanded markers={[
      { id: 'distant-loot', kind: 'loot', label: 'Distant loot', x: bounds.maxX - 20, z: bounds.minZ + 20 },
      { id: 'exit', kind: 'checkpoint', label: 'Next district · checkpoint', x: player.x, z: player.z + 20 },
    ]} />);
    expect(html).toContain('data-map-expanded="true"');
    expect(html).toContain('viewBox="0 0 600 440"');
    expect(html).toContain('data-minimap-marker="distant-loot"');
    expect(html).toContain('class="fps-map-sector"');
    expect(html).toContain('>Next district</text>');
  }
});

it('keeps supplies at the district boundary visible without showing supplies outside it', () => {
  const bounds = REGIONS[0].bounds;
  const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode="expedition" expanded markers={[
    { id: 'corner', x: bounds.minX, z: bounds.minZ, kind: 'loot', label: 'Corner supplies' },
    { id: 'outside', x: bounds.minX - 1, z: bounds.minZ, kind: 'loot', label: 'Outside supplies' },
  ]} />);
  expect(html).toContain('data-minimap-marker="corner"');
  expect(html).not.toContain('data-minimap-marker="outside"');
});

it('keeps scent reveals alongside visible combatants', () => {
  const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode="arena"
    markers={[{ id: 'scent-bot-1', kind: 'scent', label: 'Bravo · you can smell them', x: 20, z: 10 }]} />);
  expect(html).toContain('data-minimap-marker="scent-bot-1" data-marker-kind="scent"');
  expect(html).toContain('unless you can smell them');
});

it('renders distinct ally and enemy symbols on both map sizes in combat modes', () => {
  for (const mode of ['arena', 'expedition'] as const) for (const expanded of [false, true]) {
    const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode={mode} expanded={expanded}
      markers={[
        { id: 'ally', kind: 'ally', label: 'Alpha · Ally', x: -10, z: -15 },
        { id: 'enemy', kind: 'enemy', label: 'Bravo · Enemy', x: 10, z: -15 },
      ]} />);
    expect(html).toContain('data-marker-kind="ally"');
    expect(html).toContain('data-marker-kind="enemy"');
    expect(html).toContain('fill="#70cfff"');
    expect(html).toContain('fill="#ff675c"');
    expect(html).toContain('Alpha · Ally · 18m');
    expect(html).toContain('Bravo · Enemy · 18m');
    expect(html).toContain('within 60m while in view with clear line of sight');
    expect(html).not.toContain('Opponents hidden');
  }
});

it('hides combatants and scent reveals while the map is jammed', () => {
  const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode="arena" jammed
    markers={[
      { id: 'ally', kind: 'ally', label: 'Ally', x: -10, z: 0 },
      { id: 'enemy', kind: 'enemy', label: 'Enemy', x: 10, z: 0 },
      { id: 'scent', kind: 'scent', label: 'Scent', x: 20, z: 0 },
    ]} />);
  expect(html).toContain('SIGNAL JAMMED');
  expect(html).not.toMatch(/data-marker-kind="(?:ally|enemy|scent)"/);
  expect(html).toContain('data-marker-kind="landmark"');
});

it('shows the current conditions-based range in both combat modes and map sizes', () => {
  for (const mode of ['arena', 'expedition'] as const) for (const expanded of [false, true]) {
    const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode={mode} expanded={expanded} contactRange={17} />);
    expect(html).toContain('data-map-contact-range="17"');
    expect(html).toContain('17m sight');
    expect(html).toContain('within 17m while in view with clear line of sight');
    expect(html).not.toContain('60m');
  }
});

it('shows facility ownership on both map sizes and removes control intel when jammed', async () => {
  const { createFacilities } = await import('../game/facilities');
  const { zoneSectors } = await import('../game/zone-sectors');
  const sector = zoneSectors('marina-bay')[0], x = (sector.bounds.minX + sector.bounds.maxX) / 2, z = (sector.bounds.minZ + sector.bounds.maxZ) / 2;
  const sites = createFacilities([{ id: 'post', name: 'Enemy post', kind: 'command', initialOwner: 'mercenaries', x, y: 0, z, deployment: { x, z, yaw: 0 } }]).sites;
  for (const expanded of [false, true]) {
    const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x, z, yaw: 0 }} mode="expedition" expanded={expanded} facilities={sites} />);
    expect(html).toContain(`data-sector-control="enemy" data-control-sector="${sector.id}"`);
    expect(html).toContain('Enemy control'); expect(html).toContain('Facility control:');
    const jammed = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x, z, yaw: 0 }} mode="expedition" expanded={expanded} facilities={sites} jammed />);
    expect(jammed).not.toContain('data-sector-control'); expect(jammed).not.toContain('Enemy control');
  }
});

it('keeps distant facility directions at the compact map edge', () => {
  const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode="expedition" markers={[
    { id: 'enemy-post', x: 350, z: -250, kind: 'facility', label: 'Enemy post', side: 'enemy' },
  ]} />);
  expect(html).toContain('data-minimap-marker="enemy-post" data-marker-kind="facility" data-edge="true"');
});


it('shows faction-colored parachute directions and ETA at either map size, respecting jamming', () => {
  for (const expanded of [false, true]) {
    const props = { zone: 'queenstown' as const, player: { x: 0, z: 0, yaw: 0 }, mode: 'expedition' as const, expanded, markers: [
      { id: 'drop', x: 180, z: 180, kind: 'parachute' as const, label: 'Friendly paratroopers · Drop in 12s', side: 'ally' as const },
    ] };
    const html = renderToStaticMarkup(<FpsMinimap {...props} />);
    expect(html).toContain('data-marker-kind="parachute"'); expect(html).toContain('Drop in 12s'); expect(html).toContain('fill="#70cfff"');
    expect(renderToStaticMarkup(<FpsMinimap {...props} jammed />)).not.toContain('data-marker-kind="parachute"');
  }
});

it('includes every authored schematic shape and static landmark in every expanded district', () => {
  for (const region of REGIONS) {
    const html = renderToStaticMarkup(<FpsMinimap zone={region.id} player={region.spawn} mode="practice" expanded />);
    expect((html.match(/data-map-decor=/g) ?? []).length, region.id).toBe(region.decor.length);
    expect(html, region.id).toContain('data-marker-kind="landmark"');
  }
});

it('outlines all sectors independently of tactical control, including compact training and jamming', () => {
  for (const region of REGIONS) for (const mode of ['practice', 'arena', 'expedition'] as const) for (const expanded of [false, true]) {
    const sector = zoneSectors(region.id)[0];
    const player = { x: (sector.bounds.minX + sector.bounds.maxX) / 2, z: (sector.bounds.minZ + sector.bounds.maxZ) / 2, yaw: 0 };
    const html = renderToStaticMarkup(<FpsMinimap zone={region.id} player={player} mode={mode} expanded={expanded} jammed />);
    expect((html.match(/data-sector-boundary=/g) ?? []).length).toBe(zoneSectors(region.id).length);
    expect(html).toContain(`data-sector-boundary="${sectorAt(region.id, player.x, player.z)!.id}" data-current="true"`);
    expect(html).not.toContain('data-sector-control');
  }
});

it('shows full status and distance for the priority marker without requiring a tooltip', () => {
  const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode="expedition" expanded markers={[
    { id: 'post', x: 30, z: 40, kind: 'facility', facilityType: 'command', side: 'ally', active: true, label: 'Forward camp · Capturing 42%' },
  ]} />);
  expect(html).toContain('data-facility-type="command"');
  expect(html).toContain('Command post · 50m');
  expect(html).toContain('<strong>Forward camp</strong>');
  expect(html).toContain('<p>Allied · Capturing 42%</p>');
  expect(html).toContain('aria-label="Previous map marker"');
});

it('keeps static geography but excludes all tactical details and hazards while jammed', () => {
  const html = renderToStaticMarkup(<FpsMinimap zone="marina-bay" player={{ x: 0, z: 0, yaw: 0 }} mode="expedition" expanded jammed
    markers={[{ id: 'secret', x: 0, z: 0, kind: 'facility', label: 'Secret camp · Capturing 42%', active: true }]}
    dangers={[{ id: 'strike', x: 0, z: 0, radius: 20, kind: 'ring' }]} />);
  expect(html).toContain('data-marker-kind="landmark"');
  expect(html).toContain('data-sector-boundary');
  expect(html).not.toContain('Secret camp');
  expect(html).not.toContain('Capturing 42%');
  expect(html).not.toContain('data-map-danger');
});

it('shows synchronized Recon sweeps on compact and expanded maps but hides them while jammed', () => {
  for (const expanded of [false, true]) {
    const props = { zone: 'marina-bay' as const, player: {x:0,z:0,yaw:0}, mode:'arena' as const, expanded, reconPulse:{id:'recon-one',at:3,age:.5} };
    const html = renderToStaticMarkup(<FpsMinimap {...props} />);
    expect(html).toContain('data-recon-sweep');expect(html).toContain('animation-delay:-0.5s');expect(html).toContain('RECON ACTIVE');
    expect(renderToStaticMarkup(<FpsMinimap {...props} jammed />)).not.toContain('data-recon-sweep');
    expect(renderToStaticMarkup(<FpsMinimap {...props} reconPulse={undefined} />)).not.toContain('RECON ACTIVE');
  }
});

it('shows blue friendly Hunters, keeps distant friendly telemetry at the edge, and retains red enemy threats',()=>{
  for(const expanded of [false,true]) {
    const props={zone:'marina-bay' as const,player:{x:0,z:0,yaw:0},mode:'arena' as const,expanded,markers:[
      {id:'hunter-own',kind:'hunter' as const,side:'ally' as const,x:10,z:10,label:'Your Hunter Drone'},
      {id:'hunter-team',kind:'hunter' as const,side:'ally' as const,x:2000,z:2000,label:'Friendly Hunter Drone · Teammate'},
    ],dangers:[{id:'raider-enemy',kind:'raider' as const,x:-10,z:-10,radius:0}]};
    const html=renderToStaticMarkup(<FpsMinimap {...props}/>);
    expect(html).toContain('data-minimap-marker="hunter-own"');expect(html).toContain('data-hunter-side="ally"');
    expect(html).toContain('stroke="#70cfff"');expect(html).toContain('fill="#ff5a45"');
    expect(html).toContain('data-minimap-marker="hunter-team" data-marker-kind="hunter" data-edge="true"');
    expect(html).toContain('Friendly Hunter Drone · Teammate');
    const jammed=renderToStaticMarkup(<FpsMinimap {...props} jammed/>);
    expect(jammed).not.toContain('data-minimap-marker="hunter-own"');expect(jammed).not.toContain('data-map-danger="raider"');
  }
});

it('keeps every way out of a district on the small map, named, wherever the player stands', () => {
  for (const zone of WORLD_ZONES) {
    const exits = WORLD_GATEWAYS.filter(g => g.from === zone.id), { bounds } = getRegion(zone.id);
    for (const player of [zone.spawn, { x: bounds.minX + 5, z: bounds.minZ + 5 }, { x: bounds.maxX - 5, z: bounds.maxZ - 5 }]) {
      const html = renderToStaticMarkup(<FpsMinimap zone={zone.id} player={{ yaw: 0, ...player }} mode="expedition" jammed markers={exits.map(g => exitMarker(g, getWorldZone(g.to).name))} />);
      for (const g of exits) { expect(html).toContain(`data-minimap-marker="${g.id}" data-marker-kind="exit"`); expect(html).toContain(`>${getWorldZone(g.to).name}</text>`); }
    }
  }
});

it('points an exit out of view towards it, and one on the map out over the edge', () => {
  const bounds = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, west = { x: -97, z: 20 };
  expect(exitHeading(west, { x: 50, z: 20 }, bounds, true)).toBe(-90);
  expect(exitHeading(west, { x: -97, z: 60 }, bounds, true)).toBeCloseTo(0);
  expect(exitHeading(west, { x: -80, z: 90 }, bounds, false)).toBe(270);
});

it('writes the names of exits on one side clear of one another and inside the map', () => {
  const at = [{ id: 'a', label: 'Botanic Gardens', x: 14, y: 80 }, { id: 'b', label: 'Queenstown', x: 14, y: 82 }, { id: 'c', label: 'Toa Payoh', x: 186, y: 81 }], labels = exitLabels(at, 200, 160);
  expect(Math.abs(labels.get('a')!.y - labels.get('b')!.y)).toBeGreaterThanOrEqual(10);
  expect(labels.get('c')).toMatchObject({ y: 84, anchor: 'end' });
  const corner = [...exitLabels(['Changi', 'Tampines', 'Geylang'].map(label => ({ id: label, label, x: 186, y: 146 })), 200, 160).values()].map(l => l.y);
  expect(Math.max(...corner)).toBeLessThanOrEqual(152); expect(new Set(corner).size).toBe(3);
});
