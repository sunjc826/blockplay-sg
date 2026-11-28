import { describe, expect, it } from 'vitest';
import { createPlayerPilot, localPilotPlanner, MAX_PILOT_MOUSE_DELTA, normalizePilotAction, PILOT_RECOVERY_QUIET, type PilotObservation } from './fps-pilot';
import { turnFpsLook } from './fps-pointer';
import { movementInput } from './fps-rules';
import * as THREE from 'three';
import { visiblePilotContacts } from './fps-pilot-perception';
import { dropCompensation, HITSCAN } from './fps-ballistics';
const observation = (patch: Partial<PilotObservation> = {}): PilotObservation => ({
  time: 1, alive: true, health: 100, maxHealth: 100, armor: 0, magazine: 30, reserve: 120, reloading: false, aiming: false, weapon: 0,
  position: { x: 0, z: 0 }, yaw: 0, pitch: 0, contacts: [], waypoints: [], lootPrompt: '', travelPrompt: '', ballistics: HITSCAN, ...patch,
});

describe('pilot recovery during a safe lull', () => {
  const contact = { id: 'enemy', yawError: 0, pitchError: 0, angularRadius: .02, distance: 20 };
  const wounded = (patch: Partial<PilotObservation> = {}) => observation({ health: 50, supplies: [{ kind: 'food', health: 60, seconds: 3.1 }, { kind: 'first-aid', health: 75, seconds: 4.4 }], ...patch });
  const settle = (pilot: ReturnType<typeof createPlayerPilot>, input = wounded()) => {
    pilot.decide(input);
    return pilot.decide({ ...input, time: input.time + PILOT_RECOVERY_QUIET });
  };
  it('waits for a sustained lull, then eats and stays still through the use', () => {
    const pilot = createPlayerPilot(), input = wounded();
    expect(pilot.decide(input).action.useSupply).toBeUndefined();
    expect(pilot.decide({ ...input, time: 4.9 }).action.useSupply).toBeUndefined();
    expect(pilot.decide({ ...input, time: 5 }).action).toMatchObject({ useSupply: 'food', crouch: true, fire: false, forward: false, sprint: false });
    // Even after the effect commits, keep hands still until putting it away finishes.
    expect(pilot.decide({ ...input, time: 5.1, health: 100, usingSupply: true }).action).toMatchObject({ crouch: true, cancelSupply: false, forward: false, reload: false, fire: false });
    expect(pilot.decide({ ...input, time: 8.5, health: 100 }).action.forward).toBe(true);
  });
  it('chooses first aid for a serious wound and a smaller dressing for a lighter one', () => {
    expect(settle(createPlayerPilot(), wounded({ health: 25 })).action.useSupply).toBe('first-aid');
    expect(settle(createPlayerPilot(), wounded({ health: 75, supplies: [{ kind: 'bandage', health: 25, seconds: 2.7 }, { kind: 'first-aid', health: 75, seconds: 4.4 }] })).action.useSupply).toBe('bandage');
    expect(settle(createPlayerPilot(), wounded({ health: 10 })).action.useSupply).toBe('first-aid');
  });
  it.each(['contacts', 'underThreat', 'health', 'armor'] as const)('restarts the quiet period after %s signals combat', signal => {
    const pilot = createPlayerPilot(), input = wounded({ armor: 40 });
    settle(pilot, input);
    const threat = { ...input, time: 6, ...(signal === 'contacts' ? { contacts: [contact] } : signal === 'underThreat' ? { underThreat: true } : signal === 'health' ? { health: 40 } : { armor: 20 }) };
    expect(pilot.decide(threat).action.useSupply).toBeUndefined();
    const quiet = { ...threat, contacts: [], underThreat: false, time: 9.9 };
    expect(pilot.decide(quiet).action.useSupply).toBeUndefined();
    expect(pilot.decide({ ...quiet, time: 10 }).action.useSupply).toBe('food');
  });
  it('puts treatment away immediately on a threat, even before a shot can align', () => {
    const pilot = createPlayerPilot(); settle(pilot);
    expect(pilot.decide(wounded({ time: 5.1, usingSupply: true, contacts: [{ ...contact, yawError: .4 }] })).action).toMatchObject({ cancelSupply: true, fire: false });
    expect(pilot.decide(wounded({ time: 5.2, usingSupply: true, underThreat: true })).action.cancelSupply).toBe(true);
  });
  it('does not spend supplies on a graze, without inventory, while reloading or while dead', () => {
    for (const input of [wounded({ health: 95 }), wounded({ supplies: [] }), wounded({ reloading: true }), wounded({ alive: false })]) {
      expect(settle(createPlayerPilot(), input).action.useSupply).toBeUndefined();
    }
  });
  it('resets its safety estimate on takeover and recovers with a strategic travel plan too', () => {
    const pilot = createPlayerPilot({ chooseGoal: () => 'travel', preferredWaypoint: () => 'exit' });
    expect(settle(pilot).action.useSupply).toBe('food');
    pilot.reset();
    expect(pilot.decide(wounded({ time: 20 })).action.useSupply).toBeUndefined();
    expect(pilot.decide(wounded({ time: 24 })).action.useSupply).toBe('food');
  });
  it('permits only healing slot intents and a boolean cancellation', () => {
    expect(normalizePilotAction({ useSupply: 'first-aid', cancelSupply: true })).toMatchObject({ useSupply: 'first-aid', cancelSupply: true });
    expect(normalizePilotAction({ useSupply: 'grant-health', cancelSupply: 'yes' } as never)).toMatchObject({ cancelSupply: false });
    expect(normalizePilotAction({ useSupply: 'grant-health' } as never)).not.toHaveProperty('useSupply');
  });
});
describe('player pilot rules', () => {
  it('reacts to visible contacts, stops firing when they disappear, and reacquires with a delay', () => {
    const pilot = createPlayerPilot(), contact = { id: 'visible-1', yawError: 0, pitchError: 0, angularRadius: .02, distance: 20 };
    expect(pilot.decide(observation({ contacts: [contact] })).action.fire).toBe(false);
    expect(pilot.decide(observation({ time: 1.4, contacts: [contact] })).action.fire).toBe(true);
    expect(pilot.decide(observation({ time: 1.5 })).action.fire).toBe(false);
    expect(pilot.decide(observation({ time: 1.6, contacts: [contact] })).action.fire).toBe(false);
    expect(pilot.decide(observation({ alive: false })).action.fire).toBe(false);
  });
  it('reloads through a button intent without fabricating rounds', () => {
    const input = observation({ magazine: 0 }), before = structuredClone(input);
    expect(createPlayerPilot().decide(input).action.reload).toBe(true);
    expect(input).toEqual(before);
    expect(createPlayerPilot().decide(observation({ magazine: 0, reloading: true })).action.reload).toBe(false);
  });
  it('uses HUD waypoints for resupply and requires a checkpoint prompt for travel', () => {
    const waypoint = { id: 'exit', x: 0, z: -20, kind: 'checkpoint' as const };
    const travel = observation({ waypoints: [waypoint] });
    expect(localPilotPlanner.chooseGoal(travel)).toBe('travel');
    expect(createPlayerPilot().decide(travel).action).toMatchObject({ forward: true, travel: false });
    expect(createPlayerPilot().decide({ ...travel, travelPrompt: 'T · Travel' }).action.travel).toBe(true);
    expect(localPilotPlanner.chooseGoal(observation({ health: 20 }))).toBe('resupply');
  });
  it('bounds action deltas and strips unknown engine commands', () => {
    const action = normalizePilotAction({ lookX: Infinity, lookY: 5000, fire: true, teleport: { x: 100 }, health: 1000 } as never);
    expect(action.lookX).toBe(0); expect(action.lookY).toBe(MAX_PILOT_MOUSE_DELTA);
    expect(action).not.toHaveProperty('teleport'); expect(action).not.toHaveProperty('health');
  });
  it('resets target memory when control is handed back', () => {
    const pilot = createPlayerPilot(), input = observation({ contacts: [{ id: 'target', yawError: 0, pitchError: 0, angularRadius: .03, distance: 20 }] });
    pilot.decide(input); expect(pilot.decide({ ...input, time: 2 }).action.fire).toBe(true);
    pilot.reset(); expect(pilot.decide({ ...input, time: 3 }).action.fire).toBe(false);
  });
});

