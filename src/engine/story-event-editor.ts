import { eventCatalog, type StoryFlag } from '../worlds/story-events';
import { parseWorld, type WorldDefinition } from '../worlds/schema';
import { escape } from './content-player';
export function conditionFields(
  w: WorldDefinition,
  requires: string[] = [],
  excludes: string[] = [],
  prefix = 'story'
) {
  const flags = eventCatalog(w);
  for (const id of [...requires, ...excludes])
    if (!flags.some((f) => f.id === id))
      flags.push({ id, label: id.replace(/[_:-]/g, ' '), kind: 'state', sources: [] });
  return `<fieldset class="story-condition-options"><legend>Debe haber ocurrido</legend><input class="condition-search" type="search" placeholder="Buscar acontecimiento por nombre" aria-label="Buscar requisito">${flags.map((f) => `<label class="story-check"><input type="checkbox" data-condition="${prefix}-requires" value="${f.id}" ${requires.includes(f.id) ? 'checked' : ''}> ${escape(f.label)}</label>`).join('')}</fieldset><details><summary>Debe no haber ocurrido todavía</summary>${flags.map((f) => `<label class="story-check"><input type="checkbox" data-condition="${prefix}-excludes" value="${f.id}" ${excludes.includes(f.id) ? 'checked' : ''}> ${escape(f.label)}</label>`).join('')}</details>`;
}
export function readConditionFields(root: HTMLElement, prefix = 'story') {
  const values = (kind: string) =>
    Array.from(
      root.querySelectorAll<HTMLInputElement>(`[data-condition="${prefix}-${kind}"]:checked`)
    ).map((e) => e.value);
  const requires = values('requires'),
    excludes = values('excludes');
  if (requires.some((id) => excludes.includes(id)))
    throw Error('Un acontecimiento no puede ser obligatorio y estar prohibido a la vez.');
  return { requires, excludes };
}
export function storyEventEditor(
  root: HTMLElement,
  world: WorldDefinition,
  host: { save: (w: WorldDefinition) => Promise<void>; status: (s: string, bad?: boolean) => void }
) {
  const flags = eventCatalog(world);
  root.innerHTML = `<h1>Acontecimientos y objetivos</h1><p>Estos son los resultados que pueden conectar conversaciones, puertas, misiones y actividades. Registrar un nombre no lo cumple: el juego lo marca cuando ocurre su acción.</p><form id="story-new-form"><label>Nombre<input id="story-new-name" required maxlength="160" placeholder="Ej.: Sofía prometió regresar"></label><label>Tipo<select id="story-new-kind"><option value="event">Acontecimiento</option><option value="state">Estado de la historia</option><option value="mission">Objetivo / misión</option></select></label><button type="submit">Registrar para utilizarlo en condiciones y respuestas</button></form><h2>Registro actual</h2>${flags.map((f) => `<article class="core-item"><h3>${escape(f.label)}</h3><p>${escape(f.kind === 'mission' ? 'Objetivo' : f.kind === 'door' ? 'Puerta' : f.kind === 'event' ? 'Acontecimiento' : 'Estado')}</p><p>${f.sources.length ? 'Se produce en: ' + escape(f.sources.join(' · ')) : 'Todavía no se encontró una acción que lo produzca. Puedes asignarlo como resultado de una respuesta o actividad.'}</p><details><summary>Identificador permanente</summary><code>${f.id}</code></details></article>`).join('')}`;
  document.getElementById('story-new-form')!.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const name = (document.getElementById('story-new-name') as HTMLInputElement).value.trim();
      if (!name) throw Error('Escribe un nombre.');
      const kind = (document.getElementById('story-new-kind') as HTMLSelectElement)
          .value as StoryFlag['kind'],
        id = 'story-' + crypto.randomUUID(),
        next = structuredClone(world);
      (next.storyFlags ??= {})[id] = { label: name, kind };
      if (kind === 'mission') next.missions.push({ flag: id, title: name, goal: name });
      await host.save(parseWorld(next));
      storyEventEditor(root, next, host);
      host.status(
        'Acontecimiento registrado. Ya puedes elegirlo al configurar una respuesta o condición.'
      );
    } catch (e) {
      host.status((e as Error).message, true);
    }
  };
}

if (typeof document !== 'undefined')
  document.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    if (!input.matches?.('.condition-search')) return;
    const query = input.value.toLocaleLowerCase();
    input
      .closest('fieldset')
      ?.querySelectorAll<HTMLElement>('label.story-check')
      .forEach((label) => {
        label.hidden = !label.textContent?.toLocaleLowerCase().includes(query);
      });
  });
