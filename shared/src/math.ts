export interface Vec2 { x: number; y: number }
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
export const length = (v: Vec2) => Math.hypot(v.x, v.y);
export const normalize = (v: Vec2): Vec2 => {
  const n = length(v);
  return n > 0 ? { x: v.x / n, y: v.y / n } : { x: 0, y: 0 };
};
export const distanceSq = (a: Vec2, b: Vec2) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lerpAngle = (a: number, b: number, t: number) => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
};
export const circlesOverlap = (a: Vec2, ar: number, b: Vec2, br: number) =>
  distanceSq(a, b) <= (ar + br) ** 2;
