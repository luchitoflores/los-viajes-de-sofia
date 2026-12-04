import { parseWorld, type WorldDefinition } from './schema.ts';
import { conversationScenes, dialoguePlaces, dialogueTitle } from './scene-dialogues.ts';
import { eventCatalog, answerFlag } from './story-events.ts';
export function storyIndex(w: WorldDefinition) {
  const scenes = conversationScenes(w),
    places = dialoguePlaces(w),
    appearances = scenes.flatMap((s) =>
      (s.id === 'surface' ? w.surface.objects : w.interiors[s.id].items).map((o) => ({
        scene: s.id,
        sceneName: s.name,
        object: o,
      }))
    );
  const characters = Object.entries(w.characters ?? {}).map(([id, c]) => {
    const instances = appearances.filter((a) => a.object.characterId === id),
      uses = places.filter(
        (p) =>
          instances.some((a) => a.scene === p.scene && a.object.id === p.source) ||
          (p.trigger === 'companion' && w.journey?.companion?.characterId === id) ||
          Object.values(w.dialogues[p.dialogue]?.nodes ?? {}).some((n) => n.characterId === id)
      );
    const dialogues = [...new Set(uses.map((p) => p.dialogue))];
    return {
      id,
      ...c,
      instances,
      companionScenes: w.journey?.companion?.characterId === id ? w.journey.companion.scenes : [],
      uses,
      dialogues,
      nodes: dialogues.reduce((n, d) => n + Object.keys(w.dialogues[d].nodes).length, 0),
      variants: dialogues.reduce((n, d) => n + (w.dialogues[d].entries?.length ?? 0), 0),
    };
  });
  const producers: {
    flag: string;
    label: string;
    scene?: string;
    object?: string;
    dialogue?: string;
    node?: string;
    behavior?: string;
    requires?: string[];
  }[] = [];
  const produced = (flag: string, label: string, extra: Partial<(typeof producers)[number]>) =>
    producers.push({ flag, label, ...extra });
  for (const [id, d] of Object.entries(w.dialogues)) {
    for (const f of d.reward?.flags ?? [])
      produced(f, 'Al terminar: ' + dialogueTitle(id, d), { dialogue: id });
    for (const [node, n] of Object.entries(d.nodes))
      for (const c of n.choices) {
        for (const f of c.reward?.flags ?? []) produced(f, c.text, { dialogue: id, node });
        if (n.kind === 'decision' || n.kind === 'branch')
          produced(answerFlag(id, node, c.id), c.text, { dialogue: id, node });
      }
  }
  for (const [id, b] of Object.entries(w.interactions))
    for (const a of b.actions)
      if (a.enabled !== false && 'reward' in a)
        for (const f of a.reward?.flags ?? [])
          for (const use of [
            ...appearances
              .filter((v) => v.object.behavior === id)
              .map((v) => ({ scene: v.scene, object: v.object.id })),
            ...scenes.flatMap((s) =>
              s.id === 'surface'
                ? []
                : (w.interiors[s.id].events ?? [])
                    .filter((e) => e.behavior === id)
                    .map(() => ({ scene: s.id }))
            ),
          ])
            produced(f, 'Acción: ' + id, { ...use, behavior: id, requires: a.requires });
  for (const [id, a] of Object.entries(w.activities))
    for (const f of a.reward?.flags ?? []) produced(f, 'Actividad: ' + a.title, {});
  for (const [scene, room] of Object.entries(w.interiors))
    for (const e of room.encounters ?? []) {
      produced(e.victoryFlag, 'Vencer: ' + e.name, { scene, requires: e.requires });
      for (const f of e.reward?.flags ?? [])
        produced(f, 'Victoria: ' + e.name, { scene, requires: e.requires });
    }
  for (const m of w.missions)
    if (m.stages)
      produced(m.flag, 'Al completar todas las etapas: ' + m.title, {
        requires: [...(m.requires ?? []), ...m.stages.flatMap((s) => s.completeWhen)],
      });
  for (const [id, item] of Object.entries(w.inventoryItems ?? {}))
    for (const [command, op] of Object.entries(item.commands ?? {})) {
      produced(
        'inventory:' +
          id +
          ':' +
          ({ use: 'used', equip: 'equipped', unequip: 'owned', give: 'given' }[command] ?? 'used'),
        'Objeto: ' + item.name + ' · ' + op.label,
        { requires: op.requires }
      );
      for (const a of op.actions)
        if ('reward' in a)
          for (const flag of a.reward?.flags ?? [])
            produced(flag, 'Objeto: ' + item.name + ' · ' + op.label, { requires: op.requires });
    }
  const objectives = w.missions.map((m, i) => {
    const sources = producers.filter((p) => p.flag === m.flag);
    const related = places.filter(
      (p) =>
        p.requires.includes(m.flag) ||
        p.excludes.includes(m.flag) ||
        sources.some((s) => s.dialogue === p.dialogue)
    );
    return {
      ...m,
      index: i,
      sources,
      related,
      dependencies: [
        ...new Set([
          ...(m.requires ?? []),
          ...sources.flatMap((s) => [
            ...(s.requires ?? []),
            ...(s.behavior ? (w.interactions[s.behavior]?.requires ?? []) : []),
            ...(s.dialogue
              ? places.filter((p) => p.dialogue === s.dialogue).flatMap((p) => p.requires)
              : []),
          ]),
        ]),
      ].filter((f) => f !== m.flag),
    };
  });
  const diagnostics = objectives
    .filter((m) => !m.sources.length)
    .map((m) => 'Objetivo sin productor localizado: ' + m.title);
  for (const [id, b] of Object.entries(w.interactions))
    if (b.requires?.some((f) => b.excludes?.includes(f)))
      diagnostics.push('Condiciones incompatibles: ' + id);
  return {
    scenes,
    places,
    appearances,
    characters,
    objectives,
    producers,
    diagnostics,
    flags: eventCatalog(w),
  };
}
export function moveObjective(world: WorldDefinition, flag: string, direction: number) {
  const w = structuredClone(world),
    i = w.missions.findIndex((m) => m.flag === flag),
    j = i + direction;
  if (i < 0 || j < 0 || j >= w.missions.length) throw Error('No se puede mover ese objetivo.');
  const model = storyIndex(w),
    moving = model.objectives[i],
    other = model.objectives[j];
  if (
    (direction < 0 && moving.dependencies.includes(other.flag)) ||
    (direction > 0 && other.dependencies.includes(moving.flag))
  )
    throw Error(
      'Ese orden contradice una dependencia detectada. Modifica primero sus condiciones.'
    );
  [w.missions[i], w.missions[j]] = [w.missions[j], w.missions[i]];
  return parseWorld(w);
}
export function createStudioCharacter(
  world: WorldDefinition,
  scene: string,
  input: { character?: string; name?: string; sprite?: string; portrait?: string }
) {
  const w = structuredClone(world);
  let id = input.character;
  if (!id) {
    if (!input.name?.trim() || !input.sprite || !w.assets[input.sprite])
      throw Error('Indica nombre y recurso visual.');
    id = 'npc-' + crypto.randomUUID();
    (w.characters ??= {})[id] = {
      name: input.name.trim(),
      personality: '',
      spriteId: input.sprite,
      portraitId: input.portrait || input.sprite,
    };
  }
  const c = w.characters?.[id];
  if (!c) throw Error('Personaje inexistente.');
  const instance = 'npc-instance-' + crypto.randomUUID();
  if (scene === 'surface') {
    const base = structuredClone(
      w.surface.objects.find((o) => o.kind === 'philosopher') ?? w.surface.objects[0]
    );
    if (!base) throw Error('Esta superficie no dispone de una referencia de colocación.');
    w.surface.objects.push({
      ...base,
      id: instance,
      instanceId: instance,
      characterId: id,
      asset: c.spriteId,
      label: c.name,
      kind: 'philosopher',
      interaction: 'none',
      behavior: undefined,
      collision: false,
      angleDeg: (w.surface.spawnAngle + 18) % 360,
    });
  } else {
    const room = w.interiors[scene];
    if (!room) throw Error('Escena inexistente.');
    room.items.push({
      id: instance,
      instanceId: instance,
      characterId: id,
      asset: c.spriteId,
      label: c.name,
      type: 'philosopher',
      x: Math.min(room.width - 100, room.spawn.x + 170),
      y: room.floor,
    });
  }
  return { world: parseWorld(w), character: id, instance };
}

