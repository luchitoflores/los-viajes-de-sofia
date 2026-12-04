import type { CharacterRecord } from '../worlds/characters';
import type { Asset, WorldDefinition } from '../worlds/schema';
let database: Promise<IDBDatabase> | null = null;
let journal: { worlds: Set<string>; characters: Set<string>; resources: Set<string> } | null = null;
function openDatabase() {
  return (database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const r = indexedDB.open('sofia-world-editor', 3);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains('worlds'))
        r.result.createObjectStore('worlds', { keyPath: 'id' });
      if (!r.result.objectStoreNames.contains('resources')) r.result.createObjectStore('resources');
      if (!r.result.objectStoreNames.contains('characters'))
        r.result.createObjectStore('characters', { keyPath: 'id' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => {
      database = null;
      reject(Error('No se pudo abrir el guardado del editor.'));
    };
    r.onblocked = () => {
      database = null;
      reject(Error('Cierra otras pestañas del editor para guardar.'));
    };
  }));
}
export async function readDraft(id: string): Promise<unknown> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readonly'),
      r = tx.objectStore('worlds').get(id);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(Error('No se pudo leer el mundo guardado.'));
  });
}
export async function writeDraft(world: WorldDefinition): Promise<void> {
  journal?.worlds.add(world.id);
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readwrite');
    tx.objectStore('worlds').put(structuredClone(world));
    tx.oncomplete = () => {
      window.dispatchEvent(new CustomEvent('sofia-content-saved', { detail: { world: world.id } }));
      resolve();
    };
    tx.onerror = () =>
      reject(Error('No se pudo guardar el mundo. Exporta el JSON para conservarlo.'));
    tx.onabort = () => reject(Error('Se canceló el guardado. Exporta el JSON para conservarlo.'));
  });
}

export async function readDrafts(): Promise<unknown[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('worlds', 'readonly'),
      r = tx.objectStore('worlds').getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(Error('No se pudo leer la biblioteca de mundos.'));
  });
}

export async function readResources(): Promise<Record<string, Asset>> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('resources', 'readonly'),
      store = tx.objectStore('resources'),
      values = store.getAll(),
      keys = store.getAllKeys();
    tx.oncomplete = () =>
      resolve(Object.fromEntries(keys.result.map((key, i) => [key, values.result[i]])));
    tx.onerror = () => reject(Error('No se pudo leer la biblioteca de recursos.'));
  });
}
export async function writeResources(resources: Record<string, Asset>): Promise<void> {
  for (const id of Object.keys(resources)) journal?.resources.add(id);
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('resources', 'readwrite');
    for (const [id, asset] of Object.entries(resources)) tx.objectStore('resources').put(asset, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(Error('No se pudo guardar la biblioteca de recursos.'));
    tx.onabort = () => reject(Error('Se canceló el guardado de recursos.'));
  });
}

export async function readCharacters(): Promise<CharacterRecord[]> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('characters', 'readonly'),
      r = tx.objectStore('characters').getAll();
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(Error('No se pudo leer el catálogo de personajes.'));
  });
}
export async function writeCharacter(c: CharacterRecord): Promise<void> {
  journal?.characters.add(c.id);
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('characters', 'readwrite');
    tx.objectStore('characters').put(structuredClone(c));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(Error('No se pudo guardar el personaje.'));
    tx.onabort = () => reject(Error('Se canceló el guardado del personaje.'));
  });
}
export async function writeDraftBatch(
  worlds: WorldDefinition[],
  characters: CharacterRecord[] = [],
  resources: Record<string, Asset> = {}
): Promise<void> {
  for (const w of worlds) journal?.worlds.add(w.id);
  for (const c of characters) journal?.characters.add(c.id);
  for (const id of Object.keys(resources)) journal?.resources.add(id);
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      [
        'worlds',
        ...(characters.length ? ['characters'] : []),
        ...(Object.keys(resources).length ? ['resources'] : []),
      ],
      'readwrite'
    );
    for (const [id, asset] of Object.entries(resources))
      tx.objectStore('resources').put(structuredClone(asset), id);
    for (const c of characters) tx.objectStore('characters').put(structuredClone(c));
    for (const world of worlds) tx.objectStore('worlds').put(structuredClone(world));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(Error('No se pudo guardar el lote de mundos.'));
    tx.onabort = () => reject(Error('Se canceló el lote; no se guardaron mundos parciales.'));
  });
}
export async function draftSnapshot() {
  const [worlds, characters, resources] = await Promise.all([
    readDrafts(),
    readCharacters(),
    readResources(),
  ]);
  const touched = {
    worlds: new Set<string>(),
    characters: new Set<string>(),
    resources: new Set<string>(),
  };
  journal = touched;
  return { worlds: worlds as WorldDefinition[], characters, resources, touched };
}
export function hasDraftWrites() {
  return !!journal && journal.worlds.size + journal.characters.size + journal.resources.size > 0;
}
export function finishDraftSnapshot() {
  journal = null;
}
/** Explicit discard of this authoring session, independent of played profiles. */
export async function restoreDraftSnapshot(value: Awaited<ReturnType<typeof draftSnapshot>>) {
  const db = await openDatabase();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(['worlds', 'characters', 'resources'], 'readwrite');
    for (const name of ['worlds', 'characters'] as const)
      for (const id of value.touched[name]) {
        const old = value[name].find((v) => v.id === id);
        old ? tx.objectStore(name).put(old) : tx.objectStore(name).delete(id);
      }
    for (const id of value.touched.resources) {
      const old = value.resources[id];
      old ? tx.objectStore('resources').put(old, id) : tx.objectStore('resources').delete(id);
    }
    tx.oncomplete = () => {
      journal = null;
      resolve();
    };
    tx.onerror = () =>
      reject(Error('No se pudieron descartar los cambios; el editor sigue abierto.'));
    tx.onabort = () => reject(Error('Se canceló el descarte; el editor sigue abierto.'));
  });
}
