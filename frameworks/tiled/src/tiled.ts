export interface TiledProperty {
  name: string;
  type?: string;
  value: any;
}
export interface TiledObject {
  id: number;
  name?: string;
  class?: string;
  type?: string;
  gid?: number;
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
  visible?: boolean;
  polygon?: { x: number; y: number }[];
  properties?: TiledProperty[];
}
export interface TiledLayer {
  type: string;
  name: string;
  data?: number[];
  width?: number;
  height?: number;
  x?: number;
  y?: number;
  offsetx?: number;
  offsety?: number;
  parallaxx?: number;
  parallaxy?: number;
  visible?: boolean;
  opacity?: number;
  objects?: TiledObject[];
  layers?: TiledLayer[];
  properties?: TiledProperty[];
}
export interface TiledMap {
  version?: string | number;
  orientation?: string;
  renderorder?: string;
  nextobjectid?: number;
  nextlayerid?: number;
  properties?: TiledProperty[];
  backgroundcolor?: string;
  type: string;
  width: number;
  height: number;
  tilewidth: number;
  tileheight: number;
  infinite?: boolean;
  layers: TiledLayer[];
  tilesets: {
    firstgid: number;
    image?: string;
    imagewidth?: number;
    imageheight?: number;
    spacing?: number;
    margin?: number;
    properties?: TiledProperty[];
    name?: string;
    tilewidth?: number;
    tileheight?: number;
    columns?: number;
    tilecount?: number;
    source?: string;
    tiles?: {
      id: number;
      class?: string;
      objectgroup?: { objects: any[] };
      image?: string;
      imagewidth?: number;
      imageheight?: number;
      properties?: TiledProperty[];
      animation?: { tileid: number; duration: number }[];
    }[];
  }[];
}
export const properties = (p?: TiledProperty[]) =>
  Object.fromEntries((p ?? []).map((p) => [p.name, p.value]));
export interface TiledPlacement {
  asset: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  flipX: boolean;
  flipY: boolean;
  depth: number;
  px: number;
  py: number;
  alpha: number;
  tint?: number;
  sway?: boolean;
  frames?: { asset: string; duration: number }[];
  bake: boolean;
  frame?: { name: string; x: number; y: number; w: number; h: number };
}
export function tiledPlacements(map: TiledMap) {
  if (
    map.type !== 'map' ||
    map.infinite ||
    !Array.isArray(map.layers) ||
    map.tilesets.some((s) => s.source)
  )
    throw Error(
      'Exporta el mapa Tiled finito a JSON con tilesets incorporados mediante el importador.'
    );
  const tiles = new Map<number, { tile: any; first: number }>();
  for (const set of map.tilesets) {
    if (set.image) {
      const defs = new Map((set.tiles ?? []).map((t) => [t.id, t]));
      for (let id = 0; id < (set.tilecount ?? 0); id++) {
        const t = defs.get(id) ?? { id },
          w = set.tilewidth!,
          h = set.tileheight!,
          columns = set.columns!,
          asset = properties(set.properties).asset;
        tiles.set(set.firstgid + id, {
          tile: {
            ...t,
            properties: [...(t.properties ?? []), { name: 'asset', value: asset }],
            frame: {
              name: 'tiled-' + w + '-' + h + '-' + id,
              x: (set.margin ?? 0) + (id % columns) * (w + (set.spacing ?? 0)),
              y: (set.margin ?? 0) + Math.floor(id / columns) * (h + (set.spacing ?? 0)),
              w,
              h,
            },
          },
          first: set.firstgid,
        });
      }
    } else
      for (const tile of set.tiles ?? [])
        tiles.set(set.firstgid + tile.id, { tile, first: set.firstgid });
  }
  const result: TiledPlacement[] = [];
  function walk(layers: TiledLayer[], dx = 0, dy = 0) {
    for (const layer of layers) {
      if (layer.visible === false) continue;
      const lp = properties(layer.properties),
        ox = dx + (layer.offsetx ?? 0),
        oy = dy + (layer.offsety ?? 0);
      if (layer.type === 'group') {
        walk(layer.layers ?? [], ox, oy);
        continue;
      }
      const add = (
        gid: number,
        x: number,
        y: number,
        w?: number,
        h?: number,
        rotation = 0,
        op: Record<string, any> = {}
      ) => {
        const def = tiles.get((gid >>> 0) & 0x1fffffff);
        if (!def) return;
        const tp = properties(def.tile.properties),
          p = { ...lp, ...op };
        if (p.gameplay) return;
        if (!tp.asset) throw Error('Tile sin recurso importado: ' + gid);
        let fx = !!((gid >>> 0) & 0x80000000),
          fy = !!((gid >>> 0) & 0x40000000),
          extra = 0,
          xx = x + ox,
          yy = y + oy;
        const ww = w ?? map.tilewidth,
          hh = h ?? map.tileheight;
        if ((gid >>> 0) & 0x20000000) {
          extra = fx ? 90 : 270;
          fx = fx === fy;
          fy = false;
          const a = (extra * Math.PI) / 180,
            b = (rotation * Math.PI) / 180,
            dx = ww / 2 - (Math.cos(a) * ww) / 2 + (Math.sin(a) * hh) / 2,
            dy = hh / 2 - (Math.sin(a) * ww) / 2 - (Math.cos(a) * hh) / 2;
          xx += Math.cos(b) * dx - Math.sin(b) * dy;
          yy += Math.sin(b) * dx + Math.cos(b) * dy;
        }
        result.push({
          frame: def.tile.frame,
          asset: tp.asset,
          x: xx,
          y: yy,
          w: ww,
          h: hh,
          rotation: rotation + extra,
          flipX: fx,
          flipY: fy,
          depth: Number(p.depth ?? -10),
          px: layer.parallaxx ?? 1,
          py: layer.parallaxy ?? 1,
          alpha: Number(p.alpha ?? layer.opacity ?? 1),
          tint: p.tint === undefined ? undefined : Number(p.tint),
          sway: !!p.sway,
          bake:
            !extra &&
            !def.tile.animation?.length &&
            layer.type === 'tilelayer' &&
            (layer.parallaxx ?? 1) === 1 &&
            (layer.parallaxy ?? 1) === 1 &&
            ox % map.tilewidth === 0 &&
            oy % map.tileheight === 0,
          frames: def.tile.animation?.map((f: any) => ({
            asset: properties(tiles.get(def.first + f.tileid)?.tile.properties).asset,
            duration: f.duration,
          })),
        });
      };
      if (layer.type === 'tilelayer') {
        if (!Array.isArray(layer.data))
          throw Error('El importador debe descomprimir las celdas del mapa.');
        layer.data.forEach((gid, index) => {
          if (gid)
            add(
              gid,
              ((index % (layer.width ?? map.width)) + (layer.x ?? 0)) * map.tilewidth,
              (Math.floor(index / (layer.width ?? map.width)) + (layer.y ?? 0)) * map.tileheight
            );
        });
      }
      if (layer.type === 'objectgroup')
        for (const obj of layer.objects ?? []) {
          if (obj.visible === false || !obj.gid) continue;
          const angle = ((obj.rotation ?? 0) * Math.PI) / 180,
            h = obj.height ?? map.tileheight;
          add(
            obj.gid,
            obj.x + Math.sin(angle) * h,
            obj.y - Math.cos(angle) * h,
            obj.width,
            h,
            obj.rotation,
            properties(obj.properties)
          );
        }
    }
  }
  walk(map.layers);
  return result;
}
