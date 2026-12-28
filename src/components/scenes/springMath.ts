import * as THREE from "three";

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function stepSpringScalar(
  current: number,
  target: number,
  velocity: number,
  stiffness: number,
  damping: number,
  dt: number,
): [number, number] {
  const force = (target - current) * stiffness;
  const nextVel = (velocity + force * dt) * Math.exp(-damping * dt);
  const nextVal = current + nextVel * dt;
  return [nextVal, nextVel];
}

export function stepSpringVec3(
  current: THREE.Vector3,
  target: THREE.Vector3,
  velocity: THREE.Vector3,
  stiffness: number,
  damping: number,
  dt: number,
) {
  const decay = Math.exp(-damping * dt);
  velocity.x = (velocity.x + (target.x - current.x) * stiffness * dt) * decay;
  velocity.y = (velocity.y + (target.y - current.y) * stiffness * dt) * decay;
  velocity.z = (velocity.z + (target.z - current.z) * stiffness * dt) * decay;

  current.x += velocity.x * dt;
  current.y += velocity.y * dt;
  current.z += velocity.z * dt;
}
