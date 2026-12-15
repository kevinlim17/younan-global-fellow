import type { LatLon, SpherePoint } from './types.ts';

/** Radians per degree. */
export const RAD = Math.PI / 180;

export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const toSpherePoint = (lat: number, lon: number): SpherePoint => [Math.sin(lat * RAD), Math.cos(lat * RAD), lon * RAD];

const toVector = ([lat, lon]: LatLon): [number, number, number] => [
  Math.cos(lat * RAD) * Math.cos(lon * RAD),
  Math.cos(lat * RAD) * Math.sin(lon * RAD),
  Math.sin(lat * RAD),
];

const toLatLon = (x: number, y: number, z: number): LatLon => [Math.atan2(z, Math.hypot(x, y)) / RAD, Math.atan2(y, x) / RAD];

/** Evenly spaced points along the great circle from `from` to `to`. */
export function greatCircle(from: LatLon, to: LatLon, steps = 64): LatLon[] {
  const a = toVector(from);
  const b = toVector(to);
  const angle = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
  const sinAngle = Math.sin(angle) || 1;

  return Array.from({ length: steps + 1 }, (_, i) => {
    const ka = Math.sin((1 - i / steps) * angle) / sinAngle;
    const kb = Math.sin((i / steps) * angle) / sinAngle;
    return toLatLon(ka * a[0] + kb * b[0], ka * a[1] + kb * b[1], ka * a[2] + kb * b[2]);
  });
}

/** Centre of a set of points on the sphere. */
export function centreOf(points: LatLon[]): LatLon {
  const sum = [0, 0, 0];
  for (const point of points) toVector(point).forEach((value, axis) => { sum[axis] += value; });
  return toLatLon(sum[0], sum[1], sum[2]);
}
