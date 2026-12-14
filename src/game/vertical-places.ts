import * as THREE from 'three';
import type { RegionWorld } from './regions';
import { getWalkSurfaces, getTraversalObstacles, type WalkSurface, type TraversalObstacle, type RoutePoint } from './vertical-routes';
import { insideFootprint, type Position2D } from './region-collision';

export interface PlaceFloor {
  id: string; x: number; z: number; y: number; width: number; depth: number;
  foundation?: 'solid' | 'open'; color?: string; rails?: boolean;
  /** Convex, world-space outline for earth-backed terrain; bounds still describe the sampling envelope. */
  outline?: readonly Position2D[];
  supports?: boolean;
}
export interface PlaceConnection {
  id: string; from: RoutePoint; to: RoutePoint; width: number; stairs?: boolean; color?: string; foundation?: 'solid' | 'open';
  outline?: readonly Position2D[]; rails?: boolean;
  arc?: { x:number; z:number; start:number; end:number };
}
export interface PlaceFixture {
  x: number; y: number; z: number; width: number; height: number; depth: number;
  color?: string; solid?: boolean; supportsTop?: boolean; render?: boolean;
  yaw?: number;
}
/** A place is inhabited floor area and its connections, rather than an isolated scenic crossing. */
export interface VerticalPlace {
  id: string; name: string; note: string;
  floors: readonly PlaceFloor[];
  connections: readonly PlaceConnection[];
  fixtures?: readonly PlaceFixture[];
}
export const getVerticalPlaces = (scene: THREE.Object3D): readonly VerticalPlace[] => scene.userData.verticalPlaces ?? [];
const contains = (f: PlaceFloor, x: number, z: number, margin = 0) => Math.abs(x-f.x) <= f.width/2+margin && Math.abs(z-f.z) <= f.depth/2+margin && (!f.outline || insideFootprint(f.outline,x,z));

