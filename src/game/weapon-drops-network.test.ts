import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { createArenaRuntime } from './arena-runtime';
import type { ArenaInput } from './arena-rules';
import type { LanSession } from './lan-peer';
import type { LivePropSite } from './live-props';

afterEach(() => vi.useRealTimers());
function match(liveProps?: LivePropSite[]) {
  vi.useFakeTimers();
  const handlers = [new Set<(from: string, p: unknown) => void>(), new Set<(from: string, p: unknown) => void>()];
  const deliver = (i: number, from: string, p: unknown) => handlers[i].forEach(cb => cb(from, structuredClone(p)));
  const sessions = [0,1].map(i => ({ id: i ? 'guest' : 'host', name: i ? 'Guest' : 'Host', role: i ? 'guest' : 'host',
    send: (p: unknown) => deliver(1-i, i ? 'guest' : 'host', p),
    subscribe: (cb: (from: string, p: unknown) => void) => { handlers[i].add(cb); return () => { handlers[i].delete(cb); }; },
    getPeers: () => [{ id: i ? 'host' : 'guest', name: 'Peer' }], onPeers: () => () => {}, close() {},
  })) as LanSession[];
  const environment = { bounds: { minX:-50,maxX:50,minZ:-50,maxZ:50 }, spawns: [{x:0,z:0},{x:0,z:-8}],
    move: (p: {x:number;z:number}, dx:number,dz:number) => ({x:p.x+dx,z:p.z+dz}), ...(liveProps && { liveProps }) };
  const host = createArenaRuntime({ scene: new THREE.Scene(), session: sessions[0], botCount:0, obstacles:[], environment });
  const guest = createArenaRuntime({ scene: new THREE.Scene(), session: sessions[1], botCount:0, obstacles:[], environment });
  const input: ArenaInput = { x:0,y:1.75,z:0,yaw:0,pitch:0,weapon:0,playing:true };
  let h=host.update(.05,input), g=guest.update(.05,input);
  const step = (count=1) => { for(let i=0;i<count;i++) { h=host.update(.05,{...h.self!,playing:true});g=guest.update(.05,{...g.self!,playing:true});vi.advanceTimersByTime(50); } };
  return { host, guest, step, deliver, get h() { return h; }, get g() { return g; },
    move(hostZ: number, guestZ: number) {
      h=host.update(.05,{...h.self!,z:hostZ,playing:true});
      g=guest.update(.05,{...g.self!,z:guestZ,playing:true});
      vi.advanceTimersByTime(50);
    },
    dispose() { host.dispose(); guest.dispose(); },
  };
}

it('shares a human death drop, equips a guest only on host approval, and rejects replayed/forged claims', () => {
  const m = match(), {guest,step,deliver} = m;
  try {
    step(10);
    deliver(0,'intruder',{type:'arena-pickup',id:'match-drop-1'});
    expect(m.g.self?.weaponPickup).toBeUndefined();
    for(let i=0;i<6 && m.h.self?.alive;i++) {
      const d=new THREE.Vector3(m.h.self!.x-m.g.self!.x,m.h.self!.y-.65-m.g.self!.y,m.h.self!.z-m.g.self!.z).normalize();
      guest.shoot(m.g.self!,d,0);step(5);
    }
    expect(m.h.self?.alive).toBe(false);
    const drop=m.g.snapshot!.weaponDrops![0];expect(drop).toBeDefined();
    guest.pickupWeapon(drop.id);step();expect(m.g.self?.weaponPickup).toBeUndefined();
    for(let i=0;i<30 && Math.hypot(m.g.self!.x-drop.x,m.g.self!.z-drop.z)>1;i++) {
      m.move(m.h.self!.z,drop.z);
    }
    guest.pickupWeapon(drop.id);step(2);
    expect(m.g.self?.weaponPickup?.catalogId).toBe(drop.catalogId);
    expect(m.g.snapshot!.weaponDrops).toEqual([]);
    const serial=m.g.self!.weaponPickup!.serial;
    guest.pickupWeapon(drop.id);step();expect(m.g.self!.weaponPickup!.serial).toBe(serial);
    expect(m.h.snapshot!.actors.find(a=>a.id==='guest')!.weaponPickup).toEqual(m.g.self!.weaponPickup);
  } finally { m.dispose(); }
});

it('replicates the same central drop, claim timer and winner to a guest', () => {
  const m = match();
  try {
    m.step(405);
    const drop = m.g.snapshot!.weaponDrops!.find(d => d.id.startsWith('central-drop-'))!;
    expect(drop).toEqual(m.h.snapshot!.weaponDrops!.find(d => d.id === drop.id));
    for (let i=0;i<20;i++) m.move(20,drop.z);
    // Start just before the next scheduled drop. Both peers must keep the same crate and claim.
    m.step(Math.ceil((78 - m.g.snapshot!.elapsed) / .05));
    expect(m.g.snapshot!.weaponDrops).toEqual([drop]);
    m.guest.pickupWeapon(drop.id); m.step(2);
    expect(m.g.snapshot!.weaponDrops![0].claim?.by).toBe('guest');
    expect(m.g.self!.weaponPickup).toBeUndefined();
    m.step(40);
    expect(m.g.snapshot!.weaponDrops![0]).toMatchObject({id:drop.id, catalogId:drop.catalogId, claim:{by:'guest'}});
    m.step(25);
    expect(m.g.self!.weaponPickup).toMatchObject({catalogId:drop.catalogId,central:true});
    expect(m.g.snapshot!.weaponDrops).toEqual([]);
    expect(m.h.snapshot!.actors.find(a=>a.id==='guest')!.weaponPickup).toEqual(m.g.self!.weaponPickup);
  } finally { m.dispose(); }
});

it('lets a guest work a shutter beside them, for everybody, and nobody who is not in the match', () => {
  const m = match([{ kind: 'shutter', x: 0, y: 0, z: 4, yaw: 0, wide: 4, tall: 3, wall: .2 }]), shut = (s: typeof m.g) => s.snapshot!.props?.[0]?.shut;
  try {
    m.step(10); m.deliver(0, 'intruder', { type: 'arena-shutter', i: 0 }); m.guest.pullShutter(0); m.step(2); expect(shut(m.h)).toBeUndefined();
    for (let i = 0; i < 40; i++) m.move(-12, 5.3);
    m.deliver(0, 'intruder', { type: 'arena-shutter', i: 0 }); m.step(2); expect(shut(m.h)).toBeUndefined();
    m.guest.pullShutter(9); m.guest.pullShutter(0); m.step(3); expect(shut(m.h)).toBe(true); expect(shut(m.g)).toBe(true);
    m.step(30); m.guest.pullShutter(0); m.step(3); expect(shut(m.g)).toBe(false);
  } finally { m.dispose(); }
});
