import { parseAsset, validId, type Asset, type Character, type WorldDefinition } from './schema.ts';
export interface CharacterRecord {
  id: string;
  name: string;
  personality: string;
  sprite: Asset;
  portrait: Asset;
}
export function parseCharacter(value: unknown): CharacterRecord {
  const c = value as CharacterRecord;
  if (
    !c ||
    !validId(c.id) ||
    c.id.length > 70 ||
    typeof c.name !== 'string' ||
    !c.name.trim() ||
    c.name.length > 160 ||
    typeof c.personality !== 'string' ||
    c.personality.length > 2500
  )
    throw Error('Identidad de personaje inválida.');
  return { ...c, sprite: parseAsset(c.sprite), portrait: parseAsset(c.portrait) };
}
export function addCharacter(w: WorldDefinition, raw: CharacterRecord) {
  const c = parseCharacter(raw),
    spriteId = 'character-' + c.id + '-sprite',
    portraitId = 'character-' + c.id + '-portrait';
  w.assets[spriteId] = c.sprite;
  w.assets[portraitId] = c.portrait;
  w.characters ??= {};
  w.characters[c.id] = { name: c.name, personality: c.personality, spriteId, portraitId };
  return w;
}
export function characterRecords(w: WorldDefinition): CharacterRecord[] {
  return Object.entries(w.characters ?? {}).map(([id, c]) => ({
    id,
    name: c.name,
    personality: c.personality,
    sprite: w.assets[c.spriteId],
    portrait: w.assets[c.portraitId ?? c.spriteId],
  }));
}
export function applyCharacters(world: WorldDefinition, records: Record<string, CharacterRecord>) {
  const w = structuredClone(world);
  for (const id of Object.keys(w.characters ?? {})) if (records[id]) addCharacter(w, records[id]);
  return w;
}
export function identifyHost(world: WorldDefinition) {
  const w = structuredClone(world),
    host = w.surface.objects.find((o) => o.kind === 'philosopher' && o.asset);
  if (!host?.asset) return w;
  w.characters ??= {};
  const id = w.philosopher.id;
  if (!w.characters[id]) {
    const portraitId = 'host-portrait';
    w.assets[portraitId] = { src: w.philosopher.portrait, width: 160, height: 160, kind: 'rock' };
    w.characters[id] = {
      name: w.philosopher.name,
      personality: w.summary,
      spriteId: host.asset,
      portraitId,
    };
    for (const o of [...w.surface.objects, ...Object.values(w.interiors).flatMap((i) => i.items)])
      if (
        o.asset === host.asset &&
        ('kind' in o ? o.kind === 'philosopher' : o.type === 'philosopher')
      ) {
        o.characterId = id;
        o.instanceId = o.id;
      }
  }
  return w;
}
