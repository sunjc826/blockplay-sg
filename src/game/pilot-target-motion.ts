import type { PilotContact, PilotObservation } from './fps-pilot';

export function observedSpot(o: PilotObservation, contact: PilotContact) {
  const yaw = o.yaw + contact.yawError, pitch = o.pitch + contact.pitchError;
  const flat = contact.distance * Math.cos(pitch);
  return { x: o.position.x - flat * Math.sin(yaw), z: o.position.z - flat * Math.cos(yaw), heightFromEye: contact.distance * Math.sin(pitch) };
}

export interface AimSample {
  spot: ReturnType<typeof observedSpot>; time: number; id: string; weapon: number;
  yawRate: number; firing: boolean;
}

/** Compare consecutive visible samples from the current camera position, so the pilot's own turn or step adds no lead. */
export function sampleTarget(o: PilotObservation, contact: PilotContact, previous?: AimSample) {
  const spot = observedSpot(o, contact);
  const sample: AimSample = { spot, time: o.time, id: contact.id, weapon: o.weapon, yawRate: 0, firing: false };
  const dt = previous ? o.time - previous.time : 0;
  if (!previous || contact.id !== previous.id || o.weapon !== previous.weapon || dt < .035 || dt > .4)
    return { sample, rate: 0, wasFiring: false };

  const oldBearing = Math.atan2(o.position.x - previous.spot.x, o.position.z - previous.spot.z);
  const delta = o.yaw + contact.yawError - oldBearing;
  const rate = Math.atan2(Math.sin(delta), Math.cos(delta)) / dt;
  // A single jump between visible aim points is insufficient evidence of a strafe.
  if (Math.abs(rate) > 3) return { sample, rate: 0, wasFiring: false };
  sample.yawRate = rate;
  const steady = rate * previous.yawRate > 0 && Math.abs(rate) > .01;
  return { sample, rate: steady ? .7 * rate + .3 * previous.yawRate : 0, wasFiring: previous.firing };
}
