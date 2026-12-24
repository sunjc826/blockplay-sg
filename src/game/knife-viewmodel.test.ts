import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createCharacterRig } from './character-rig';
import { arenaCharacterLook } from './character-looks';
import { advanceKnife, createKnifeHold, createKnifeViewmodel, KNIFE_STROKE, knifeMotion, startKnifeStroke } from './knife-viewmodel';

const step = (hold: ReturnType<typeof createKnifeHold>, seconds: number, wants: { out: boolean; behind: boolean }) => { for (let t = 0; t < seconds; t += 1 / 60) advanceKnife(hold, wants, 1 / 60); };
describe('the knife in the hand', () => {
  it('shows nothing until it is drawn, and hides the gun once it is up', () => {
    const hold = createKnifeHold(); expect(knifeMotion(hold)).toBeNull();
    step(hold, .2, { out: true, behind: false }); expect(knifeMotion(hold)!.weaponDown).toBe(1);
    step(hold, .3, { out: false, behind: false }); expect(knifeMotion(hold)).toBeNull();
  });
  it('comes up and goes away again by itself for one jab', () => {
    const hold = createKnifeHold(); startKnifeStroke(hold, false);
    step(hold, KNIFE_STROKE.front.hit, { out: false, behind: false }); expect(hold.up).toBe(1);
    step(hold, 1, { out: false, behind: false }); expect(hold).toMatchObject({ up: 0, over: 0, stroke: null });
  });
  it('turns over only while somebody\'s back is in reach', () => {
    const hold = createKnifeHold(); step(hold, .3, { out: true, behind: false }); expect(hold.over).toBeLessThan(.01);
    step(hold, .4, { out: true, behind: true }); expect(hold.over).toBeGreaterThan(.95);
    step(hold, .4, { out: true, behind: false }); expect(hold.over).toBeLessThan(.05);
  });
  it('drives the hand forward in both strokes, and down in the one from behind', () => {
    const at = (back: boolean, age: number) => knifeMotion({ up: 1, over: +back, stroke: { back, age } })!.hand.at;
    for (const back of [false, true]) { const { hit } = KNIFE_STROKE[back ? 'back' : 'front']; expect(at(back, hit)[2]).toBeLessThan(at(back, hit * .4)[2] - .1); }
    expect(at(true, KNIFE_STROKE.back.hit)[1]).toBeLessThan(at(true, KNIFE_STROKE.back.hit * .4)[1] - .15);
  });
  it('draws and clears away its own hand', () => {
    const scene = new THREE.Scene(), view = createKnifeViewmodel(scene);
    view.update({ up: 1, over: 0, stroke: null }, 0); expect(view.root.visible).toBe(true);
    view.update(createKnifeHold(), 0); expect(view.root.visible).toBe(false);
    view.dispose(); expect(scene.children).toHaveLength(0);
  });
});
describe('the knife on a figure', () => {
  it('is in the right hand for a jab, and the gun is back up after it', () => {
    const rig = createCharacterRig(arenaCharacterLook({ bot: true, role: 'rifle' }), 'test'), run = (seconds: number, knife = false) => { for (let t = 0; t < seconds; t += 1 / 60) rig.update(1 / 60, { aim: 1, knife }); };
    const knife = () => rig.root.getObjectByName('knife'); run(.5); expect(knife()).toBeUndefined();
    rig.stab(); run(.13); expect(knife()!.visible).toBe(true); expect(knife()!.parent!.name).toBe('rig-handR');
    run(1.2); expect(knife()!.visible).toBe(false);
    run(.5, true); expect(knife()!.visible).toBe(true);
    rig.dispose();
  });
});
