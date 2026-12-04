export interface PlatformRegion {
  id: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bottom?: number;
  oneWay?: boolean;
}
export interface PlatformBody {
  x: number;
  y: number;
  velocity: number;
  airborne: boolean;
  held: boolean;
}
export interface PlatformSettings {
  speed: number;
  jumpHeight: number;
  airTime: number;
  maxFall: number;
  bodyWidth: number;
  bodyHeight: number;
  width: number;
  height: number;
}
export const platformSettings = {
  speed: 280,
  jumpHeight: 300,
  airTime: 0.8,
  maxFall: 1800,
  bodyWidth: 42,
  bodyHeight: 110,
};
const top = (r: PlatformRegion, x: number) =>
  r.type === 'stairs'
    ? (r.bottom ?? r.y + r.h) +
      (r.y - (r.bottom ?? r.y + r.h)) * Math.max(0, Math.min(1, (x - r.x) / r.w))
    : r.y;
const supports = (r: PlatformRegion) => ['solid', 'floor', 'stairs'].includes(r.type);
export function supportAt(regions: PlatformRegion[], x: number, near: number, fallback: number) {
  const values = regions
    .filter((r) => supports(r) && x >= r.x && x <= r.x + r.w)
    .map((r) => top(r, x));
  return values.sort((a, b) => Math.abs(a - near) - Math.abs(b - near))[0] ?? fallback;
}
/** Swept, substepped foot physics: solid ceilings/walls, one-way platforms and real gaps. */
export function stepPlatforms(
  s: PlatformBody,
  axis: number,
  pressed: boolean,
  delta: number,
  regions: PlatformRegion[],
  c: PlatformSettings
) {
  const count = Math.max(1, Math.ceil(Math.min(0.06, Math.max(0, delta)) / (1 / 120))),
    dt = Math.min(0.06, Math.max(0, delta)) / count,
    half = c.bodyWidth / 2;
  if (pressed && !s.held && !s.airborne) {
    s.velocity = (-4 * c.jumpHeight) / c.airTime;
    s.airborne = true;
  }
  s.held = pressed;
  for (let n = 0; n < count; n++) {
    const previous = s.x;
    let x = Math.max(half, Math.min(c.width - half, previous + axis * c.speed * dt));
    for (const r of regions) {
      if (
        !supports(r) ||
        r.oneWay ||
        r.type === 'stairs' ||
        s.y <= r.y + 0.5 ||
        s.y - c.bodyHeight >= r.y + r.h - 0.5
      )
        continue;
      // A slope joins its landing at the feet pivot; the body's leading edge must not
      // collide with that landing a half-width before the feet reach the endpoint.
      const rampJoin =
        !s.airborne &&
        regions.some(
          (q) =>
            q.type === 'stairs' &&
            previous >= q.x - half &&
            previous <= q.x + q.w + half &&
            Math.abs(s.y - top(q, previous)) < 2 &&
            ((axis > 0 && Math.abs(q.x + q.w - r.x) < 1 && Math.abs(q.y - r.y) < 1) ||
              (axis < 0 &&
                Math.abs(q.x - (r.x + r.w)) < 1 &&
                Math.abs((q.bottom ?? q.y + q.h) - r.y) < 1))
        );
      if (rampJoin) continue;
      if (axis > 0 && previous + half <= r.x + 0.5 && x + half > r.x) x = Math.min(x, r.x - half);
      if (axis < 0 && previous - half >= r.x + r.w - 0.5 && x - half < r.x + r.w)
        x = Math.max(x, r.x + r.w + half);
    }
    s.x = x;
    const rampCandidates = !s.airborne
      ? regions.filter(
          (r) =>
            r.type === 'stairs' &&
            s.x >= r.x - half &&
            s.x <= r.x + r.w + half &&
            Math.abs(s.y - top(r, previous)) < 1.5
        )
      : [];
    const rampSupport =
      rampCandidates.find((r) => s.x >= r.x && s.x <= r.x + r.w) ?? rampCandidates[0];
    const standing =
      rampSupport ??
      regions.find(
        (r) =>
          supports(r) &&
          s.x + half > r.x + 0.1 &&
          s.x - half < r.x + r.w - 0.1 &&
          Math.abs(s.y - top(r, s.x)) < 1.5
      );
    if (!s.airborne && standing) {
      s.y = top(standing, s.x);
      s.velocity = 0;
      continue;
    }
    s.airborne = true;
    const before = s.y;
    s.velocity = Math.min(
      c.maxFall,
      s.velocity + ((8 * c.jumpHeight) / (c.airTime * c.airTime)) * dt
    );
    s.y += s.velocity * dt;
    if (s.velocity >= 0) {
      let landing = Infinity;
      for (const r of regions) {
        if (!supports(r) || s.x + half <= r.x + 0.1 || s.x - half >= r.x + r.w - 0.1) continue;
        const y = top(r, s.x);
        if (before <= y + 1 && s.y >= y) landing = Math.min(landing, y);
      }
      if (Number.isFinite(landing)) {
        s.y = landing;
        s.velocity = 0;
        s.airborne = false;
      }
    } else
      for (const r of regions) {
        if (
          !supports(r) ||
          r.oneWay ||
          r.type === 'stairs' ||
          s.x + half <= r.x ||
          s.x - half >= r.x + r.w
        )
          continue;
        const bottom = r.y + r.h;
        if (before - c.bodyHeight >= bottom - 0.5 && s.y - c.bodyHeight < bottom) {
          s.y = bottom + c.bodyHeight;
          s.velocity = 0;
        }
      }
    if (s.y < c.bodyHeight) {
      s.y = c.bodyHeight;
      s.velocity = Math.max(0, s.velocity);
    }
  }
  return s;
}
export function platformCamera(
  camera: { x: number; y: number },
  hero: PlatformBody,
  anchor: number,
  view: { width: number; height: number },
  bounds: { width: number; height: number; floor: number; minY?: number },
  dt: number
) {
  const minY = bounds.minY ?? 0,
    maxY = Math.max(minY, Math.min(bounds.height - view.height, bounds.floor - 560));
  let target = anchor - 560;
  if (hero.y - camera.y > view.height - 100) target = hero.y - (view.height - 100);
  if (hero.y - camera.y < 130) target = hero.y - 130;
  const factor = 1 - Math.exp(-Math.max(0, dt) * 10);
  camera.x +=
    (Math.max(0, Math.min(bounds.width - view.width, hero.x - view.width / 2)) - camera.x) * factor;
  camera.y += (Math.max(minY, Math.min(maxY, target)) - camera.y) * factor;
  return camera;
}
