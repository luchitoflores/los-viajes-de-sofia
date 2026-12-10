import { tiledDefaults } from './defaults.ts';
import type { TiledLayer, TiledMap, TiledObject, TiledProperty } from './tiled.ts';

const cell = 64;
const columns = 20;
const rows = 11;
const floor = 9 * cell;
const roof = 3 * cell;

/** Stone material shared by the Tiled preset and its downloadable map. */
export const caveStone = [
  { id: 'piedra', size: cell },
  { id: 'suelo-recto', size: cell },
  { id: 'suelo-subida', size: 2 * cell },
  { id: 'suelo-bajada', size: 2 * cell },
  { id: 'techo-recto', size: cell },
  { id: 'techo-descenso', size: 2 * cell },
  { id: 'techo-ascenso', size: 2 * cell },
] as const;

type StoneId = (typeof caveStone)[number]['id'];

function property(name: string, value: string | number): TiledProperty {
  return { name, value, type: typeof value === 'number' ? 'int' : 'string' };
}

function curvePoints(y: number, change: number) {
  // Match the Bézier handles used to draw each 128 px piece.
  return Array.from({ length: 9 }, (_, index) => {
    const t = index / 8;
    const u = 1 - t;
    return {
      x: cell * (3 * u * u * t + 3 * u * t * t + 2 * t ** 3),
      y: y + change * (3 * u * t * t + t ** 3),
    };
  });
}

export function createCurvedCave(materialDirectory: URL): TiledMap {
  let nextId = 1;
  const tiles: TiledObject[] = [];
  const physics: TiledObject[] = [];
  const cells = Array<number>(columns * rows).fill(0);
  const put = (id: StoneId, x: number, top: number) => {
    const index = caveStone.findIndex((tile) => tile.id === id);
    const size = caveStone[index].size;
    tiles.push({ id: nextId++, gid: index + 1, x, y: top + size, width: size, height: size });
  };
  const solid = (x: number, y: number, width: number, height: number) => {
    physics.push({ id: nextId++, class: 'suelo', x, y, width, height });
  };

  for (let column = 0; column < columns; column++) {
    const x = column * cell;
    const central = column >= 6 && column < 14;
    const transition = column === 4 || column === 5 || column === 14 || column === 15;
    const ground = central ? floor - cell : floor;
    const ceiling = central ? roof + cell : roof;
    for (let row = 0; row < rows; row++) {
      if (row * cell < ceiling - cell || row * cell >= ground + cell) {
        cells[row * columns + column] = 1;
      }
    }
    if (!transition) {
      put('suelo-recto', x, ground);
      put('techo-recto', x, ceiling - cell);
      solid(x, ground, cell, rows * cell - ground);
      solid(x, 0, cell, ceiling);
    }
  }

  for (const [column, direction] of [[4, -1], [14, 1]] as const) {
    const x = column * cell;
    const rising = direction < 0;
    put(rising ? 'suelo-subida' : 'suelo-bajada', x, floor - cell);
    put(rising ? 'techo-descenso' : 'techo-ascenso', x, roof - cell);
    const feet = curvePoints(rising ? floor : floor - cell, direction * cell);
    const head = curvePoints(rising ? roof : roof + cell, -direction * cell);
    for (let index = 1; index < feet.length; index++) {
      const a = feet[index - 1];
      const b = feet[index];
      const y = Math.min(a.y, b.y);
      const width = b.x - a.x;
      const height = Math.abs(b.y - a.y);
      physics.push({
        id: nextId++,
        class: 'escalera',
        x: x + a.x,
        y,
        width,
        height,
        polygon: [
          { x: 0, y: a.y - y },
          { x: width, y: b.y - y },
          { x: width, y: height + cell },
          { x: 0, y: height + cell },
        ],
      });
      solid(x + a.x, 0, width, Math.min(head[index - 1].y, head[index].y));
    }
  }
  physics.push({ id: nextId++, class: 'inicio', x: 96, y: floor });

  const layers: TiledLayer[] = [
    { type: 'tilelayer', name: 'Relleno de piedra', width: columns, height: rows, data: cells,
      properties: [property('depth', -10)] },
    { type: 'objectgroup', name: 'Curvas y bordes de piedra', objects: tiles,
      properties: [property('depth', -9)] },
    { type: 'objectgroup', name: 'Colisiones y punto de inicio', objects: physics },
  ];

  return tiledDefaults({
    type: 'map', orientation: 'orthogonal', width: columns, height: rows,
    tilewidth: cell, tileheight: cell, infinite: false,
    backgroundcolor: '#172a35',
    nextobjectid: nextId,
    properties: [property('title', 'Caverna y curvas · Piedra Kenney'), property('floor', floor)],
    layers,
    tilesets: [{
      firstgid: 1, name: 'Piedra Kenney · bordes curvos', columns: 0,
      tilewidth: 2 * cell, tileheight: 2 * cell, tilecount: caveStone.length,
      tiles: caveStone.map(({ id, size }, index) => ({
        id: index,
        image: new URL(id + '.png', materialDirectory).href,
        imagewidth: size,
        imageheight: size,
        properties: [property('asset', 'caverna-piedra-' + id)],
      })),
    }],
  });
}
