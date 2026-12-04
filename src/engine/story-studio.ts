import { missionStageEditor } from './mission-stage-editor';
import {
  storyIndex,
  createStudioCharacter,
  moveObjective,
  createAcceptanceTemplate,
} from '../worlds/story-studio';
import { parseWorld, type WorldDefinition } from '../worlds/schema';
import { conditionLabel, dialogueTitle } from '../worlds/scene-dialogues';
import { escape } from './content-player';
interface Host {
  save: (w: WorldDefinition) => Promise<void>;
  status: (s: string, bad?: boolean) => void;
}
const link = (w: WorldDefinition, route: string, scene: string, extra = '') =>
  '#/' + route + '?world=' + w.id + '&scene=' + scene + extra;
export function characterStudio(root: HTMLElement, w: WorldDefinition, scene: string, host: Host) {
  const model = storyIndex(w);
  root.innerHTML = `<h1>Estudio de historias · Personajes</h1><p>Una identidad puede aparecer en varias escenas. Las conversaciones y sus variantes se cuentan desde las referencias reales.</p><div class="studio-filters"><label>Escena<select id="studio-scene"><option value="all">Todas</option>${model.scenes.map((s) => `<option value="${s.id}" ${scene === s.id ? 'selected' : ''}>${escape(s.name)}</option>`).join('')}</select></label><label>Buscar personaje<input id="studio-search" placeholder="Nombre del personaje"></label><label>Objetivo relacionado<select id="studio-objective"><option value="">Todos los objetivos</option>${w.missions.map((m) => `<option value="${m.flag}">${escape(m.title)}</option>`).join('')}</select></label></div><details><summary>Añadir personaje a esta escena</summary><form id="studio-character-form"><label>Personaje<select id="studio-character-existing"><option value="">Crear una identidad nueva</option>${model.characters.map((c) => `<option value="${c.id}">${escape(c.name)} · otra aparición de la misma identidad</option>`).join('')}</select></label><label>Escena de colocación<select id="studio-character-scene">${model.scenes.map((s) => `<option value="${s.id}" ${s.id === scene ? 'selected' : ''}>${escape(s.name)}</option>`).join('')}</select></label><label>Nombre nuevo<input id="studio-character-name" maxlength="140"></label><label>Apariencia<select id="studio-character-sprite">${Object.entries(
    w.assets
  )
    .filter(([, a]) => a.kind === 'philosopher')
    .map(([id, a]) => `<option value="${id}">${escape(a.label ?? id)}</option>`)
    .join(
      ''
    )}</select></label><button type="submit">Crear y colocar; ajustar en el escenario</button></form></details><div id="studio-character-cards"></div>`;
  const focus = new URLSearchParams(location.hash.split('?')[1] ?? '').get('character');
  if (focus)
    (root.querySelector('#studio-search') as HTMLInputElement).value =
      model.characters.find((c) => c.id === focus)?.name ?? '';
  const cards = root.querySelector<HTMLElement>('#studio-character-cards')!;
  const render = () => {
    const selected = (root.querySelector('#studio-scene') as HTMLSelectElement).value,
      search = (root.querySelector('#studio-search') as HTMLInputElement).value.toLocaleLowerCase(),
      flag = (root.querySelector('#studio-objective') as HTMLSelectElement).value,
      objective = model.objectives.find((m) => m.flag === flag);
    cards.innerHTML =
      model.characters
        .filter(
          (c) =>
            c.name.toLocaleLowerCase().includes(search) &&
            (selected === 'all' ||
              c.instances.some((a) => a.scene === selected) ||
              c.uses.some((p) => p.scene === selected)) &&
            (!objective ||
              objective.related.some((p) => c.dialogues.includes(p.dialogue)) ||
              objective.sources.some((s) => s.dialogue && c.dialogues.includes(s.dialogue)))
        )
        .map(
          (c) =>
            `<article class="studio-character-card" data-character="${c.id}"><header><img src="${escape(w.assets[c.portraitId ?? c.spriteId].src)}" alt=""><div><h2>${escape(c.name)}</h2><p>${c.instances.length} apariciones colocadas${c.companionScenes.length ? ' + acompañante en ' + c.companionScenes.length + ' escenas' : ''} · ${c.dialogues.length} conversaciones únicas · ${c.nodes} turnos · ${c.variants} variantes</p></div></header><h3>Dónde aparece</h3>${c.instances.map((a) => `<a class="studio-chip" href="${link(w, 'edicion', a.scene, '&object=' + a.object.id)}">${escape(a.sceneName)} · ${escape(a.object.label)}</a>`).join('') || '<p>Identidad disponible sin aparición colocada.</p>'}<h3>Conversaciones y momentos</h3>${
              c.dialogues
                .map(
                  (id) =>
                    `<details><summary>${escape(dialogueTitle(id, w.dialogues[id]))} · ${Object.keys(w.dialogues[id].nodes).length} turnos</summary>${c.uses
                      .filter((p) => p.dialogue === id)
                      .map(
                        (p) =>
                          `<p>${escape(model.scenes.find((s) => s.id === p.scene)?.name ?? p.scene)} · ${escape(p.label)}<br>${escape(p.requires.length ? 'Después de: ' + p.requires.map((f) => conditionLabel(w, f)).join(' / ') : 'Sin requisito previo')}</p><a href="${link(w, 'dialogos', p.scene, '&dialogue=' + id + '&object=' + p.source)}">Abrir guion de este encuentro</a>`
                      )
                      .join(
                        ''
                      )}${(w.dialogues[id].entries ?? []).map((e, i) => `<p>${escape(e.label ?? 'Variante ' + (i + 1))}: ${escape((e.requires ?? []).map((f) => conditionLabel(w, f)).join(' / ') || 'Sin requisito')} <a href="${link(w, 'dialogos', c.uses.find((p) => p.dialogue === id)?.scene ?? 'surface', '&dialogue=' + id + '&node=' + e.node)}">Editar esta variante</a></p>`).join('')}</details>`
                )
                .join('') || '<p>Sin conversaciones vinculadas todavía.</p>'
            }<p>${c.instances.map((a) => `<a href="${link(w, 'dialogos', a.scene, '&object=' + a.object.id)}">Añadir o editar diálogo en ${escape(a.sceneName)}</a>`).join(' · ')}</p><details><summary>Identidad permanente</summary><code>${c.id}</code><p>La imagen no define la identidad. Cambiar de escena no crea otro personaje.</p></details></article>`
        )
        .join('') || '<p>No hay personajes que coincidan con estos filtros.</p>';
  };
  for (const id of ['studio-scene', 'studio-search', 'studio-objective'])
    root
      .querySelector<HTMLInputElement>('#' + id)!
      .addEventListener(id === 'studio-search' ? 'input' : 'change', render);
  render();
  root.querySelector<HTMLFormElement>('#studio-character-form')!.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const value = (id: string) => (root.querySelector('#' + id) as HTMLInputElement).value,
        target = value('studio-character-scene'),
        result = createStudioCharacter(w, target, {
          character: value('studio-character-existing') || undefined,
          name: value('studio-character-name'),
          sprite: value('studio-character-sprite'),
        });
      await host.save(result.world);
      location.hash = link(w, 'edicion', target, '&object=' + result.instance);
    } catch (e) {
      host.status((e as Error).message, true);
    }
  };
}
export function missionStudio(root: HTMLElement, w: WorldDefinition, scene: string, host: Host) {
  const model = storyIndex(w);
  root.innerHTML = `<h1>Mi misión · Objetivos del mundo</h1><p>Esta línea utiliza los objetivos y acontecimientos reales. Cambiar su orden visual no elimina requisitos ni crea una secuencia paralela.</p><a href="${link(w, 'eventos', scene)}">Registrar un nuevo objetivo o acontecimiento</a><div class="studio-simulation"><h2>Estado de prueba</h2><label>Objetivos ya cumplidos<select id="studio-until"><option value="-1">Ninguno</option>${w.missions.map((m, i) => `<option value="${i}">Hasta: ${escape(m.title)}</option>`).join('')}</select></label><p id="studio-simulation-summary" role="status"></p><a id="studio-simulate" href="${link(w, 'edicion', scene)}">Preparar estos objetivos en la prueba de escena</a><small>Es una simulación de marcas. No demuestra que todos esos pasos puedan alcanzarse jugando ni escribe en tu partida.</small></div><details><summary>Plantilla: aceptar → activar mecanismo → abrir entrada</summary><p>Genera un guion genérico editable, dos objetivos y zonas invisibles que debes alinear con tu escenario. Utiliza un NPC sin interacción para conservar las historias existentes.</p><form id="studio-template-form"><label>Nombre<input id="studio-template-title" maxlength="100" required></label><label>NPC de esta habitación<select id="studio-template-npc">${model.appearances
    .filter((a) => a.scene === scene && a.object.characterId && !a.object.behavior)
    .map((a) => `<option value="${a.object.id}">${escape(a.object.label)}</option>`)
    .join(
      ''
    )}</select></label><label>Habitación que se abre<select id="studio-template-target">${model.scenes
    .filter((s) => s.id !== 'surface' && s.id !== scene)
    .map((s) => `<option value="${s.id}">${escape(s.name)}</option>`)
    .join(
      ''
    )}</select></label><button type="submit" ${scene === 'surface' ? 'disabled' : ''}>Crear plantilla y ajustar en el escenario</button><small>Si no aparece ningún NPC, añade uno desde Personajes en esta habitación. La superficie mantiene su navegación radial.</small></form></details><ol class="studio-timeline">${model.objectives.map((m) => `<li data-objective="${m.flag}"><article class="core-item"><h2>${m.index + 1}. ${escape(m.title)}</h2><p>${escape(m.goal)}</p><p><b>Antes necesita:</b> ${escape(m.dependencies.map((f) => conditionLabel(w, f)).join(' / ') || 'Sin dependencia directa localizada')}</p><h3>Qué lo cumple</h3>${m.sources.map((p) => `<p>${escape(p.label)} ${p.dialogue ? `<a href="${link(w, 'dialogos', model.places.find((x) => x.dialogue === p.dialogue)?.scene ?? scene, '&dialogue=' + p.dialogue + (p.node ? '&node=' + p.node : ''))}">Abrir conversación / respuesta</a>` : ''}${p.scene ? ` <a href="${link(w, 'edicion', p.scene, p.object ? '&object=' + p.object : '')}">Abrir activador</a>` : ''}</p>`).join('') || '<p class="studio-warning">Sin productor localizado: asigna esta marca como resultado antes de considerarlo jugable.</p>'}<h3>Qué conversaciones habilita o condiciona</h3>${m.related.map((p) => `<a class="studio-chip" href="${link(w, 'dialogos', p.scene, '&dialogue=' + p.dialogue + '&object=' + p.source)}">${escape(dialogueTitle(p.dialogue, w.dialogues[p.dialogue]))} · ${escape(model.scenes.find((s) => s.id === p.scene)?.name ?? p.scene)}</a>`).join('') || '<p>No se localizaron conversaciones vinculadas directamente.</p>'}<details><summary>Editar objetivo</summary><form data-objective-form="${m.flag}"><label>Título<input name="title" value="${escape(m.title)}" maxlength="160" required></label><label>Qué debe hacer el jugador<textarea name="goal" required>${escape(m.goal)}</textarea></label><button type="submit">Guardar objetivo</button></form><button data-objective-move="${m.flag}" data-direction="-1" ${m.index === 0 ? 'disabled' : ''}>Antes</button><button data-objective-move="${m.flag}" data-direction="1" ${m.index === w.missions.length - 1 ? 'disabled' : ''}>Después</button></details></article></li>`).join('')}</ol><details><summary>Revisión de dependencias (${model.diagnostics.length})</summary>${model.diagnostics.map((d) => `<p>${escape(d)}</p>`).join('') || '<p>No se encontraron advertencias en las comprobaciones disponibles.</p>'}<small>La revisión es estática y parcial; los recorridos completos se comprueban en el juego.</small></details>`;
  root.querySelector<HTMLFormElement>('#studio-template-form')!.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const value = (id: string) => (root.querySelector('#' + id) as HTMLInputElement).value,
        result = createAcceptanceTemplate(
          w,
          scene,
          value('studio-template-npc'),
          value('studio-template-target'),
          value('studio-template-title')
        );
      await host.save(result.world);
      location.hash = link(w, 'edicion', scene, '&object=' + result.mechanism);
      host.status('Plantilla creada. Ajusta sus zonas invisibles y edita el guion genérico.');
    } catch (error) {
      host.status((error as Error).message, true);
    }
  };
  root.insertAdjacentHTML('beforeend', '<div id="mission-stage-authoring"></div>');
  missionStageEditor(root.querySelector('#mission-stage-authoring')!, w, async (next) => {
    await host.save(next);
    missionStudio(root, next, scene, host);
  });
  const select = root.querySelector<HTMLSelectElement>('#studio-until')!,
    sync = () => {
      const i = Number(select.value);
      root
        .querySelectorAll<HTMLElement>('[data-objective]')
        .forEach((e, n) => e.classList.toggle('simulated-done', n <= i));
      root.querySelector('#studio-simulation-summary')!.textContent =
        i + 1 + ' objetivos simulados';
      root.querySelector<HTMLAnchorElement>('#studio-simulate')!.href = link(
        w,
        'edicion',
        scene,
        '&until=' + i
      );
    };
  select.onchange = sync;
  sync();
  root.querySelectorAll<HTMLFormElement>('[data-objective-form]').forEach(
    (form) =>
      (form.onsubmit = async (e) => {
        e.preventDefault();
        try {
          const next = structuredClone(w),
            m = next.missions.find((m) => m.flag === form.dataset.objectiveForm)!;
          m.title = (form.elements.namedItem('title') as HTMLInputElement).value;
          m.goal = (form.elements.namedItem('goal') as HTMLInputElement).value;
          await host.save(parseWorld(next));
          missionStudio(root, next, scene, host);
          host.status('Objetivo guardado sin cambiar su identificador.');
        } catch (e) {
          host.status((e as Error).message, true);
        }
      })
  );
  root.querySelectorAll<HTMLElement>('[data-objective-move]').forEach(
    (b) =>
      (b.onclick = async () => {
        try {
          const next = moveObjective(w, b.dataset.objectiveMove!, Number(b.dataset.direction));
          await host.save(next);
          missionStudio(root, next, scene, host);
        } catch (e) {
          host.status((e as Error).message, true);
        }
      })
  );
}