it('lines up before ADS and holds the sight through a brief transition without firing blindly', () => {
  const pilot = createPlayerPilot(), contact = { id: 'target', yawError: .2, pitchError: 0, angularRadius: .03, distance: 20 };
  expect(pilot.decide(observation({ contacts: [contact] })).action.aim).toBe(false);
  expect(pilot.decide(observation({ time: 1.1, contacts: [{ ...contact, yawError: 0 }] })).action.aim).toBe(true);
  expect(pilot.decide(observation({ time: 1.2, aiming: true })).action).toMatchObject({ aim: true, fire: false });
  expect(pilot.decide(observation({ time: 1.3, aiming: true, contacts: [{ ...contact, id: 'peripheral', yawError: .5 }] })).action).toMatchObject({ aim: true, fire: false, lookX: 0 });
  expect(pilot.decide(observation({ time: 1.8, aiming: true })).action.aim).toBe(false);
  expect(pilot.decide(observation({ time: 1.9, contacts: [{ ...contact, yawError: 0 }] })).action.aim).toBe(false);
  expect(pilot.decide(observation({ time: 2.4, contacts: [{ ...contact, yawError: 0 }] })).action).toMatchObject({ aim: false, fire: true });
});

it('walks past unusable medical supplies instead of repeatedly pressing pickup', () => {
  const input = observation({ lootPrompt: 'E · Medical supplies', waypoints: [{ id: 'medical', kind: 'medical', x: 1, z: 0 }] });
  expect(createPlayerPilot().decide(input).action.interact).toBe(false);
  expect(createPlayerPilot().decide({ ...input, health: 30 }).action.interact).toBe(true);
});

