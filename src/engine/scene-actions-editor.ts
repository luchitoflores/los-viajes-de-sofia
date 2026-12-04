import { conditionFields, readConditionFields } from './story-event-editor';
import { eventCatalog } from '../worlds/story-events';
import {
  parseWorld,
  type WorldDefinition,
  type Action,
  type Behavior,
  type Reward,
} from '../worlds/schema';
import { escape } from './content-player';

export function sceneActionsEditor(
  root: HTMLElement,
  w: WorldDefinition,
  scene: string,
  objectId: string,
  worlds: WorldDefinition[],
  save: (w: WorldDefinition) => Promise<void>
) {
  const objects = scene === 'surface' ? w.surface.objects : w.interiors[scene].items,
    o = objects.find((o) => o.id === objectId);
  if (!o) {
    root.innerHTML = '<p>Selecciona un objeto para editar su descripción y sus acciones.</p>';
    return;
  }
  const previous = o.behavior ? w.interactions[o.behavior] : undefined;
  let draft: Behavior = structuredClone(
    previous ?? { actions: [{ type: 'examine', text: 'Describe lo que sucede.' }] }
  );
  const types: Record<string, string> = {
    inventory: 'Usar, equipar o entregar objeto de inventario',
    equipment: 'Linterna · equipar o alternar',
    record: 'Registrar un acontecimiento sin mensaje',
    examine: 'Examinar',
    talk: 'Conversar',
    activity: 'Pregunta o minijuego',
    enter: 'Entrar a una escena',
    return: 'Regresar por la puerta anterior',
    surface: 'Salir a la superficie',
    portal: 'Viajar a otro mundo',
    'return-world': 'Regresar por el portal',
    collect: 'Recoger',
    activate: 'Activar',
    open: 'Abrir',
    unlock: 'Desbloquear',
    concept: 'Descubrir concepto',
    memory: 'Guardar recuerdo',
    lift: 'Usar ascensor',
  };
  const opts = (entries: [string, string][], value: string) =>
    entries
      .map(
        ([id, label]) =>
          `<option value="${escape(id)}" ${id === value ? 'selected' : ''}>${escape(label)}</option>`
      )
      .join('');
  root.innerHTML = `<h3>¿Qué ocurre al interactuar?</h3><form id="core-object-form"><details><summary>Identificador permanente</summary><code>${escape(o.id)}</code></details><label>Nombre<input id="core-object-label" maxlength="140" required value="${escape(o.label)}"></label><label>Para qué sirve / tooltip<textarea id="core-object-tooltip" maxlength="600">${escape(o.tooltip ?? '')}</textarea></label>${
    o.characterId
      ? '<p>La apariencia de este NPC se configura en el catálogo de personajes.</p>'
      : `<label>Imagen<select id="core-object-asset"><option value="">Recurso original</option>${opts(
          Object.entries(w.assets).map(([id, a]) => [id, a.label ?? id]),
          o.asset ?? ''
        )}</select></label>`
  }${conditionFields(w, draft.requires, draft.excludes, 'object-rules')}<label>Mensaje si está bloqueado<textarea id="core-object-blocked">${escape(draft.blockedText ?? '')}</textarea></label><div id="core-action-rows"></div><button id="core-action-add" type="button">Añadir acción al final</button><details><summary>Cadena avanzada en JSON</summary><textarea id="core-actions-json" aria-label="Cadena avanzada en JSON"></textarea><button type="button" id="core-actions-apply-json">Aplicar JSON al formulario</button></details><p id="core-object-error" role="alert"></p><button type="submit">Guardar objeto y acciones</button></form>`;
  const el = (id: string) => root.querySelector<HTMLInputElement>('#' + id)!;
  const error = (e: unknown) => {
    el('core-object-error').textContent = (e as Error).message;
  };
  const targets = (type: string): [string, string][] =>
    type === 'inventory'
      ? Object.entries(w.inventoryItems ?? {}).map(([id, i]) => [id, i.name])
      : type === 'talk'
        ? Object.entries(w.dialogues).map(([id, d]) => [id, d.title ?? id])
        : type === 'activity'
          ? Object.entries(w.activities).map(([id, a]) => [id, a.title])
          : type === 'enter'
            ? Object.entries(w.interiors).map(([id, i]) => [id, i.name])
            : type === 'portal'
              ? worlds.map((w) => [w.id, w.title])
              : type === 'concept'
                ? Object.entries(w.concepts).map(([id, c]) => [id, c.name])
                : type === 'memory'
                  ? Object.entries(w.memories).map(([id, c]) => [id, c.name])
                  : type === 'lift'
                    ? Object.values(w.interiors).flatMap((i) =>
                        i.regions
                          .filter((r) => r.type === 'elevator')
                          .map((r) => [r.id, r.id] as [string, string])
                      )
                    : [];
  const render = () => {
    const catalogueWorld = { ...w, interactions: { ...w.interactions, 'editor-draft': draft } };
    el('core-actions-json').value = JSON.stringify(draft.actions, null, 2);
    el('core-action-rows').innerHTML = draft.actions
      .map((a, i) => {
        const entries = targets(a.type),
          destination =
            'target' in a ? a.target : 'item' in a ? (a.item ?? '') : (entries[0]?.[0] ?? '');
        return `<fieldset data-core-action="${i}"><legend>Paso ${i + 1}</legend><label class="story-check"><input type="checkbox" data-field="enabled" ${a.enabled !== false ? 'checked' : ''}> Acción activa</label><label>Acción<select data-field="type">${opts(Object.entries(types), a.type)}</select></label>${entries.length ? `<label>Destino<select data-field="target">${opts(entries, destination)}</select></label>` : ['talk', 'activity', 'enter', 'portal', 'concept', 'memory', 'lift'].includes(a.type) ? '<p>Primero crea un destino de este tipo.</p>' : ''}${
          a.type === 'portal'
            ? `<label>Escena de llegada<select data-field="spawn"><option value="">Superficie</option>${opts(
                Object.entries(worlds.find((w) => w.id === destination)?.interiors ?? {}).map(
                  ([id, s]) => [id, s.name]
                ),
                a.spawn ?? ''
              )}</select></label>`
            : ''
        }${
          a.type === 'collect'
            ? `<label>Ficha del inventario<select data-field="item"><option value="">Objeto coleccionable sencillo</option>${opts(
                Object.entries(w.inventoryItems ?? {}).map(([id, i]) => [id, i.name]),
                a.item ?? ''
              )}</select></label>`
            : ''
        }${
          a.type === 'inventory'
            ? `<label>Qué hacer<select data-field="command">${opts(
                Object.entries(w.inventoryItems?.[destination]?.commands ?? {}).map(([id, c]) => [
                  id,
                  c.label,
                ]),
                a.command
              )}</select></label>`
            : ''
        }${
          a.type === 'equipment'
            ? `<label>Comando<select data-field="command">${opts(
                [
                  ['equip', 'Equipar apagada'],
                  ['unequip', 'Guardar'],
                  ['toggle', 'Alternar luz'],
                  ['turnOn', 'Encender'],
                  ['turnOff', 'Apagar'],
                ],
                a.command
              )}</select></label>`
            : ''
        }${'text' in a ? `<label>Texto<textarea data-field="text" maxlength="2500" required>${escape(a.text)}</textarea></label>` : ''}${
          ['record', 'collect', 'activate', 'open', 'unlock'].includes(a.type)
            ? `<details><summary>Después: acontecimientos que registra</summary>${eventCatalog(
                catalogueWorld
              )
                .map(
                  (f) =>
                    `<label class="story-check"><input type="checkbox" data-result-flag value="${f.id}" ${('reward' in a ? (a.reward?.flags ?? []) : []).includes(f.id) ? 'checked' : ''}> ${escape(f.label)}</label>`
                )
                .join('')}</details>`
            : ''
        }<details><summary>Solo si…</summary>${conditionFields(catalogueWorld, a.requires, a.excludes, 'action-' + i)}</details><div class="core-row"><button type="button" data-duplicate="${i}">Duplicar</button><button type="button" data-up="${i}" ${i === 0 ? 'disabled' : ''}>Subir</button><button type="button" data-down="${i}" ${i === draft.actions.length - 1 ? 'disabled' : ''}>Bajar</button><button type="button" data-delete="${i}">Quitar</button></div></fieldset>`;
      })
      .join('');
    root.querySelectorAll<HTMLSelectElement>('[data-field="type"]').forEach(
      (select) =>
        (select.onchange = () => {
          try {
            const index = Number(
                select.closest<HTMLElement>('[data-core-action]')!.dataset.coreAction
              ),
              type = select.value as Action['type'];
            capture(index);
            const preserved = draft.actions[index];
            draft.actions[index] =
              type === 'inventory'
                ? { type: 'inventory', item: targets(type)[0]?.[0] ?? '', command: 'use' }
                : type === 'equipment'
                  ? { type: 'equipment', command: 'toggle' }
                  : ['return', 'surface', 'return-world'].includes(type)
                    ? ({ type } as Action)
                    : targets(type).length
                      ? ({ type, target: targets(type)[0][0] } as Action)
                      : [
                            'talk',
                            'activity',
                            'enter',
                            'portal',
                            'concept',
                            'memory',
                            'lift',
                          ].includes(type)
                        ? ({ type, target: '' } as Action)
                        : ({ type, text: 'Describe lo que sucede.' } as Action);
            for (const key of ['enabled', 'requires', 'excludes'] as const)
              if (preserved[key] !== undefined)
                (draft.actions[index] as unknown as Record<string, unknown>)[key] = preserved[key];
            render();
          } catch (e) {
            error(e);
          }
        })
    );
    root.querySelectorAll<HTMLSelectElement>('[data-field="target"]').forEach(
      (select) =>
        (select.onchange = () => {
          try {
            capture();
            render();
          } catch (e) {
            error(e);
          }
        })
    );
    for (const kind of ['up', 'down', 'delete', 'duplicate'])
      root.querySelectorAll<HTMLElement>(`[data-${kind}]`).forEach(
        (b) =>
          (b.onclick = () => {
            try {
              capture();
              const index = Number(b.dataset[kind]);
              if (kind === 'duplicate') {
                if (draft.actions.length >= 10)
                  throw Error('Máximo diez acciones por interacción.');
                draft.actions.splice(index + 1, 0, structuredClone(draft.actions[index]));
              } else if (kind === 'delete') {
                if (!confirm('¿Quitar este paso de la interacción?')) return;
                if (draft.actions.length === 1) throw Error('Conserva al menos una acción.');
                draft.actions.splice(index, 1);
              } else {
                const other = index + (kind === 'up' ? -1 : 1);
                [draft.actions[index], draft.actions[other]] = [
                  draft.actions[other],
                  draft.actions[index],
                ];
              }
              render();
            } catch (e) {
              error(e);
            }
          })
      );
  };
  const capture = (skip = -1) => {
    const rules = readConditionFields(root, 'object-rules');
    draft.requires =
      rules.requires.length || previous?.requires !== undefined ? rules.requires : undefined;
    draft.excludes =
      rules.excludes.length || previous?.excludes !== undefined ? rules.excludes : undefined;
    draft.blockedText = el('core-object-blocked').value || undefined;
    root.querySelectorAll<HTMLElement>('[data-core-action]').forEach((row, i) => {
      if (i === skip) return;
      const value = (key: string) =>
          (row.querySelector(`[data-field="${key}"]`) as HTMLInputElement | null)?.value ?? '',
        old = draft.actions[i];
      const active = (row.querySelector('[data-field=enabled]') as HTMLInputElement).checked;
      if (!active || old.enabled !== undefined) old.enabled = active;
      const rules = readConditionFields(row, 'action-' + i);
      if (rules.requires.length || old.requires !== undefined) old.requires = rules.requires;
      if (rules.excludes.length || old.excludes !== undefined) old.excludes = rules.excludes;
      if (old.type === 'inventory') {
        old.item = value('target');
        old.command = value('command') as typeof old.command;
      }
      if (old.type === 'collect') old.item = value('item') || undefined;
      if (old.type === 'equipment') old.command = value('command') as 'toggle';
      if ('target' in old) old.target = value('target');
      if ('text' in old) old.text = value('text');
      if (old.type === 'portal') old.spawn = value('spawn') || undefined;
      if (['record', 'collect', 'activate', 'open', 'unlock'].includes(old.type))
        (old as { reward?: Reward }).reward = {
          ...('reward' in old ? old.reward : undefined),
          flags: Array.from(
            row.querySelectorAll<HTMLInputElement>('[data-result-flag]:checked')
          ).map((input) => input.value),
        };
    });
  };
  el('core-action-add').onclick = () => {
    try {
      capture();
      if (draft.actions.length >= 10) throw Error('Máximo diez acciones por interacción.');
      draft.actions.push({ type: 'examine', text: 'Describe lo que sucede después.' });
      render();
    } catch (e) {
      error(e);
    }
  };
  el('core-actions-apply-json').onclick = () => {
    try {
      const actions = JSON.parse(el('core-actions-json').value);
      if (!Array.isArray(actions) || !actions.length || actions.length > 10)
        throw Error('La cadena necesita entre 1 y 10 acciones.');
      draft.actions = actions;
      render();
    } catch (e) {
      error(e);
    }
  };
  el('core-object-form').onsubmit = async (e) => {
    e.preventDefault();
    const submit = root.querySelector<HTMLButtonElement>('button[type=submit]')!;
    submit.disabled = true;
    submit.textContent = 'Guardando…';
    try {
      capture();
      const next = structuredClone(w),
        items = scene === 'surface' ? next.surface.objects : next.interiors[scene].items,
        target = items.find((i) => i.id === o.id)!;
      target.label = el('core-object-label').value;
      target.tooltip = el('core-object-tooltip').value.trim() || undefined;
      if (!target.characterId) target.asset = el('core-object-asset').value || undefined;
      const instances = [
          ...next.surface.objects,
          ...Object.values(next.interiors).flatMap((i) => i.items),
        ],
        key =
          target.behavior && instances.filter((i) => i.behavior === target.behavior).length === 1
            ? target.behavior
            : 'behavior-' + crypto.randomUUID();
      target.behavior = key;
      next.interactions[key] = draft;
      await save(parseWorld(next));
    } catch (e) {
      error(e);
    } finally {
      submit.disabled = false;
      submit.textContent = 'Guardar objeto y acciones';
    }
  };
  render();
}