export function withVerticalPlaces<T extends RegionWorld>(world: T, places: readonly VerticalPlace[]): T {
  const surfaces: WalkSurface[] = [...getWalkSurfaces(world.scene)];
  const obstacles: TraversalObstacle[] = [...getTraversalObstacles(world.scene)];
  const root = new THREE.Group(); root.name = 'Connected elevated places';
  const geometries: THREE.BufferGeometry[] = [], materials = new Map<string, THREE.MeshStandardMaterial>();
  const instanceBatches: THREE.InstancedMesh[] = [];
  const unit = new THREE.BoxGeometry(1,1,1); geometries.push(unit);
  const mat = (color: string) => {
    let m=materials.get(color); if (!m) { m=new THREE.MeshStandardMaterial({color,roughness:.82,flatShading:true}); materials.set(color,m); } return m;
  };
  let parent: THREE.Object3D = root;
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,solid=true,yaw=0) {
    if (w<=0 || h<=0 || d<=0) return;
    const mesh=new THREE.Mesh(unit,mat(color)); mesh.position.set(x,y,z); mesh.scale.set(w,h,d);
    mesh.rotation.y=yaw;mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
    if(solid) {
      const footprint=yaw ? [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([dx,dz])=>({x:x+dx*Math.cos(yaw)+dz*Math.sin(yaw),z:z-dx*Math.sin(yaw)+dz*Math.cos(yaw)})) : undefined;
      obstacles.push({minX:footprint?Math.min(...footprint.map(p=>p.x)):x-w/2,maxX:footprint?Math.max(...footprint.map(p=>p.x)):x+w/2,minZ:footprint?Math.min(...footprint.map(p=>p.z)):z-d/2,maxZ:footprint?Math.max(...footprint.map(p=>p.z)):z+d/2,minY:y-h/2,maxY:y+h/2,footprint});
    }
    return mesh;
  }
  function earth(outline: readonly Position2D[], height: (x:number,z:number)=>number, color:string) {
    if (outline.length < 3 || outline.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z))) throw new Error('Invalid terrain outline');
    // Validate convexity and reject zero-area edges before constructing collision.
    let winding = 0;
    for(let i=0;i<outline.length;i++) {
      const a=outline[i],b=outline[(i+1)%outline.length],c=outline[(i+2)%outline.length];
      const cross=(b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x);
      if(Math.hypot(b.x-a.x,b.z-a.z)<1e-5 || Math.abs(cross)<1e-5 || winding && Math.sign(cross)!==winding) throw new Error('Terrain outline must be strictly convex');
      winding=Math.sign(cross);
    }
    const points=winding>0?[...outline].reverse():[...outline];
    const top=points.map(p=>[p.x,height(p.x,p.z),p.z]), n=points.length;
    const vertices=[...top,...points.map(p=>[p.x,-.04,p.z])].flat(), indices:number[]=[];
    for(let i=1;i<n-1;i++) indices.push(0,i,i+1,n,n+i+1,n+i);
    for(let i=0;i<n;i++){const j=(i+1)%n;indices.push(i,n+i,n+j,i,n+j,j);}
    const geometry=new THREE.BufferGeometry(); geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);geometry.computeVertexNormals();geometries.push(geometry);
    const mesh=new THREE.Mesh(geometry,mat(color));mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
  }
  const allFloors=places.flatMap(p=>p.floors), allConnections=places.flatMap(p=>p.connections);
  const seenPlaces=new Set(getVerticalPlaces(world.scene).map(p=>p.id));
  for(const place of places) {
    if(!place.id || seenPlaces.has(place.id)) throw new Error(`Duplicate/empty place ${place.id}`);
    seenPlaces.add(place.id);
    const group=new THREE.Group();group.name=place.id;root.add(group);parent=group;
    const ids=new Set<string>();
    const id=(local:string) => {if(!local||ids.has(local))throw new Error(`Duplicate floor/connection ${place.id}/${local}`);ids.add(local);return `${place.id}/${local}`;};
    // A landing rail opens wherever a floor continues or a stair arrives. No
    // invisible access portals: the opening is reflected in collision too.
    const opening=(x:number,z:number,y:number,f:PlaceFloor,nx:number,nz:number) =>
      allFloors.some(other=>other!==f && Math.abs(other.y-y)<.01 && contains(other,x+nx*.4,z+nz*.4,.02)) ||
      allConnections.some(c=>[c.from,c.to].some(p=>Math.abs(p.y-y)<.02 && Math.hypot(p.x-x,p.z-z)<c.width/2+1.2));
    for(const f of place.floors) {
      const key=id(f.id);
      if(![f.x,f.y,f.z,f.width,f.depth].every(Number.isFinite)||f.y<0||f.width<1||f.depth<1)throw new Error(`Invalid floor ${key}`);
      const color=f.color??'#b8b2a2', thick=f.foundation==='solid'?Math.max(.26,f.y+.04):.26;
      if(f.outline) {
        if(f.foundation!=='solid'||f.rails!==false||f.outline.some(p=>Math.abs(p.x-f.x)>f.width/2+.001||Math.abs(p.z-f.z)>f.depth/2+.001))throw new Error(`Terrain outline outside floor bounds: ${key}`);
        earth(f.outline,()=>f.y,color);
      } else box(f.x,f.y-thick/2,f.z,f.width,thick,f.depth,color,f.y>.1);
      surfaces.push({id:key,routeId:place.id,minX:f.x-f.width/2,maxX:f.x+f.width/2,minZ:f.z-f.depth/2,maxZ:f.z+f.depth/2,axis:'x',startHeight:f.y,endHeight:f.y,solidBelow:f.foundation==='solid',footprint:f.outline});
      if(f.y<.5) continue;
      if(f.rails!==false) for(const axis of ['x','z'] as const) for(const side of [-1,1]) {
        const length=axis==='x'?f.width:f.depth, sections=Math.ceil(length/2);
        for(let n=0;n<sections;n++) {
          const along=-length/2+(n+.5)*length/sections;
          const x=f.x+(axis==='x'?along:side*f.width/2), z=f.z+(axis==='z'?along:side*f.depth/2);
          const nx=axis==='z'?side:0,nz=axis==='x'?side:0;
          if(opening(x,z,f.y,f,nx,nz)) continue;
          const w=axis==='x'?length/sections:.12,d=axis==='z'?length/sections:.12;
          // Open-bar railing silhouette, with one consistent guard volume.
          box(x,f.y+1.08,z,w,.1,d,'#506266',false);
          box(x,f.y+.54,z,.1,1.08,.1,'#506266',false);
          obstacles.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,minY:f.y,maxY:f.y+1.13});
        }
      }
      if(f.supports!==false && f.foundation!=='solid' && f.y>2.3) for(const dx of [-1,1])for(const dz of [-1,1]) {
        const x=f.x+dx*(f.width/2-.4),z=f.z+dz*(f.depth/2-.4);
        // Supports stop at the highest underlying floor, avoiding columns that
        // intersect every storey at once when decks are stacked.
        let base=0;
        for(const lower of allFloors) if(lower.y<f.y-.5&&contains(lower,x,z))base=Math.max(base,lower.y);
        if(allConnections.some(c=>[c.from,c.to].some(p=>Math.hypot(p.x-x,p.z-z)<c.width/2+.6)))continue;
        box(x,(base+f.y-.26)/2,z,.32,f.y-.26-base,.32,'#a6a79f');
      }
    }
    for(const c of place.connections) {
      const key=id(c.id), a=c.from,b=c.to,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(![a.x,a.y,a.z,b.x,b.y,b.z,c.width].every(Number.isFinite)||!len||c.width<2.4||Math.abs(b.y-a.y)/len>.5+1e-7||a.y<0||b.y<0)throw new Error(`Invalid connection ${key}`);
      if(dx!==0 && dz!==0) {
        if(c.outline || c.foundation==='solid')throw new Error(`Unsupported diagonal terrain ${key}`);
        const nx=-dz/len,nz=dx/len,yaw=Math.atan2(dx,dz),pad=.06;
        const radius=c.arc?Math.hypot(a.x-c.arc.x,a.z-c.arc.z):0;
        const footprint=c.arc?[[c.arc.start,-1],[c.arc.end,-1],[c.arc.end,1],[c.arc.start,1]].map(([angle,side])=>({x:c.arc!.x+Math.cos(angle)*(radius+side*c.width/2),z:c.arc!.z+Math.sin(angle)*(radius+side*c.width/2)})):[[-pad,-1],[len+pad,-1],[len+pad,1],[-pad,1]].map(([along,side])=>({x:a.x+dx/len*along+nx*side*c.width/2,z:a.z+dz/len*along+nz*side*c.width/2}));
        surfaces.push({id:key,routeId:place.id,axis:'x',minX:Math.min(...footprint.map(p=>p.x)),maxX:Math.max(...footprint.map(p=>p.x)),minZ:Math.min(...footprint.map(p=>p.z)),maxZ:Math.max(...footprint.map(p=>p.z)),startHeight:a.y,endHeight:b.y,footprint,slope:{from:a,to:b},arc:c.arc});
        const count=Math.max(1,Math.ceil(Math.abs(b.y-a.y)/.12));
        for(let n=0;n<count;n++) {
          const t=(n+.5)/count,top=a.y+(b.y-a.y)*(b.y>a.y?(n+1)/count:n/count);
          box(a.x+dx*t,top-.12,a.z+dz*t,c.width,.24,len/count+.12,c.color??'#bcb6a8',false,yaw);
        }
        if(c.rails!==false)for(const side of [-1,1]) {
          const landing=allConnections.some(other=>other!==c && other.from.y===other.to.y && [a,b].some(end=>Math.abs(end.y-other.from.y)<.5 && [other.from,other.to].some(p=>Math.hypot(end.x-p.x,end.z-p.z)<other.width/2+.3)));
          if(landing)continue;
          const p=new THREE.Vector3(a.x+nx*side*(c.width/2+.35),a.y+1.05,a.z+nz*side*(c.width/2+.35));
          const q=new THREE.Vector3(b.x+nx*side*(c.width/2+.35),b.y+1.05,b.z+nz*side*(c.width/2+.35));
          const rail=box((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,.08,.08,p.distanceTo(q),'#a38b54',false)!;
          rail.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),q.clone().sub(p).normalize());
          box(p.x,a.y+.525,p.z,.08,1.05,.08,'#703b5d',false);
          // Short guards follow the sloping tread instead of filling the entire
          // bounding box of a diagonal stair.
          const guard=[[-.05,-1],[len+.05,-1],[len+.05,1],[-.05,1]].map(([along,s])=>({x:p.x+dx/len*along+nx*s*.06,z:p.z+dz/len*along+nz*s*.06}));
          obstacles.push({minX:Math.min(...guard.map(v=>v.x)),maxX:Math.max(...guard.map(v=>v.x)),minZ:Math.min(...guard.map(v=>v.z)),maxZ:Math.max(...guard.map(v=>v.z)),minY:Math.min(a.y,b.y),maxY:Math.max(a.y,b.y)+1.1,footprint:guard});
        }
        continue;
      }
      const axis=dx!==0?'x':'z', low=(axis==='x'?a.x<b.x:a.z<b.z)?a:b,high=low===a?b:a;
      const envelope=c.outline?{minX:Math.min(...c.outline.map(p=>p.x)),maxX:Math.max(...c.outline.map(p=>p.x)),minZ:Math.min(...c.outline.map(p=>p.z)),maxZ:Math.max(...c.outline.map(p=>p.z))}:{};
      surfaces.push({id:key,routeId:place.id,axis,minX:axis==='x'?low.x:a.x-c.width/2,maxX:axis==='x'?high.x:a.x+c.width/2,minZ:axis==='z'?low.z:a.z-c.width/2,maxZ:axis==='z'?high.z:a.z+c.width/2,...envelope,startHeight:low.y,endHeight:high.y,solidBelow:c.foundation==='solid',footprint:c.outline});
      const color=c.color??'#bcb6a8';
      if(c.outline) {
        if(c.foundation!=='solid'||c.rails!==false||c.outline.some(p=>p[axis]<low[axis]-.001||p[axis]>high[axis]+.001))throw new Error(`Invalid terrain connection outline: ${key}`);
        earth(c.outline,(x,z)=>low.y+(high.y-low.y)*((axis==='x'?x:z)-low[axis])/len,color);
      } else if(c.stairs && a.y!==b.y && c.foundation!=='solid') {
        const count=Math.ceil(Math.abs(b.y-a.y)/.15),run=len/count;
        for(let n=0;n<count;n++) {
          const start=Math.max(0,n*run-.006),end=Math.min(len,(n+1)*run+.006);
          const t=(start+end)/(2*len),top=a.y+(b.y-a.y)*(b.y>a.y?(n+1)/count:n/count);
          // End exactly at the landing: the old 6 mm overhang put the final
          // tread on the same plane as the floor in every stair connection.
          box(a.x+dx*t,top-.13,a.z+dz*t,axis==='x'?end-start:c.width,.26,axis==='z'?end-start:c.width,color,false);
        }
      } else {
        const top=axis==='x'?[[low.x,low.y,a.z-c.width/2],[high.x,high.y,a.z-c.width/2],[high.x,high.y,a.z+c.width/2],[low.x,low.y,a.z+c.width/2]]:[[a.x-c.width/2,low.y,low.z],[a.x+c.width/2,low.y,low.z],[a.x+c.width/2,high.y,high.z],[a.x-c.width/2,high.y,high.z]];
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...top,...top.map(([x,y,z])=>[x,c.foundation==='solid'?-.04:y-.26,z])].flat(),3));
        g.setIndex([0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);g.computeVertexNormals();geometries.push(g);
        const mesh=new THREE.Mesh(g,mat(color));mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
      }
      // Side guards stop inside landings, allowing lateral circulation across
      // broad floors instead of turning every connection into a fenced chute.
      if(c.rails===false) continue;
      const count=Math.ceil(len/2);
      for(const side of [-1,1])for(let n=0;n<count;n++) {
        const t=(n+.5)/count,y=a.y+(b.y-a.y)*t,x=a.x+dx*t+(axis==='z'?side*(c.width/2+.08):0),z=a.z+dz*t+(axis==='x'?side*(c.width/2+.08):0);
        if(allFloors.some(f=>Math.abs(f.y-y)<.35 && contains(f,x,z)))continue;
        const p=new THREE.Vector3(a.x+dx*n/count,a.y+(b.y-a.y)*n/count+1.05,a.z+dz*n/count);
        const q=new THREE.Vector3(a.x+dx*(n+1)/count,a.y+(b.y-a.y)*(n+1)/count+1.05,a.z+dz*(n+1)/count);
        if(axis==='x'){p.z+=side*(c.width/2+.08);q.z+=side*(c.width/2+.08);}else{p.x+=side*(c.width/2+.08);q.x+=side*(c.width/2+.08);}
        const rail=box((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2,.1,.1,p.distanceTo(q),'#506266',false)!;
        rail.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),q.clone().sub(p).normalize());
        box(x,y+.525,z,.1,1.05,.1,'#506266',false);
        obstacles.push({minX:Math.min(p.x,q.x)-.05,maxX:Math.max(p.x,q.x)+.05,minZ:Math.min(p.z,q.z)-.05,maxZ:Math.max(p.z,q.z)+.05,minY:Math.max(0,Math.min(p.y,q.y)-1.05),maxY:Math.max(p.y,q.y)+.05});
      }
    }
    for(const f of place.fixtures??[]) {
      if(![f.x,f.y,f.z,f.width,f.height,f.depth,f.yaw??0].every(Number.isFinite)||f.width<=0||f.height<=0||f.depth<=0)throw new Error(`Invalid fixture in ${place.id}`);
      const mesh=box(f.x,f.y,f.z,f.width,f.height,f.depth,f.color??'#a8a49a',f.solid!==false,f.yaw);
      if(f.solid!==false && f.supportsTop)obstacles[obstacles.length-1].supportsTop=true;
      if(f.render===false)mesh?.removeFromParent();
    }
  }
  // Repeat rails, stair treads and room fixtures share one box geometry. Batch
  // them per place so a usable building does not cost thousands of draw calls.
  // Their materials differ only in colour, so a place is one batch with a colour
  // on each piece, not one batch per colour: a place in view is one draw, in the
  // main picture and in every reflection of it. Instance transforms also remain
  // available to projectile rays.
  const tinted = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .82, flatShading: true });
  for (const group of root.children) {
    const meshes = group.children.filter((child): child is THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial> =>
      child instanceof THREE.Mesh && child.geometry === unit && [...materials.values()].includes(child.material));
    if (!meshes.length) continue;
    const instances = new THREE.InstancedMesh(unit, tinted, meshes.length);
    instances.name = `${group.name} repeated structure`;
    instances.castShadow = instances.receiveShadow = true;
    meshes.forEach((mesh, index) => {
      mesh.updateMatrix(); instances.setMatrixAt(index, mesh.matrix); instances.setColorAt(index, mesh.material.color);
      group.remove(mesh);
    });
    instances.instanceMatrix.needsUpdate = true; instances.instanceColor!.needsUpdate = true;
    instances.computeBoundingBox(); instances.computeBoundingSphere();
    group.add(instances); instanceBatches.push(instances);
  }
  world.scene.add(root);world.scene.userData.walkSurfaces=surfaces;world.scene.userData.traversalObstacles=obstacles;
  world.scene.userData.verticalPlaces=[...getVerticalPlaces(world.scene),...places];
  const previous=world.dispose;let disposed=false;
  world.dispose=()=>{if(disposed)return;disposed=true;root.removeFromParent();instanceBatches.forEach(batch=>batch.dispose());geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());tinted.dispose();previous();};
  return world;
}
