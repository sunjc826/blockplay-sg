import { expect, it } from 'vitest';
import { buildRafflesScene, RAFFLES_MAP_ROADS, RAFFLES_SPAWN, RAFFLES_STAMPS } from './raffles-scene';
import { canOccupy, moveInRaffles, RAFFLES_BOUNDS } from './raffles-collision';
import { RAFFLES_FULLERTON, RAFFLES_ROWS, rowPoint, shoreDistance } from './raffles-layout';

it('builds detailed, batched expanded Raffles Place with eleven drive-reachable stamps', () => {
  const world=buildRafflesScene();
  try {
    expect(world.scene.userData.authoredMeshCount).toBeGreaterThan(2900);
    // Three staged trees stand in the scene, one for each arena's event, and each is a piece of its own, as is the
    // one that holds the lettered signs.
    expect(world.scene.children.length).toBeLessThan(125);
    expect(world.stamps).toHaveLength(11);
    expect((RAFFLES_BOUNDS.maxX-RAFFLES_BOUNDS.minX)*(RAFFLES_BOUNDS.maxZ-RAFFLES_BOUNDS.minZ)/(420*294)).toBeGreaterThan(1.8);
    expect(canOccupy(RAFFLES_SPAWN.x,RAFFLES_SPAWN.z,1.35,world.obstacles)).toBe(true);
    const queue=[{x:RAFFLES_SPAWN.x,z:RAFFLES_SPAWN.z}],seen=new Set<string>();
    for(let i=0;i<queue.length;i++)for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
      const p=queue[i],x=p.x+dx,z=p.z+dz,key=`${x},${z}`;
      if(seen.has(key)||!canOccupy(x,z,1.35,world.obstacles))continue;
      const moved=moveInRaffles(p,dx,dz,1.35,world.obstacles);
      if(Math.abs(moved.x-x)>0.01||Math.abs(moved.z-z)>0.01)continue;
      seen.add(key);queue.push({x,z});
    }
    for(const stamp of RAFFLES_STAMPS)expect(queue.some(p=>Math.hypot(p.x-stamp.x,p.z-stamp.z)<3),stamp.name).toBe(true);
    world.animate(12);expect(world.stamps.every(s=>Number.isFinite(s.position.y))).toBe(true);
  }finally{world.dispose();}
});

it('blocks tower footprints, water edge and large movement tunnelling',()=>{
  const world=buildRafflesScene();try{
    expect(canOccupy(-120,-48,0.65,world.obstacles)).toBe(false);
    expect(canOccupy(0,-136,0.65,world.obstacles)).toBe(false);
    expect(canOccupy(RAFFLES_BOUNDS.maxX,0,1,[])).toBe(false);
    // The river comes up to the quay: the old riverside road is water now, and the rail stops a run at it.
    expect(canOccupy(0,-120,0.65,world.obstacles)).toBe(false);
    expect(canOccupy(-200,-100,0.65,world.obstacles)).toBe(false);
    expect(moveInRaffles({x:0,z:-100},0,-40,1,world.obstacles).z).toBeGreaterThanOrEqual(-109);
    // The landing is the one place to stand out over the water, and its rail holds too.
    expect(canOccupy(-28,-111,0.65,world.obstacles)).toBe(true);
    expect(moveInRaffles({x:-28,z:-111},0,-20,0.65,world.obstacles).z).toBeGreaterThanOrEqual(-115);
    // The bay: the old east road is water, the pier goes out over it, and Fullerton is solid behind its colonnade.
    expect(canOccupy(270,-20,0.65,world.obstacles)).toBe(false);
    expect(canOccupy(270,34,0.65,world.obstacles)).toBe(true);
    expect(moveInRaffles({x:280,z:34},20,0,0.65,world.obstacles).x).toBeLessThanOrEqual(284);
    expect(canOccupy(RAFFLES_FULLERTON.x,RAFFLES_FULLERTON.z,0.65,world.obstacles)).toBe(false);
    const [cx,cz]=rowPoint(RAFFLES_FULLERTON,0,RAFFLES_FULLERTON.deep/2-2.4);
    expect(canOccupy(cx,cz,0.65,world.obstacles)).toBe(true);
    expect(shoreDistance(...rowPoint(RAFFLES_FULLERTON,RAFFLES_FULLERTON.long/2,-RAFFLES_FULLERTON.deep/2))).toBeGreaterThan(3);
    // A Boat Quay row is solid behind its five-foot way, and the way under the upper floor is open.
    const row=RAFFLES_ROWS[1],[bx,bz]=rowPoint(row,0,1),[wx,wz]=rowPoint(row,0.5,row.front*(row.deep/2-1.2));
    expect(canOccupy(bx,bz,0.65,world.obstacles)).toBe(false);
    expect(canOccupy(wx,wz,0.65,world.obstacles)).toBe(true);
  }finally{world.dispose();}
});

it('keeps every displayed road centerline clear for a car including expansion connectors',()=>{
  const world=buildRafflesScene();try{
    for(const road of RAFFLES_MAP_ROADS)for(let i=1;i<road.points.length;i++){
      const a=road.points[i-1],b=road.points[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2);
      for(let n=0;n<=steps;n++)expect(canOccupy(a.x+(b.x-a.x)*n/steps,a.z+(b.z-a.z)*n/steps,1.35,world.obstacles),JSON.stringify({a,b,n})).toBe(true);
    }
  }finally{world.dispose();}
});

it('retains reference-derived quality geometry and distinct glass/stone materials within batching limits',()=>{
  const world=buildRafflesScene();try{
    expect(world.scene.userData.qualityFeatures).toHaveLength(10);
    expect(world.scene.userData.authoredMeshCount).toBeGreaterThan(4000);
    expect(world.scene.userData.materialContrast.glassRoughness).toBeLessThan(world.scene.userData.materialContrast.stoneRoughness);
    expect(world.scene.userData.materialContrast.silverMetalness).toBeGreaterThan(0.4);
    // Three staged trees stand in the scene, one for each arena's event, and each is a piece of its own, as is the
    // one that holds the lettered signs.
    expect(world.scene.children.length).toBeLessThan(125);
  }finally{world.dispose();}
});
