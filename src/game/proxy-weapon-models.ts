import type * as THREE from 'three';
import { buildIntervention } from './intervention-model';
import { buildGatekeeper, buildNetwork, buildQts } from './collective-models';
import { buildLongwatch } from './longwatch-model';
import { buildOicw } from './oicw-model';
import { buildScar } from './scar-model';

export type ProxyWeaponId = 'ff-oicw' | 'ff-scar-l' | 'ff-scar-h' | 'ff-longwatch' | 'ff-intervention' | 'cc-gatekeeper' | 'cc-network' | 'cc-qts11';
export interface ProxyWeaponStudy {
  id: ProxyWeaponId; faction: 'freedom-force' | 'collective-cops'; name: string; operator: string;
  /** Family and signature labels shared by the gallery and cargo rewards. */
  familyLabel?: string; variantLabel?: string;
  reference: string; referenceUrl: string; silhouette: string; interpretation: string;
}
/** Design-gallery metadata. All eight weapons have live cargo variants. */
export const PROXY_WEAPONS: readonly ProxyWeaponStudy[] = [
  { id: 'ff-oicw', faction: 'freedom-force', name: 'Peace Offering · Escalation Clause', familyLabel: 'Peace Offering', variantLabel: 'Escalation Clause', operator: 'Lancer · experimental option', reference: 'XM29 OICW', referenceUrl: 'https://commons.wikimedia.org/wiki/File:Oicw_separated.jpg', silhouette: 'Stacked rifle and launcher muzzles, a bulky integrated upper body, a large sight housing and separate forward/rear feed silhouettes.', interpretation: 'Peace Offering is the family label; Escalation Clause is its signature variant. Traced from side photographs of the XM29, in Freedom Force sand with a dark sight and steel blue marks. The cargo version has a Mythic rifle and a separately fed impact launcher, selected with U or the mode button. The gallery shows its exterior.' },
  { id: 'ff-scar-l', faction: 'freedom-force', name: 'Soft Power · Foreign Aid', familyLabel: 'Soft Power', variantLabel: 'Foreign Aid', operator: 'Lancer · option', reference: 'FN SCAR-L', referenceUrl: 'https://fnherstal.com/en/defence/portable-weapons/fn-scar-l-mk2/', silhouette: 'Compact SCAR-family upper, curved narrow magazine, folding-style cheek-rest stock and a small reflex sight.', interpretation: 'Soft Power is the family label; Foreign Aid is its signature variant. Sand and bone furniture, a single amber marker and an open lower stock notch identify the smaller member of the pair.' },
  { id: 'ff-scar-h', faction: 'freedom-force', name: 'Hard Power · Strings Attached', familyLabel: 'Hard Power', variantLabel: 'Strings Attached', operator: 'Wayfinder · option', reference: 'FN SCAR-H', referenceUrl: 'https://fnherstal.com/en/defence/portable-weapons/fn-scar-h-mk2/', silhouette: 'Broader and longer SCAR-family receiver, deeper magazine well, wider straight magazine and a compact prism optic.', interpretation: 'Hard Power is the family label; Strings Attached is its signature variant. Twin amber markers and the same folding-style stock connect it to Soft Power. Smart Power remains the separate precision study with its long scope and bipod.' },
  { id: 'ff-longwatch', faction: 'freedom-force', name: 'Smart Power · Targeted Assistance', familyLabel: 'Smart Power', variantLabel: 'Targeted Assistance', operator: 'Wayfinder', reference: 'FN Mk 20 / SCAR 20S', referenceUrl: 'https://fnamerica.com/press-releases/fn-announces-release-fn-scar-20s-precision-rifle/', silhouette: 'Long monolithic upper, adjustable precision stock, short box magazine, large scope and folded bipod.', interpretation: 'Smart Power is the family label; Targeted Assistance is its signature variant. Traced from the maker’s side photograph of the SCAR 20S, in sand with dark hardware and small blue marks. The cargo rifle has a live 2×/4× scope and twenty-round magazines; the gallery scope and folded bipod are static art.' },
  { id: 'ff-intervention', faction: 'freedom-force', name: 'Foreign Intervention', operator: 'Wayfinder · precision option', reference: 'CheyTac M200 Intervention', referenceUrl: 'https://cheytac.com/precision-firearms/m200-intervention-sniper-rifle/', silhouette: 'Long exposed barrel, round fore-end, open under-barrel carry handle, twin stock rods, large scope, bipod and rear monopod.', interpretation: 'An original M200-inspired exterior in Freedom Force sand, bone and steel blue. The exposed barrel, tubular fore-end and open stock distinguish it from Smart Power in grayscale. The Mythic cargo version uses a manual bolt cycle, a variable 3–12× scope and separate .408 magazines. The display name is Foreign Intervention.' },
  { id: 'cc-gatekeeper', faction: 'collective-cops', name: 'Strong Objection No. 496 · Final Warning No. 497', familyLabel: 'Strong Objection No. 496', variantLabel: 'Final Warning No. 497', operator: 'Bastion', reference: 'QBZ-95 family', referenceUrl: 'https://date.army.gov.au/equipment/qbz-95', silhouette: 'Bullpup action and curved magazine behind the grip, open raised carry handle and a short ribbed fore-end.', interpretation: 'Strong Objection No. 496 is the family label; Final Warning No. 497 is its signature variant. Traced from a museum’s QBZ-95-1. Graphite with small jade and cinnabar marks. The open carry handle distinguishes the silhouette from the SAR 21’s integrated scope housing.' },
  { id: 'cc-network', faction: 'collective-cops', name: 'Consensus Builder · Unanimous Vote', familyLabel: 'Consensus Builder', variantLabel: 'Unanimous Vote', operator: 'Conductor', reference: 'QBZ-191 family', referenceUrl: 'https://eng.chinamil.com.cn/CHINA_209163/WeaponryEquipment/News_209182/15962288.html', silhouette: 'Conventional forward magazine, long flat upper rail, stepped telescoping stock and angular observation optic.', interpretation: 'Consensus Builder is the family label; Unanimous Vote is its signature variant. Traced from a photograph of the QBZ-191. Graphite metal and furniture and a jade casing on its sight suit Conductor’s coordination role.' },
  { id: 'cc-qts11', faction: 'collective-cops', name: 'Win-Win Cooperation · Mutual Benefit', familyLabel: 'Win-Win Cooperation', variantLabel: 'Mutual Benefit', operator: 'Conductor · experimental option', reference: 'QTS-11 integrated combat system', referenceUrl: 'https://news.cctv.com/2018/05/17/ARTImlq4JrQyBg9bmY4Lh44O180517.shtml', silhouette: 'A short launcher barrel over a long rifle barrel, one deep shell, a bolt handle at the stock and a rangefinder box under the sight.', interpretation: 'Win-Win Cooperation is the family label; Mutual Benefit is its signature variant. Collective Corps’ counterpart to Peace Offering, in graphite with jade and cinnabar marks, traced from photographs of both its sides. The bolt handle, stepped shell and tall sight distinguish it in grayscale. The cargo version has rifle and launcher modes; no targeting or airburst behavior is attached.' },
];

export interface ProxyWeaponModel {
  root: THREE.Group;
  sockets: Readonly<Record<'grip' | 'foregrip' | 'magazine' | 'muzzle', THREE.Object3D> & { launcherMuzzle?: THREE.Object3D; launcherMagazine?: THREE.Object3D }>;
  dispose(): void;
}
export function buildProxyWeapon(id: ProxyWeaponId, playable = false, mode: 'rifle' | 'launcher' = 'rifle'): ProxyWeaponModel {
  const study = PROXY_WEAPONS.find(candidate => candidate.id === id);
  if (!study) throw new Error('Unknown proxy weapon study.');
  switch (id) {
    case 'ff-scar-l': case 'ff-scar-h': return buildScar(study, playable);
    case 'ff-intervention': return buildIntervention(study, playable);
    case 'ff-longwatch': return buildLongwatch(study, playable);
    case 'ff-oicw': return buildOicw(study, playable, mode);
    case 'cc-gatekeeper': return buildGatekeeper(study, playable);
    case 'cc-network': return buildNetwork(study, playable);
    case 'cc-qts11': return buildQts(study, playable, mode);
  }
}
