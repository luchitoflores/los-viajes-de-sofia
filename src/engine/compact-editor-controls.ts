const paths: Record<string, string> = {
  undo: 'M9 5 4 10l5 5M4 10h9a6 6 0 0 1 0 12',
  redo: 'm15 5 5 5-5 5m5-5h-9a6 6 0 0 0 0 12',
  save: 'M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-8h8v8',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 15v6h16v-6',
  download: 'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
  trash: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
  play: 'm8 4 12 8-12 8z',
  refresh: 'M20 10a8 8 0 1 0-2 8M20 3v7h-7',
};
function icon(button: HTMLElement, label: string, key: string) {
  button.title = label;
  button.setAttribute('aria-label', label);
  button.classList.add('compact-icon');
  button.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[key] +
    '"/></svg>';
}
export function compactNavigation(nav: HTMLElement) {
  for (const [id, label, key] of [
    ['core-refresh', 'Actualizar biblioteca', 'refresh'],
    ['core-export', 'Exportar proyecto', 'download'],
    ['core-import', 'Importar proyecto', 'upload'],
    ['core-play', 'Volver a jugar', 'play'],
  ]) {
    const b = nav.querySelector<HTMLElement>('#' + id);
    if (b) icon(b, label, key);
  }
}
export function compactSceneControls(bar: HTMLElement) {
  for (const [selector, label, key] of [
    ['[data-e=undo]', 'Deshacer el último cambio', 'undo'],
    ['#scene-redo', 'Rehacer el cambio', 'redo'],
    ['[data-e=save]', 'Guardar escena', 'save'],
    ['[data-e=export]', 'Exportar JSON del mundo', 'download'],
    ['[data-e=import]', 'Importar JSON', 'upload'],
    ['#scene-delete', 'Eliminar selección', 'trash'],
  ]) {
    const b = bar.querySelector<HTMLElement>(selector);
    if (b) icon(b, label, key);
  }
  for (const [selector, text, label] of [
    ['[data-edit-mode=select]', 'Seleccionar', 'Seleccionar, mover o cambiar tamaño'],
    ['[data-edit-mode=object]', '+ Objeto', 'Añadir un objeto o personaje desde la biblioteca'],
    ['[data-zone-type=floor]', 'Suelo', 'Dibujar un rectángulo de suelo o camino'],
    ['[data-zone-type=solid]', 'Obstáculo', 'Dibujar un rectángulo que impide el paso'],
    ['[data-zone-type=stairs]', 'Pendiente', 'Dibujar una escalera o pendiente'],
    ['[data-zone-type=door]', 'Entrada', 'Dibujar una entrada a otra escena'],
    ['#core-test-scene', 'Probar', 'Probar la escena sin modificar tu partida'],
  ]) {
    const b = bar.querySelector<HTMLElement>(selector);
    if (b) {
      b.textContent = text;
      b.title = label;
      b.setAttribute('aria-label', label);
    }
  }
}
