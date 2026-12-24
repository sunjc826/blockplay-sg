import { bakeFarShores } from './lib/bake-far-shores.mjs';

/** Bakes again, before a build, any far shore whose district was changed without it. What it writes is to be committed. */
export default function farShorePlugin() {
  let building = false;
  return {
    name: 'blockplay-far-shores',
    configResolved(config) { building = config.command === 'build'; },
    async buildStart() {
      if (!building) return;
      const changed = await bakeFarShores();
      if (changed.length) this.warn(`Baked again: ${changed.join(', ')}. Commit src/game/far-shores/, or every build does this.`);
    },
  };
}
