import {
  parseWorld,
  configurePrimaryBehavior,
  type WorldDefinition,
  type Activity,
} from '../worlds/schema';
import { usages } from '../worlds/project';
import { escape } from './content-player';

const options = (values: [string, string][], selected = '') =>
  values
    .map(
      ([id, label]) =>
        `<option value="${escape(id)}" ${id === selected ? 'selected' : ''}>${escape(label)}</option>`
    )
    .join('');
export function activityEditor(
  root: HTMLElement,
  w: WorldDefinition,
  host: {
    save: (w: WorldDefinition) => Promise<void>;
    preview: (w: WorldDefinition, id: string) => Promise<void>;
  },
  selected?: string
) {
  let id = selected ?? Object.keys(w.activities)[0],
    existing = !!id,
    draft: Activity = id
      ? structuredClone(w.activities[id])
      : {
          type: 'question',
          title: 'Pregunta nueva',
          prompt: 'Escribe tu pregunta.',
          options: [
            { id: 'a', text: 'Opción A', feedback: 'Explica esta respuesta.', correct: true },
            { id: 'b', text: 'Opción B', feedback: 'Explica esta respuesta.', correct: false },
          ],
        };
  id ??= 'activity-' + crypto.randomUUID();
  root.innerHTML = `<h2>Preguntas y minijuegos</h2><p>Contenido, respuestas, retroalimentación y lugares donde se utiliza. Las pruebas no guardan respuestas en la partida.</p><label>Actividad existente<select id="activity-existing"><option value="">Nueva actividad</option>${options(
    Object.entries(w.activities).map(([id, a]) => [id, a.title]),
    existing ? id : ''
  )}</select></label><div class="core-row"><select id="activity-new-type">${options([
    ['question', 'Pregunta de elección'],
    ['true-false', 'Verdadero o falso'],
    ['pairs', 'Relacionar parejas'],
    ['classify', 'Clasificar'],
    ['decisions', 'Decisión y argumento'],
  ])}</select><button id="activity-new">Crear</button></div><form id="activity-form"><label>ID permanente<input id="activity-id" maxlength="90" required></label><label>Título<input id="activity-title" maxlength="160" required></label><label>Pregunta o consigna<textarea id="activity-prompt" maxlength="2500" required></textarea></label><div id="activity-fields"></div><label>Marcas al completar<input id="activity-flags" placeholder="marca-1, marca-2"></label><label>Asignar a una aparición<select id="activity-binding"><option value="">Conservar asignaciones actuales</option></select></label><small>La asignación sustituye la primera acción. Puedes añadir después Entrar o Viajar desde el editor de escenas.</small><p id="activity-error" role="alert"></p><div class="core-row"><button type="submit">Guardar actividad</button><button type="button" id="activity-preview">Probar sin guardar respuestas</button></div></form><h3>Dónde se utiliza</h3><div id="activity-usages"></div>`;
  const field = (id: string) => root.querySelector<HTMLInputElement>('#' + id)!;
  const bindings: { scene: string; object: string; label: string }[] = [];
  for (const [scene, name, items] of [
    ['surface', 'Superficie', w.surface.objects],
    ...Object.entries(w.interiors).map(([id, i]) => [id, i.name, i.items]),
  ] as [string, string, { id: string; label: string }[]][])
    for (const o of items) bindings.push({ scene, object: o.id, label: name + ' · ' + o.label });
  field('activity-binding').innerHTML += options(bindings.map((b, i) => [String(i), b.label]));
  const error = (e: unknown) => {
    field('activity-error').textContent = (e as Error).message;
  };
  const rows = (kind: string, values: { id: string }[], fields: string[]) =>
    `<fieldset><legend>${kind === 'reason' ? 'Razones' : kind === 'pair' ? 'Parejas' : 'Alternativas / elementos'}</legend><div id="rows-${kind}">${values
      .map(
        (v, i) =>
          `<div class="core-item" data-kind="${kind}" data-index="${i}"><label>ID<input data-field="id" value="${escape(String(v.id))}" required maxlength="90"></label>${fields
            .map((f) =>
              f === 'correct' || f === 'adequate'
                ? `<label><input type="checkbox" data-field="${f}" ${Reflect.get(v, f) ? 'checked' : ''}> ${f === 'correct' ? 'Es una respuesta válida' : 'Es una razón pertinente'}</label>`
                : `<label>${
                    (
                      {
                        text: 'Texto',
                        feedback: 'Retroalimentación',
                        left: 'Elemento izquierdo',
                        right: 'Elemento derecho',
                        category: 'ID de categoría',
                        consequence: 'Consecuencia narrativa',
                      } as Record<string, string>
                    )[f]
                  }<textarea data-field="${f}" maxlength="600" required>${escape(String(Reflect.get(v, f) ?? ''))}</textarea></label>`
            )
            .join('')}<button type="button" data-remove="${kind}:${i}">Quitar</button></div>`
      )
      .join('')}</div><button type="button" data-add="${kind}">Añadir</button></fieldset>`;
  const render = () => {
    field('activity-id').value = id;
    field('activity-id').readOnly = existing;
    field('activity-title').value = draft.title;
    field('activity-prompt').value = draft.prompt;
    field('activity-flags').value = (draft.reward?.flags ?? []).join(', ');
    let html = '';
    if (draft.type === 'question')
      html = rows('option', draft.options, ['text', 'feedback', 'correct']);
    else if (draft.type === 'pairs')
      html = rows('pair', draft.pairs, ['left', 'right', 'feedback']);
    else if (draft.type === 'classify')
      html =
        `<label>Categorías: ID | nombre, una por línea<textarea id="activity-categories">${escape(draft.categories.map((c) => c.id + ' | ' + c.label).join('\n'))}</textarea></label>` +
        rows('item', draft.items, ['text', 'category', 'feedback']);
    else
      html =
        rows('option', draft.options, ['text', 'consequence']) +
        rows('reason', draft.reasons, ['text', 'feedback', 'adequate']);
    field('activity-fields').innerHTML = html;
    root.querySelectorAll<HTMLElement>('[data-add]').forEach(
      (b) =>
        (b.onclick = () => {
          try {
            capture();
            const key = b.dataset.add!,
              n = crypto.randomUUID(),
              a = draft;
            if (a.type === 'question')
              a.options.push({
                id: 'answer-' + n,
                text: 'Nueva alternativa',
                feedback: 'Explica la respuesta.',
                correct: false,
              });
            else if (a.type === 'pairs')
              a.pairs.push({
                id: 'pair-' + n,
                left: 'Izquierda',
                right: 'Derecha',
                feedback: 'Explica la relación.',
              });
            else if (a.type === 'classify')
              a.items.push({
                id: 'item-' + n,
                text: 'Nuevo elemento',
                category: a.categories[0].id,
                feedback: 'Explica la categoría.',
              });
            else if (key === 'reason')
              a.reasons.push({
                id: 'reason-' + n,
                text: 'Nueva razón',
                feedback: 'Explica esta razón.',
                adequate: false,
              });
            else
              a.options.push({
                id: 'option-' + n,
                text: 'Nueva decisión',
                consequence: 'Describe su consecuencia.',
              });
            render();
          } catch (e) {
            error(e);
          }
        })
    );
    root.querySelectorAll<HTMLElement>('[data-remove]').forEach(
      (b) =>
        (b.onclick = () => {
          try {
            capture();
            const [kind, index] = b.dataset.remove!.split(':'),
              a = draft,
              list =
                a.type === 'question'
                  ? a.options
                  : a.type === 'pairs'
                    ? a.pairs
                    : a.type === 'classify'
                      ? a.items
                      : kind === 'reason'
                        ? a.reasons
                        : a.options;
            list.splice(Number(index), 1);
            render();
          } catch (e) {
            error(e);
          }
        })
    );
    const used = existing ? usages(w, 'activity', id) : [];
    field('activity-usages').innerHTML = used.length
      ? used
          .map(
            (u) =>
              `<a href="#/edicion?world=${w.id}&scene=${u.scene}&object=${u.object}">${escape((u.scene === 'surface' ? 'Superficie' : w.interiors[u.scene].name) + ' · ' + u.label)}</a>`
          )
          .join('<br>')
      : '<p>Sin asignaciones. Puedes guardarla en el banco y vincularla después.</p>';
  };
  const capture = () => {
    if (!existing) id = field('activity-id').value.trim();
    draft.title = field('activity-title').value;
    draft.prompt = field('activity-prompt').value;
    draft.reward = {
      ...draft.reward,
      flags: field('activity-flags')
        .value.split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    const read = (kind: string) =>
      Array.from(root.querySelectorAll<HTMLElement>(`[data-kind="${kind}"]`)).map((row) =>
        Object.fromEntries(
          Array.from(
            row.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-field]')
          ).map((f) => [
            f.dataset.field!,
            f.type === 'checkbox' ? (f as HTMLInputElement).checked : f.value,
          ])
        )
      );
    if (draft.type === 'question')
      draft.options = read('option') as unknown as typeof draft.options;
    else if (draft.type === 'pairs') draft.pairs = read('pair') as unknown as typeof draft.pairs;
    else if (draft.type === 'classify') {
      draft.items = read('item') as unknown as typeof draft.items;
      draft.categories = field('activity-categories')
        .value.split('\n')
        .filter((s) => s.trim())
        .map((s) => {
          const [id, ...name] = s.split('|');
          return { id: id.trim(), label: name.join('|').trim() };
        });
    } else {
      const old = draft.options;
      draft.options = read('option').map((v, i) => ({ ...old[i], ...v })) as typeof draft.options;
      draft.reasons = read('reason') as unknown as typeof draft.reasons;
    }
  };
  const candidate = () => {
    capture();
    if (!/^[a-z][a-z0-9._:-]{0,99}$/.test(id)) throw Error('ID inválido.');
    if (!existing && Object.hasOwn(w.activities, id)) throw Error('Ese ID ya existe.');
    const next = structuredClone(w);
    next.activities[id] = structuredClone(draft);
    const binding = field('activity-binding').value;
    if (binding !== '') {
      const b = bindings[Number(binding)],
        o = (b.scene === 'surface' ? next.surface.objects : next.interiors[b.scene].items).find(
          (o) => o.id === b.object
        )!;
      const instances = [
          ...next.surface.objects,
          ...Object.values(next.interiors).flatMap((i) => i.items),
        ],
        key =
          o.behavior && instances.filter((i) => i.behavior === o.behavior).length === 1
            ? o.behavior
            : 'activity-' + crypto.randomUUID();
      next.interactions[key] = configurePrimaryBehavior(
        o.behavior ? next.interactions[o.behavior] : undefined,
        { type: 'activity', target: id },
        o.behavior ? (next.interactions[o.behavior]?.requires ?? []) : []
      );
      o.behavior = key;
    }
    return parseWorld(next);
  };
  field('activity-existing').onchange = () => {
    if (field('activity-existing').value)
      activityEditor(root, w, host, field('activity-existing').value);
    else field('activity-new').click();
  };
  field('activity-new').onclick = () => {
    const type = field('activity-new-type').value;
    existing = false;
    id = 'activity-' + crypto.randomUUID();
    if (type === 'pairs')
      draft = {
        type,
        title: 'Relacionar parejas',
        prompt: 'Relaciona cada elemento.',
        pairs: [
          { id: 'a', left: 'A', right: 'Relación A', feedback: 'Explicación A.' },
          { id: 'b', left: 'B', right: 'Relación B', feedback: 'Explicación B.' },
        ],
      };
    else if (type === 'classify')
      draft = {
        type,
        title: 'Clasificación',
        prompt: 'Clasifica los elementos.',
        categories: [
          { id: 'a', label: 'Categoría A' },
          { id: 'b', label: 'Categoría B' },
        ],
        items: [
          { id: 'item-a', text: 'Elemento', category: 'a', feedback: 'Explica su categoría.' },
        ],
      };
    else if (type === 'decisions')
      draft = {
        type,
        title: 'Decisión y argumento',
        prompt: 'Presenta la situación.',
        options: [
          { id: 'a', text: 'Camino A', consequence: 'Consecuencia A.' },
          { id: 'b', text: 'Camino B', consequence: 'Consecuencia B.' },
        ],
        reasons: [
          { id: 'a', text: 'Razón A', feedback: 'Explicación A.', adequate: true },
          { id: 'b', text: 'Razón B', feedback: 'Explicación B.', adequate: false },
        ],
      };
    else
      draft = {
        type: 'question',
        title: 'Pregunta nueva',
        prompt: 'Escribe la pregunta.',
        options: [
          {
            id: 'a',
            text: type === 'true-false' ? 'Verdadero' : 'Opción A',
            feedback: 'Explica esta respuesta.',
            correct: true,
          },
          {
            id: 'b',
            text: type === 'true-false' ? 'Falso' : 'Opción B',
            feedback: 'Explica esta respuesta.',
            correct: false,
          },
        ],
      };
    render();
  };
  field('activity-form').onsubmit = async (e) => {
    e.preventDefault();
    try {
      const next = candidate();
      await host.save(next);
      activityEditor(root, next, host, id);
    } catch (e) {
      error(e);
    }
  };
  field('activity-preview').onclick = async () => {
    try {
      await host.preview(candidate(), id);
    } catch (e) {
      error(e);
    }
  };
  render();
}
