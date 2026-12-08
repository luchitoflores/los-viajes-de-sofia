import { combatPreset, parseCombatEncounter } from '../gameplay/combat';
import { parseWorld, type WorldDefinition } from '../worlds/schema';
import { escape } from './content-player';
export function combatEditor(
  root: HTMLElement,
  w: WorldDefinition,
  scene: string,
  save: (w: WorldDefinition) => Promise<unknown>
) {
  if (scene === 'surface') {
    root.innerHTML = '';
    return;
  }
  let room = w.interiors[scene];
  let selected = room.encounters?.[0]?.id ?? '';
  const render = () => {
    room = w.interiors[scene];
    const current = room.encounters?.find((e) => e.id === selected);
    root.innerHTML = `<details><summary>Encuentros · Combate común</summary><p>Enemigos independientes de los NPC. El pulso nunca utiliza la linterna.</p><label>Encuentro<select id="combat-select"><option value="">Seleccionar</option>${(room.encounters ?? []).map((e) => `<option value="${escape(e.id)}" ${e.id === selected ? 'selected' : ''}>${escape(e.name)}</option>`).join('')}</select></label><button id="combat-new">Añadir enemigo con preset</button>${
      current
        ? `<label>Nombre<input data-combat="name" value="${escape(current.name)}"></label><label>Aspecto<select data-combat="asset">${Object.entries(
            w.assets
          )
            .map(
              ([id, a]) =>
                `<option value="${id}" ${id === current.asset ? 'selected' : ''}>${escape(a.label ?? id)}</option>`
            )
            .join('')}</select></label>${['x', 'y', 'scale', 'hp', 'speed', 'triggerRadius']
            .map(
              (k) =>
                `<label>${
                  (
                    {
                      x: 'Posición X',
                      y: 'Apoyo de los pies Y',
                      scale: 'Escala',
                      hp: 'Vida',
                      speed: 'Velocidad',
                      triggerRadius: 'Distancia de encuentro',
                    } as Record<string, string>
                  )[k]
                }<input type="number" step="any" data-combat="${k}" value="${(current as any)[k]}"></label>`
            )
            .join(
              ''
            )}<label>Comportamiento<select data-combat="behavior">${['static', 'patrol', 'chase'].map((v, i) => `<option value="${v}" ${v === current.behavior ? 'selected' : ''}>${['Quieto', 'Patrullar', 'Perseguir'][i]}</option>`).join('')}</select></label>${[
            'beforeDialogue',
            'afterDialogue',
          ]
            .map(
              (k) =>
                `<label>${k === 'beforeDialogue' ? 'Conversación antes' : 'Conversación al vencer'}<select data-combat="${k}"><option value="">Sin conversación</option>${Object.keys(
                  w.dialogues
                )
                  .map(
                    (id) => `<option ${id === (current as any)[k] ? 'selected' : ''}>${id}</option>`
                  )
                  .join('')}</select></label>`
            )
            .join('')}${[
            ['zone.min', 'Zona desde X'],
            ['zone.max', 'Zona hasta X'],
            ['checkpoint.x', 'Reintento X'],
            ['checkpoint.y', 'Reintento Y'],
            ['attack.damage', 'Daño del enemigo'],
            ['attack.interval', 'Segundos entre ataques'],
            ['attack.speed', 'Velocidad de proyectil'],
            ['attack.range', 'Alcance del enemigo'],
            ['sofia.hp', 'Vida de Sofía'],
            ['sofia.damage', 'Daño del pulso'],
            ['sofia.interval', 'Segundos entre pulsos'],
            ['sofia.range', 'Alcance del pulso'],
          ]
            .map(
              ([key, label]) =>
                `<label>${label}<input type="number" step="any" data-combat="${key}" value="${key.split('.').reduce((v, k) => v[k], current as any)}"></label>`
            )
            .join(
              ''
            )}<label>Ataque del enemigo<select data-combat="attack.type">${['none', 'contact', 'projectile'].map((v, i) => `<option value="${v}" ${v === current.attack.type ? 'selected' : ''}>${['Sin ataque', 'Contacto', 'Esferas / proyectil'][i]}</option>`).join('')}</select></label><label>Color del proyectil<input type="color" data-combat="attack.color" value="${current.attack.color}"></label><label>Identidad para el bocadillo<select data-combat="characterId"><option value="">Sin identidad (narrador)</option>${Object.entries(
            w.characters ?? {}
          )
            .map(
              ([id, c]) =>
                `<option value="${id}" ${id === current.characterId ? 'selected' : ''}>${escape(c.name)}</option>`
            )
            .join(
              ''
            )}</select></label><label>Evento de victoria<input data-combat="victoryFlag" value="${current.victoryFlag}"></label><details><summary>Zona, ataques, checkpoint, condiciones y recompensa</summary><p>Datos exportables del mismo motor. Vida y alcance de ambos actores se validan al guardar.</p><textarea id="combat-data" rows="18">${escape(JSON.stringify(current, null, 2))}</textarea></details><button id="combat-save">Guardar encuentro</button><button id="combat-delete">Eliminar encuentro</button>`
        : ''
    }<p id="combat-status" role="status"></p></details>`;
    root.querySelector<HTMLSelectElement>('#combat-select')!.onchange = (e) => {
      selected = (e.target as HTMLSelectElement).value;
      render();
    };
    root.querySelector<HTMLButtonElement>('#combat-new')!.onclick = async () => {
      const next = structuredClone(w),
        id = 'enemy-' + Date.now().toString(36),
        c = structuredClone(combatPreset);
      c.id = id;
      c.victoryFlag = id + '-victory';
      c.asset = Object.hasOwn(w.assets, 'warden') ? 'warden' : Object.keys(w.assets)[0];
      c.x = Math.min(room.width - 80, 460);
      c.y = room.floor;
      c.zone = { min: Math.max(0, c.x - 80), max: Math.min(room.width, c.x + 260) };
      c.checkpoint = { x: room.spawn.x, y: room.floor };
      (next.interiors[scene].encounters ??= []).push(c);
      await save(parseWorld(next));
      Object.assign(w, next);
      selected = id;
      render();
    };
    const submit = root.querySelector<HTMLButtonElement>('#combat-save');
    if (submit)
      submit.onclick = async () => {
        try {
          const raw = JSON.parse(root.querySelector<HTMLTextAreaElement>('#combat-data')!.value);
          for (const input of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>(
            '[data-combat]'
          )) {
            const key = input.dataset.combat!;
            const parts = key.split('.'),
              target = parts.length === 1 ? raw : raw[parts[0]];
            target[parts.at(-1)!] =
              input instanceof HTMLInputElement && input.type === 'number'
                ? Number(input.value)
                : input.value || undefined;
          }
          const c = parseCombatEncounter(raw),
            next = structuredClone(w);
          next.interiors[scene].encounters = next.interiors[scene].encounters!.map((e) =>
            e.id === selected ? c : e
          );
          await save(parseWorld(next));
          Object.assign(w, next);
          render();
          root.querySelector('#combat-status')!.textContent =
            'Encuentro guardado. Usa Probar escena para jugarlo.';
        } catch (e) {
          root.querySelector('#combat-status')!.textContent = (e as Error).message;
        }
      };
    const remove = root.querySelector<HTMLButtonElement>('#combat-delete');
    if (remove)
      remove.onclick = async () => {
        if (!confirm('¿Eliminar este encuentro? Sus conversaciones se conservan.')) return;
        const next = structuredClone(w);
        next.interiors[scene].encounters = next.interiors[scene].encounters!.filter(
          (e) => e.id !== selected
        );
        await save(parseWorld(next));
        Object.assign(w, next);
        selected = '';
        render();
      };
  };
  render();
}
