import { expect, it } from 'vitest';
import { MARINA_SHOPPES_LOOK_PLAN } from './marina-shoppes-look';

it('shows the built Shoppes at the corner, now that the finish is built', async () => {
  const corner = MARINA_SHOPPES_LOOK_PLAN.corner!;
  expect(corner.replaces).toBeUndefined();
  const piece = await corner.build();
  expect(piece.name).toBe('Shoppes');
  let windows = 0; piece.traverse(node => { if (node.name.startsWith('Shop windows')) windows++; });
  expect(windows).toBe(3);
});
