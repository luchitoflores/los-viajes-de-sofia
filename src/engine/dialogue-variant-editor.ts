import { saveDialogueVariant } from '../worlds/story-studio';
import { conditionFields, readConditionFields } from './story-event-editor';
import { escape } from './content-player';
import type { WorldDefinition } from '../worlds/schema';
export function variantEditor(
  root: HTMLElement,
  w: WorldDefinition,
  id: string,
  index: number | null,
  save: (w: WorldDefinition, node: string) => Promise<void>
) {
  const d = w.dialogues[id],
    entry = index === null ? undefined : d.entries?.[index];
  root.innerHTML = `<h2>${entry ? 'Editar' : 'Añadir'} un momento de la conversación</h2><p>La primera variante cuyas condiciones se cumplan tiene prioridad. El inicio general se conserva para los demás casos.</p><form id="studio-variant-form"><label>Nombre de este momento<input id="studio-variant-label" maxlength="160" required value="${escape(entry?.label ?? '')}" placeholder="Ej.: Al regresar después del primer ascenso"></label>${conditionFields(w, entry?.requires, entry?.excludes, 'variant')}<label>Prioridad<select id="studio-variant-priority">${Array.from({ length: (d.entries?.length ?? 0) + (index === null ? 1 : 0) }, (_, i) => `<option value="${i}" ${i === (index ?? 0) ? 'selected' : ''}>${i + 1}${i === 0 ? ' · revisar primero' : ''}</option>`).join('')}</select></label><p role="alert" id="studio-variant-error"></p><button type="submit">Guardar momento y escribir sus textos</button></form>`;
  root.querySelector<HTMLFormElement>('#studio-variant-form')!.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const result = saveDialogueVariant(w, id, index, {
        label: (root.querySelector('#studio-variant-label') as HTMLInputElement).value,
        ...readConditionFields(root, 'variant'),
        priority: Number(
          (root.querySelector('#studio-variant-priority') as HTMLSelectElement).value
        ),
      });
      await save(result.world, result.node);
    } catch (error) {
      root.querySelector('#studio-variant-error')!.textContent = (error as Error).message;
    }
  };
}
