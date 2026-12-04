import type {
  WorldDefinition,
  Interior,
  InteriorItem,
  DialogueNode,
  Behavior,
  InventoryDefinition,
  Mission,
} from './schema';
import { groundAt } from './templates.ts';
import type { CombatEncounter } from '../gameplay/combat';
export interface PlatoRescuePack {
  assets: WorldDefinition['assets'];
  entry: Pick<Interior, 'background' | 'entryFall' | 'spawn'> & { portal: InteriorItem };
  removedItems: string[];
  encounter: CombatEncounter;
  dialogues: WorldDefinition['dialogues'];
  prisonerNodes: Record<string, DialogueNode>;
  chains: Behavior;
  key: InventoryDefinition;
  missions: Mission[];
}
/** Upgrade the former inspection sequence once; retain every unrelated author edit. */
export function restorePlatoRescue(world: WorldDefinition, pack: PlatoRescuePack) {
  if (
    world.id !== 'plato' ||
    !world.interiors.entrada ||
    !world.interiors.fuego ||
    world.storyFlags?.llave_caverna_obtenida
  )
    return world;
  const w = structuredClone(world),
    entry = w.interiors.entrada,
    fire = w.interiors.fuego;
  Object.assign(w.assets, structuredClone(pack.assets));
  entry.background = pack.entry.background;
  entry.entryFall = structuredClone(pack.entry.entryFall);
  entry.spawn = { x: pack.entry.spawn.x, y: groundAt(entry, pack.entry.spawn.x) };
  if (entry.entryFall) entry.entryFall.height = Math.min(entry.entryFall.height, entry.floor - 120);
  entry.items = entry.items.filter((i) => i.id !== pack.entry.portal.id);
  entry.items.push(structuredClone(pack.entry.portal));
  fire.items = fire.items.filter((i) => !pack.removedItems.includes(i.id));
  const enemy = fire.encounters?.find((e) => e.id === pack.encounter.id);
  if (enemy)
    Object.assign(enemy, {
      trigger: pack.encounter.trigger,
      triggerRadius: pack.encounter.triggerRadius,
      requires: [],
      reward: structuredClone(pack.encounter.reward),
    });
  else (fire.encounters ??= []).push(structuredClone(pack.encounter));
  Object.assign(w.dialogues, structuredClone(pack.dialogues));
  if (w.dialogues.prisionero) {
    Object.assign(w.dialogues.prisionero.nodes, structuredClone(pack.prisonerNodes));
    for (const entry of w.dialogues.prisionero.entries ?? [])
      if (entry.node === 'evidencias')
        entry.requires = [...new Set([...(entry.requires ?? []), 'llave_caverna_obtenida'])];
  }
  w.interactions['liberar-cadenas'] = structuredClone(pack.chains);
  (w.inventoryItems ??= {})['llave-caverna'] = structuredClone(pack.key);
  for (const m of pack.missions) {
    const old = w.missions.find((i) => i.flag === m.flag);
    if (old) Object.assign(old, structuredClone(m));
  }
  (w.storyFlags ??= {}).llave_caverna_obtenida = {
    label: 'Llave de las cadenas obtenida',
    kind: 'event',
  };
  return w;
}
