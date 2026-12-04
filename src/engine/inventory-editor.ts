import { escape } from './content-player';
import { conditionFields, readConditionFields } from './story-event-editor';
import {
  configurePrimaryBehavior,
  parseWorld,
  type WorldDefinition,
  type InventoryDefinition,
  type InventoryCommand,
  type Action,
} from '../worlds/schema';
export function inventoryEditor(
  root: HTMLElement,
  w: WorldDefinition,
  scene: string,
  save: (w: WorldDefinition) => Promise<void>,
  initial?: string
) {
  let selected = initial ?? Object.keys(w.inventoryItems ?? {})[0] ?? '',
    draft: InventoryDefinition;
  const objects = scene === 'surface' ? w.surface.objects : w.interiors[scene].items;
  const list = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  const render = () => {
    draft = structuredClone(
      w.inventoryItems?.[selected] ?? {
        name: 'Nuevo objeto',
        description: 'Describe el objeto.',
        category: 'Herramienta',
        functionality: 'Explica para qué sirve.',
        asset: Object.keys(w.assets).find((id) => id !== w.terrain) ?? w.terrain,
      }
    );
    root.innerHTML = `<details><summary>Objetos de aventura · Inventario y uso</summary><p>Coloca primero el objeto en el escenario. Aquí configuras su recogida, función y relación con las misiones.</p><label>Objeto de inventario<select id="inv-existing"><option value="">Crear uno nuevo</option>${Object.entries(
      w.inventoryItems ?? {}
    )
      .map(
        ([id, d]) =>
          `<option value="${id}" ${selected === id ? 'selected' : ''}>${escape(d.name)}</option>`
      )
      .join(
        ''
      )}</select></label><form id="inv-form"><label>ID permanente<input id="inv-id" required value="${escape(selected || 'item-' + crypto.randomUUID())}" ${selected ? 'readonly' : ''}></label>${[
      ['name', 'Nombre'],
      ['description', 'Descripción'],
      ['category', 'Categoría'],
      ['functionality', 'Para qué sirve'],
    ]
      .map(
        ([id, label]) =>
          `<label>${label}<textarea id="inv-${id}" required>${escape(draft[id as keyof InventoryDefinition] as string)}</textarea></label>`
      )
      .join('')}<label>Imagen en el inventario<select id="inv-asset">${Object.entries(w.assets)
      .map(
        ([id, a]) =>
          `<option value="${id}" ${draft.asset === id ? 'selected' : ''}>${escape(a.label ?? id)}</option>`
      )
      .join(
        ''
      )}</select></label><label>Vincular al equipo de Sofía<select id="inv-equipment"><option value="">Objeto general</option><option value="lamp" ${draft.equipment === 'lamp' ? 'selected' : ''}>Linterna existente</option></select></label><label>Al recoger esta aparición<select id="inv-object"><option value="">Conservar vinculaciones</option>${objects
      .filter((o) => !o.characterId)
      .map((o) => `<option value="${o.id}">${escape(o.label)}</option>`)
      .join(
        ''
      )}</select></label><label>Acontecimientos al recoger (IDs separados por comas)<input id="inv-collect-flags" placeholder="objeto-encontrado"></label><label>Misiones relacionadas<select id="inv-missions" multiple>${w.missions.map((m) => `<option value="${m.flag}" ${draft.missions?.includes(m.flag) ? 'selected' : ''}>${escape(m.title)}</option>`).join('')}</select></label>${(
      ['equip', 'unequip', 'use', 'give'] as InventoryCommand[]
    )
      .map((command) => {
        const op = draft.commands?.[command],
          name = { equip: 'Equipar', unequip: 'Guardar', use: 'Usar', give: 'Entregar' }[command];
        return `<fieldset data-item-op="${command}"><legend><label><input data-op-enabled type="checkbox" ${op ? 'checked' : ''}> ${name}</label></legend><label>Nombre del botón<input data-op-label value="${escape(op?.label ?? name)}"></label><label>En estas escenas<select data-op-scenes multiple>${['surface', ...Object.keys(w.interiors)].map((id) => `<option value="${id}" ${!op?.scenes || op.scenes.includes(id) ? 'selected' : ''}>${escape(id === 'surface' ? 'Superficie' : w.interiors[id].name)}</option>`).join('')}</select></label><label>Destinatario / personaje cercano<select data-op-recipient><option value="">Sin destinatario</option>${Object.entries(
          w.characters ?? {}
        )
          .map(
            ([id, c]) =>
              `<option value="${id}" ${op?.recipient === id ? 'selected' : ''}>${escape(c.name)}</option>`
          )
          .join(
            ''
          )}</select></label><label><input data-op-consume type="checkbox" ${op?.consume ? 'checked' : ''}> Consumir al utilizar</label><label>Mensaje si no se puede utilizar<input data-op-blocked value="${escape(op?.blockedText ?? 'Este objeto no se puede utilizar aquí o falta un requisito.')}"></label><details><summary>Requisitos de ${name.toLowerCase()}</summary>${conditionFields(w, op?.requires, op?.excludes, 'inv-' + command)}</details><label>Texto al utilizar<textarea data-op-message>${escape(op?.actions.find((a) => a.type === 'examine')?.text ?? draft.functionality)}</textarea></label><label>Acontecimientos al utilizar (IDs separados por comas)<input data-op-flags value="${escape(
          op?.actions
            .filter((a) => a.type === 'record')
            .flatMap((a) => a.reward.flags ?? [])
            .join(', ') ?? ''
        )}"></label><details><summary>Avanzado: cadena completa de acciones</summary><label>Acciones del motor<textarea data-op-actions rows="5">${escape(JSON.stringify(op?.actions ?? [{ type: 'examine', text: draft.functionality }], null, 2))}</textarea></label><small>Usa las mismas acciones del inspector: record, examine, talk, enter, equipment o activity. Las acciones inventory dentro de otra operación se rechazan para evitar bucles.</small></details></fieldset>`;
      })
      .join(
        ''
      )}<p id="inv-error" role="alert"></p><button type="submit">Guardar objeto funcional</button></form></details>`;
    const field = (id: string) => root.querySelector<HTMLInputElement>('#' + id)!;
    field('inv-existing').onchange = () => {
      selected = field('inv-existing').value;
      render();
      root.querySelector('details')!.open = true;
    };
    field('inv-form').onsubmit = async (e) => {
      e.preventDefault();
      try {
        const next = structuredClone(w),
          id = field('inv-id').value.trim(),
          item: InventoryDefinition = {
            ...draft,
            name: field('inv-name').value,
            description: field('inv-description').value,
            category: field('inv-category').value,
            functionality: field('inv-functionality').value,
            asset: field('inv-asset').value,
            equipment: field('inv-equipment').value === 'lamp' ? 'lamp' : undefined,
            missions: Array.from(
              (field('inv-missions') as unknown as HTMLSelectElement).selectedOptions
            ).map((o) => o.value),
            commands: {},
          };
        root.querySelectorAll<HTMLElement>('[data-item-op]').forEach((row) => {
          if (!(row.querySelector('[data-op-enabled]') as HTMLInputElement).checked) return;
          const command = row.dataset.itemOp as InventoryCommand,
            value = (selector: string) => (row.querySelector(selector) as HTMLInputElement).value,
            actions = JSON.parse(value('[data-op-actions]')) as Action[];
          if (!Array.isArray(actions)) throw Error('La cadena debe ser una lista de acciones.');
          const message = actions.find((a) => a.type === 'examine');
          if (message?.type === 'examine') message.text = value('[data-op-message]');
          else if (value('[data-op-message]'))
            actions.push({ type: 'examine', text: value('[data-op-message]') });
          const result = actions.find((a) => a.type === 'record'),
            flags = list(value('[data-op-flags]'));
          if (result?.type === 'record') result.reward = { ...result.reward, flags };
          else if (flags.length) actions.push({ type: 'record', reward: { flags } });
          if (item.equipment === 'lamp' && !actions.some((a) => a.type === 'equipment'))
            actions.unshift({
              type: 'equipment',
              command: command === 'use' ? 'toggle' : command === 'give' ? 'unequip' : command,
            });
          item.commands![command] = {
            ...draft.commands?.[command],
            label: value('[data-op-label]'),
            recipient: value('[data-op-recipient]') || undefined,
            blockedText: value('[data-op-blocked]'),
            consume: (row.querySelector('[data-op-consume]') as HTMLInputElement).checked,
            scenes:
              row.querySelector<HTMLSelectElement>('[data-op-scenes]')!.selectedOptions.length ===
              1 + Object.keys(w.interiors).length
                ? undefined
                : Array.from(
                    row.querySelector<HTMLSelectElement>('[data-op-scenes]')!.selectedOptions
                  ).map((o) => o.value),
            ...readConditionFields(row, 'inv-' + command),
            actions,
          };
        });
        (next.inventoryItems ??= {})[id] = item;
        const objectId = field('inv-object').value;
        if (objectId) {
          const object = (
              scene === 'surface' ? next.surface.objects : next.interiors[scene].items
            ).find((o) => o.id === objectId)!,
            key = 'pickup-' + id,
            old = object.behavior ? next.interactions[object.behavior] : undefined;
          next.interactions[key] = configurePrimaryBehavior(
            old,
            {
              type: 'collect',
              item: id,
              text: item.description,
              reward: { flags: list(field('inv-collect-flags').value) },
            },
            old?.requires ?? []
          );
          object.behavior = key;
          if ('interaction' in object) object.interaction = 'collect';
        }
        await save(parseWorld(next));
        inventoryEditor(root, next, scene, save, id);
        root.querySelector('details')!.open = true;
      } catch (error) {
        field('inv-error').textContent = (error as Error).message;
      }
    };
  };
  render();
}
