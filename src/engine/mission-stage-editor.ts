import { escape } from './content-player';
import { conditionFields, readConditionFields } from './story-event-editor';
import { eventCatalog } from '../worlds/story-events';
import { parseWorld, type WorldDefinition, type MissionStage } from '../worlds/schema';
export function missionStageEditor(
  root: HTMLElement,
  w: WorldDefinition,
  save: (w: WorldDefinition) => Promise<void>
) {
  let id = w.missions[0]?.flag ?? '',
    stages: MissionStage[] = [];
  const render = () => {
    const mission = w.missions.find((m) => m.flag === id);
    stages = structuredClone(mission?.stages ?? []);
    root.innerHTML = `<details><summary>Crear misiones y encadenar etapas</summary><form id="mission-new-form"><label>Nombre de una nueva misión<input id="mission-new-title" required maxlength="160"></label><label>Qué hay que conseguir<input id="mission-new-goal" required></label><button type="submit">Crear misión</button></form><label>Editar etapas de<select id="stage-mission">${w.missions.map((m) => `<option value="${m.flag}" ${m.flag === id ? 'selected' : ''}>${escape(m.title)}</option>`).join('')}</select></label>${mission ? `<form id="stage-form"><details><summary>Cuándo se activa esta misión</summary>${conditionFields(w, mission.requires, mission.excludes, 'mission-active')}</details><div id="stage-rows"></div><button type="button" id="stage-add">Añadir etapa</button><p>La misión se completa cuando todas sus etapas están cumplidas. Las marcas las producen diálogos, objetos, puertas, ubicaciones, mecanismos y actividades del motor.</p><p id="stage-error" role="alert"></p><button type="submit">Guardar etapas</button></form>` : ''}</details>`;
    const field = (key: string) => root.querySelector<HTMLInputElement>('#' + key)!;
    field('mission-new-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const next = structuredClone(w);
        next.missions.push({
          flag: 'mission-' + crypto.randomUUID(),
          title: field('mission-new-title').value,
          goal: field('mission-new-goal').value,
        });
        await save(parseWorld(next));
      } catch (e) {
        alert((e as Error).message);
      }
    };
    field('stage-mission').onchange = () => {
      id = field('stage-mission').value;
      render();
      root.querySelector('details')!.open = true;
    };
    if (!mission) return;
    const capture = () => {
      root.querySelectorAll<HTMLElement>('[data-stage]').forEach((row, index) => {
        const value = (s: string) => (row.querySelector(s) as HTMLInputElement).value;
        Object.assign(stages[index], {
          title: value('[data-title]'),
          goal: value('[data-goal]'),
          completeWhen: Array.from(
            row.querySelector<HTMLSelectElement>('[data-complete]')!.selectedOptions
          ).map((o) => o.value),
          item: value('[data-item]') || undefined,
          ...readConditionFields(row, 'stage-' + index),
        });
      });
    };
    const rows = () => {
      field('stage-rows').innerHTML = stages
        .map(
          (s, index) =>
            `<fieldset data-stage="${s.id}"><legend>Etapa ${index + 1}</legend><label>Nombre<input data-title required value="${escape(s.title)}"></label><label>Instrucción<textarea data-goal required>${escape(s.goal)}</textarea></label><label>Se cumple cuando… (selección múltiple)<select data-complete multiple required>${eventCatalog(
              w
            )
              .filter((f) => f.id !== mission.flag)
              .map(
                (f) =>
                  `<option value="${f.id}" ${s.completeWhen.includes(f.id) ? 'selected' : ''}>${escape(f.label)}</option>`
              )
              .join(
                ''
              )}</select></label><label>Objeto que se muestra en el objetivo<select data-item><option value="">Sin objeto</option>${Object.entries(
              w.inventoryItems ?? {}
            )
              .map(
                ([id, item]) =>
                  `<option value="${id}" ${s.item === id ? 'selected' : ''}>${escape(item.name)}</option>`
              )
              .join(
                ''
              )}</select></label><details><summary>Condiciones de esta etapa</summary>${conditionFields(w, s.requires, s.excludes, 'stage-' + index)}</details><div class="core-row"><button type="button" data-before="${index}" ${index === 0 ? 'disabled' : ''}>Antes</button><button type="button" data-after="${index}" ${index === stages.length - 1 ? 'disabled' : ''}>Después</button><button type="button" data-remove="${index}">Eliminar etapa</button></div></fieldset>`
        )
        .join('');
      for (const action of ['before', 'after', 'remove'])
        root.querySelectorAll<HTMLButtonElement>('[data-' + action + ']').forEach(
          (b) =>
            (b.onclick = () => {
              capture();
              const index = Number(b.dataset[action]);
              if (action === 'remove') {
                if (!confirm('¿Eliminar esta etapa de la misión?')) return;
                stages.splice(index, 1);
              } else {
                const other = index + (action === 'before' ? -1 : 1);
                [stages[index], stages[other]] = [stages[other], stages[index]];
              }
              rows();
            })
        );
    };
    rows();
    field('stage-add').onclick = () => {
      capture();
      stages.push({
        id: 'stage-' + crypto.randomUUID(),
        title: 'Nueva etapa',
        goal: 'Describe la acción del jugador.',
        completeWhen: [],
      });
      rows();
    };
    field('stage-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        capture();
        const next = structuredClone(w),
          target = next.missions.find((m) => m.flag === id)!;
        target.stages = stages.length ? stages : undefined;
        Object.assign(target, readConditionFields(root, 'mission-active'));
        await save(parseWorld(next));
      } catch (e) {
        field('stage-error').textContent = (e as Error).message;
      }
    };
  };
  render();
}
