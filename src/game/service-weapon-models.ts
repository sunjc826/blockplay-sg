import * as THREE from 'three';
import { buildMachineGun } from './machine-gun-models';
import { buildProxyWeapon } from './proxy-weapon-models';
import { buildM16 } from './m16-model';
import { buildMP5 } from './mp5-model';
import { buildP30 } from './p30-model';
import { buildEnemyWeapon } from './enemy-weapon-models';

/** Authored low-poly silhouettes, not dimensional replicas. Local -Z is forward. */
export function buildServiceWeapon(id: string): THREE.Group | undefined {
  if (id === 'm16-inspired') return buildM16();
  if (id === 'mp5-inspired') return buildMP5();
  if (id === 'ff-oicw-launcher') return buildProxyWeapon('ff-oicw', true, 'launcher').root;
  if (id === 'cc-qts11-launcher') return buildProxyWeapon('cc-qts11', true, 'launcher').root;
  if (id === 'ff-scar-l' || id === 'ff-scar-h' || id === 'ff-longwatch' || id === 'ff-oicw' || id === 'ff-intervention' || id === 'cc-gatekeeper' || id === 'cc-network' || id === 'cc-qts11') return buildProxyWeapon(id, true).root;
  if (id === 'mag-inspired' || id === 'cis50-inspired') return buildMachineGun(id);
  const enemy = buildEnemyWeapon(id); if (enemy) return enemy;
  return id === 'p30-inspired' ? buildP30() : undefined;
}
