const names: Record<string, string> = {
  floor: 'Suelo / camino',
  solid: 'Obstáculo',
  stairs: 'Escalera / pendiente',
  door: 'Entrada',
  water: 'Agua',
  dialogue: 'Conversación',
  event: 'Evento',
  elevator: 'Elevador',
};
export function sceneToolbox(root: HTMLElement, radial: boolean) {
  root.innerHTML = `<div id="scene-edit-status" role="status">Modo edición · Seleccionar</div><div class="scene-tool-buttons"><button data-edit-mode="select">Seleccionar</button><button data-edit-mode="object">Añadir objeto / NPC</button>${
    radial
      ? ''
      : Object.entries(names)
          .filter(([id]) => ['floor', 'solid', 'stairs', 'door'].includes(id))
          .map(
            ([id, label]) =>
              `<button data-edit-mode="zone" data-zone-type="${id}">Dibujar ${label}</button>`
          )
          .join('')
  }</div>${radial ? '<p>Superficie circular: los objetos se apoyan sobre el planeta. Los suelos rectangulares se editan en los interiores.</p>' : '<label><input id="scene-only-zones" type="checkbox"> Seleccionar solo zonas, aunque haya objetos encima</label><label>Zonas del escenario<select id="scene-zone-list"><option value="">Selecciona una zona</option></select></label>'}<button id="scene-object-dialogues">Conversaciones del objeto seleccionado</button><small>Esc cancela el dibujo. Arrastra una zona para moverla; sus cuadrados permiten cambiar el tamaño. Los suelos nuevos tienen prioridad sobre el suelo base; conecta alturas mediante pendientes.</small>`;
  root.querySelectorAll<HTMLElement>('[data-edit-mode]').forEach(
    (b) =>
      (b.onclick = () => {
        window.dispatchEvent(
          new CustomEvent('sofia-editor-tool', {
            detail: {
              mode: b.dataset.editMode,
              zoneType: b.dataset.zoneType,
              regionsOnly: (document.getElementById('scene-only-zones') as HTMLInputElement | null)
                ?.checked,
            },
          })
        );
        document
          .querySelectorAll('[data-edit-mode]')
          .forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        if (b.dataset.editMode === 'object') {
          const panel = document.getElementById('core-editor-tools') as HTMLDetailsElement | null;
          if (panel) panel.open = true;
          document.body.classList.remove('core-hide-tools');
          document
            .getElementById('object-kind')
            ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
          document.getElementById('object-kind')?.focus();
        }
      })
  );
  document.getElementById('scene-only-zones')?.addEventListener('change', () =>
    window.dispatchEvent(
      new CustomEvent('sofia-editor-tool', {
        detail: {
          mode: 'select',
          regionsOnly: (document.getElementById('scene-only-zones') as HTMLInputElement).checked,
        },
      })
    )
  );
  document.getElementById('scene-zone-list')?.addEventListener('change', (e) =>
    window.dispatchEvent(
      new CustomEvent('sofia-editor-select-zone', {
        detail: { id: (e.target as HTMLSelectElement).value },
      })
    )
  );
}
export const zoneName = (type: string) => names[type] ?? type;