export function saveDialogueVariant(
  world: WorldDefinition,
  dialogue: string,
  index: number | null,
  values: { label: string; requires: string[]; excludes: string[]; priority: number }
) {
  const w = structuredClone(world),
    d = w.dialogues[dialogue];
  if (!d) throw Error('Conversación inexistente.');
  if (!values.label.trim()) throw Error('Pon nombre a este momento.');
  if (values.requires.some((f) => values.excludes.includes(f)))
    throw Error('Un acontecimiento no puede estar cumplido y pendiente a la vez.');
  const entries = (d.entries ??= []),
    old = index === null ? undefined : entries[index];
  if (index !== null && !old) throw Error('Variante inexistente.');
  if (!values.requires.length && !values.excludes.length)
    throw Error(
      'Una variante necesita una condición; utiliza el inicio para la conversación general.'
    );
  const node = old?.node ?? 'moment-' + crypto.randomUUID();
  if (!old)
    d.nodes[node] = {
      speaker: w.philosopher.name,
      characterId: w.philosopher.id,
      text: 'Escribe la conversación de este momento.',
      choices: [{ id: 'end', text: 'Continuar' }],
    };
  const entry = {
    ...old,
    node,
    label: values.label.trim(),
    requires: values.requires,
    excludes: values.excludes,
  };
  if (index !== null) entries.splice(index, 1);
  entries.splice(Math.max(0, Math.min(entries.length, values.priority)), 0, entry);
  d.entries = entries;
  return { world: parseWorld(w), node };
}

