import { describe, expect, it } from 'vitest';
import { createVehicle } from './vehicle-rules';
import { createWreckMotion } from './vehicle-wreck-motion';

describe('wreck pose', () => {
  it('leaves a helicopter level when it comes back from a wreck that was already down when first seen', () => {
    const motion = createWreckMotion('helicopter'), heli = createVehicle('helicopter');
    heli.health = 0; motion.baseline(heli);
    for (let i = 0; i < 40; i++) motion.advance(heli, .05);
    expect(Math.abs(motion.pose.roll)).toBeGreaterThan(.2);
    heli.health = 1080; motion.advance(heli, .05);
    expect(motion.pose).toMatchObject({ pitch: 0, roll: 0, lift: 0 });
  });
  it('leaves a hull that burnt here level on its respawn', () => {
    const motion = createWreckMotion('helicopter'), heli = createVehicle('helicopter');
    heli.health = 0; motion.ignite(heli);
    for (let i = 0; i < 40; i++) motion.advance(heli, .05);
    heli.health = 1080; motion.advance(heli, .05);
    expect(motion.pose).toMatchObject({ pitch: 0, roll: 0, lift: 0 });
  });
});
