import type { TiledMap } from './tiled.ts';
const xml = (text: string) => {
  const d = new DOMParser().parseFromString(text, 'application/xml');
  if (d.querySelector('parsererror')) throw Error('XML de Tiled inválido.');
  return d.documentElement;
};
const props = (e: Element) =>
  Array.from(e.querySelector(':scope > properties')?.children ?? []).map((p) => {
    const type = p.getAttribute('type') ?? 'string',
      value = p.getAttribute('value') ?? p.textContent ?? '';
    return {
      name: p.getAttribute('name'),
      type,
      value:
        type === 'bool'
          ? value === 'true'
          : ['int', 'float'].includes(type)
            ? Number(value)
            : value,
    };
  });
const num = (e: Element, k: string, d = 0) => Number(e.getAttribute(k) ?? d);
const objects = (e: Element) =>
  Array.from(e.children)
    .filter((o) => o.tagName === 'object')
    .map((o) => {
      const p = o.querySelector('polygon');
      return {
        id: num(o, 'id'),
        name: o.getAttribute('name') ?? '',
        class: o.getAttribute('class') ?? o.getAttribute('type') ?? '',
        x: num(o, 'x'),
        y: num(o, 'y'),
        width: num(o, 'width'),
        height: num(o, 'height'),
        rotation: num(o, 'rotation'),
        visible: o.getAttribute('visible') !== '0',
        properties: props(o),
        ...(o.hasAttribute('gid') ? { gid: num(o, 'gid') } : {}),
        ...(o.querySelector('point') ? { point: true } : {}),
        ...(p
          ? {
              polygon: (p.getAttribute('points') ?? '').split(' ').map((v) => {
                const [x, y] = v.split(',').map(Number);
                return { x, y };
              }),
            }
          : {}),
      };
    });
