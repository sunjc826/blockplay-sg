import * as THREE from 'three';
import { expect, it } from 'vitest';
import { visiblePilotContacts } from './fps-pilot-perception';

it('only exposes on-screen, unobstructed contacts, with no world coordinates or stats', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, .08, 200);
  const geometry = new THREE.BoxGeometry(1, 2, 1), material = new THREE.MeshBasicMaterial();
  const target = new THREE.Mesh(geometry, material); target.position.set(0, 0, -12); scene.add(target);
  const subject = { id: 'visible', root: target, points: [new THREE.Vector3(0, 0, -12)], radius: .3 };
  const observe = () => visiblePilotContacts(camera, scene, [subject]);
  expect(observe()).toHaveLength(1);
  // Range is deliberate: without it a controller cannot compensate for drop.
  // World coordinates and actor stats still stop at the sensor.
  expect(Object.keys(observe()[0]).sort()).toEqual(['angularRadius', 'distance', 'id', 'pitchError', 'yawError']);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 4, .5), material); wall.position.z = -6; scene.add(wall);
  expect(observe()).toEqual([]);
  wall.visible = false; expect(observe()).toHaveLength(1);
  camera.rotation.y = Math.PI; expect(observe()).toEqual([]);
  camera.rotation.y = 0;
  expect(visiblePilotContacts(camera, scene, [subject], () => true)).toEqual([]);
  target.visible = false; expect(observe()).toEqual([]);
  geometry.dispose(); wall.geometry.dispose(); material.dispose();
});

it('reports the signed mouse-look correction without exposing off-screen targets', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, .08, 200);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  mesh.position.set(2, 1, -10); scene.add(mesh);
  const subject = { id: 'right-above', root: mesh, points: [mesh.position.clone()], radius: .3 };
  const [contact] = visiblePilotContacts(camera, scene, [subject]);
  expect(contact.yawError).toBeLessThan(0); expect(contact.pitchError).toBeGreaterThan(0);
  subject.points[0].x = 50; mesh.position.x = 50;
  expect(visiblePilotContacts(camera, scene, [subject])).toEqual([]);
  mesh.geometry.dispose(); mesh.material.dispose();
});

it('keeps a covered opponent separate and prefers a visible point on a partially exposed opponent', () => {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, .08, 200);
  const actor = new THREE.Mesh(new THREE.BoxGeometry(1, 3, 1), new THREE.MeshBasicMaterial());
  actor.position.z = -12;
  const wall = new THREE.Mesh(new THREE.BoxGeometry(8, 1, 1), new THREE.MeshBasicMaterial());
  wall.position.z = -6;
  scene.add(actor, wall);
  const subject = { id:'opponent', root:actor, points:[actor.position.clone()], radius:.3 };
  const covered: ReturnType<typeof visiblePilotContacts> = [];
  expect(visiblePilotContacts(camera, scene, [subject])).toEqual([]);
  expect(visiblePilotContacts(camera, scene, [subject], undefined, covered)).toEqual([]);
  expect(covered.map(c => c.id)).toEqual(['opponent']);
  covered.length = 0;
  subject.points.push(new THREE.Vector3(0, 1.45, -12));
  expect(visiblePilotContacts(camera, scene, [subject], undefined, covered).map(c => c.id)).toEqual(['opponent']);
  expect(covered).toEqual([]);
  expect(visiblePilotContacts(camera, scene, [subject], () => true, covered)).toEqual([]);
  expect(covered).toEqual([]);
});
