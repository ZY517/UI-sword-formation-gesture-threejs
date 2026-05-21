import * as THREE from 'three';

export function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.min(1, Math.max(0, t));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function sphericalToCartesian(
  radius: number,
  theta: number,
  phi: number,
  target?: THREE.Vector3
): THREE.Vector3 {
  const v = target || new THREE.Vector3();
  v.x = radius * Math.sin(phi) * Math.cos(theta);
  v.y = radius * Math.cos(phi);
  v.z = radius * Math.sin(phi) * Math.sin(theta);
  return v;
}

export function damp(a: number, b: number, lambda: number, dt: number): number {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}