const clean = (path: string) => {
  const out: string[] = [];
  for (const p of path.replaceAll('\\', '/').split('/'))
    if (p === '..') out.pop();
    else if (p && p !== '.') out.push(p);
  return out.join('/');
};
/** Browser-only sandbox import. Files are never uploaded or written to game saves. */
export async function readBrowserMap(source: string | File, files: File[] = []): Promise<TiledMap> {
  const local = typeof source !== 'string',
    all = local ? [source, ...files] : [];
  const entries = new Map(all.map((f) => [clean(f.webkitRelativePath || f.name), f]));
  const sourcePath = local
    ? clean(source.webkitRelativePath || source.name)
    : new URL(source, location.href).href;
  const resolve = (name: string, base: string) =>
    local ? clean(base.slice(0, base.lastIndexOf('/') + 1) + name) : new URL(name, base).href;
  const file = (path: string) => {
    if (entries.has(path)) return entries.get(path)!;
    const matches = [...entries].filter(
      ([key]) =>
        key.endsWith('/' + path) ||
        path.endsWith('/' + key) ||
        key === path ||
        key.split('/').pop() === path.split('/').pop()
    );
    if (matches.length !== 1)
      throw Error(
        'Adjunta la carpeta con el recurso: ' + path + (matches.length ? ' (nombre ambiguo)' : '')
      );
    return matches[0][1];
  };
  const text = async (path: string) =>
    local
      ? file(path).text()
      : fetch(path).then(async (r) => {
          if (!r.ok) throw Error('No se encontró ' + path);
          return r.text();
        });
  const imageCache = new Map<string, Promise<HTMLImageElement>>();
  const image = (path: string) => {
    if (!imageCache.has(path))
      imageCache.set(
        path,
        (async () => {
          const url = local ? URL.createObjectURL(file(path)) : path;
          try {
            const im = new Image();
            im.src = url;
            await im.decode();
            return im;
          } finally {
            if (local) URL.revokeObjectURL(url);
          }
        })()
      );
    return imageCache.get(path)!;
  };
  const tilesetXML = (e: Element): any => ({
    name: e.getAttribute('name'),
    tilewidth: num(e, 'tilewidth'),
    tileheight: num(e, 'tileheight'),
    columns: num(e, 'columns'),
    tilecount: num(e, 'tilecount'),
    margin: num(e, 'margin'),
    spacing: num(e, 'spacing'),
    image: e.querySelector(':scope > image')?.getAttribute('source'),
    tiles: Array.from(e.children)
      .filter((t) => t.tagName === 'tile')
      .map((t) => {
        const im = t.querySelector(':scope > image'),
          group = t.querySelector('objectgroup');
        return {
          id: num(t, 'id'),
          class: t.getAttribute('class') ?? t.getAttribute('type'),
          properties: props(t),
          ...(im
            ? {
                image: im.getAttribute('source'),
                imagewidth: num(im, 'width'),
                imageheight: num(im, 'height'),
              }
            : {}),
          ...(group ? { objectgroup: { objects: objects(group) } } : {}),
          ...(t.querySelector('animation')
            ? {
                animation: Array.from(t.querySelector('animation')!.children).map((f) => ({
                  tileid: num(f, 'tileid'),
                  duration: num(f, 'duration'),
                })),
              }
            : {}),
        };
      }),
  });
  async function layersXML(e: Element): Promise<any[]> {
    const ls = [];
    for (const l of e.children) {
      if (l.tagName === 'imagelayer')
        throw Error('Convierte la capa de imagen a un objeto tile antes de importar.');
      if (!['group', 'layer', 'objectgroup'].includes(l.tagName)) continue;
      const d: any = {
        id: num(l, 'id'),
        name: l.getAttribute('name'),
        type: l.tagName === 'layer' ? 'tilelayer' : l.tagName,
        visible: l.getAttribute('visible') !== '0',
        opacity: num(l, 'opacity', 1),
        offsetx: num(l, 'offsetx'),
        offsety: num(l, 'offsety'),
        parallaxx: num(l, 'parallaxx', 1),
        parallaxy: num(l, 'parallaxy', 1),
        properties: props(l),
      };
      if (l.tagName === 'group') d.layers = await layersXML(l);
      else if (l.tagName === 'objectgroup') d.objects = objects(l);
      else {
        d.width = num(l, 'width');
        d.height = num(l, 'height');
        d.x = num(l, 'x');
        d.y = num(l, 'y');
        const data = l.querySelector('data')!,
          encoding = data.getAttribute('encoding');
        if (data.querySelector('chunk')) throw Error('El probador requiere un mapa finito.');
        if (encoding === 'csv')
          d.data = data
            .textContent!.trim()
            .split(',')
            .map((v) => Number(v.trim()));
        else if (encoding === 'base64') {
          let bytes = Uint8Array.from(atob(data.textContent!.replace(/\s/g, '')), (c) =>
            c.charCodeAt(0)
          );
          const compression = data.getAttribute('compression');
          if (compression) {
            if (!['zlib', 'gzip'].includes(compression))
              throw Error('Compresión no soportada: ' + compression);
            const stream = new Blob([bytes])
              .stream()
              .pipeThrough(new DecompressionStream(compression === 'gzip' ? 'gzip' : 'deflate'));
            bytes = new Uint8Array(await new Response(stream).arrayBuffer());
          }
          const view = new DataView(bytes.buffer);
          d.data = Array.from({ length: bytes.length / 4 }, (_, i) => view.getUint32(i * 4, true));
        } else d.data = Array.from(data.children).map((t) => num(t, 'gid'));
      }
      ls.push(d);
    }
    return ls;
  }
  const raw = await text(sourcePath);
  let map: any;
  if (raw.trim().startsWith('<')) {
    const e = xml(raw);
    if (e.tagName !== 'map') throw Error('Selecciona un mapa TMX, no un tileset.');
    map = {
      type: 'map',
      orientation: e.getAttribute('orientation'),
      infinite: e.getAttribute('infinite') === '1',
      width: num(e, 'width'),
      height: num(e, 'height'),
      tilewidth: num(e, 'tilewidth'),
      tileheight: num(e, 'tileheight'),
      backgroundcolor: e.getAttribute('backgroundcolor') ?? undefined,
      properties: props(e),
      layers: await layersXML(e),
      tilesets: Array.from(e.children)
        .filter((t) => t.tagName === 'tileset')
        .map((t) =>
          t.hasAttribute('source')
            ? { firstgid: num(t, 'firstgid'), source: t.getAttribute('source') }
            : { ...tilesetXML(t), firstgid: num(t, 'firstgid') }
        ),
    };
  } else map = JSON.parse(raw);
  if (map.type !== 'map' || map.infinite || map.orientation !== 'orthogonal')
    throw Error('Utiliza un mapa finito ortogonal TMX o TMJ.');
  const used = new Set<number>();
  const walk = (ls: any[]) => {
    for (const l of ls) {
      if (l.type === 'imagelayer')
        throw Error('Convierte la capa de imagen a un objeto tile antes de importar.');
      if (l.type === 'group') walk(l.layers ?? []);
      if (l.type === 'tilelayer') {
        if (!Array.isArray(l.data)) throw Error('Exporta el JSON como matriz de tiles.');
        for (const g of l.data) if (g) used.add((g >>> 0) & 0x1fffffff);
      }
      for (const o of l.objects ?? []) if (o.gid) used.add((o.gid >>> 0) & 0x1fffffff);
    }
  };
  walk(map.layers);
  const sets: any[] = [];
  for (const ref of map.tilesets) {
    let s = ref,
      base = sourcePath;
    if (ref.source) {
      base = resolve(ref.source, base);
      const data = await text(base);
      s = data.trim().startsWith('<') ? tilesetXML(xml(data)) : JSON.parse(data);
      s.firstgid = ref.firstgid;
    }
    sets.push({ ...s, base });
  }
  sets.sort((a, b) => a.firstgid - b.firstgid);
  const resolved: any[] = [];
  let imageId = 0;
  const imageSource = async (path: string) =>
    local
      ? await new Promise<string>((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result));
          r.onerror = rej;
          r.readAsDataURL(file(path));
        })
      : path;
  for (const s of sets) {
    const copy = { ...s };
    delete copy.base;
    if (s.image) {
      const path = resolve(s.image, s.base),
        im = await image(path);
      copy.image = await imageSource(path);
      copy.imagewidth = im.width;
      copy.imageheight = im.height;
      copy.properties = [
        ...(s.properties ?? []).filter((p: any) => p.name !== 'asset'),
        { name: 'asset', value: 'atlas-' + s.firstgid },
      ];
    }
    copy.tiles = [];
    for (const t of s.tiles ?? []) {
      const tile = { ...t };
      if (t.image) {
        const path = resolve(t.image, s.base),
          im = await image(path);
        tile.image = await imageSource(path);
        tile.imagewidth = im.width;
        tile.imageheight = im.height;
        tile.properties = [
          ...(t.properties ?? []).filter((p: any) => p.name !== 'asset'),
          { name: 'asset', value: 'image-' + imageId++ },
        ];
      }
      copy.tiles.push(tile);
    }
    resolved.push(copy);
  }
  map.tilesets = resolved;
  return map;
}
