import { dialoguePack, mergeDialoguePack, type DialoguePack } from './dialogues.ts';
import { parseWorld, type WorldDefinition } from './schema.ts';
export interface DialogueSources {
  format: 'sofia-dialogue-sources';
  version: 1;
  worldId: string;
  flow: DialoguePack;
  locales: Record<string, Record<string, string>>;
}
const prefix = '@text:';
const segment = (id: string) => encodeURIComponent(id).replace(/\./g, '%2E');
function fields(
  pack: DialoguePack,
  visit: (owner: Record<string, unknown>, field: string, key: string) => void
) {
  for (const [id, d] of Object.entries(pack.dialogues)) {
    const base = 'dialogue.' + segment(id);
    if (d.title !== undefined)
      visit(d as unknown as Record<string, unknown>, 'title', base + '.title');
    for (const [node, n] of Object.entries(d.nodes)) {
      const key = base + '.' + segment(node);
      visit(n as unknown as Record<string, unknown>, 'speaker', key + '.speaker');
      visit(n as unknown as Record<string, unknown>, 'text', key + '.text');
      for (const c of n.choices)
        for (const field of ['text', 'feedback', 'consequence'] as const)
          if (c[field] !== undefined)
            visit(
              c as unknown as Record<string, unknown>,
              field,
              key + '.choice.' + segment(c.id) + '.' + field
            );
    }
  }
}
export function dialogueSources(world: WorldDefinition): DialogueSources {
  const flow = dialoguePack(world),
    es: Record<string, string> = {};
  fields(flow, (owner, field, key) => {
    es[key] = owner[field] as string;
    owner[field] = prefix + key;
  });
  return {
    format: 'sofia-dialogue-sources',
    version: 1,
    worldId: world.id,
    flow,
    locales: { ...structuredClone(world.dialogueLocales ?? {}), es },
  };
}
const placeholders = (text: string) =>
  [...text.matchAll(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g)]
    .map((m) => m[1])
    .sort()
    .join('|');
/** Validar primero, recompilar al contrato existente; ningún flujo se duplica por idioma. */
export function compileDialogueSources(world: WorldDefinition, raw: unknown, language = 'es') {
  const source = raw as DialogueSources;
  if (
    !source ||
    source.format !== 'sofia-dialogue-sources' ||
    source.version !== 1 ||
    source.worldId !== world.id ||
    source.flow?.worldId !== world.id ||
    !source.locales?.es
  )
    throw Error('Fuente de conversaciones inválida o de otro mundo.');
  const flow = structuredClone(source.flow),
    missing: string[] = [];
  fields(flow, (owner, field) => {
    const ref = owner[field];
    if (typeof ref !== 'string' || !ref.startsWith(prefix))
      throw Error('Texto sin identificador en el flujo.');
    const key = ref.slice(prefix.length),
      fallback = source.locales.es[key],
      translated = source.locales[language]?.[key];
    if (typeof fallback !== 'string') throw Error('Falta el texto español: ' + key);
    if (translated !== undefined && typeof translated !== 'string')
      throw Error('Traducción inválida: ' + key);
    if (translated !== undefined && placeholders(translated) !== placeholders(fallback))
      throw Error('La traducción cambió los parámetros del texto: ' + key);
    if (language !== 'es' && translated === undefined) missing.push(key);
    if (language !== 'es' && field === 'speaker' && fallback === 'Sofía') owner.speakerId = 'sofia';
    owner[field] = translated ?? fallback;
  });
  const compiled = mergeDialoguePack(world, flow);
  if (Object.keys(source.locales).some((l) => l !== 'es'))
    compiled.dialogueLocales = structuredClone(source.locales);
  return { world: parseWorld(compiled), missing };
}
