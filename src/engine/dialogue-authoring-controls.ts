import type { WorldDefinition, Dialogue } from '../worlds/schema';
import {
  eventCatalog,
  doors,
  compileEffects,
  answerFlag,
  linearTurns,
  moveTurn,
  removeTurn,
} from '../worlds/story-events';
import { mergeDialoguePack } from '../worlds/dialogues';
import { escape } from './content-player';
interface Ports {
  world: () => WorldDefinition;
  setWorld: (w: WorldDefinition) => void;
  dialogue: () => Dialogue;
  setDialogue: (d: Dialogue) => void;
  id: () => string;
  node: () => string;
  setNode: (n: string) => void;
  capture: () => void;
  render: () => void;
  error: (e: unknown) => void;
}
export function dialogueAuthoringControls(p: Ports) {
  const form = document.getElementById('dialogue-form')!,
    sequence = document.createElement('div');
  sequence.innerHTML =
    '<h3>Secuencia de textos</h3><ol id="dialogue-sequence"></ol><small>Selecciona un texto para editarlo. En conversaciones lineales puedes arrastrarlo para reordenar.</small>';
  form.prepend(sequence);
  const kind = document.createElement('label');
  kind.innerHTML =
    'Tipo de este paso<select id="dialogue-step-kind"><option value="line">Diálogo · una continuación</option><option value="decision">Decisión · elegir una respuesta</option><option value="branch">Bifurcación · caminos distintos en la historia</option></select>';
  document.getElementById('dialogue-body')!.parentElement!.before(kind);
  const tools = document.createElement('details');
  tools.innerHTML =
    '<legend>Registrar un acontecimiento para utilizarlo después</legend><label>Nombre<input id="dialogue-signal-name" maxlength="160" placeholder="Ej.: Sofía prometió regresar"></label><label>Tipo<select id="dialogue-signal-kind"><option value="event">Acontecimiento</option><option value="state">Estado de la historia</option><option value="mission">Objetivo / misión</option></select></label><button type="button" id="dialogue-register-signal">Registrar nombre</button><small>Después selecciónalo como resultado de una respuesta. También aparecerá en las condiciones de otros encuentros.</small>';
  tools.innerHTML =
    '<summary>Crear un acontecimiento nuevo para conectarlo después</summary><fieldset>' +
    tools.innerHTML +
    '</fieldset>';
  document.getElementById('dialogue-response-list')!.parentElement!.after(tools);
  const remove = document.createElement('div');
  remove.innerHTML =
    '<label>Al eliminar, reconectar con<select id="dialogue-delete-target"></select></label><button type="button" id="dialogue-delete-node">Eliminar este texto…</button>';
  form.append(remove);
  let dragged: string | null = null;
  const renderEffects = () => {
    const w = p.world(),
      d = p.dialogue(),
      node = d.nodes[p.node()],
      catalog = eventCatalog({ ...w, dialogues: { ...w.dialogues, [p.id()]: d } });
    document.querySelectorAll<HTMLElement>('[data-response]').forEach((row, i) => {
      row.querySelector('[data-effects-container]')?.remove();
      const box = document.createElement('div');
      box.dataset.effectsContainer = '';
      box.innerHTML = `<details><summary>Resultados de esta respuesta (${node.choices[i].reward?.flags?.length ?? 0})</summary><div class="story-effect-options">${catalog.map((f) => `<label class="story-check"><input type="checkbox" data-effect value="flag|${f.id}" ${node.choices[i].reward?.flags?.includes(f.id) ? 'checked' : ''}>${escape((f.kind === 'mission' ? 'Cumplir objetivo: ' : 'Registrar: ') + f.label)}</label>`).join('')}${doors(
        w
      )
        .map(
          (o) =>
            `<label class="story-check"><input type="checkbox" data-effect value="door|${o.scene}|${o.id}">Habilitar puerta: ${escape(o.label)} (${escape(o.scene === 'surface' ? 'Superficie' : w.interiors[o.scene].name)})</label>`
        )
        .join(
          ''
        )}</div><small>Marca los resultados que deben ocurrir. Las decisiones también recuerdan automáticamente la respuesta escogida.</small></details><button type="button" data-append-response="${i}">Añadir texto a esta respuesta</button>`;
      row.append(box);
      box.querySelector<HTMLButtonElement>('[data-append-response]')!.onclick = () => {
        try {
          p.capture();
          const previous = p.dialogue().nodes[p.node()],
            choice = previous.choices[i],
            id = 'node-' + crypto.randomUUID(),
            next = choice.next;
          p.dialogue().nodes[id] = {
            kind: 'line',
            speaker: previous.speaker === 'Sofía' ? p.world().philosopher.name : 'Sofía',
            text: 'Escribe el texto de esta rama.',
            choices: [{ id: 'continue', text: 'Continuar', ...(next ? { next } : {}) }],
          };
          choice.next = id;
          p.setNode(id);
          p.render();
        } catch (e) {
          p.error(e);
        }
      };
    });
  };
  const render = () => {
    const d = p.dialogue(),
      node = d.nodes[p.node()],
      list = document.getElementById('dialogue-sequence')!;
    list.innerHTML = (linearTurns(d) ?? Object.keys(d.nodes))
      .map((id, i) => {
        const n = d.nodes[id];
        return `<li class="${id === p.node() ? 'selected' : ''}" draggable="${!!linearTurns(d)}" data-turn-id="${id}"><button type="button">${i + 1}. ${escape(n.speaker)}: ${escape(n.text.slice(0, 85))}${n.choices.length > 1 ? ' · ' + n.choices.length + ' respuestas' : ''}</button></li>`;
      })
      .join('');
    list.querySelectorAll<HTMLElement>('[data-turn-id]').forEach((row) => {
      row.querySelector('button')!.onclick = () => {
        try {
          p.capture();
          p.setNode(row.dataset.turnId!);
          p.render();
        } catch (e) {
          p.error(e);
        }
      };
      row.ondragstart = (e) => {
        dragged = row.dataset.turnId!;
        e.dataTransfer?.setData('text/plain', dragged);
      };
      row.ondragover = (e) => e.preventDefault();
      row.ondrop = (e) => {
        e.preventDefault();
        try {
          p.capture();
          if (dragged) p.setDialogue(moveTurn(p.dialogue(), dragged, row.dataset.turnId!));
          p.render();
        } catch (error) {
          p.error(error);
        } finally {
          dragged = null;
        }
      };
    });
    (document.getElementById('dialogue-step-kind') as HTMLSelectElement).value =
      node.kind ?? (node.choices.length > 1 ? 'decision' : 'line');
    (document.getElementById('dialogue-delete-target') as HTMLSelectElement).innerHTML =
      '<option value="">Terminar aquí las continuaciones que llegaban a este texto</option>' +
      Object.entries(d.nodes)
        .filter(([id]) => id !== p.node())
        .map(
          ([id, n]) =>
            `<option value="${id}" ${node.choices.length === 1 && node.choices[0].next === id ? 'selected' : ''}>${escape(n.speaker)} · ${escape(n.text.slice(0, 60))}</option>`
        )
        .join('');
    renderEffects();
  };
  const capture = () => {
    const d = p.dialogue(),
      node = d.nodes[p.node()];
    node.kind = (document.getElementById('dialogue-step-kind') as HTMLSelectElement).value as
      'line' | 'decision' | 'branch';
    let world = p.world();
    document.querySelectorAll<HTMLElement>('[data-response]').forEach((row, i) => {
      const box = row.querySelector('[data-effects-container]');
      if (!box) return;
      const result = compileEffects(
        world,
        node.choices[i],
        Array.from(box.querySelectorAll<HTMLInputElement>('[data-effect]:checked')).map(
          (o) => o.value
        )
      );
      world = result.world;
      node.choices[i] = result.choice;
    });
    if (node.kind === 'decision' || node.kind === 'branch') {
      world = structuredClone(world);
      for (const c of node.choices)
        (world.storyFlags ??= {})[answerFlag(p.id(), p.node(), c.id)] = {
          label: ('Respuesta: ' + (d.title ?? p.id()) + ' / ' + c.text).slice(0, 160),
          kind: 'event',
        };
    }
    p.setWorld(world);
  };
  document.getElementById('dialogue-step-kind')!.onchange = (e) => {
    try {
      const next = (e.target as HTMLSelectElement).value,
        d = p.dialogue(),
        node = d.nodes[p.node()];
      if (
        next === 'line' &&
        node.choices.length > 1 &&
        !confirm('¿Convertir a diálogo simple y conservar solo la primera respuesta?')
      ) {
        render();
        return;
      }
      p.capture();
      const current = p.dialogue().nodes[p.node()];
      current.kind = next as 'line' | 'decision' | 'branch';
      if (next === 'line') current.choices = current.choices.slice(0, 1);
      else if (current.choices.length === 1)
        current.choices.push({ id: 'choice-' + crypto.randomUUID(), text: 'Otra respuesta' });
      p.render();
    } catch (error) {
      p.error(error);
    }
  };
  document.getElementById('dialogue-register-signal')!.onclick = () => {
    try {
      p.capture();
      const input = document.getElementById('dialogue-signal-name') as HTMLInputElement,
        name = input.value.trim();
      if (!name) throw Error('Escribe el nombre del acontecimiento.');
      const world = structuredClone(p.world()),
        id = 'story-' + crypto.randomUUID(),
        kind = (document.getElementById('dialogue-signal-kind') as HTMLSelectElement).value as
          'event' | 'state' | 'mission';
      (world.storyFlags ??= {})[id] = { label: name, kind };
      if (kind === 'mission') world.missions.push({ flag: id, title: name, goal: name });
      p.setWorld(world);
      input.value = '';
      p.render();
    } catch (e) {
      p.error(e);
    }
  };
  document.getElementById('dialogue-delete-node')!.onclick = () => {
    try {
      p.capture();
      const replacement =
        (document.getElementById('dialogue-delete-target') as HTMLSelectElement).value || undefined;
      if (
        !confirm(
          '¿Eliminar este texto y reconectar sus entradas con el destino seleccionado? Las respuestas y recompensas de este texto se eliminarán.'
        )
      )
        return;
      const d = removeTurn(p.dialogue(), p.node(), replacement);
      mergeDialoguePack(p.world(), {
        format: 'sofia-dialogues',
        version: 1,
        worldId: p.world().id,
        dialogues: { [p.id()]: d },
        bindings: [],
      });
      p.setDialogue(d);
      p.setNode(replacement ?? d.start);
      p.render();
    } catch (e) {
      p.error(e);
    }
  };
  return { render, capture, renderEffects };
}
