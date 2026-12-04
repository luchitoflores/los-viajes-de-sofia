import type { TiledMap } from './tiled.ts';
/** Tiled's native reader expects explicit visibility/opacity in authored JSON. */
export function tiledDefaults(map: TiledMap) {
  const objects = (list: any[]) => {
    for (const o of list) {
      o.visible ??= true;
      o.rotation ??= 0;
      o.width ??= 0;
      o.height ??= 0;
    }
  };
  const layers = (list: any[]) => {
    for (const l of list) {
      l.visible ??= true;
      l.opacity ??= 1;
      l.x ??= 0;
      l.y ??= 0;
      l.offsetx ??= 0;
      l.offsety ??= 0;
      if (l.objects) objects(l.objects);
      if (l.layers) layers(l.layers);
    }
  };
  layers(map.layers);
  for (const s of map.tilesets)
    for (const t of s.tiles ?? []) if (t.objectgroup) objects(t.objectgroup.objects);
  return map;
}
