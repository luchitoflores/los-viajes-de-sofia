import { tiledDefaults } from './defaults.ts';
import type { TiledMap } from './tiled.ts';
const esc = (x: any) =>
  String(x)
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
const attrs = (d: Record<string, any>) =>
  Object.entries(d)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => ` ${k}="${esc(typeof v === 'boolean' ? Number(v) : v)}"`)
    .join('');
const properties = (ps: any[] = []) =>
  ps.length
    ? '<properties>' +
      ps
        .map(
          (p) =>
            '<property' +
            attrs({
              name: p.name,
              type: p.type,
              value: p.type === 'bool' ? (p.value ? 'true' : 'false') : p.value,
            }) +
            '/>'
        )
        .join('') +
      '</properties>'
    : '';
function objects(os: any[] = []): string {
  return os
    .map(
      (o) =>
        '<object' +
        attrs({
          id: o.id,
          name: o.name,
          type: o.class || o.type,
          gid: o.gid === undefined ? undefined : o.gid >>> 0,
          x: o.x,
          y: o.y,
          width: o.width,
          height: o.height,
          rotation: o.rotation,
          visible: o.visible,
        }) +
        '>' +
        properties(o.properties) +
        (o.point ? '<point/>' : '') +
        (o.polygon
          ? '<polygon points="' + o.polygon.map((p: any) => p.x + ',' + p.y).join(' ') + '"/>'
          : '') +
        '</object>'
    )
    .join('');
}
export function toTSX(s: TiledMap['tilesets'][number]) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<tileset' +
    attrs({
      version: '1.10',
      tiledversion: '1.12.2',
      name: s.name,
      tilewidth: s.tilewidth,
      tileheight: s.tileheight,
      tilecount: s.tilecount,
      columns: s.columns,
      spacing: s.spacing,
      margin: s.margin,
    }) +
    '>' +
    properties(s.properties) +
    (s.image
      ? '<image' + attrs({ source: s.image, width: s.imagewidth, height: s.imageheight }) + '/>'
      : '') +
    (s.tiles ?? [])
      .map(
        (t) =>
          '<tile' +
          attrs({ id: t.id, type: t.class }) +
          '>' +
          properties(t.properties) +
          (t.image
            ? '<image' +
              attrs({ source: t.image, width: t.imagewidth, height: t.imageheight }) +
              '/>'
            : '') +
          (t.objectgroup
            ? '<objectgroup>' + objects(t.objectgroup.objects) + '</objectgroup>'
            : '') +
          (t.animation
            ? '<animation>' +
              t.animation.map((f) => '<frame' + attrs(f) + '/>').join('') +
              '</animation>'
            : '') +
          '</tile>'
      )
      .join('') +
    '</tileset>\n'
  );
}
export function toTMX(source: TiledMap, tilesets: { firstgid: number; source: string }[]) {
  const m = tiledDefaults(structuredClone(source));
  const layers = (ls: any[]): string =>
    ls
      .map((l) => {
        const tag = l.type === 'tilelayer' ? 'layer' : l.type === 'group' ? 'group' : 'objectgroup';
        return (
          '<' +
          tag +
          attrs({
            id: l.id,
            name: l.name,
            width: l.type === 'tilelayer' ? l.width : undefined,
            height: l.type === 'tilelayer' ? l.height : undefined,
            x: l.x,
            y: l.y,
            visible: l.visible,
            opacity: l.opacity,
            offsetx: l.offsetx,
            offsety: l.offsety,
            parallaxx: l.parallaxx,
            parallaxy: l.parallaxy,
          }) +
          '>' +
          properties(l.properties) +
          (l.type === 'tilelayer'
            ? '<data encoding="csv">\n' +
              Array.from({ length: l.height ?? m.height }, (_, row) =>
                l.data
                  .slice(row * (l.width ?? m.width), (row + 1) * (l.width ?? m.width))
                  .map((g: number) => g >>> 0)
                  .join(',')
              ).join(',\n') +
              '\n</data>'
            : l.type === 'group'
              ? layers(l.layers ?? [])
              : objects(l.objects)) +
          '</' +
          tag +
          '>'
        );
      })
      .join('\n');
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<map' +
    attrs({
      version: '1.10',
      tiledversion: '1.12.2',
      orientation: 'orthogonal',
      renderorder: 'right-down',
      width: m.width,
      height: m.height,
      tilewidth: m.tilewidth,
      tileheight: m.tileheight,
      infinite: 0,
      backgroundcolor: m.backgroundcolor,
      nextlayerid: m.nextlayerid,
      nextobjectid: m.nextobjectid,
    }) +
    '>' +
    properties(m.properties) +
    tilesets.map((s) => '<tileset' + attrs(s) + '/>').join('') +
    layers(m.layers) +
    '</map>\n'
  );
}
