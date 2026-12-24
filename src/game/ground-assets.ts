import assets from 'virtual:ground-assets';
import { groundAssetsAt } from './baked-ground';

/** Imported for its effect by the page. The simulation's worker is told by the page (sim-remote.ts). */
groundAssetsAt(assets);
