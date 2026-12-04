import { dialogueSources, compileDialogueSources } from '../worlds/dialogue-sources';
import { linearTurns } from '../worlds/story-events';
import { dialogueAuthoringControls } from './dialogue-authoring-controls';
import { readable } from '../worlds/scene-dialogues';
import { validId, type WorldDefinition, type Choice } from '../worlds/schema';
import { dialoguePack, mergeDialoguePack, type DialogueBinding } from '../worlds/dialogues';
import { escape } from './content-player';
import { dialogueVisualEditor } from './dialogue-visual-editor';

export interface DialogueEditorFocus {
  dialogue?: string;
  node?: string;
  scene?: string;
}
export function editDialogues(
  w: WorldDefinition,
  host: {
    show: (html: string) => void;
    close: () => void;
    save: (w: WorldDefinition) => Promise<void>;
    preview?: (w: WorldDefinition, id: string, node: string) => Promise<void>;
  },
  focus: DialogueEditorFocus = {}
) {
  host.show(
    `<h2>Conversaciones de la escena</h2><p>Crea los turnos, elige quién habla y conecta cada respuesta. Guardar actualiza el nivel; exportar permite editarlo fuera del juego.</p><label>Conversación<select id="dialogue-existing">${Object.keys(
      w.dialogues
    )
      .map(
        (id) => `<option value="${id}">${escape(w.dialogues[id].title ?? readable(id))}</option>`
      )
      .join(
        ''
      )}</select></label><button data-run="new-dialogue">Crear conversación</button><form id="dialogue-form"><label>Nombre de la conversación<input id="dialogue-title" maxlength="160" placeholder="Ej.: El regreso a la caverna"></label><label data-dialogue-technical>ID permanente<input id="dialogue-id" required maxlength="90"></label><label data-dialogue-technical>Presentación<select id="dialogue-style"><option value="parchment">Pergamino · retrato y bocadillo</option><option value="ink">Tinta · bocadillo oscuro</option></select></label><label>Turno<select id="dialogue-node"></select></label><label>Primer turno<select id="dialogue-start"></select></label><label>Quién habla<select id="dialogue-character"><option value="">Nombre libre / narrador</option><option value="@sofia">Sofía</option>${Object.entries(
      w.characters ?? {}
    )
      .map(([id, c]) => `<option value="${id}">${escape(c.name)}</option>`)
      .join(
        ''
      )}</select></label><label>Nombre mostrado<input id="dialogue-speaker" required maxlength="160"></label><label>Texto<textarea id="dialogue-body" required maxlength="2500"></textarea></label><fieldset><legend>Respuestas y siguientes turnos</legend><div id="dialogue-response-list"></div><button type="button" data-run="add-response">Añadir respuesta</button></fieldset><details><summary>Condiciones, recompensas y respuestas en JSON</summary><textarea id="dialogue-choices" aria-label="Respuestas avanzadas JSON"></textarea><button type="button" data-run="apply-response-json">Aplicar JSON a las respuestas</button><small>Conserva requires, excludes, feedback, consequence y reward. Las acciones de la instancia pueden abrir una actividad después de conversar.</small></details><label>Vincular esta conversación a una aparición<select id="dialogue-binding"><option value="">Conservar vínculos actuales</option></select></label><small>Las apariciones de un mismo personaje pueden tener conversaciones distintas en cada escena.</small><p id="authoring-error" role="alert"></p><button type="submit">Guardar conversación y vínculo</button><button type="button" data-run="new-node">Añadir turno</button><button type="button" data-run="cancel-authoring">Volver al editor</button></form><hr><button data-run="export-dialogue-sources">Exportar guion y textos por idioma</button><button data-run="export-dialogues">Exportar conversaciones JSON</button><button data-run="import-dialogues">Importar conversaciones JSON</button><input id="dialogue-file" type="file" accept=".json,application/json" hidden>`
  );
  const editorRoot = document.getElementById('dialogue-form')!.parentElement!;
  const bind = (action: string, fn: () => void) =>
    editorRoot
      .querySelector<HTMLButtonElement>('[data-run="' + action + '"]')
      ?.addEventListener('click', fn);
  let working = structuredClone(w);
  let authoring: ReturnType<typeof dialogueAuthoringControls> | null = null;
  let visual: ReturnType<typeof dialogueVisualEditor> | null = null;
  const input = (id: string) => document.getElementById(id) as HTMLInputElement;
  const error = (e: unknown) => {
    document.getElementById('authoring-error')!.textContent = (e as Error).message;
  };
  let dialogueId =
      focus.dialogue && w.dialogues[focus.dialogue] ? focus.dialogue : Object.keys(w.dialogues)[0],
    nodeId =
      focus.node && w.dialogues[dialogueId].nodes[focus.node]
        ? focus.node
        : w.dialogues[dialogueId].start,
    isNew = false,
    draft = structuredClone(w.dialogues[dialogueId]);
  const places: [string, string, { id: string; label: string; characterId?: string }[]][] = [
    ['surface', 'Superficie', w.surface.objects],
    ...Object.entries(w.interiors).map(
      ([id, i]) => [id, i.name, i.items] as [string, string, typeof i.items]
    ),
  ];
  const bindings: DialogueBinding[] = [];
  for (const [scene, name, items] of places.filter(([id]) => !focus.scene || id === focus.scene))
    for (const o of items) {
      const index = bindings.length;
      bindings.push({ scene, object: o.id, dialogue: dialogueId });
      input('dialogue-binding').insertAdjacentHTML(
        'beforeend',
        `<option data-object="${o.id}" value="${index}">${escape(name + ' · ' + o.label)}</option>`
      );
    }
  const responses = () => {
    input('dialogue-choices').value = JSON.stringify(draft.nodes[nodeId].choices, null, 2);
    document.getElementById('dialogue-response-list')!.innerHTML = draft.nodes[nodeId].choices
      .map(
        (c, i) =>
          `<div class="dialogue-response" data-response="${i}"><label ${focus.dialogue ? 'hidden' : ''}>ID<input data-field="id" value="${escape(c.id)}" required maxlength="90"></label><label>Respuesta<input data-field="text" value="${escape(c.text)}" required maxlength="700"></label><label>Siguiente turno<select data-field="next"><option value="">Terminar conversación</option>${Object.entries(
            draft.nodes
          )
            .map(
              ([id, n], j) =>
                `<option value="${id}" ${id === c.next ? 'selected' : ''}>${j + 1}. ${escape(n.speaker)} · ${escape(n.text.slice(0, 45))}</option>`
            )
            .join(
              ''
            )}</select></label><button type="button" data-remove="${i}" aria-label="Quitar respuesta ${i + 1}">Quitar</button></div>`
      )
      .join('');
    document.querySelectorAll<HTMLElement>('[data-remove]').forEach(
      (b) =>
        (b.onclick = () => {
          try {
            capture();
            if (draft.nodes[nodeId].choices.length === 1)
              throw Error('Conserva al menos una respuesta.');
            if (!confirm('¿Eliminar esta respuesta y sus resultados?')) return;
            draft.nodes[nodeId].choices.splice(Number(b.dataset.remove), 1);
            if (draft.nodes[nodeId].choices.length === 1) draft.nodes[nodeId].kind = 'line';
            render();
          } catch (e) {
            error(e);
          }
        })
    );
    authoring?.renderEffects();
  };
  const render = () => {
    input('dialogue-title').value = draft.title ?? readable(dialogueId);
    input('dialogue-id').value = dialogueId;
    input('dialogue-id').readOnly = !isNew;
    const options = (linearTurns(draft) ?? Object.keys(draft.nodes))
      .map((id, i) => {
        const n = draft.nodes[id];
        return `<option value="${escape(id)}">${i + 1}. ${escape(n.speaker)} · ${escape(n.text.slice(0, 55))}</option>`;
      })
      .join('');
    input('dialogue-node').innerHTML = options;
    input('dialogue-node').value = nodeId;
    input('dialogue-start').innerHTML = options;
    input('dialogue-start').value = draft.start;
    input('dialogue-style').value = draft.style ?? 'parchment';
    const n = draft.nodes[nodeId];
    input('dialogue-character').value =
      n.characterId ?? (n.speakerId === 'sofia' || n.speaker === 'Sofía' ? '@sofia' : '');
    input('dialogue-speaker').value = n.speaker;
    input('dialogue-body').value = n.text;
    responses();
    authoring?.render();
    visual?.render();
  };
  const capture = () => {
    if (isNew) dialogueId = input('dialogue-id').value.trim();
    const choices: Choice[] = Array.from(
      document.querySelectorAll<HTMLElement>('[data-response]')
    ).map((row, i) => {
      const field = (name: string) =>
        (row.querySelector(`[data-field="${name}"]`) as HTMLInputElement).value;
      const choice = { ...draft.nodes[nodeId].choices[i], id: field('id'), text: field('text') };
      if (field('next')) choice.next = field('next');
      else delete choice.next;
      return choice;
    });
    draft.title = input('dialogue-title').value.trim() || undefined;
    draft.start = input('dialogue-start').value;
    draft.style = input('dialogue-style').value as 'parchment' | 'ink';
    draft.nodes[nodeId] = {
      ...draft.nodes[nodeId],
      speakerId:
        input('dialogue-character').value === '@sofia' ? draft.nodes[nodeId].speakerId : undefined,
      speaker: input('dialogue-speaker').value,
      text: input('dialogue-body').value,
      choices,
      characterId: input('dialogue-character').value.startsWith('@')
        ? undefined
        : input('dialogue-character').value || undefined,
    };
    authoring?.capture();
  };
  input('dialogue-character').onchange = () => {
    const id = input('dialogue-character').value;
    if (id) input('dialogue-speaker').value = id === '@sofia' ? 'Sofía' : w.characters![id].name;
  };
  input('dialogue-existing').onchange = () => {
    dialogueId = input('dialogue-existing').value;
    draft = structuredClone(w.dialogues[dialogueId]);
    isNew = false;
    nodeId = draft.start;
    render();
  };
  input('dialogue-node').onchange = () => {
    try {
      const next = input('dialogue-node').value;
      capture();
      nodeId = next;
      render();
    } catch (e) {
      error(e);
    }
  };
  bind('new-dialogue', () => {
    dialogueId = 'dialogue-' + crypto.randomUUID();
    isNew = true;
    nodeId = 'start';
    draft = {
      start: nodeId,
      nodes: {
        start: {
          speaker: w.philosopher.name,
          characterId: w.characters?.[w.philosopher.id] ? w.philosopher.id : undefined,
          text: 'Escribe el diálogo.',
          choices: [{ id: 'continue', text: 'Continuar' }],
        },
      },
    };
    render();
  });
  bind('new-node', () => {
    try {
      capture();
      let number = Object.keys(draft.nodes).length + 1;
      while (draft.nodes['node-' + number]) number++;
      const previous = draft.nodes[nodeId];
      if (previous.choices.length > 1)
        throw Error('Usa «Añadir texto a esta respuesta» en la rama que quieres extender.');
      const next = previous.choices.length === 1 ? previous.choices[0].next : undefined;
      nodeId = 'node-' + number;
      if (previous.choices.length === 1) previous.choices[0].next = nodeId;
      draft.nodes[nodeId] = {
        kind: 'line',
        speaker: previous.speaker === 'Sofía' ? w.philosopher.name : 'Sofía',
        text: 'Escribe el nuevo texto.',
        choices: [{ id: 'continue', text: 'Continuar', ...(next ? { next } : {}) }],
      };
      render();
    } catch (e) {
      error(e);
    }
  });

  bind('add-response', () => {
    try {
      capture();
      if (draft.nodes[nodeId].choices.length >= 8) throw Error('Máximo ocho respuestas por turno.');
      draft.nodes[nodeId].choices.push({
        id: 'reply-' + crypto.randomUUID(),
        text: 'Nueva respuesta',
      });
      if (draft.nodes[nodeId].choices.length > 1) draft.nodes[nodeId].kind = 'decision';
      render();
    } catch (e) {
      error(e);
    }
  });
  bind('apply-response-json', () => {
    try {
      const choices = JSON.parse(input('dialogue-choices').value);
      if (!Array.isArray(choices) || !choices.length || choices.length > 8)
        throw Error('Escribe entre una y ocho respuestas.');
      draft.nodes[nodeId].choices = choices;
      responses();
    } catch (e) {
      error(e);
    }
  });
  authoring = dialogueAuthoringControls({
    world: () => working,
    setWorld: (value) => {
      working = value;
    },
    dialogue: () => draft,
    setDialogue: (value) => {
      draft = value;
    },
    id: () => dialogueId,
    node: () => nodeId,
    setNode: (value) => {
      nodeId = value;
    },
    capture,
    render,
    error,
  });
  bind('cancel-authoring', host.close);
  render();
  if (focus.dialogue) {
    input('dialogue-existing').value = dialogueId;
    input('dialogue-existing').parentElement!.hidden = true;
    document.querySelector<HTMLElement>('[data-run=new-dialogue]')!.hidden = true;
    document
      .querySelectorAll<HTMLElement>('[data-dialogue-technical]')
      .forEach((e) => (e.hidden = true));
    for (const action of ['export-dialogues', 'import-dialogues'])
      document.querySelector<HTMLElement>('[data-run=' + action + ']')!.hidden = true;
    document.querySelector<HTMLElement>('[data-run=cancel-authoring]')!.textContent =
      'Cerrar edición';
    document.querySelector<HTMLButtonElement>('#dialogue-form button[type=submit]')!.textContent =
      'Guardar conversación';
    document.getElementById('dialogue-form')!.previousElementSibling?.closest('p')?.remove();
  }
  const candidate = () => {
    capture();
    const id = input('dialogue-id').value.trim();
    if (!validId(id) || (!isNew && id !== dialogueId) || (isNew && Object.hasOwn(w.dialogues, id)))
      throw Error('Usa un ID nuevo o conserva el existente.');
    const binding = input('dialogue-binding').value;
    return mergeDialoguePack(working, {
      format: 'sofia-dialogues',
      version: 1,
      worldId: w.id,
      dialogues: { [id]: draft },
      bindings: binding === '' ? [] : [{ ...bindings[Number(binding)], dialogue: id }],
    });
  };
  visual = dialogueVisualEditor({
    world: w,
    scene: focus.scene,
    dialogue: () => draft,
    node: () => nodeId,
    capture,
    select: (id) => {
      nodeId = id;
    },
    change: (d) => {
      draft = d;
    },
    render,
    error,
    preview: host.preview ? () => host.preview!(candidate(), dialogueId, nodeId) : undefined,
  });
  visual.render();
  document.getElementById('dialogue-form')!.onsubmit = async (e) => {
    e.preventDefault();
    try {
      await host.save(candidate());
    } catch (e) {
      error(e);
    }
  };
  bind('export-dialogues', () => {
    try {
      const value = dialoguePack(candidate()),
        url = URL.createObjectURL(
          new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
        ),
        a = document.createElement('a');
      a.href = url;
      a.download = `sofia-dialogues-${w.id}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      error(e);
    }
  });
  bind('export-dialogue-sources', () => {
    try {
      const value = dialogueSources(candidate()),
        url = URL.createObjectURL(
          new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
        ),
        a = document.createElement('a');
      a.href = url;
      a.download = 'sofia-fuente-dialogos-' + w.id + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      error(e);
    }
  });
  bind('import-dialogues', () => input('dialogue-file').click());
  input('dialogue-file').onchange = async () => {
    try {
      const file = input('dialogue-file').files?.[0];
      if (!file) return;
      if (file.size > 2_000_000) throw Error('El archivo supera 2 MB.');
      const raw = JSON.parse(await file.text());
      await host.save(
        raw.format === 'sofia-dialogue-sources'
          ? compileDialogueSources(w, raw).world
          : mergeDialoguePack(w, raw)
      );
    } catch (e) {
      error(e);
    }
  };
}
