import fs from 'node:fs';
import path from 'node:path';
export const RUNTIME_LAB_FILES = [
  'lab/curvas-caverna.html',
  'lab/gdevelop/assets/kenney-caverna-remastered/mid.png',
  ...Array.from({ length: 6 }, (_, i) => `lab/gdevelop/assets/sofia-derrota/derrota-0${i}.png`),
  'lab/gdevelop/assets/kenney/tiles/coin_gold.png',
];
export function copyPhaserPublic(source, destination, includeLabSources = false) {
  function copy(from, to, root = false) {
    if (!fs.existsSync(from)) return;
    fs.mkdirSync(to, { recursive: true });
    for (const e of fs.readdirSync(from, { withFileTypes: true })) {
      if (root && e.name === 'lab' && !includeLabSources) continue;
      const a = path.join(from, e.name),
        b = path.join(to, e.name);
      if (e.isDirectory()) copy(a, b);
      else if (e.isFile()) fs.copyFileSync(a, b);
    }
  }
  copy(source, destination, true);
  if (!includeLabSources)
    for (const file of RUNTIME_LAB_FILES) {
      const from = path.join(source, file);
      if (!fs.existsSync(from)) throw Error('Recurso de ejecución ausente: ' + file);
      const to = path.join(destination, file);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
    }
}