describe('ballistic aim compensation', () => {
  const arcade = { velocity: 350, drop: 25 };
  // A small angular target: big ones stay inside the firing cone even uncompensated.
  const contact = (distance: number) => ({ id: 'far-1', yawError: 0, pitchError: 0, angularRadius: .008, distance });
  it('aims straight at a target when the round does not drop', () => {
    const action = createPlayerPilot().decide(observation({ contacts: [contact(120)] })).action;
    expect(action.lookY).toBeCloseTo(0, 12);
  });
  it('raises the aim for a dropping round, and more so with range', () => {
    const near = createPlayerPilot().decide(observation({ contacts: [contact(30)], ballistics: arcade })).action;
    const far = createPlayerPilot().decide(observation({ contacts: [contact(120)], ballistics: arcade })).action;
    // Negative lookY pitches the view up, so the muzzle sits above the sight line.
    expect(near.lookY!).toBeLessThan(0); expect(far.lookY!).toBeLessThan(near.lookY!);
  });
  it('holds fire while pointing straight at a distant target it would shoot under', () => {
    const pilot = createPlayerPilot(), shot = observation({ contacts: [contact(120)], ballistics: arcade });
    pilot.decide(shot);
    expect(pilot.decide({ ...shot, time: 2 }).action.fire).toBe(false);
  });
  it('fires once the compensated aim is on, which is off-centre by the hold-over', () => {
    const pilot = createPlayerPilot();
    const compensated = observation({ contacts: [{ ...contact(120), pitchError: -dropCompensation(120, arcade) }], ballistics: arcade });
    pilot.decide(compensated);
    expect(pilot.decide({ ...compensated, time: 2 }).action.fire).toBe(true);
  });
});

