import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateKenney } from '../src/generator.ts';
import { toTSX, toTMX } from '../src/xml.ts';
import { mapGeometry } from '../src/geometry.ts';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'),
  args = process.argv.slice(2);
const get = (name, fallback) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? fallback : (args[i + 1] ?? fallback);
};
const themeId = get('theme', 'caverna'),
  layout = get('layout', 'ramps'),
  seed = Number(get('seed', '7'));
const catalogFile = path.join(root, 'public/maps/taller/kenney-atlas.json'),
  catalog = JSON.parse(fs.readFileSync(catalogFile, 'utf8')),
  theme = catalog.themes.find((t) => t.id === themeId);
if (!theme) throw Error('Material no disponible. Usa caverna, bosque o desierto.');
const map = generateKenney(theme, {
  theme: themeId,
  layout,
  columns: Number(get('columns', '40')),
  floors: Number(get('floors', '1')),
  seed,
});
mapGeometry(map);
const target = path.resolve(
  root,
  get('out', `public/maps/taller/generados/${themeId}-${layout}-${seed}.tmx`)
);
if (!target.startsWith(root + path.sep) || !['.tmx', '.tmj'].includes(path.extname(target)))
  throw Error('La salida debe ser un TMX/TMJ dentro del proyecto.');
if (fs.existsSync(target))
  throw Error('El archivo ya existe; elige otro --out para conservar tus ediciones.');
const refs = [];
fs.mkdirSync(path.dirname(target), { recursive: true });
for (const [i, set] of map.tilesets.entries()) {
  if (set.image)
    set.image = path
      .relative(path.dirname(target), path.resolve(path.dirname(catalogFile), set.image))
      .replaceAll('\\', '/');
  for (const tile of set.tiles ?? [])
    if (tile.image)
      tile.image = path
        .relative(path.dirname(target), path.resolve(path.dirname(catalogFile), tile.image))
        .replaceAll('\\', '/');
  const name = path.basename(target, path.extname(target)) + '-tiles-' + i + '.tsx';
  fs.writeFileSync(path.join(path.dirname(target), name), toTSX(set));
  refs.push({ firstgid: set.firstgid, source: name });
}
fs.writeFileSync(
  target,
  path.extname(target) === '.tmx' ? toTMX(map, refs) : JSON.stringify(map, null, 2) + '\n'
);
console.log('Mapa generado sin modificar mundos: ' + target);
