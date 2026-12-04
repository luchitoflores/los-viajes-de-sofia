import { mechanicsFor, equipmentPreset, type MechanicsSettings } from '../worlds/equipment';
import { parseWorld, type WorldDefinition } from '../worlds/schema';
import { conditionFields, readConditionFields } from './story-event-editor';
import { escape } from './content-player';
/** Bounded, implemented capabilities for Sofia; no catalogue of nonfunctional tools. */
export function equipmentEditor(
  root: HTMLElement,
  w: WorldDefinition,
  scene: string,
  save: (w: WorldDefinition) => Promise<void>
) {
  let config = mechanicsFor(w);
  const room = w.interiors[scene];
  const render = () => {
    const l = config.lamp,
      c = config.controls;
    root.innerHTML = `<details id="sofia-mechanics"><summary>Mecánicas de Sofía · Equipamiento y controles</summary><p>Se aplica a Sofía en este mundo. La luz ambiental de abajo solo cambia esta habitación. No modifica suelo, puertas ni diálogos.</p><form id="equipment-settings"><label><input id="lamp-enabled" type="checkbox" ${l.enabled ? 'checked' : ''}> Habilitar linterna</label><label><input id="lamp-focused" type="checkbox" ${l.focused !== false ? 'checked' : ''}> Haz dirigido con luz de seguridad alrededor de Sofía</label><a href="./playground.html?actor=foot" target="_blank" rel="noopener">Abrir laboratorio de mecánicas y sprites</a><label>Dónde se puede utilizar<select id="lamp-scenes" multiple>${['surface', ...Object.keys(w.interiors)].map((id) => `<option value="${id}" ${(l.scenes ?? ['surface', ...Object.keys(w.interiors)]).includes(id) ? 'selected' : ''}>${escape(id === 'surface' ? 'Superficie del planeta' : w.interiors[id].name)}</option>`).join('')}</select></label><small>Por defecto se obtiene apagada. Solo las escenas seleccionadas muestran sus controles.</small><label>Acontecimiento que obtiene la linterna<input id="lamp-flag" required value="${escape(l.flag)}"></label><label>Acontecimientos al encender (IDs separados por comas)<input id="lamp-use-flags" value="${escape((l.onUseFlags ?? []).join(', '))}"></label><small>Conservar lampara_encendida en la caverna. Apagarla no borra este descubrimiento.</small><label>Imagen portátil (ruta o imagen incorporada)<input id="lamp-asset" required value="${escape(l.asset)}"></label>${[
      ['radius', 'Radio de luz', 60, 600],
      ['intensity', 'Intensidad', 0.1, 1],
      ['handX', 'Ajuste de mano X', -120, 120],
      ['handY', 'Ajuste de mano Y', -240, 0],
      ['size', 'Tamaño de la linterna', 12, 80],
    ]
      .map(
        ([key, label, min, max]) =>
          `<label>${label}<input id="lamp-${key}" type="number" min="${min}" max="${max}" step="${key === 'intensity' ? '.05' : '1'}" value="${l[key as keyof typeof l]}"></label>`
      )
      .join(
        ''
      )}<label>Color del brillo<input id="lamp-color" type="color" value="${l.color}"></label><details><summary>Condiciones para utilizar el equipo</summary>${conditionFields(w, l.requires, l.excludes, 'lamp-use')}</details><label>Zona muerta del joystick<input id="control-deadzone" type="number" min="0" max=".5" step=".05" value="${c.deadZone}"></label><label>Botón contextual<select id="control-context"><option value="auto" ${c.contextual === 'auto' ? 'selected' : ''}>Objeto cercano; linterna si no hay objeto</option><option value="lamp" ${c.contextual === 'lamp' ? 'selected' : ''}>Linterna; objetos por toque o teclado</option></select></label><label>Botón secundario<select id="control-secondary"><option value="lamp" ${c.secondary === 'lamp' ? 'selected' : ''}>Linterna cuando el principal atiende un objeto</option><option value="none" ${c.secondary === 'none' ? 'selected' : ''}>Oculto (luz disponible con contextual o L)</option></select></label>${room ? `<label>Oscuridad de esta habitación<input id="room-darkness" type="number" min="0" max=".98" step=".01" value="${room.lighting?.darkness ?? 0}"></label><small>Las luces fijas y la transición al exterior se conservan.</small>` : ''}<button type="submit">Guardar mecánicas</button><p id="equipment-status" role="status"></p></form><div class="core-row"><button id="equipment-default">Preset: linterna de exploración</button><button id="equipment-export">Exportar preset</button><label>Importar preset<input id="equipment-import" type="file" accept="application/json,.json"></label></div><small>Guardar y después Probar escena. Tecla L: alternar luz. Equipo: guardar/equipar. Las pruebas no escriben tu partida.</small></details>`;
    const el = (id: string) => root.querySelector<HTMLInputElement>('#' + id)!;
    const capture = () => {
      config = {
        lamp: {
          ...config.lamp,
          onUseFlags: el('lamp-use-flags')
            .value.split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          scenes: Array.from(
            (el('lamp-scenes') as unknown as HTMLSelectElement).selectedOptions
          ).map((o) => o.value),
          enabled: el('lamp-enabled').checked,
          focused: el('lamp-focused').checked,
          flag: el('lamp-flag').value,
          asset: el('lamp-asset').value,
          color: el('lamp-color').value,
          ...Object.fromEntries(
            ['radius', 'intensity', 'handX', 'handY', 'size'].map((k) => [
              k,
              Number(el('lamp-' + k).value),
            ])
          ),
          ...readConditionFields(root, 'lamp-use'),
        },
        controls: {
          deadZone: Number(el('control-deadzone').value),
          contextual: el('control-context').value as 'auto' | 'lamp',
          secondary: el('control-secondary').value as 'lamp' | 'none',
        },
      };
      const next = structuredClone(w);
      next.mechanics = config;
      if (room) {
        next.interiors[scene].lighting = {
          ...room.lighting,
          darkness: Number(el('room-darkness').value),
          lampFlag: config.lamp.flag,
        };
      }
      return parseWorld(next);
    };
    el('equipment-settings').onsubmit = async (e) => {
      e.preventDefault();
      try {
        await save(capture());
      } catch (e) {
        el('equipment-status').textContent = (e as Error).message;
      }
    };
    el('equipment-default').onclick = () => {
      config = structuredClone(equipmentPreset);
      render();
      root.querySelector<HTMLDetailsElement>('details')!.open = true;
    };
    el('equipment-export').onclick = () => {
      try {
        capture();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(
          new Blob(
            [
              JSON.stringify(
                { format: 'sofia-mechanics-preset', version: 1, settings: config },
                null,
                2
              ),
            ],
            { type: 'application/json' }
          )
        );
        a.download = 'sofia-lampara-preset.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } catch (e) {
        el('equipment-status').textContent = (e as Error).message;
      }
    };
    el('equipment-import').onchange = async () => {
      try {
        const file = el('equipment-import').files?.[0];
        if (!file) return;
        const p = JSON.parse(await file.text());
        if (p.format !== 'sofia-mechanics-preset' || p.version !== 1)
          throw Error('No es un preset de mecánicas.');
        const next = structuredClone(w);
        next.mechanics = p.settings;
        parseWorld(next);
        config = p.settings as MechanicsSettings;
        render();
        root.querySelector<HTMLDetailsElement>('details')!.open = true;
        el('equipment-status').textContent =
          'Preset cargado. Pulsa Guardar mecánicas para aplicarlo.';
      } catch (e) {
        el('equipment-status').textContent = (e as Error).message;
      }
    };
  };
  render();
}