it('dodges an audible grenade before engaging or eating, and stops a supply', () => {
 const p = createPlayerPilot();
 const decision = p.decide(observation({ health: 40, usingSupply: true, grenades: [{ x: 2, z: 0, radius: 8, remaining: 1 }], contacts: [{ id: 'seen', yawError: 0, pitchError: 0, angularRadius: .03, distance: 10 }] }));
 expect(decision.status).toBe('Dodging a live grenade'); expect(decision.action).toMatchObject({ left: true, sprint: true, cancelSupply: true, fire: false });
});

it('returns to an ammo station when every carried gun is dry, then resupplies even with visible targets', () => {
  const pilot = createPlayerPilot();
  const dry = observation({ magazine: 0, reserve: 0, availableWeapons: [], contacts: [{ id: 'target', yawError: 0, pitchError: 0, angularRadius: .02, distance: 20 }], waypoints: [{ id: 'range-resupply', x: 0, z: -10, kind: 'ammo' }] });
  expect(pilot.decide(dry).status).toBe('Returning for ammunition');
  expect(pilot.decide({ ...dry, time: 2, position: { x: 0, z: -8 }, lootPrompt: 'E · Range resupply' }).action.interact).toBe(true);
});

it.each([false, true])('tracks a covered opponent without firing or snapping, with aimbot %s', aimbot => {
  const pilot = createPlayerPilot(undefined, 'Expert', aimbot);
  const hidden = { id:'behind-wall', distance:16, angularRadius:.02, yawError:.2, pitchError:.05 };
  for (const time of [1, 1.3, 2]) {
    const decision = pilot.decide(observation({time}), [hidden]);
    expect(decision.action.fire).toBe(false);
    expect(decision.snapAim).toBeUndefined();
    expect(decision.action.lookX!).toBeLessThan(0);
  }
  const visible = { ...hidden, id:'outside', yawError:0, pitchError:0 };
  expect(pilot.decide(observation({time:2.2, contacts:[visible]}), [hidden]).status).toBe('Engaging visible target');
  expect(pilot.decide(observation({time:2.5, contacts:[visible]}), [hidden]).action.fire).toBe(true);
  expect(pilot.decide(observation({time:2.6}), [visible]).action.fire).toBe(false);
  expect(pilot.decide(observation({time:2.7})).status).toBe('Scanning and patrolling');
});

it.each([[20,0],[-20,0],[0,20],[0,-20],[15,15]])('makes sustained route progress toward (%i, %i) while tracking a covered opponent', (x,z) => {
  const pilot = createPlayerPilot();
  const route = observation({waypoints:[{id:'exit',kind:'checkpoint',x,z}]});
  const hidden = {id:'opponent',distance:25,angularRadius:.02,yawError:0,pitchError:0};
  let yaw = .4;
  for (let tick = 0; tick < 50; tick++) {
    // The covered contact stays at a different bearing as the pilot walks.
    hidden.yawError = Math.atan2(route.position.x, 25 + route.position.z) - yaw;
    const {action} = pilot.decide({...route,yaw,time:tick / 10},[hidden]);
    expect(action.fire).toBe(false);
    yaw = turnFpsLook(yaw, 0, action.lookX!, 0, false).yaw;
    const step = movementInput(Number(action.forward) - Number(action.backward), Number(action.right) - Number(action.left), yaw, 2, .1);
    route.position.x += step.x; route.position.z += step.z;
  }
  expect(Math.hypot(x - route.position.x, z - route.position.z)).toBeLessThan(Math.hypot(x,z) - 9);
  expect(pilot.decide({...route,time:5,travelPrompt:'T · Cross'},[hidden]).action.travel).toBe(true);
});

