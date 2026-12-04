import {
  engineSettings,
  previewAppearance,
  saveSettings,
  recordDecision,
  type DialogueAppearance,
} from './engine-settings';
import type { WorldDefinition } from '../worlds/schema';
export function dialogueAppearanceEditor(
  root: HTMLElement,
  w: WorldDefinition,
  host: {
    preview: (w: WorldDefinition, id: string) => Promise<void>;
    status: (text: string, bad?: boolean) => void;
  }
) {
  const design = engineSettings().dialogue;
  root.innerHTML = `<h1>Aspecto de las conversaciones</h1><p>Solo cambia cómo se ven los bocadillos en todo el juego. Los textos se editan en «Diálogos por escena».</p><form id="core-dialogue-design"><label>Tema<select id="core-theme"><option value="world">Respetar el tema de cada conversación</option><option value="parchment">Pergamino con retrato</option><option value="ink">Tinta oscura</option></select></label><label>Posición<select id="core-placement"><option value="speaker">Junto a quien habla</option><option value="top">Parte superior</option><option value="bottom">Parte inferior</option><option value="left">Lado izquierdo</option><option value="right">Lado derecho</option></select></label><label>Anchura máxima<input id="core-bubble-width" type="number" min="240" max="800"></label><label>Tamaño de letra<input id="core-font-size" type="number" min="12" max="28"></label><details><summary>Ajustes de posición y retratos</summary><label>Desplazamiento horizontal<input id="core-offset-x" type="number" min="-400" max="400"></label><label>Desplazamiento vertical<input id="core-offset-y" type="number" min="-300" max="300"></label><label><input id="core-portraits" type="checkbox"> Mostrar retratos</label></details><button id="core-design-preview" type="button">Probar aspecto sin guardar</button><button type="submit">Aplicar a todo el juego</button></form><p>La prueba utiliza un texto de muestra, no modifica tus conversaciones.</p>`;
  const el = (id: string) => document.getElementById(id) as HTMLInputElement;
  for (const [id, value] of Object.entries({
    'core-theme': design.theme,
    'core-placement': design.placement,
    'core-bubble-width': design.width,
    'core-font-size': design.fontSize,
    'core-offset-x': design.offsetX,
    'core-offset-y': design.offsetY,
  }))
    el(id).value = String(value);
  el('core-portraits').checked = design.portraits;
  const capture = (): DialogueAppearance => ({
    theme: el('core-theme').value as DialogueAppearance['theme'],
    placement: el('core-placement').value as DialogueAppearance['placement'],
    width: Number(el('core-bubble-width').value),
    fontSize: Number(el('core-font-size').value),
    offsetX: Number(el('core-offset-x').value),
    offsetY: Number(el('core-offset-y').value),
    portraits: el('core-portraits').checked,
  });
  el('core-design-preview').onclick = async () => {
    try {
      previewAppearance(capture());
      const sample = structuredClone(w);
      sample.dialogues['appearance-sample'] = {
        start: 'sample',
        nodes: {
          sample: {
            speaker: 'Sofía',
            text: 'Cada pregunta abre un camino. Así se verá una conversación durante la aventura.',
            choices: [{ id: 'end', text: 'Continuar' }],
          },
        },
      };
      await host.preview(sample, 'appearance-sample');
    } catch (e) {
      host.status((e as Error).message, true);
    }
  };
  el('core-dialogue-design').onsubmit = (e) => {
    e.preventDefault();
    try {
      const settings = engineSettings();
      settings.dialogue = capture();
      saveSettings(settings);
      previewAppearance(null);
      recordDecision('diálogos', 'Diseño global aplicado: ' + JSON.stringify(settings.dialogue));
      host.status('Aspecto guardado para todas las conversaciones. Los textos no han cambiado.');
    } catch (e) {
      host.status((e as Error).message, true);
    }
  };
}
