import { parseWorld, configurePrimaryBehavior, type WorldDefinition } from './schema.ts';
import { storyKey } from './story-events.ts';
export function connectZoneDoor(
  world: WorldDefinition,
  scene: string,
  zone: string,
  target: string
) {
  const w = structuredClone(world),
    room = w.interiors[scene],
    r = room?.regions.find((r) => r.id === zone);
  if (!r || r.type !== 'door') throw Error('Selecciona una zona de entrada.');
  if (target !== 'return' && target !== 'surface' && !w.interiors[target])
    throw Error('Escena de destino inexistente.');
  const id = r.objectId ?? 'zone-door-' + storyKey(scene + '/' + zone);
  r.objectId = id;
  const behavior = 'zone-door-action-' + storyKey(scene + '/' + zone);
  const previous = room.items.find((o) => o.id === id)?.behavior;
  w.interactions[behavior] = configurePrimaryBehavior(
    previous ? w.interactions[previous] : undefined,
    target === 'return'
      ? { type: 'return' }
      : target === 'surface'
        ? { type: 'surface' }
        : { type: 'enter', target },
    previous ? (w.interactions[previous]?.requires ?? []) : []
  );
  let item = room.items.find((o) => o.id === id);
  if (!item) {
    item = {
      id,
      type: 'door',
      label:
        'Entrada: ' +
        (target === 'return'
          ? 'regresar'
          : target === 'surface'
            ? 'superficie'
            : w.interiors[target].name),
      x: 0,
      y: 0,
      integrated: true,
    };
    room.items.push(item);
  }
  item.behavior = behavior;
  item.hotspot = { x: r.x + r.w / 2, y: r.y + r.h, w: r.w, h: r.h };
  item.x = item.hotspot.x;
  item.y = item.hotspot.y;
  return parseWorld(w);
}
