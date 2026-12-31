import * as THREE from 'three';
import type { EquippedWeapon } from './armory-state';

// Marks on the removable box move with it through inspections and belt changes.
const boxMarks: Record<string, [string, string, number]> = {
  'ult-parade': ['PARADE 07', '#888674', .105], 'ult-one-drum': ['03', '#474840', .11],
  'mag-kopi': ['', '#876843', .0495], 'mag-full-shift': ['200', '#4b5942', .0495],
  'cis50-weighbridge': ['25 KG', '#676a60', .078], 'cis50-port': ['PORT 75', '#685e46', .078],
  'mg4-rear-guard': ['II', '#7e6b54', .0312], 'mg4-long-count': ['50 / 100 / 150', '#464744', .0372],
};
export function fitEditionFinish(root: THREE.Object3D, weapon: EquippedWeapon) {
  const id = weapon.equipment.variant, mag = root.getObjectByName(weapon.id + '__magazine');
  const additions: THREE.Object3D[] = [], resources: { dispose(): void }[] = [];
  const add = (parent: THREE.Object3D, mesh: THREE.Mesh, x: number, y: number, z: number) => {
    mesh.position.set(x, y, z); parent.add(mesh); additions.push(mesh);
    resources.push(mesh.geometry, mesh.material as THREE.Material);
    return mesh;
  };
  const block = (parent: THREE.Object3D, colour: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    add(parent, new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: colour, roughness: .8 })), x, y, z);
  function stencil(parent: THREE.Object3D, label: string, background: string, x: number, y: number, z: number, size: number) {
    let map: THREE.CanvasTexture | undefined;
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas'); canvas.width = 192; canvas.height = 96;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = background; ctx.fillRect(0, 0, 192, 96);
        ctx.fillStyle = '#e5dcc6'; ctx.font = 'bold 42px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(label, 96, 48, 174);
        if (!label) { ctx.strokeStyle = '#58402d'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(88, 53, 39, 29, -.25, .3, 5.95); ctx.stroke(); }
        map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; resources.push(map);
      }
    }
    const mat = new THREE.MeshStandardMaterial({ color: map ? '#ffffff' : background, map: map ?? null, side: THREE.DoubleSide, roughness: .82 });
    const mesh = add(parent, new THREE.Mesh(new THREE.PlaneGeometry(size, size / 2), mat), x, y, z);
    mesh.name = 'edition-issue-mark'; mesh.rotation.y = -Math.PI / 2;
  }
  const restore: (() => void)[] = [];
  const boxDepth = id === 'cis50-weighbridge' ? .68 : id === 'mag-full-shift' ? 1.42 : id === 'cis50-port' ? 1.18 : 1;
  if (mag && boxDepth !== 1) {
    // The top connects to the feed. Grow the box down from that fixed point.
    const lid = weapon.id === 'mag-inspired' ? .061 : .078;
    for (const child of mag.children) {
      const y = child.position.y, scale = child.scale.y;
      child.position.y = lid + (y - lid) * boxDepth;
      child.scale.y *= boxDepth;
      restore.push(() => { child.position.y = y; child.scale.y = scale; });
    }
  }
  const boxColour = ({ 'mag-kopi': '#876843', 'mag-full-shift': '#324730', 'mg4-long-count': '#353b39' } as Record<string, string>)[id];
  if (boxColour && mag) mag.traverse(node => {
    if (!(node instanceof THREE.Mesh) || !(node.material instanceof THREE.MeshStandardMaterial) || !/polymer/i.test(node.material.name) || node.material.map) return;
    const original = node.material, coloured = original.clone();
    coloured.color.set(boxColour); node.material = coloured; resources.push(coloured);
    restore.push(() => { node.material = original; });
  });
  if (mag && id === 'mag-full-shift') {
    for (const end of [-1, 1]) block(mag, '#aaa99b', -.0465, -.105, end * .046, .006, .014, .011);
  }
  if (mag && id === 'mg4-rear-guard') {
    for (const z of [-.05, .05]) block(mag, '#b09b79', -.0275, .042, z, .005, .034, .013);
  }
  const mark = boxMarks[id];
  // The Ultimax's drum hangs level with its own middle, which a bigger one carries lower; the boxes are marked at their node.
  if (mag && mark && weapon.id === 'ultimax-inspired') { const size = mag.children[0]?.scale.x ?? 1; stencil(mag, mark[0], mark[1], -.0685 * size, .181 - .068 * size, .028, .052); }
  else if (mag && mark) stencil(mag, mark[0], mark[1], -mark[2], 0, .006, .09);
  if (id === 'sar-three') {
    for (let i = 0; i < 3; i++) block(root, '#dcd7c6', -.0222, .195, .085 + i * .009, .004, .015, .004);
  } else if (id === 'mag-shift') {
    const prism = root.getObjectByName('sight-prism');
    if (prism) block(prism, '#c7c3a4', .025, .321, -.064, .003, .023, .012);
  } else if (id === 'cis50-ferry') {
    for (const side of ['left', 'right']) {
      const leg = root.getObjectByName(weapon.id + '__bipod-' + side + '-splay');
      if (leg) block(leg, '#898c89', 0, -.12, 0, .035, .105, .035);
    }
  } else if (id === 'cis50-port') {
    const prism = root.getObjectByName('sight-prism');
    if (prism) {
      const ring = add(prism, new THREE.Mesh(new THREE.TorusGeometry(.023, .004, 8, 32), new THREE.MeshStandardMaterial({ color: '#807460' })), 0, .398, .098);
      stencil(ring, '2 / 6', '#574e42', -.0235, 0, 0, .021);
    }
  } else if (id === 'xm8-standard-bearer') {
    stencil(root, 'BK', '#d6d5c9', -.0232, .206, .052, .040);
  } else if (id === 'ff-final-authority') {
    block(root, '#7b6d55', 0, .254, .232, .043, .011, .086);
    stencil(root, 'FF 01', '#9c8457', -.0240, .2150, -.055, .044);
  } else if (id.startsWith('cc-bilateral')) {
    // The launcher's own small telescope rides on an arm beside the shared one, clear of its eye line.
    const optic = root.userData.proxyOptic;
    if (optic) {
      const x = .058, inner = optic.radius + .0004, outer = optic.radius + .0036;
      const tube = add(root, new THREE.Mesh(new THREE.LatheGeometry([[inner, -.034], [outer, -.034], [outer + .0014, .034], [inner, .034], [inner, -.034]].map(([r, z]) => new THREE.Vector2(r, z)), 28), new THREE.MeshStandardMaterial({ color: '#384e4a', roughness: .6, metalness: .2 })), x, optic.height, optic.lens - .026);
      tube.rotation.x = Math.PI / 2;
      const front = add(root, new THREE.Mesh(new THREE.CircleGeometry(inner, 28), new THREE.MeshStandardMaterial({ color: '#1c414d', roughness: .14, metalness: .45, side: THREE.DoubleSide })), x, optic.height, optic.lens - .054);
      front.rotation.y = Math.PI;
      block(root, '#232a29', .029, optic.height, optic.lens - .040, .018, .012, .022);
    }
  }
  const primary = id === 'g36-quartermaster' ? mag?.getObjectByName('g36-inspired__config-magazine-30') : undefined;
  const mate = primary?.clone(true);
  if (mate && primary && mag) {
    mate.name = 'quartermaster-mate';
    mate.position.x = primary.position.x + .04;
    mag.add(mate); additions.push(mate);
    // The clamp that holds the pair together.
    block(mate, '#bda365', -.02, -.075, -.003, .018, .022, .058);
  }
  return () => {
    if (primary) primary.position.x = 0;
    restore.forEach(reset => reset());
    additions.forEach(node => node.removeFromParent()); resources.forEach(resource => resource.dispose());
  };
}
