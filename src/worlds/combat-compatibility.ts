import type { WorldDefinition } from './schema';
import type { CombatEncounter } from '../gameplay/combat';
export interface CombatPack {
  rescue?: import('./plato-rescue').PlatoRescuePack;
  world: string;
  scene: string;
  encounter: CombatEncounter;
  dialogues: WorldDefinition['dialogues'];
  gated: string[];
  characters?: WorldDefinition['characters'];
}
/** One-time content migration, preserving authored encounter parameters and dialogue edits. */
export function restoreCombatContent(world: WorldDefinition, pack: CombatPack) {
  if (
    world.id !== pack.world ||
    !world.interiors[pack.scene] ||
    world.interiors[pack.scene].encounters !== undefined
  )
    return world;
  const w = structuredClone(world);
  for (const [id, c] of Object.entries(pack.characters ?? {}))
    (w.characters ??= {})[id] ??= structuredClone(c);
  (w.interiors[pack.scene].encounters ??= []).push(structuredClone(pack.encounter));
  for (const [id, d] of Object.entries(pack.dialogues)) w.dialogues[id] ??= structuredClone(d);
  const d = w.dialogues.prisionero;
  if (d) {
    const flags = ((d.reward ??= {}).flags ??= []);
    if (!flags.includes('prisionero_escuchado')) flags.push('prisionero_escuchado');
  }
  for (const id of pack.gated) {
    const b = w.interactions[id];
    if (b) {
      const flags = (b.requires ??= []);
      if (!flags.includes(pack.encounter.victoryFlag)) flags.push(pack.encounter.victoryFlag);
      b.blockedText =
        'El encapuchado impide investigar. Habla primero con el prisionero y afronta el encuentro.';
    }
  }
  return w;
}
export function restoreCombatProgress(
  w: WorldDefinition,
  p: {
    flags: string[];
    dialogueRead?: Record<string, string[]>;
    inventoryState?: Record<string, { discovered?: boolean; sourceScene?: string }>;
    combats?: Record<string, { state: 'inactive' | 'active' | 'defeated'; attempts: number }>;
  }
) {
  if (w.id !== 'plato') return;
  if (p.dialogueRead?.prisionero?.length && !p.flags.includes('prisionero_escuchado'))
    p.flags.push('prisionero_escuchado');
  const advanced = [
    'fuego_observado',
    'caballo_observado',
    'vasija_observada',
    'figura_observada',
    'prisionero_liberado',
    'aventura_platon_completada',
  ].some((f) => p.flags.includes(f));
  if (advanced)
    for (const e of Object.values(w.interiors).flatMap((i) => i.encounters ?? [])) {
      if (!p.flags.includes(e.victoryFlag)) p.flags.push(e.victoryFlag);
      (p.combats ??= {})[e.id] = { state: 'defeated', attempts: p.combats?.[e.id]?.attempts ?? 0 };
    }
  if (
    w.inventoryItems?.['llave-caverna'] &&
    (p.flags.includes('encapuchado_vencido') ||
      p.combats?.['caverna-encapuchado']?.state === 'defeated')
  ) {
    if (!p.flags.includes('llave_caverna_obtenida')) p.flags.push('llave_caverna_obtenida');
    const key = ((p.inventoryState ??= {})['llave-caverna'] ??= {});
    key.discovered = true;
    key.sourceScene ??= 'fuego';
  }
}
