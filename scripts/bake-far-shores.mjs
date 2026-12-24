// Bakes what each district across the water looks like from the other (src/game/far-shore.ts) into src/game/far-shores/.
// Only what has changed, unless given --all. A build does the same (far-shore-plugin.mjs).
import { bakeFarShores } from './lib/bake-far-shores.mjs';
await bakeFarShores({ all: process.argv.includes('--all') });
