import fs from 'node:fs';
import path from 'node:path';
import { toTSX, toTMX } from '../src/xml.ts';
import { generateKenney } from '../src/generator.ts';
import { mapGeometry } from '../src/geometry.ts';
const root = path.resolve(import.meta.dirname, '../../..'),
  out = path.join(root, 'public/maps/taller/atlas'),
  catalog = JSON.parse(
    fs.readFileSync(path.join(root, 'public/maps/taller/kenney-atlas.json'), 'utf8')
  ),
  definitions = JSON.parse(fs.readFileSync(path.join(out, 'catalogo.json'), 'utf8'));
for (const [id, meta] of Object.entries(definitions)) {
  const { lookup, ...set } = meta;
  fs.writeFileSync(path.join(out, 'kenney-' + id + '.tsx'), toTSX(set));
}
const theme = catalog.themes[0],
  old = JSON.parse(
    fs.readFileSync(
      path.join(root, 'art-source/variantes/platon-rampas-2026-12-02/plato.json'),
      'utf8'
    )
  );
for (const id of ['entrada', 'prisioneros', 'fuego', 'ascenso', 'salida']) {
  const m = generateKenney(theme, {
    theme: 'caverna',
    layout: 'ramps',
    columns: 20,
    floors: 1,
    seed: 7,
  });
  m.height = 12;
  const width = 20,
    rows = 12,
    offset = 48,
    cells = Array(width * rows).fill(0),
    g = theme.roles;
  let top = 8,
    oid = 1;
  for (let x = 0; x < width; x++) {
    if (id === 'ascenso' && x >= 4 && x < 14) {
      cells[(top - 1) * width + x] = (g.rampLower | 0x80000000) >>> 0;
      cells[(top - 1) * width + x + 1] = (g.rampUpper | 0x80000000) >>> 0;
      for (let y = top; y < rows; y++) {
        cells[y * width + x] = g.body;
        cells[y * width + x + 1] = g.body;
      }
      x++;
      top--;
      continue;
    }
    cells[top * width + x] = g.top;
    for (let y = top + 1; y < rows; y++) cells[y * width + x] = g.body;
  }
  const layers = m.layers.filter((l) => l.name.startsWith('Fondo'));
  for (const l of layers)
    for (const o of l.objects) {
      o.y = 768;
      o.height = 768;
      o.id = oid++;
    }
  layers.push({
    id: 4,
    name: 'Terreno · pintar tiles aquí',
    type: 'tilelayer',
    width,
    height: rows,
    offsety: offset,
    visible: true,
    opacity: 1,
    data: cells,
    properties: [{ name: 'depth', type: 'int', value: -10 }],
  });
  layers.push({
    id: 5,
    name: 'Jugabilidad',
    type: 'objectgroup',
    visible: true,
    opacity: 1,
    objects: [
      {
        id: oid++,
        name: 'inicio',
        class: 'inicio',
        point: true,
        x: 96,
        y: 560,
        width: 0,
        height: 0,
        rotation: 0,
        visible: true,
      },
    ],
  });
  m.layers = layers;
  m.properties = [
    { name: 'floor', type: 'int', value: 560 },
    { name: 'cameraMinY', type: 'int', value: 0 },
    { name: 'variant', value: 'atlas-64' },
    { name: 'source', value: 'copia por tiles de la plantilla con rampas' },
  ];
  const geometry = mapGeometry(m);
  const game = layers.at(-1).objects;
  for (const o of old.interiors[id].items) {
    const support =
      geometry.regions
        .filter((r) => o.x >= r.x && o.x <= r.x + r.w && r.type !== 'event')
        .map((r) => (r.type === 'stairs' ? r.bottom + ((r.y - r.bottom) * (o.x - r.x)) / r.w : r.y))
        .sort((a, b) => a - b)[0] ?? 560;
    game.push({
      id: oid++,
      name: o.id,
      class: o.characterId ? 'npc' : o.type === 'door' ? 'puerta' : 'objeto',
      point: true,
      x: o.x,
      y: support,
      width: 0,
      height: 0,
      visible: true,
      rotation: 0,
      properties: [{ name: 'gameplay', type: 'bool', value: true }],
    });
  }
  const backgrounds = m.tilesets[1];
  for (const t of backgrounds.tiles ?? []) if (t.image) t.image = '../' + t.image;
  fs.writeFileSync(path.join(out, 'fondos-caverna.tsx'), toTSX(backgrounds));
  m.nextobjectid = oid;
  m.nextlayerid = 6;
  fs.writeFileSync(
    path.join(out, 'rampas-' + id + '.tmx'),
    toTMX(m, [
      { firstgid: 1, source: 'kenney-default.tsx' },
      { firstgid: backgrounds.firstgid, source: 'fondos-caverna.tsx' },
    ])
  );
}
console.log('5 mapas TMX y tilesets default/double preparados con atlas originales.');
