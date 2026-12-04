import { properties, type TiledMap } from './tiled.ts';
import type { PlatformRegion } from '../../mecanicas/src/platformer.ts';
export interface MapRegion extends PlatformRegion {
  hazard?: boolean;
}
export interface MapGeometry {
  width: number;
  height: number;
  floor: number;
  spawn: { x: number; y: number };
  regions: MapRegion[];
  coins: { id: number; x: number; y: number }[];
}
/** Pure adapter shared by the tester and preset generator. No game progress or story. */
export function mapGeometry(map: TiledMap): MapGeometry {
  const width = map.width * map.tilewidth,
    height = map.height * map.tileheight;
  if (
    map.type !== 'map' ||
    map.infinite ||
    width < 1 ||
    height < 1 ||
    width > 10000 ||
    height > 10000
  )
    throw Error('Utiliza un mapa finito de hasta 10000 × 10000 px.');
  const defs = new Map<number, any>();
  for (const s of map.tilesets)
    for (const t of s.tiles ?? [])
      defs.set(s.firstgid + t.id, {
        ...t,
        imagewidth: t.imagewidth ?? s.tilewidth,
        imageheight: t.imageheight ?? s.tileheight,
      });
  const regions: MapRegion[] = [],
    coins: MapGeometry['coins'] = [];
  let spawn: { x: number; y: number } | undefined;
  function collision(
    cls: string,
    x: number,
    y: number,
    w: number,
    h: number,
    t: any = {},
    flags = 0
  ) {
    if (['escalera', 'stairs'].includes(cls)) {
      const points = t.objectgroup?.objects?.find((o: any) => o.polygon)?.polygon ?? t.polygon;
      if (!points?.length) throw Error('La pendiente necesita un polígono con sus extremos.');
      const min = Math.min(...points.map((p: any) => p.x)),
        max = Math.max(...points.map((p: any) => p.x));
      let a = Math.min(...points.filter((p: any) => p.x === min).map((p: any) => p.y)),
        b = Math.min(...points.filter((p: any) => p.x === max).map((p: any) => p.y));
      if (flags & 0x60000000)
        throw Error(
          'Gira la pendiente editando su polígono; el volteo vertical/diagonal no se convierte en física.'
        );
      if (flags & 0x80000000) [a, b] = [b, a];
      const ih = t.imageheight ?? h;
      regions.push({
        id: 'r' + regions.length,
        type: 'stairs',
        x,
        y: y + (b / ih) * h,
        w,
        h: Math.max(1, (Math.abs(b - a) / ih) * h),
        bottom: y + (a / ih) * h,
      });
      return;
    }
    const type = ['suelo', 'solid'].includes(cls)
      ? 'solid'
      : ['plataforma', 'oneway'].includes(cls)
        ? 'floor'
        : ['peligro', 'hazard'].includes(cls)
          ? 'event'
          : null;
    if (!type) return;
    regions.push({
      id: 'r' + regions.length,
      type,
      x,
      y,
      w,
      h,
      ...(type === 'floor' ? { oneWay: true, h: Math.min(12, h) } : {}),
      ...(type === 'event' ? { hazard: true } : {}),
    });
  }
  function walk(layers: any[], dx = 0, dy = 0) {
    for (const l of layers) {
      if (l.visible === false) continue;
      const ox = dx + (l.offsetx ?? 0),
        oy = dy + (l.offsety ?? 0);
      if (l.type === 'group') {
        walk(l.layers ?? [], ox, oy);
        continue;
      }
      if (l.type === 'tilelayer') {
        if (!Array.isArray(l.data))
          throw Error('Descomprime las celdas del mapa antes de probarlo.');
        l.data.forEach((gid: number, n: number) => {
          if (!gid) return;
          const t = defs.get((gid >>> 0) & 0x1fffffff);
          if (!t) throw Error('Tile no definido: ' + gid);
          collision(
            t.class || t.type || properties(t.properties).collision,
            ((n % (l.width ?? map.width)) + (l.x ?? 0)) * map.tilewidth + ox,
            (Math.floor(n / (l.width ?? map.width)) + (l.y ?? 0)) * map.tileheight + oy,
            map.tilewidth,
            map.tileheight,
            t,
            gid
          );
        });
      }
      for (const o of l.objects ?? []) {
        if (o.visible === false) continue;
        const p = properties(o.properties),
          cls = o.class || o.type || '',
          x = o.x + ox,
          y = o.y + oy;
        if (p.generated) continue;
        if (['inicio', 'spawn'].includes(cls)) {
          spawn = { x, y };
          continue;
        }
        if (['moneda', 'coin'].includes(cls)) {
          coins.push({ id: o.id, x: x + (o.gid ? (o.width ?? 32) / 2 : 0), y });
          continue;
        }
        if (p.gameplay || ['npc', 'puerta', 'objeto'].includes(cls)) continue;
        if (o.gid) {
          const t = defs.get((o.gid >>> 0) & 0x1fffffff);
          if (!t) throw Error('Objeto tile no definido.');
          if (o.rotation)
            throw Error('La colisión de objetos rotados requiere normalizarse antes de probar.');
          collision(
            t.class || t.type || properties(t.properties).collision,
            x,
            y - (o.height ?? map.tileheight),
            o.width ?? map.tilewidth,
            o.height ?? map.tileheight,
            t,
            o.gid
          );
        } else collision(cls, x, y, o.width ?? 0, o.height ?? 0, o);
      }
    }
  }
  walk(map.layers);
  const p = properties((map as any).properties),
    supports = regions.filter((r) => ['solid', 'floor', 'stairs'].includes(r.type));
  if (!supports.length)
    throw Error('No hay suelo: clasifica los tiles/rectángulos como suelo, plataforma o escalera.');
  return {
    width,
    height,
    floor: Number(p.floor ?? Math.max(...supports.map((r) => r.y))),
    spawn: spawn ?? { x: Number(p.spawnX ?? 96), y: Number(p.spawnY ?? supports[0].y) },
    regions,
    coins,
  };
}
