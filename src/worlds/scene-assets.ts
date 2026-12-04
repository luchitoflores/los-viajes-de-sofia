import type { WorldDefinition } from './schema';
import { characterAsset } from './templates.ts';

/** Only textures used by this room. Library entries are not preload instructions. */
export function sceneAssetIds(w: WorldDefinition, scene: string | null) {
  const ids = new Set<string>();
  const add = (id: string | undefined) => {
    if (id && w.assets[id]) ids.add(id);
  };
  const room = scene ? w.interiors[scene] : undefined;
  if (room?.tilemap) room.tilemap.assets.forEach(add);
  else add(room?.background ?? w.terrain);
  if (room?.template === 'elevator') add('platform');
  for (const item of room?.items ?? w.surface.objects) add(characterAsset(w, item));
  for (const enemy of room?.encounters ?? []) add(enemy.asset);
  const companion = w.journey?.companion;
  if (scene && companion?.scenes.includes(scene))
    add(w.characters?.[companion.characterId]?.spriteId);
  return [...ids];
}

export interface SceneVisualPack {
  world: string;
  assets?: WorldDefinition['assets'];
  interactions?: WorldDefinition['interactions'];
  inventoryItems?: WorldDefinition['inventoryItems'];
  removeRequirements?: Record<string, string[]>;
  missionStages?: {
    flag: string;
    oldGoal: string;
    goal: string;
    stage: NonNullable<WorldDefinition['missions'][number]['stages']>[number];
  }[];
  rooms: Record<
    string,
    {
      background: string;
      asset: WorldDefinition['assets'][string];
      replaces: string[];
      ground: number;
      layout?: Partial<WorldDefinition['interiors'][string]>;
    }
  >;
}
/** Upgrade recognized shipped art in older drafts; leave custom art and all story data intact. */
export function restoreSceneVisuals(w: WorldDefinition, pack: SceneVisualPack) {
  if (w.id !== pack.world) return w;
  for (const [id, a] of Object.entries(pack.assets ?? {})) w.assets[id] ??= structuredClone(a);
  for (const [id, b] of Object.entries(pack.interactions ?? {}))
    w.interactions[id] ??= structuredClone(b);
  if (pack.inventoryItems)
    w.inventoryItems = { ...structuredClone(pack.inventoryItems), ...w.inventoryItems };
  for (const [id, flags] of Object.entries(pack.removeRequirements ?? {})) {
    const b = w.interactions[id];
    if (b) b.requires = b.requires?.filter((f) => !flags.includes(f));
  }
  for (const update of pack.missionStages ?? []) {
    const mission = w.missions.find((m) => m.flag === update.flag);
    if (!mission) continue;
    if (mission.goal === update.oldGoal) mission.goal = update.goal;
    const stage = mission.stages?.find((s) => s.id === update.stage.id);
    if (stage?.completeWhen.includes('permiso_platon')) {
      stage.completeWhen = [...update.stage.completeWhen];
      if (stage.title === 'Regresa con Platón') {
        stage.title = update.stage.title;
        stage.goal = update.stage.goal;
      }
    }
  }
  for (const [id, visual] of Object.entries(pack.rooms)) {
    const room = w.interiors[id];
    if (!room) continue;
    if (
      room.tilemap &&
      (!visual.layout?.tilemap ||
        room.tilemap.src !== visual.layout.tilemap.src ||
        room.tilemap.revision === visual.layout.tilemap.revision)
    )
      continue;
    const current = w.assets[room.background];
    if (room.background !== visual.background && !visual.replaces.includes(current?.src)) continue;
    // A custom replacement saved under the new ID also remains the author's image.
    if (
      room.background === visual.background &&
      current?.src !== visual.asset.src &&
      !visual.replaces.includes(current?.src)
    )
      continue;
    w.assets[visual.background] = structuredClone(visual.asset);
    room.background = visual.background;
    room.backgroundGround = visual.ground;
    if (visual.layout) {
      const layout = structuredClone(visual.layout),
        items = layout.items;
      delete layout.items;
      Object.assign(room, layout);
      delete room.backgroundGround;
      if (items) {
        const original = room.items;
        room.items = items.map((item) => {
          const old = original.find((o) => o.id === item.id);
          return old ? { ...old, x: item.x, y: item.y, hotspot: item.hotspot } : item;
        });
        for (const old of original)
          if (
            !items.some((o) => o.id === old.id) &&
            !['paso-piedra-visible', 'antorcha-entrada', 'prisioneros-ascenso'].includes(old.id)
          )
            room.items.push(old);
      }
    }
  }
  return w;
}