it('recovers from a blocked sidestep and can reload while the opponent stays covered', () => {
  const pilot = createPlayerPilot();
  const hidden = [{id:'opponent',distance:12,angularRadius:.02,yawError:0,pitchError:0}];
  let escaped = false;
  for (let tick = 0; tick < 18; tick++) {
    const {action} = pilot.decide(observation({time:tick / 10}),hidden);
    escaped ||= action.callout === 'stuck' && action.backward === true;
    expect(action.fire).toBe(false);
  }
  expect(escaped).toBe(true);
  expect(pilot.decide(observation({time:2,magazine:3}),hidden).action.reload).toBe(true);
});

it('steps out from behind a wall without a waypoint and acquires the opponent once visible', () => {
  const pilot = createPlayerPilot(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65,1,.08,200);
  const material = new THREE.MeshBasicMaterial();
  const wall = new THREE.Mesh(new THREE.BoxGeometry(3,3,.5),material);
  const actor = new THREE.Mesh(new THREE.BoxGeometry(1,2,1),material);
  wall.position.z = -6; actor.position.z = -12; scene.add(wall,actor);
  const opponent = {id:'opponent',root:actor,points:[actor.position],radius:.3};
  let exposed = false;
  for (let tick = 0; tick < 50; tick++) {
    const covered: ReturnType<typeof visiblePilotContacts> = [];
    const contacts = visiblePilotContacts(camera,scene,[opponent],undefined,covered);
    const {action,status} = pilot.decide(observation({time:tick / 10,position:camera.position,yaw:camera.rotation.y,contacts}),covered);
    if (contacts.length) { expect(status).toBe('Engaging visible target'); exposed = true; break; }
    expect(covered).toHaveLength(1);
    expect(action.fire).toBe(false);
    camera.rotation.y = turnFpsLook(camera.rotation.y,0,action.lookX!,0,false).yaw;
    const step = movementInput(Number(action.forward) - Number(action.backward), Number(action.right) - Number(action.left), camera.rotation.y, 2, .1);
    camera.position.x += step.x; camera.position.z += step.z;
  }
  expect(exposed).toBe(true);
  wall.geometry.dispose(); actor.geometry.dispose(); material.dispose();
});

describe('visible strafing opponents', () => {
  it.each([-1, 1])('leads a sustained strafe in direction %i and holds fire between ticks', sign => {
    const pilot = createPlayerPilot(undefined, 'Expert');
    let yaw = 0, aiming = false;
    for (let tick = 0; tick < 16; tick++) {
      const time = tick / 10, bearing = sign * time * .34;
      const contact = { id: 'runner', distance: 40, angularRadius: .012, yawError: bearing - yaw, pitchError: 0 };
      const { action } = pilot.decide(observation({ time, yaw, aiming, contacts: [contact], ballistics: { velocity: 200, drop: 0 } }));
      yaw = turnFpsLook(yaw, 0, action.lookX!, 0, aiming).yaw;
      aiming = !!action.aim;
      if (tick >= 4) {
        expect(action.fire).toBe(true);
        // A round released halfway through this input tick reaches the visible runner.
        const atImpact = bearing + sign * .34 * (.05 + .2);
        expect(Math.abs(yaw - atImpact)).toBeLessThan(contact.angularRadius);
      }
    }
    expect(pilot.decide(observation({ time: 1.6, yaw, contacts: [] })).action.fire).toBe(false);
  });
  it('drops the firing hold on a wide miss, occlusion, a target switch or a reload', () => {
    const pilot = createPlayerPilot(undefined, 'Expert');
    const c = { id:'first', distance:20, angularRadius:.02, yawError:0, pitchError:0 };
    const tick = (time:number, patch:Partial<PilotObservation> = {}) => pilot.decide(observation({ time, contacts:[c], ...patch })).action.fire;
    expect(tick(0)).toBe(false);
    expect(tick(.2)).toBe(true);
    expect(tick(.3, {contacts:[{...c, yawError:.02}]})).toBe(true);
    expect(tick(.4, {contacts:[{...c, yawError:-.3}]})).toBe(false);
    expect(tick(.5, {contacts:[]})).toBe(false);
    expect(tick(.6, {contacts:[{...c,id:'second'}]})).toBe(false);
    expect(tick(.8, {reloading:true})).toBe(false);
  });
  it('cancels camera rotation and observer movement when estimating a visible strafe', () => {
    const pilot = createPlayerPilot(undefined, 'Expert', true);
    for (let tick = 0; tick < 5; tick++) {
      const x = tick, yaw = tick * .04, bearing = Math.atan2(x, 20);
      const c = { id:'stationary', distance:Math.hypot(x,20), angularRadius:.02, yawError:bearing-yaw, pitchError:0 };
      const decision = pilot.decide(observation({ time:tick/10, yaw, position:{x,z:0}, contacts:[c], ballistics:{velocity:100,drop:0} }));
      expect(decision.snapAim?.yaw).toBeCloseTo(c.yawError, 8);
    }
  });
});

