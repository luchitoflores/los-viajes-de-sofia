import { tiledDefaults } from './defaults.ts';
import type { TiledMap } from './tiled.ts';
export interface KenneyTile {
  id: string;
  image: string;
  width: number;
  height: number;
  class?: string;
  polygon?: { x: number; y: number }[];
}
export interface KenneyTheme {
  id: string;
  name: string;
  color: string;
  tiles: KenneyTile[];
  backgrounds: { tile: string; parallax: number }[];
  atlas?: TiledMap['tilesets'][number];
  roles?: Record<string, number>;
}
export interface GenerationSettings {
  theme: string;
  layout: 'ramps' | 'platforms';
  columns: number;
  floors: number;
  seed: number;
}
const prop = (v: Record<string, any>) =>
  Object.entries(v).map(([name, value]) => ({
    name,
    type: typeof value === 'boolean' ? 'bool' : typeof value === 'number' ? 'float' : 'string',
    value,
  }));
/** Deterministic terrain presets, not a narrative/AI generator. The original world is never mutated. */
export function generateKenney(theme: KenneyTheme, options: GenerationSettings): TiledMap {
  if (
    !Number.isInteger(options.seed) ||
    options.seed < 0 ||
    options.seed > 4294967295 ||
    theme.id !== options.theme ||
    !Number.isInteger(options.columns) ||
    options.columns < 20 ||
    options.columns > 100 ||
    !Number.isInteger(options.floors) ||
    options.floors < 1 ||
    options.floors > 4 ||
    !['ramps', 'platforms'].includes(options.layout)
  )
    throw Error('Escoge 20–100 columnas, 1–4 pisos y un tipo de recorrido válido.');
  const cols = options.columns,
    rows = options.floors * 16,
    tw = 64,
    width = cols * tw,
    height = rows * tw,
    base = height - 192;
  let state = options.seed >>> 0,
    oid = 1;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const gid = (id: string) => {
    if (theme.roles?.[id]) return theme.roles[id];
    const i = theme.tiles.findIndex((t) => t.id === id);
    if (i < 0) throw Error('Falta tile ' + id);
    return (theme.atlas?.tilecount ?? 0) + i + 1;
  };
  const cells = Array(cols * rows).fill(0),
    objects: any[] = [],
    gameplay: any[] = [{ id: oid++, name: 'inicio', class: 'inicio', point: true, x: 96, y: base }];
  const fill = (x: number, y: number, id: string) => {
    if (x >= 0 && x < cols && y >= 0 && y < rows) cells[y * cols + x] = gid(id);
  };
  const object = (id: string, x: number, y: number, w: number, h: number) =>
    objects.push({ id: oid++, gid: gid(id), x, y, width: w, height: h, rotation: 0 });
  const coin = (x: number, y: number) =>
    gameplay.push({
      id: oid++,
      name: 'moneda-' + oid,
      class: 'moneda',
      gid: gid('coin'),
      x: x - 16,
      y,
      width: 32,
      height: 32,
      properties: prop({ gameplay: true }),
    });
  if (options.layout === 'ramps') {
    let top = rows - 3;
    for (let x = 0; x < cols; x++) {
      if (x >= 6 && x < cols - 6 && x % 8 === 6 && top > rows - 8) {
        if (theme.atlas) {
          cells[(top - 1) * cols + x] = (gid('rampLower') | 0x80000000) >>> 0;
          cells[(top - 1) * cols + x + 1] = (gid('rampUpper') | 0x80000000) >>> 0;
        } else object('ramp', x * tw, top * tw, 128, 64);
        for (let a = 0; a < 2; a++) for (let y = top; y < rows; y++) fill(x + a, y, 'body');
        x++;
        top--;
        continue;
      }
      fill(x, top, 'top');
      for (let y = top + 1; y < rows; y++) fill(x, y, 'body');
      if (x % 5 === 3) coin(x * tw + 32, top * tw - 26);
    }
  } else {
    for (let x = 0; x < cols; x++)
      for (let y = rows - 3; y < rows; y++) fill(x, y, y === rows - 3 ? 'top' : 'body');
    const steps = Math.max(4, Math.floor((rows - 7) / 2)),
      span = Math.max(3, Math.floor((cols - 6) / 4));
    for (let i = 0; i < steps; i++) {
      const lap = Math.floor(i / span),
        at = i % span,
        x = 3 + (lap % 2 ? span - 1 - at : at) * 4,
        y = rows - 5 - i * 2;
      for (let a = 0; a < 3; a++) fill(x + a, y, 'platform');
      coin((x + 1) * tw + 32, y * tw - 26);
    }
  }
  for (let x = 3; x < cols - 2; x += 6)
    if (random() > 0.25) {
      const ramp = objects.find(
          (o) => !theme.atlas && o.gid === gid('ramp') && x * tw >= o.x && x * tw < o.x + o.width
        ),
        row = Array.from({ length: rows }, (_, y) => y).find((y) => cells[y * cols + x]);
      const ground =
        options.layout === 'ramps'
          ? ramp
            ? ramp.y - (x * tw - ramp.x) / 2
            : (row ?? rows - 3) * tw
          : base;
      object('crystal', x * tw, ground, 40 + random() * 15, 40);
    }
  const layers: any[] = [];
  for (const [i, b] of theme.backgrounds.entries()) {
    const t = theme.tiles.find((t) => t.id === b.tile)!;
    const bg = [];
    for (let x = -width; x < width * 2; x += 1280)
      bg.push({ id: oid++, gid: gid(b.tile), x, y: height, width: 1280, height });
    layers.push({
      id: layers.length + 1,
      name: 'Fondo ' + (i + 1),
      type: 'objectgroup',
      parallaxx: b.parallax,
      parallaxy: 0.15,
      objects: bg,
      properties: prop({ depth: -40 + i * 5 }),
    });
  }
  layers.push(
    {
      id: layers.length + 1,
      name: 'Terreno editable',
      type: 'tilelayer',
      width: cols,
      height: rows,
      data: cells,
      properties: prop({ depth: -10 }),
    },
    {
      id: layers.length + 2,
      name: 'Rampas y decoración',
      type: 'objectgroup',
      objects,
      properties: prop({ depth: -8 }),
    },
    { id: layers.length + 3, name: 'Jugabilidad', type: 'objectgroup', objects: gameplay }
  );
  return tiledDefaults({
    type: 'map',
    version: '1.10',
    orientation: 'orthogonal',
    renderorder: 'right-down',
    infinite: false,
    width: cols,
    height: rows,
    tilewidth: 64,
    tileheight: 64,
    backgroundcolor: theme.color,
    nextobjectid: oid,
    nextlayerid: layers.length + 1,
    properties: prop({
      floor: base,
      spawnX: 96,
      spawnY: base,
      cameraMinY: 0,
      generator: 'sofia-kenney-1',
      seed: options.seed,
      theme: theme.id,
    }),
    layers,
    tilesets: [
      ...(theme.atlas ? [structuredClone(theme.atlas)] : []),
      {
        firstgid: (theme.atlas?.tilecount ?? 0) + 1,
        name: 'Kenney · ' + theme.name,
        tilewidth: 64,
        tileheight: 64,
        columns: 0,
        tilecount: theme.tiles.length,
        tiles: theme.tiles.map((t, i) => ({
          id: i,
          image: t.image,
          imagewidth: t.width,
          imageheight: t.height,
          class: t.class,
          properties: prop({ asset: t.id }),
          ...(t.polygon
            ? { objectgroup: { objects: [{ id: 1, x: 0, y: 0, polygon: t.polygon }] } }
            : {}),
        })),
      },
    ],
  } as TiledMap);
}