export function createAcceptanceTemplate(
  world: WorldDefinition,
  scene: string,
  object: string,
  target: string,
  title: string
) {
  const w = structuredClone(world),
    room = w.interiors[scene],
    npc = room?.items.find((o) => o.id === object);
  if (
    !room ||
    !npc?.characterId ||
    npc.behavior ||
    !w.interiors[target] ||
    target === scene ||
    !title.trim()
  )
    throw Error('Elige un NPC sin interacción, otra habitación de destino y un título.');
  const token = crypto.randomUUID(),
    dialogue = 'mission-dialogue-' + token,
    accepted = 'accepted-' + token,
    activated = 'activated-' + token,
    mechanism = 'mechanism-' + token,
    door = 'mission-door-' + token;
  w.dialogues[dialogue] = {
    title: title.trim(),
    start: 'invitation',
    nodes: {
      invitation: {
        speaker: w.characters![npc.characterId].name,
        characterId: npc.characterId,
        text: '¿Quieres ayudarme con este mecanismo?',
        kind: 'decision',
        choices: [
          { id: 'accept', text: 'Sí, quiero ayudarte.', reward: { flags: [accepted] } },
          { id: 'decline', text: 'Ahora no.' },
        ],
      },
    },
  };
  npc.behavior = 'mission-npc-' + token;
  w.interactions[npc.behavior] = { actions: [{ type: 'talk', target: dialogue }] };
  w.interactions[mechanism] = {
    requires: [accepted],
    blockedText: 'Habla primero con el personaje y acepta ayudar.',
    actions: [
      { type: 'activate', text: 'El mecanismo queda activado.', reward: { flags: [activated] } },
    ],
  };
  w.interactions[door] = {
    requires: [accepted, activated],
    blockedText: 'Acepta ayudar y activa el mecanismo para abrir este acceso.',
    actions: [{ type: 'enter', target }],
  };
  const x = Math.max(80, Math.min(room.width - 240, npc.x + 140));
  room.items.push(
    {
      id: mechanism,
      type: 'chains',
      label: 'Mecanismo · ' + title.trim(),
      x,
      y: room.floor,
      integrated: true,
      hotspot: { x, y: room.floor, w: 70, h: 100 },
      behavior: mechanism,
    },
    {
      id: door,
      type: 'door',
      label: 'Entrada · ' + title.trim(),
      x: x + 130,
      y: room.floor,
      integrated: true,
      hotspot: { x: x + 130, y: room.floor, w: 70, h: 130 },
      behavior: door,
    }
  );
  w.missions.push(
    {
      flag: accepted,
      title: 'Aceptar · ' + title.trim(),
      goal: 'Habla con ' + npc.label + ' y acepta ayudar.',
    },
    {
      flag: activated,
      title: 'Activar · ' + title.trim(),
      goal: 'Activa el mecanismo para habilitar el acceso.',
    }
  );
  (w.storyFlags ??= {})[accepted] = { kind: 'mission', label: 'Aceptó ayudar · ' + title.trim() };
  w.storyFlags[activated] = { kind: 'mission', label: 'Mecanismo activado · ' + title.trim() };
  return { world: parseWorld(w), dialogue, accepted, activated, mechanism, door };
}