describe('streamer reactions to incoming fire', () => {
  const route = observation({ waypoints: [{ id: 'exit', kind: 'checkpoint', x: 0, z: -20 }] });
  it.each([['Expert', 2], ['Practiced', 4], ['Rookie', 7]] as const)(
    '%s breaks off its route at tick %i, turns to the hit, then resumes its route',
    (skill, firstTick) => {
      const pilot = createPlayerPilot(undefined, skill, true);
      let yaw = 0, checked = false, resumed = false;
      pilot.noticeShot!(Math.PI / 2, 0);
      for (let tick = 0; tick < 40; tick++) {
        const { status, action, snapAim } = pilot.decide({ ...route, time: tick / 10, yaw });
        expect(action.fire).toBe(false);
        expect(snapAim).toBeUndefined();
        if (tick < firstTick) {
          expect(action).toMatchObject({ forward: true, sprint: true });
        } else if (status === 'Checking incoming fire') {
          checked = true;
          expect(action).toMatchObject({ forward: false, sprint: false, aim: false, travel: false });
          expect(action.lookX!).toBeLessThanOrEqual(0);
          expect(Math.abs(action.lookX!)).toBeLessThanOrEqual(MAX_PILOT_MOUSE_DELTA);
        } else {
          expect(checked).toBe(true);
          expect(status).toBe('Following planned route');
          expect(yaw).toBeCloseTo(Math.PI / 2, 1);
          resumed = true;
          break;
        }
        yaw = turnFpsLook(yaw, 0, action.lookX!, 0, false).yaw;
      }
      expect(resumed).toBe(true);
    },
  );
  it('finishes an active turn when frames are sparse', () => {
    const pilot = createPlayerPilot(undefined, 'Expert');
    pilot.noticeShot!(-1.7, 0);
    let yaw = 0;
    for (let tick = 1; tick <= 9; tick++) {
      const decision = pilot.decide({ ...route, time: tick * 1.25 + (tick >= 4 ? 4 : 0), yaw });
      expect(decision.status).toBe('Checking incoming fire');
      yaw = turnFpsLook(yaw, 0, decision.action.lookX!, 0, false).yaw;
    }
    expect(yaw).toBeCloseTo(-1.7, 1);
  });
  it('keeps the first recognition time and takes the short turn to the latest bearing', () => {
    const pilot = createPlayerPilot(undefined, 'Rookie');
    pilot.noticeShot!(0, 1);
    pilot.noticeShot!(-Math.PI + .15, 1.6);
    const input = { ...route, yaw: Math.PI - .15 };
    expect(pilot.decide({ ...input, time: 1.65 }).status).toBe('Following planned route');
    const reaction = pilot.decide({ ...input, time: 1.71 });
    expect(reaction.status).toBe('Checking incoming fire');
    expect(reaction.action.lookX!).toBeLessThan(0);
  });
  it('releases the old target and engages a visible contact on the hit bearing', () => {
    const pilot = createPlayerPilot(undefined, 'Expert');
    const other = { id: 'other', yawError: 0, pitchError: 0, angularRadius: .02, distance: 20 };
    const shooter = { ...other, id: 'shooter', yawError: -.4 };
    pilot.decide({ ...route, contacts: [other] });
    pilot.noticeShot!(-1, 1);
    expect(pilot.decide({ ...route, time: 1.2, contacts: [other] }).action).toMatchObject({ fire: false, aim: false });
    const acquired = pilot.decide({ ...route, time: 1.3, yaw: -.6, contacts: [other, shooter] });
    expect(acquired.status).toBe('Engaging visible target');
    expect(acquired.action.lookX!).toBeGreaterThan(0);
    expect(pilot.decide({ ...route, time: 1.6, yaw: -1, contacts: [{ ...shooter, yawError: 0 }] }).action.fire).toBe(true);
  });
  it('dodges a grenade first and discards old hits after expiry or takeover', () => {
    const pilot = createPlayerPilot(undefined, 'Expert');
    pilot.noticeShot!(-1, 1);
    const grenades = [{ x: 1, z: 0, radius: 4, remaining: 1 }];
    expect(pilot.decide({ ...route, time: 1.2, grenades }).status).toBe('Dodging a live grenade');
    expect(pilot.decide({ ...route, time: 1.3 }).action.lookX!).toBeGreaterThan(0);
    expect(pilot.decide({ ...route, time: 5.4 }).action.forward).toBe(true);
    pilot.noticeShot!(1, 6);
    pilot.reset();
    expect(pilot.decide({ ...route, time: 7 }).action.forward).toBe(true);
  });
});

