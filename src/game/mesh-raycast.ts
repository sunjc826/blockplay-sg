import * as THREE from 'three';
import { boundedRaycast } from './ray-bounds-tree';

interface TriangleNode { box: THREE.Box3; start: number; end: number; left?: TriangleNode; right?: TriangleNode; mesh?: THREE.Mesh; faces?: Uint32Array }
const LEAF_FACES = 64;
/**
 * The mesh's triangles in halves of halves. A branch is divided the first time a ray reaches it: a dense ground has
 * hundreds of thousands of triangles, dividing them all took a third of a second, and most are never aimed at. All
 * it keeps is the order of the faces; their bounds are read from the mesh as they are needed.
 */
function createTriangleTree(mesh: THREE.Mesh, geometries: THREE.BufferGeometry[], leaf: number) {
  const source=mesh.geometry,position=source.getAttribute('position'),index=source.index;
  const vertex=(face:number,corner:number)=>index ? index.getX(face*3+corner) : face*3+corner;
  const count=Math.floor((index?.count ?? position.count)/3),order=new Uint32Array(count);
  for(let face=0;face<count;face++)order[face]=face;
  const component=[(v:number)=>position.getX(v),(v:number)=>position.getY(v),(v:number)=>position.getZ(v)];
  const node=(start:number,end:number):TriangleNode=>{
    const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
    for(let i=start;i<end;i++)for(let c=0;c<3;c++) {
      const v=vertex(order[i],c);
      for(let axis=0;axis<3;axis++){const at=component[axis](v);if(at<min[axis])min[axis]=at;if(at>max[axis])max[axis]=at;}
    }
    return {box:new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max)),start,end};
  };
  const size=new THREE.Vector3();
  /** Gives a node its halves, or its triangles when they are few. */
  const open=(at:TriangleNode)=>{
    const {start,end,box}=at;
    if(end-start<=leaf) {
      const faces=order.slice(start,end),geometry=new THREE.BufferGeometry();
      for(const [name,attribute] of Object.entries(source.attributes))geometry.setAttribute(name,attribute);
      geometry.setIndex([...faces].flatMap(f=>[vertex(f,0),vertex(f,1),vertex(f,2)]));
      geometry.boundingBox=box.clone();geometry.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
      geometries.push(geometry);at.faces=faces;at.mesh=new THREE.Mesh(geometry,mesh.material);return;
    }
    box.getSize(size);const get=component[size.x>=size.y&&size.x>=size.z?0:size.y>=size.z?1:2];
    // Twice the centre between the least and the greatest corner, which orders the same as the centre.
    const keys=new Float64Array(end-start);
    for(let i=start;i<end;i++){const a=get(vertex(order[i],0)),b=get(vertex(order[i],1)),c=get(vertex(order[i],2));keys[i-start]=Math.min(a,b,c)+Math.max(a,b,c);}
    const half=(end-start)>>1;
    // Only which half each belongs to matters, not the order within it.
    for(let low=0,high=keys.length-1;low<high;) {
      const pivot=keys[(low+high)>>1];let i=low,j=high;
      while(i<=j) {
        while(keys[i]<pivot)i++;while(keys[j]>pivot)j--;
        if(i<=j){const key=keys[i],face=order[start+i];keys[i]=keys[j];order[start+i]=order[start+j];keys[j]=key;order[start+j]=face;i++;j--;}
      }
      if(half<=j)high=j;else if(half>=i)low=i;else break;
    }
    at.left=node(start,start+half);at.right=node(start+half,end);
  };
  return {root:node(0,count),open};
}
/** Exact native Three hits, with a static triangle broadphase for dense ground meshes. `leaf` is how few triangles are
 * tried together: fewer for a mesh met by every look, as a building's inside is, at the cost of more to keep. */
export function accelerateMeshRaycast(mesh: THREE.Mesh, leaf = LEAF_FACES) {
  if (Array.isArray(mesh.material)) throw new Error('Triangle broadphase requires a single material');
  const geometries:THREE.BufferGeometry[]=[];
  const {root,open}=createTriangleTree(mesh,geometries,leaf),inverse=new THREE.Matrix4(),local=new THREE.Ray();
  const indexedGeometry = mesh.geometry, indexedPosition = mesh.geometry.getAttribute('position');
  const indexedVersion = 'version' in indexedPosition ? indexedPosition.version : indexedPosition.data.version;
  const previous=mesh.raycast;
  mesh.raycast=boundedRaycast((ray,hits)=>{
    inverse.copy(mesh.matrixWorld).invert();local.copy(ray.ray).applyMatrix4(inverse);
    const visit=(node:TriangleNode)=>{
      if(!local.intersectsBox(node.box))return;
      if(!node.mesh&&!node.left)open(node);
      if(node.mesh) {
        node.mesh.matrixWorld.copy(mesh.matrixWorld);const first=hits.length;
        node.mesh.raycast(ray,hits);
        for(let i=first;i<hits.length;i++){hits[i].object=mesh;hits[i].faceIndex=node.faces![hits[i].faceIndex!];}
      } else {visit(node.left!);visit(node.right!);}
    };
    visit(root);
  }, () => mesh.geometry === indexedGeometry && mesh.geometry.getAttribute('position') === indexedPosition && ('version' in indexedPosition ? indexedPosition.version : indexedPosition.data.version) === indexedVersion);
  return ()=>{mesh.raycast=previous;geometries.forEach(g=>g.dispose());};
}
