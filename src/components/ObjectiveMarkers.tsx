import type { FpsHud } from '../game/fps-engine';
import { useWorldSigns } from './view-frame';

/** Signs over the facilities the other side holds. */
export default function ObjectiveMarkers({ hud }: { hud: FpsHud }) {
  const root = useWorldSigns(hud.view, hud.objectiveMarkers, 7);
  return <div ref={root} className="expedition-objective-markers world-signs" aria-label="Enemy facility directions">{hud.objectiveMarkers.map(marker => <div key={marker.id}><div className="expedition-objective-marker" data-objective-id={marker.id}>
    <span className="expedition-objective-arrow world-sign-arrow">↑</span><span className="expedition-objective-arrow world-sign-dot">◆</span><strong>{marker.name}</strong><small>{marker.distance}m · CAPTURE / DESTROY</small>
  </div></div>)}</div>;
}