it('varies tracking and first-shot timing with playing skill while keeping the default handling', () => {
  const contact = {id:'target', yawError:.06, pitchError:0, angularRadius:.02, distance:10};
  const response = (skill?: 'Rookie' | 'Practiced' | 'Expert') => {
    const pilot = createPlayerPilot(undefined, skill);
    const turn = pilot.decide(observation({contacts:[contact]})).action.lookX!;
    const fire = [1.2, 1.4, 1.8].map(time => pilot.decide(observation({time, contacts:[{...contact,yawError:0}]})).action.fire);
    return {turn:Math.abs(turn), fire};
  };
  const rookie = response('Rookie'), practiced = response('Practiced'), expert = response('Expert');
  expect(rookie.turn).toBeLessThan(practiced.turn);
  expect(expert.turn).toBeGreaterThan(practiced.turn);
  expect(rookie.fire).toEqual([false,false,true]);
  expect(practiced.fire).toEqual([false,true,true]);
  expect(expert.fire).toEqual([true,true,true]);
  expect(response()).toEqual(practiced);
});

it.each(['Rookie','Practiced','Expert'] as const)('snaps to visible contacts and fires on alignment independently of %s skill', skill => {
  const pilot = createPlayerPilot(undefined, skill, true);
  const contact = {id:'visible',yawError:.65,pitchError:.06,angularRadius:.02,distance:20};
  const shot = observation({contacts:[contact]});
  expect(pilot.decide(shot)).toMatchObject({snapAim:{yaw:.65,pitch:.06},action:{fire:false}});
  const linedUp = observation({contacts:[{...contact, yawError:0, pitchError:0}]});
  expect(pilot.decide(linedUp).action.fire).toBe(true);
  expect(pilot.decide({...shot, aiming:true, contacts:[{...contact,id:'next-visible'}]}).snapAim).toBeDefined();
  expect(createPlayerPilot(undefined, skill).decide(linedUp).action.fire).toBe(false);
  for (const input of [observation(), {...shot,alive:false}, {...shot,reloading:true}, {...shot,magazine:0}]) {
    const decision = pilot.decide(input);
    expect(decision.snapAim).toBeUndefined();
    expect(decision.action.fire).toBe(false);
  }
});
