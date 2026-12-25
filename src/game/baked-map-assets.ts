import assets from 'virtual:baked-maps';
import { bakedMapsAt } from './baked-map';

/** Imported for its effect by the page. The simulation's worker is told by the page (sim-remote.ts). */
bakedMapsAt(assets);
