import { variantEditor } from './dialogue-variant-editor';
import { encounterEditor } from './encounter-editor';
import { parseWorld, type WorldDefinition } from '../worlds/schema';
import {
  conversationScenes,
  sceneDialogueGroups,
  dialoguePlaces,
  dialogueTitle,
  conditionLabel,
  conditionOrigin,
  removeUnusedDialogue,
} from '../worlds/scene-dialogues';
import { escape } from './content-player';
import { editDialogues } from './dialogue-editor';
interface Host {
  save: (w: WorldDefinition) => Promise<void>;
  preview: (
    w: WorldDefinition,
    id: string,
    node: string,
    flags: string[],
    scene: string
  ) => Promise<void>;
  navigate: (scene: string) => void;
  status: (text: string, bad?: boolean) => void;
}
export function sceneDialogueEditor(
  root: HTMLElement,
  world: WorldDefinition,
  scene: string,
  host: Host,
  focusObject?: string,
  focusDialogue?: string,
  focusNode?: string
) {
  root.classList.remove('studio-writing');
  let w = world;
  const scenes = conversationScenes(w),
    groups = sceneDialogueGroups(w, scene);
  const conditions = (requires: string[] = [], excludes: string[] = []) =>
    [
      requires.length ? 'Después de: ' + requires.map((f) => conditionLabel(w, f)).join(' y ') : '',
      excludes.length ? 'Antes de: ' + excludes.map((f) => conditionLabel(w, f)).join(' y ') : '',
    ]
      .filter(Boolean)
      .join(' · ') || 'Sin requisitos previos';
  root.innerHTML = `<h1>Estudio de historias · Diálogos</h1><button id="studio-back-list">Volver al índice de conversaciones</button><p>Elige una habitación. Cada conversación indica quién la inicia y cuándo aparece. Los números sirven para encontrarla, no cambian el orden del juego.</p><label>Escena<select id="scene-dialogue-scene"><option value="all">Todas las escenas</option>${scenes.map((s) => `<option value="${s.id}">${s.number}. ${escape(s.name)}</option>`).join('')}<option value="unassigned">Borradores sin asignar</option></select></label><div class="core-row"><button id="scene-dialogue-new">Nueva conversación</button>${scene !== 'surface' && scene !== 'all' && scene !== 'unassigned' ? '<button id="scene-dialogue-event">Nueva conversación al llegar / regresar</button>' : ''}</div><p><a id="scene-dialogue-open-scene" href="#/edicion?world=${w.id}&scene=${scenes.some((s) => s.id === scene) ? scene : 'surface'}">Abrir esta escena en el editor de mundos</a> · <a href="#/apariencia">Cambiar solo el aspecto de los bocadillos</a></p><div id="scene-dialogue-list">${groups.map((g) => `<section><h2>${g.number >= 0 ? g.number + '. ' : ''}${escape(g.name)}</h2>${g.dialogues.length ? g.dialogues.map((d) => `<article class="core-item" data-scene-dialogue="${d.id}" data-in-scene="${g.id}"><h3>${d.number} · ${escape(d.title)}</h3>${d.places.map((p) => `<p>${escape(p.label)}<br><strong>${escape(conditions(p.requires, p.excludes))}</strong></p>${p.behavior ? `<button data-encounter-rules="${d.id}" data-rule-scene="${g.id}" data-rule-source="${p.source}">Condiciones y repetición de este encuentro</button>` : ''}${p.requires.map((f) => `<small>${escape(conditionOrigin(w, f))}</small>`).join('')}`).join('')}<p>${escape(w.dialogues[d.id].nodes[w.dialogues[d.id].start].text.slice(0, 150))}…</p>${w.dialogues[d.id].reward?.flags?.length ? `<p>Al terminar: ${escape(w.dialogues[d.id].reward!.flags!.map((f) => conditionLabel(w, f)).join(' · '))}</p>` : d.id === w.intro ? '<p>Al terminar se habilitan las actividades del mundo.</p>' : ''}<div class="core-row"><button data-edit-dialogue="${d.id}" data-scene="${g.id}">Editar conversación completa</button><button data-preview-dialogue="${d.id}" data-scene="${g.id}">Probar inicio</button><button data-add-variant="${d.id}" data-scene="${g.id}">Añadir momento / variante</button><button data-copy-dialogue="${d.id}" data-scene="${g.id}">Duplicar conversación</button></div>${w.dialogues[d.id].entries?.length ? `<details><summary>Momentos / variantes según lo que ya ocurrió</summary>${w.dialogues[d.id].entries!.map((entry, i) => `<div class="dialogue-version"><p><b>${escape(entry.label ?? 'Versión ' + (i + 1))}</b> · ${escape(conditions(entry.requires, entry.excludes))}</p><button data-rule-variant="${d.id}" data-variant-index="${i}" data-scene="${g.id}">Cuándo aparece / prioridad</button><button data-edit-dialogue="${d.id}" data-node="${entry.node}" data-scene="${g.id}">Editar esta versión</button><button data-preview-dialogue="${d.id}" data-node="${entry.node}" data-entry="${i}" data-scene="${g.id}">Probar esta versión</button></div>`).join('')}<small>Si coinciden varias versiones, se usa la primera de esta lista. Si ninguna coincide, se usa el inicio.</small></details>` : ''}${g.id === 'unassigned' ? `<button data-delete-dialogue="${d.id}">Eliminar borrador</button>` : ''}</article>`).join('') : '<p>No hay conversaciones vinculadas en esta escena.</p>'}</section>`).join('')}</div><section id="scene-dialogue-edit" aria-live="polite"></section>`;
  (document.getElementById('scene-dialogue-scene') as HTMLSelectElement).value = scene;
  document.getElementById('scene-dialogue-scene')!.onchange = (e) =>
    host.navigate((e.target as HTMLSelectElement).value);
  const area = document.getElementById('scene-dialogue-edit')!;
  document.getElementById('studio-back-list')!.onclick = () => {
    area.innerHTML = '';
    root.classList.remove('studio-writing');
  };
  const edit = (candidate: WorldDefinition, id: string, node?: string, place = scene) => {
    root.classList.add('studio-writing');
    editDialogues(
      candidate,
      {
        show: (html) => {
          area.innerHTML = html;
          const version = candidate.dialogues[id].entries?.find((e) => e.node === node);
          area.querySelector('h2')!.textContent =
            dialogueTitle(id, candidate.dialogues[id]) +
            (version ? ' · ' + conditions(version.requires, version.excludes) : '');
          const uses = [
            ...new Set(
              dialoguePlaces(candidate)
                .filter((p) => p.dialogue === id)
                .map((p) => scenes.find((s) => s.id === p.scene)?.name)
                .filter(Boolean)
            ),
          ];
          if (uses.length > 1)
            area
              .querySelector('h2')!
              .insertAdjacentHTML(
                'afterend',
                '<p>Conversación compartida: los cambios también se aplican en ' +
                  escape(uses.join(' / ')) +
                  '.</p>'
              );
          area.scrollIntoView({ block: 'start' });
        },
        close: () => {
          area.innerHTML = '';
          root.classList.remove('studio-writing');
        },
        preview: async (next, dialogue, turn) => {
          const entry = next.dialogues[dialogue].entries?.find((e) => e.node === turn),
            use = dialoguePlaces(next).find((p) => p.scene === place && p.dialogue === dialogue);
          await host.preview(
            next,
            dialogue,
            turn,
            [...new Set([...(use?.requires ?? []), ...(entry?.requires ?? [])])].filter(
              (f) => !entry?.excludes?.includes(f)
            ),
            scenes.some((s) => s.id === place) ? place : 'surface'
          );
        },
        save: async (next) => {
          await host.save(next);
          w = next;
          if (
            !dialoguePlaces(next).some((p) => p.dialogue === id) &&
            scene !== 'unassigned' &&
            scene !== 'all'
          )
            host.navigate('unassigned');
          else sceneDialogueEditor(root, next, scene, host);
          host.status(
            'Conversación guardada. Se conservaron sus versiones, conexiones y recompensas.'
          );
        },
      },
      { dialogue: id, node, scene: scenes.some((s) => s.id === place) ? place : undefined }
    );
  };
  const editVariant = (id: string, index: number | null, place: string) => {
    root.classList.add('studio-writing');
    variantEditor(area, w, id, index, async (next, node) => {
      await host.save(next);
      w = next;
      edit(next, id, node, place);
      host.status('Momento guardado. Escribe ahora sus intervenciones.');
    });
    area.scrollIntoView({ block: 'start' });
  };
  root
    .querySelectorAll<HTMLElement>('[data-add-variant]')
    .forEach((b) => (b.onclick = () => editVariant(b.dataset.addVariant!, null, b.dataset.scene!)));
  root
    .querySelectorAll<HTMLElement>('[data-rule-variant]')
    .forEach(
      (b) =>
        (b.onclick = () =>
          editVariant(b.dataset.ruleVariant!, Number(b.dataset.variantIndex), b.dataset.scene!))
    );
  root.querySelectorAll<HTMLElement>('[data-encounter-rules]').forEach(
    (b) =>
      (b.onclick = () => {
        encounterEditor(
          area,
          w,
          b.dataset.ruleScene!,
          b.dataset.ruleSource!,
          b.dataset.encounterRules!,
          async (next) => {
            await host.save(next);
            sceneDialogueEditor(root, next, scene, host);
            host.status('Condiciones guardadas. El seguimiento del compañero se conserva.');
          }
        );
        area.scrollIntoView({ block: 'start' });
      })
  );
  root.querySelectorAll<HTMLElement>('[data-copy-dialogue]').forEach(
    (b) =>
      (b.onclick = () => {
        const next = structuredClone(w),
          id = 'dialogue-' + crypto.randomUUID();
        next.dialogues[id] = {
          ...structuredClone(w.dialogues[b.dataset.copyDialogue!]),
          title: (
            dialogueTitle(b.dataset.copyDialogue!, w.dialogues[b.dataset.copyDialogue!]) +
            ' · Copia'
          ).slice(0, 160),
        };
        edit(next, id, undefined, b.dataset.scene);
        host.status(
          'Copia sin asignar: conserva condiciones y resultados. Revísalos y elige una aparición antes de guardar. El original no cambia.'
        );
      })
  );
  root
    .querySelectorAll<HTMLElement>('[data-edit-dialogue]')
    .forEach(
      (b) => (b.onclick = () => edit(w, b.dataset.editDialogue!, b.dataset.node, b.dataset.scene))
    );
  root.querySelectorAll<HTMLElement>('[data-preview-dialogue]').forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          const id = b.dataset.previewDialogue!,
            d = w.dialogues[id],
            place = dialoguePlaces(w).find((p) => p.scene === b.dataset.scene && p.dialogue === id),
            entry = b.dataset.entry === undefined ? undefined : d.entries![Number(b.dataset.entry)];
          await host.preview(
            w,
            id,
            b.dataset.node ?? d.start,
            [...new Set([...(place?.requires ?? []), ...(entry?.requires ?? [])])].filter(
              (f) => !entry?.excludes?.includes(f)
            ),
            scenes.some((s) => s.id === b.dataset.scene) ? b.dataset.scene! : 'surface'
          );
        } catch (e) {
          host.status((e as Error).message, true);
        }
      })
  );
  root.querySelectorAll<HTMLElement>('[data-delete-dialogue]').forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          if (!confirm('¿Eliminar este borrador sin asignar?')) return;
          const previous = structuredClone(w),
            next = parseWorld(removeUnusedDialogue(w, b.dataset.deleteDialogue!));
          await host.save(next);
          sceneDialogueEditor(root, next, scene, host);
          const undo = document.createElement('button');
          undo.id = 'studio-undo-delete';
          undo.textContent = 'Deshacer eliminación de conversación';
          undo.onclick = async () => {
            try {
              await host.save(previous);
              sceneDialogueEditor(root, previous, scene, host);
              host.status('Conversación recuperada.');
            } catch (error) {
              host.status((error as Error).message, true);
            }
          };
          root.prepend(undo);
          host.status('Borrador eliminado. Puedes deshacer mientras permanezcas en esta vista.');
        } catch (e) {
          host.status((e as Error).message, true);
        }
      })
  );
  document.getElementById('scene-dialogue-new')!.onclick = () => {
    const id = 'dialogue-' + crypto.randomUUID(),
      candidate = structuredClone(w);
    candidate.dialogues[id] = {
      title: 'Nueva conversación',
      start: 'inicio',
      nodes: {
        inicio: {
          speaker: 'Sofía',
          text: 'Escribe la conversación.',
          choices: [{ id: 'fin', text: 'Continuar' }],
        },
      },
    };
    edit(candidate, id);
  };
  document.getElementById('scene-dialogue-event')?.addEventListener('click', () => {
    area.innerHTML = `<h2>Conversación al llegar o regresar</h2><p>Se iniciará una sola vez al recorrer esta habitación, después del objetivo que elijas.</p><form id="scene-event-dialogue-form"><label>Nombre<input id="scene-event-title" required maxlength="160" placeholder="Ej.: Rechazo al regresar a la caverna"></label><label>Cuándo<select id="scene-event-after"><option value="">La primera vez que se recorra esta escena</option>${w.missions.map((m) => `<option value="${m.flag}">Después de: ${escape(m.title)}</option>`).join('')}</select></label><button type="submit">Escribir la conversación</button></form>`;
    area.scrollIntoView({ block: 'start' });
    document.getElementById('scene-event-dialogue-form')!.onsubmit = (e) => {
      e.preventDefault();
      const candidate = structuredClone(w),
        id = 'dialogue-' + crypto.randomUUID(),
        event = 'event-' + crypto.randomUUID(),
        room = candidate.interiors[scene],
        flag = (document.getElementById('scene-event-after') as HTMLSelectElement).value;
      candidate.dialogues[id] = {
        title: (document.getElementById('scene-event-title') as HTMLInputElement).value,
        start: 'inicio',
        nodes: {
          inicio: {
            speaker: 'Sofía',
            text: 'Escribe la conversación.',
            choices: [{ id: 'fin', text: 'Continuar' }],
          },
        },
      };
      candidate.interactions[event] = { actions: [{ type: 'talk', target: id }] };
      (room.events ??= []).push({
        id: event,
        from: 0,
        to: room.width,
        behavior: event,
        requires: flag ? [flag] : [],
      });
      edit(candidate, id);
    };
  });
  if (focusDialogue && w.dialogues[focusDialogue]) edit(w, focusDialogue, focusNode, scene);
  else if (focusObject) {
    const place = dialoguePlaces(w).find((p) => p.scene === scene && p.source === focusObject);
    if (place) edit(w, place.dialogue, undefined, scene);
    else {
      document.getElementById('scene-dialogue-new')!.click();
      const option = document.querySelector<HTMLOptionElement>(
        '#dialogue-binding option[data-object="' + focusObject + '"]'
      );
      if (option)
        (document.getElementById('dialogue-binding') as HTMLSelectElement).value = option.value;
    }
  }
}
