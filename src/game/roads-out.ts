/**
 * How wide the road is where two districts' streets meet at the border (docs/PASSAGES.md). Each street keeps its own
 * width inside its district and comes to this one over the last thirty metres or so (`halfWidth`, kerbed-streets.ts).
 *
 * Plain data (no three.js), and apart from `passages.ts` so that the districts' own layouts can read it.
 */
import type { StreetOut } from './kerbed-streets';
import { WORLD_GATEWAYS, type WorldZoneId } from './world-zones';

/** By the two districts, kerb to kerb in metres. */
const WIDTHS: readonly (readonly [WorldZoneId, WorldZoneId, number])[] = [
  ['bukit-timah', 'toa-payoh', 10],
  ['harbourfront', 'queenstown', 8.4],
  ['toa-payoh', 'bishan', 9],
  ['upper-thomson', 'yishun', 10],
  ['upper-thomson', 'woodlands', 7.4],
  ['upper-thomson', 'bishan', 8],
  ['upper-thomson', 'punggol', 9],
  ['woodlands', 'yishun', 9],
  ['punggol', 'woodlands', 9],
  ['jurong-lake', 'tuas', 10],
  ['punggol', 'changi', 9],
  ['tampines', 'changi', 9],
  ['geylang', 'tampines', 8.4],
  ['geylang', 'changi', 9],
  ['geylang', 'katong-joo-chiat', 6.4],
  ['katong-joo-chiat', 'changi', 10],
  ['little-india', 'kampong-glam', 10],
  ['orchard', 'little-india', 10],
  ['orchard', 'chinatown', 14],
  ['toa-payoh', 'orchard', 10],
  ['queenstown', 'raffles-place', 10],
  ['raffles-place', 'chinatown', 11],
  ['chinatown', 'kampong-glam', 11],
  ['bukit-timah', 'queenstown', 9.4],
  ['jurong-lake', 'queenstown', 8],
  ['orchard', 'botanic-gardens', 12],
  ['bukit-timah', 'botanic-gardens', 8],
  ['kampong-glam', 'geylang', 11],
  ['raffles-place', 'marina-bay', 9.6],
];

/** Where a street runs out into the next district, by the gateway it leaves over. */
export function roadOut(gatewayId: string): StreetOut {
  const gateway = WORLD_GATEWAYS.find(g => g.id === gatewayId), width = gateway && WIDTHS.find(([a, b]) => a === gateway.from && b === gateway.to || b === gateway.from && a === gateway.to)?.[2];
  if (!gateway?.border || !width) throw new Error(`No road leaves over ${gatewayId}`);
  return { axis: gateway.border.axis, direction: gateway.border.direction, x: gateway.position.x, z: gateway.position.z, width };
}
