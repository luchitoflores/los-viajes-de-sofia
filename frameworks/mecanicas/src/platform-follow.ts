import {
  stepPlatforms,
  type PlatformBody,
  type PlatformSettings,
  type PlatformRegion,
} from './platformer.ts';
export interface TrailSample {
  axis: number;
  pressed: boolean;
  dt: number;
  at: number;
}
export interface TrailFollower {
  body: PlatformBody;
  bootstrap: number | null;
  queue: TrailSample[];
  moving: boolean;
  facing: number;
}
/** A companion follows the route actually walked/jumped by the player, using the same physics.
 * Idle frames are omitted, so stopping for a conversation cannot accumulate minutes of lag. */
export function createTrailFollower(hero: { x: number; y: number }, facing: number): TrailFollower {
  return {
    body: { x: hero.x - facing * 65, y: hero.y, velocity: 0, airborne: false, held: false },
    bootstrap: hero.x,
    queue: [],
    moving: false,
    facing,
  };
}
export function recordTrail(f: TrailFollower, s: TrailSample) {
  f.queue.push(s);
  if (f.queue.length > 1200) f.queue.splice(0, f.queue.length - 1200);
}
export function followTrail(
  f: TrailFollower,
  hero: PlatformBody,
  time: number,
  dt: number,
  regions: PlatformRegion[],
  settings: PlatformSettings
) {
  const before = f.body.x;
  f.body.x = Math.max(
    settings.bodyWidth / 2,
    Math.min(settings.width - settings.bodyWidth / 2, f.body.x)
  );
  if (f.bootstrap !== null) {
    const axis = Math.sign(f.bootstrap - f.body.x);
    if (Math.abs(f.bootstrap - f.body.x) <= settings.speed * Math.min(dt, 0.06) + 1) {
      f.body.x = f.bootstrap;
      f.bootstrap = null;
    } else stepPlatforms(f.body, axis, false, dt, regions, settings);
    if (axis) f.facing = axis;
    f.moving = Math.abs(f.body.x - before) > 0.1;
    return;
  }
  let spent = 0;
  while (f.queue.length && spent < Math.min(dt, 0.06) + 0.001) {
    const s = f.queue[0];
    if (time - s.at < 300) break;
    const near =
      !f.body.airborne &&
      !hero.airborne &&
      Math.abs(f.body.y - hero.y) < 8 &&
      Math.abs(f.body.x - hero.x) < 60;
    if (near && !s.pressed && s.axis * (hero.x - f.body.x) > 0) break;
    f.queue.shift();
    stepPlatforms(f.body, s.axis, s.pressed, s.dt, regions, settings);
    spent += Math.min(s.dt, 0.06);
    if (s.axis) f.facing = s.axis;
  }
  f.moving = Math.abs(f.body.x - before) > 0.1;
}
