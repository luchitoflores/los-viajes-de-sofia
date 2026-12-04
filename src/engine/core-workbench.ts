import { combatEditor } from './combat-editor';
import { inventoryEditor } from './inventory-editor';
import { travelOrderEditor } from './travel-order-editor';
import { editorCloseDialog } from './editor-close-dialog';
import { equipmentEditor } from './equipment-editor';
import { storyIndex } from '../worlds/story-studio';
import { characterStudio, missionStudio } from './story-studio';
import './story-studio.css';
import { compactNavigation } from './compact-editor-controls';
import { mountSceneWorkspace } from './scene-workspace';
import { sceneToolbox } from './scene-toolbox';
import { storyEventEditor } from './story-event-editor';
import { dialogueAppearanceEditor } from './dialogue-appearance-editor';
import { sceneDialogueEditor } from './scene-dialogue-editor';
import './scene-dialogue-editor.css';
import './editor-dock.css';
import { createEditorDock } from './editor-dock';
import type { Universe } from './universe';
import { escape } from './content-player';
import { engineSettings, previewAppearance, recordDecision } from './engine-settings';
import { activityEditor } from './activity-editor';
import { sceneActionsEditor } from './scene-actions-editor';
import { validateConnections } from '../worlds/generator';
import type { WorldDefinition } from '../worlds/schema';

const routes = [
  'personajes',
  'misiones',
  'edicion',
  'dialogos',
  'apariencia',
  'eventos',
  'preguntas',
  'minijuegos',
];
export const isCoreRoute = () => routes.includes(location.hash.replace(/^#\//, '').split('?')[0]);
interface CoreHost {
  exit: (sameScene: boolean, changed: boolean) => Promise<void>;
  universe: Universe;
  enter: () => void;
  selectObject: (id: string) => void;
  editing: (mode: 'scene' | 'preview' | 'paused') => void;
  prepare: (world: string, scene: string | null, object?: string) => Promise<void>;
  close: () => void;
  resize: () => void;
  flush: () => Promise<void>;
}
const download = (value: unknown, name: string) => {
  const url = URL.createObjectURL(
      new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
    ),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export function bindCoreWorkbench(host: CoreHost) {
  const dock = createEditorDock();
  const u = host.universe,
    nav = document.createElement('nav'),
    root = document.createElement('aside');
  nav.id = 'core-navigation';
  root.id = 'core-workbench';
  document.body.append(nav, root);
  nav.innerHTML =
    '<strong>Motor de Sofía</strong><a href="#/edicion">Mundos y escenas</a><a href="#/dialogos">Diálogos por escena</a><a href="#/apariencia">Aspecto de diálogos</a><a href="#/eventos">Eventos y objetivos</a><a href="#/preguntas">Preguntas y minijuegos</a><a href="./mapas.html" target="_blank" rel="noopener">Mapas y Tiled</a><button id="core-refresh">Actualizar biblioteca</button><button id="core-export">Exportar proyecto</button><button id="core-import">Importar proyecto</button><button id="core-play">Volver a jugar</button><input id="core-project-file" type="file" accept=".json,application/json" hidden>';
  compactNavigation(nav);
  const closeButton = nav.querySelector<HTMLButtonElement>('#core-play')!;
  closeButton.textContent = '× Cerrar editor';
  closeButton.classList.remove('compact-icon');
  closeButton.title = 'Cerrar y volver al juego';
  closeButton.setAttribute('aria-label', 'Cerrar editor');
  const launcher = document.createElement('a');
  launcher.id = 'core-launcher';
  launcher.href = '#/edicion';
  launcher.textContent = 'Abrir motor / edición';
  document.querySelector('footer span')?.append(launcher);
  new ResizeObserver(() => {
    document.documentElement.style.setProperty(
      '--core-nav-height',
      nav.getBoundingClientRect().height + 'px'
    );
    requestAnimationFrame(() => host.resize());
  }).observe(nav);
  const closePreview = document.createElement('button');
  closePreview.id = 'core-close-preview';
  closePreview.textContent = 'Cerrar prueba';
  document.body.append(closePreview);
  let worlds: WorldDefinition[] = [],
    active: WorldDefinition | null = null,
    scene = 'surface',
    objectId = '',
    generation = 0,
    entered = false,
    previewing = false,
    scenePreview = false,
    navigationPending = true;
  let pendingSave: Promise<void> | null = null;
  let unsubmitted = false,
    leaving = false,
    lastCoreHash = location.hash;
  let editedForm: HTMLFormElement | null = null;
  document.addEventListener('input', (e) => {
    const target = e.target as HTMLElement;
    if (
      entered &&
      target.closest('#core-workbench,#editor,#panel') &&
      !target.matches(
        '.condition-search,#core-world,#core-scene,#core-object,#scene-dialogue-scene,#dialogue-existing,#dialogue-node,#core-test-mission,#core-test-flags'
      )
    ) {
      unsubmitted = true;
      editedForm = target.closest('form');
    }
  });
  let selectionCleanup = () => {};
  const status = (text: string, bad = false) => {
    let el = document.getElementById('core-status');
    if (!el) {
      el = document.createElement('p');
      el.id = 'core-status';
      el.setAttribute('role', 'status');
      root.prepend(el);
    }
    el.textContent = text;
    el.classList.toggle('error', bad);
  };
  const params = () => new URLSearchParams(location.hash.split('?')[1] ?? '');
  const go = (route: string, world: string, scene = 'surface', object = '') => {
    location.hash = `/${route}?world=${encodeURIComponent(world)}&scene=${encodeURIComponent(scene)}${object ? '&object=' + encodeURIComponent(object) : ''}`;
  };
  const save = async (w: WorldDefinition) => {
    const previous = pendingSave;
    const task = (async () => {
      if (previous) await previous;
      status('Guardando cambios…');
      validateConnections([...worlds.filter((v) => v.id !== w.id), w], u.catalog!);
      await u.saveAuthoring(w);
      worlds = worlds.map((v) => (v.id === w.id ? w : v));
      active = w;
      status('Cambios guardados en el motor. La partida no se ha modificado.');
    })();
    pendingSave = task;
    root.inert = true;
    nav.inert = true;
    try {
      await task;
    } finally {
      if (pendingSave === task) {
        pendingSave = null;
        root.inert = false;
        nav.inert = false;
      }
    }
  };
  const preview = async (
    w: WorldDefinition,
    kind: 'dialogue' | 'activity',
    id: string,
    node?: string,
    flags: string[] = [],
    scene = 'surface'
  ) => {
    const requested = generation;
    await host.prepare(w.id, scene === 'surface' ? null : scene);
    if (scene !== 'surface')
      u.progress.flags = [
        ...flags,
        ...(w.interiors[scene]?.events ?? []).map((e) => 'event:' + scene + ':' + e.id),
      ];
    if (requested !== generation) return;
    host.editing('preview');
    previewing = true;
    scenePreview = false;
    document.body.classList.add('core-preview');
    host.resize();
    u.previewContent(w, kind, id, node, flags);
  };
  closePreview.onclick = () => {
    const reload = scenePreview;
    previewing = false;
    scenePreview = false;
    host.close();
    document.body.classList.remove('core-preview', 'core-scene-preview');
    host.editing('paused');
    if (reload) {
      u.resetEditorPreview();
      host.editing('scene');
      host.resize();
    }
  };
  window.addEventListener('sofia-modal-closed', () => {
    if (previewing && !scenePreview) {
      previewing = false;
      document.body.classList.remove('core-preview');
      host.editing('paused');
    }
  });
  window.addEventListener('sofia-content-saved', (e) => {
    if (!entered) return;
    try {
      recordDecision(
        (e as CustomEvent).detail?.world ?? 'contenido',
        'Guardado del contenido desde ' + location.hash.split('?')[0]
      );
    } catch (error) {
      status((error as Error).message, true);
    }
  });
  const decisions = () => {
    const list = engineSettings().decisions;
    return `<details><summary>Decisiones y guardados (${list.length})</summary><label>Nota de diseño<textarea id="core-design-note" maxlength="2000" placeholder="Describe qué has cambiado y por qué."></textarea></label><button id="core-save-note">Guardar decisión</button>${list
      .slice(-12)
      .reverse()
      .map(
        (n) =>
          `<p><b>${escape(n.scope)}</b> · ${escape(new Date(n.time).toLocaleString())}<br>${escape(n.text)}</p>`
      )
      .join('')}</details>`;
  };
  const bindNote = () => {
    document.getElementById('core-save-note')!.onclick = () => {
      try {
        const note = (
          document.getElementById('core-design-note') as HTMLTextAreaElement
        ).value.trim();
        if (!note) throw Error('Escribe una nota antes de guardar.');
        recordDecision(active?.id ?? 'motor', note);
        (document.getElementById('core-design-note') as HTMLTextAreaElement).value = '';
        status('Decisión guardada. Se incluirá en la exportación del proyecto.');
      } catch (e) {
        status((e as Error).message, true);
      }
    };
  };
  const studioTabs = (world: string, scene: string) =>
    '<nav class="studio-scene-tabs" aria-label="Estudio de historias">' +
    [
      ['edicion', 'Escenario'],
      ['personajes', 'Personajes'],
      ['dialogos', 'Diálogos'],
      ['misiones', 'Misión'],
    ]
      .map(
        ([route, label]) =>
          '<a ' +
          (location.hash.startsWith('#/' + route) ? 'aria-current="page" ' : '') +
          'href="#/' +
          route +
          '?world=' +
          world +
          '&scene=' +
          scene +
          '">' +
          label +
          '</a>'
      )
      .join('') +
    '</nav>';
  const worldSelector = () =>
    `<label>Mundo<select id="core-world">${worlds.map((w) => `<option value="${w.id}" ${active?.id === w.id ? 'selected' : ''}>${escape(w.title)}</option>`).join('')}</select></label>`;

  async function renderEditor(token: number) {
    selectionCleanup();
    selectionCleanup = () => {};
    dock.restore();
    document.getElementById('core-canvas-toolbar')?.remove();
    const w = active!,
      q = params();
    scene = q.get('scene') ?? 'surface';
    if (scene !== 'surface' && !w.interiors[scene]) scene = 'surface';
    objectId = q.get('object') ?? '';
    const objects = scene === 'surface' ? w.surface.objects : w.interiors[scene].items;
    root.innerHTML = `<p id="core-status" role="status">Edición independiente de la partida.</p><h1>Mundos y escenarios</h1>${studioTabs(w.id, scene)}${worldSelector()}<label>Escena<select id="core-scene"><option value="surface">Planeta / superficie</option>${Object.entries(
      w.interiors
    )
      .map(
        ([id, i]) =>
          `<option value="${id}" ${scene === id ? 'selected' : ''}>${escape(i.name)}</option>`
      )
      .join(
        ''
      )}</select></label><button id="core-scene-settings">Cambiar fondo / configurar escena</button><div id="scene-toolbox"></div><div id="equipment-editor"></div><div id="inventory-editor"></div><div id="combat-editor"></div><div id="travel-order-editor"></div><div class="core-row"><button id="core-load-scene">Cargar escena</button><button id="core-test-scene">Probar escena</button><button id="core-new-world">Nuevo mundo</button><button id="core-new-room">Nuevo interior</button></div><button id="core-toggle-tools" aria-controls="core-editor-tools">Mostrar / ocultar herramientas</button><details id="core-editor-tools" open><summary>Herramientas del escenario</summary><div id="core-editor-tools-slot"></div></details><a id="core-scene-dialogues" href="#/dialogos?world=${w.id}&scene=${scene}">Ver y editar los diálogos de esta escena</a><details><summary>Estado de la prueba</summary><label>Hasta qué objetivo<select id="core-test-mission"><option value="-1">Estado inicial</option>${w.missions.map((m, i) => `<option value="${i}">${escape(m.title)}</option>`).join('')}</select></label><label>Marcas adicionales<input id="core-test-flags" placeholder="marca-1, marca-2"></label><small>Solo afectan a la simulación, no a la partida.</small></details><label>Objeto<select id="core-object"><option value="">Seleccionar objeto</option>${objects.map((o) => `<option value="${o.id}" ${o.id === objectId ? 'selected' : ''}>${escape(o.label)}</option>`).join('')}</select></label><p>Arrastra y coloca en el escenario. Para ver una descripción en el juego, señala el objeto o mantenlo pulsado.</p><div id="core-object-inspector"></div><details open><summary>Cargar imágenes</summary><label>PNG, WebP o JPEG (hasta 5 MB)<input id="core-image" type="file" accept="image/png,image/webp,image/jpeg"></label><label>Uso<select id="core-image-use"><option value="sprite">Recurso para objeto / biblioteca</option><option value="background" ${scene === 'surface' ? 'disabled' : ''}>Fondo de esta habitación</option><option value="terrain">Ilustración del planeta</option></select></label><label>Nombre del recurso<input id="core-image-label" maxlength="140"></label><label>Ruta propuesta en el proyecto<input id="core-image-path" placeholder="assets/imported/mi-imagen.png"></label><small>La imagen se incluye en la exportación. La ruta completa de tu disco no está disponible para el navegador.</small><button id="core-upload-image">Importar y aplicar imagen</button></details><button id="core-resource-library">Biblioteca de imágenes y personajes</button><button id="core-npc-catalog">Catálogo de personajes</button><button id="core-connect-instruction">Conectar escenas con una instrucción</button><button id="core-export-world">Exportar este mundo</button>${decisions()}`;
    document.getElementById('core-world')!.onchange = (e) =>
      go('edicion', (e.target as HTMLSelectElement).value);
    document.getElementById('core-scene')!.onchange = (e) =>
      go('edicion', w.id, (e.target as HTMLSelectElement).value);
    document.getElementById('core-object')!.onchange = (e) =>
      host.selectObject((e.target as HTMLSelectElement).value);
    document.getElementById('core-load-scene')!.onclick = () => {
      void host
        .prepare(w.id, scene === 'surface' ? null : scene, objectId)
        .catch((e) => status(e.message, true));
    };
    document.getElementById('core-test-scene')!.onclick = async () => {
      try {
        await host.flush();
        await host.prepare(w.id, scene === 'surface' ? null : scene);
        const mission = Number(
            (document.getElementById('core-test-mission') as HTMLSelectElement).value
          ),
          flags = (document.getElementById('core-test-flags') as HTMLInputElement).value
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        u.progress.flags = [
          ...new Set([...w.missions.slice(0, mission + 1).map((m) => m.flag), ...flags]),
        ];
        host.editing('preview');
        scenePreview = true;
        previewing = true;
        document.body.classList.add('core-preview', 'core-scene-preview');
        host.resize();
      } catch (e) {
        status((e as Error).message, true);
      }
    };
    const toolsButton = document.getElementById('core-toggle-tools')!;
    const syncTools = () =>
      toolsButton.setAttribute(
        'aria-expanded',
        String(!document.body.classList.contains('core-hide-tools'))
      );
    syncTools();
    toolsButton.onclick = () => {
      document.body.classList.toggle('core-hide-tools');
      syncTools();
    };
    dock.mount(document.getElementById('core-editor-tools-slot')!);
    inventoryEditor(document.getElementById('inventory-editor')!, w, scene, save);
    combatEditor(document.getElementById('combat-editor')!, w, scene, save);
    travelOrderEditor(document.getElementById('travel-order-editor')!, u);
    document.getElementById('core-new-world')!.onclick = () => u.newWorldForm();
    document.getElementById('core-new-room')!.onclick = () => u.interiorForm();
    document.getElementById('core-scene-settings')!.onclick = () => u.sceneForm();
    document.getElementById('core-resource-library')!.onclick = () => u.library();
    document.getElementById('core-export-world')!.onclick = async () => {
      try {
        await host.flush();
        const world = (await u.definitions()).find((v) => v.id === w.id)!;
        download(world, 'sofia-world-' + world.id + '.json');
      } catch (e) {
        status((e as Error).message, true);
      }
    };
    const showObjectInspector = (source: WorldDefinition, selected: string) => {
      const objectId = selected,
        w = source;
      sceneActionsEditor(
        document.getElementById('core-object-inspector')!,
        w,
        scene,
        objectId,
        worlds,
        async (next) => {
          const current = (await u.definitions()).find((v) => v.id === next.id)!,
            items = (world: WorldDefinition) =>
              scene === 'surface' ? world.surface.objects : world.interiors[scene].items,
            edited = items(next).find((o) => o.id === objectId)!,
            before = items(w).find((o) => o.id === objectId)!,
            target = items(current).find((o) => o.id === objectId);
          if (!target) throw Error('El objeto fue eliminado. Selecciona otro.');
          for (const key of ['label', 'tooltip', 'asset'] as const)
            if (edited[key] !== before[key])
              (target as unknown as Record<string, unknown>)[key] = edited[key];
          if (
            JSON.stringify(edited.behavior ? next.interactions[edited.behavior] : null) !==
            JSON.stringify(before.behavior ? w.interactions[before.behavior] : null)
          ) {
            target.behavior = edited.behavior;
            if (edited.behavior)
              current.interactions[edited.behavior] = next.interactions[edited.behavior];
          }
          const saveLocation = location.hash;
          await save(current);
          if (location.hash === saveLocation) {
            await renderEditor(generation);
            status('Objeto, descripción y acciones guardados.');
          }
        }
      );
      const npc = storyIndex(source).characters.find((c) =>
        c.instances.some((a) => a.scene === scene && a.object.id === selected)
      );
      if (npc)
        document
          .getElementById('core-object-inspector')!
          .insertAdjacentHTML(
            'afterbegin',
            '<section class="core-item"><b>' +
              escape(npc.name) +
              '</b><p>' +
              npc.dialogues.length +
              ' conversaciones · ' +
              npc.nodes +
              ' turnos · ' +
              npc.variants +
              ' variantes · ' +
              npc.instances.length +
              ' apariciones</p><a href="#/personajes?world=' +
              w.id +
              '&scene=' +
              scene +
              '&character=' +
              npc.id +
              '">Ficha del personaje y dónde se utiliza</a><p><a href="#/dialogos?world=' +
              w.id +
              '&scene=' +
              scene +
              '&object=' +
              selected +
              '">Escribir o editar su conversación aquí</a></p></section>'
          );
    };
    showObjectInspector(w, objectId);
    const selectedListener = async (e: Event) => {
      const id = (e as CustomEvent).detail?.id ?? '';
      if (token !== generation || objectId === id || scenePreview || pendingSave) return;
      objectId = id;
      const current = (await u.definitions()).find((v) => v.id === w.id);
      if (token !== generation || !current) return;
      const select = document.getElementById('core-object') as HTMLSelectElement;
      const items = scene === 'surface' ? current.surface.objects : current.interiors[scene].items;
      select.innerHTML =
        '<option value="">Seleccionar objeto</option>' +
        items.map((o) => '<option value="' + o.id + '">' + escape(o.label) + '</option>').join('');
      select.value = id;
      showObjectInspector(current, id);
    };
    window.addEventListener('sofia-editor-selected', selectedListener);
    selectionCleanup = () => window.removeEventListener('sofia-editor-selected', selectedListener);
    document.getElementById('core-upload-image')!.onclick = async () => {
      try {
        const file = (document.getElementById('core-image') as HTMLInputElement).files?.[0];
        if (!file) throw Error('Selecciona una imagen.');
        const target = (document.getElementById('core-image-use') as HTMLSelectElement).value as
          'sprite' | 'background' | 'terrain';
        await u.uploadAsset(
          file,
          (document.getElementById('core-image-label') as HTMLInputElement).value.trim(),
          (document.getElementById('core-image-path') as HTMLInputElement).value.trim(),
          target,
          scene === 'surface' ? null : scene,
          target === 'sprite' ? objectId || undefined : undefined
        );
        worlds = await u.definitions();
        active = worlds.find((v) => v.id === w.id)!;
        await renderEditor(generation);
        status('Imagen guardada y aplicada. Conserva su nombre y ruta en la exportación.');
      } catch (e) {
        status((e as Error).message, true);
      }
    };
    sceneToolbox(document.getElementById('scene-toolbox')!, scene === 'surface');
    document.getElementById('scene-object-dialogues')!.onclick = () => {
      const selected = document.getElementById('editor')!.dataset.selectedObject || objectId;
      if (!selected) {
        status('Selecciona un personaje u objeto en el escenario o en su lista.', true);
        return;
      }
      go('dialogos', w.id, scene, selected);
    };
    document.getElementById('core-npc-catalog')!.onclick = () => u.npcCatalogForm();
    document.getElementById('core-connect-instruction')!.onclick = () => u.connectionForm();
    const until = params().get('until');
    if (until !== null)
      (document.getElementById('core-test-mission') as HTMLSelectElement).value = until;
    equipmentEditor(document.getElementById('equipment-editor')!, w, scene, async (next) => {
      await save(next);
      await renderEditor(generation);
      status('Mecánicas guardadas. Pulsa Probar escena.');
    });
    mountSceneWorkspace(root, () => host.resize());
    bindNote();
    await host.prepare(w.id, scene === 'surface' ? null : scene, objectId);
    if (token !== generation) return;
    window.dispatchEvent(new CustomEvent('sofia-editor-tool', { detail: { mode: 'select' } }));
  }

  function renderDialogues() {
    const w = active!;
    root.innerHTML =
      studioTabs(w.id, params().get('scene') ?? 'surface') +
      worldSelector() +
      '<div id="scene-dialogue-browser"></div>';
    document.getElementById('core-world')!.onchange = (e) =>
      go('dialogos', (e.target as HTMLSelectElement).value);
    sceneDialogueEditor(
      document.getElementById('scene-dialogue-browser')!,
      w,
      params().get('scene') ?? 'all',
      {
        save,
        preview: (world, id, node, flags, scene) =>
          preview(world, 'dialogue', id, node, flags, scene),
        navigate: (scene) => go('dialogos', w.id, scene),
        status,
      },
      params().get('object') ?? undefined,
      params().get('dialogue') ?? undefined,
      params().get('node') ?? undefined
    );
  }
  function renderAppearance() {
    root.innerHTML = worldSelector() + '<div id="dialogue-appearance-panel"></div>';
    document.getElementById('core-world')!.onchange = (e) =>
      go('apariencia', (e.target as HTMLSelectElement).value);
    dialogueAppearanceEditor(document.getElementById('dialogue-appearance-panel')!, active!, {
      preview: (w, id) => preview(w, 'dialogue', id),
      status,
    });
  }

  async function render() {
    const requested = location.hash;
    if (pendingSave) {
      try {
        await pendingSave;
      } catch (error) {
        status((error as Error).message, true);
      }
      if (requested !== location.hash) return;
    }
    selectionCleanup();
    selectionCleanup = () => {};
    dock.restore();
    document.getElementById('core-canvas-toolbar')?.remove();
    const token = ++generation;
    navigationPending = true;
    if (!isCoreRoute()) {
      if (entered) await requestExit();
      return;
    }
    lastCoreHash = location.hash;
    if (!entered) {
      host.enter();
      await u.beginEditorSession();
      entered = true;
    }
    host.close();
    previewAppearance(null);
    document.body.classList.add('core-mode');
    document.body.classList.remove('core-preview', 'core-scene-preview');
    scenePreview = false;
    host.editing('paused');
    const route = location.hash.replace(/^#\//, '').split('?')[0];
    document.body.classList.toggle('core-sheet', route !== 'edicion');
    nav
      .querySelectorAll('a')
      .forEach((a) => a.classList.toggle('chosen', a.hash.split('?')[0] === '#/' + route));
    root.innerHTML = '<p id="core-status" role="status">Cargando biblioteca del motor…</p>';
    try {
      worlds = await u.definitions();
      if (token !== generation) return;
      active =
        worlds.find((w) => w.id === params().get('world')) ??
        worlds.find((w) => w.id === active?.id) ??
        worlds[0];
      if (!active) throw Error('Crea un mundo para empezar.');
      if (route === 'edicion') await renderEditor(token);
      else if (route === 'personajes' || route === 'misiones') {
        const scene = params().get('scene') ?? 'surface';
        root.innerHTML =
          studioTabs(active.id, scene) + worldSelector() + '<div id="story-studio"></div>';
        document.getElementById('core-world')!.onchange = (e) =>
          go(route, (e.target as HTMLSelectElement).value);
        (route === 'personajes' ? characterStudio : missionStudio)(
          document.getElementById('story-studio')!,
          active,
          scene,
          { save, status }
        );
      } else if (route === 'dialogos') renderDialogues();
      else if (route === 'apariencia') renderAppearance();
      else if (route === 'eventos') {
        root.innerHTML = worldSelector() + '<div id="story-events"></div>';
        document.getElementById('core-world')!.onchange = (e) =>
          go('eventos', (e.target as HTMLSelectElement).value);
        storyEventEditor(document.getElementById('story-events')!, active, { save, status });
      } else {
        root.innerHTML = `<p id="core-status" role="status">Banco de actividades del motor.</p>${worldSelector()}<div id="core-activities"></div>${decisions()}`;
        document.getElementById('core-world')!.onchange = (e) =>
          go('preguntas', (e.target as HTMLSelectElement).value);
        activityEditor(
          document.getElementById('core-activities')!,
          active,
          { save, preview: (w, id) => preview(w, 'activity', id) },
          params().get('activity') ?? undefined
        );
        bindNote();
      }
      nav.querySelectorAll<HTMLAnchorElement>('a[href^="#/"]').forEach((a) => {
        const target = a.hash.split('?')[0];
        a.href =
          target +
          '?world=' +
          encodeURIComponent(active!.id) +
          '&scene=' +
          encodeURIComponent(params().get('scene') ?? 'surface');
      });
      navigationPending = false;
    } catch (e) {
      if (token === generation) navigationPending = false;
      if (token === generation) status((e as Error).message, true);
    }
    if (token === generation && u.unavailableWorlds.size) {
      root.insertAdjacentHTML(
        'beforeend',
        `<section id="core-missing-worlds"><h2>Mundos pendientes de recuperar</h2><p>Las referencias y el progreso siguen guardados. Falta su definición; importa el JSON original para recuperarlos.</p><ul>${[...u.unavailableWorlds.keys()].map((id) => `<li>${escape(u.catalog?.planets.find((p) => p.id === id)?.name ?? id)} · ${escape(id)}</li>`).join('')}</ul><label>Recuperar un mundo JSON<input id="core-recover-world" type="file" accept=".json,application/json"></label></section>`
      );
      document.getElementById('core-recover-world')!.onchange = async (e) => {
        try {
          const file = (e.target as HTMLInputElement).files?.[0];
          if (!file) return;
          if (file.size > 50_000_000) throw Error('El archivo supera 50 MB.');
          const raw = JSON.parse(await file.text());
          if (!u.unavailableWorlds.has(raw.id))
            throw Error('Selecciona el archivo de uno de los mundos pendientes.');
          await u.importWorld(raw, true);
          go('edicion', raw.id);
        } catch (e) {
          status((e as Error).message, true);
        }
      };
    }
  }
  document.getElementById('core-refresh')!.onclick = () => {
    void render();
  };
  document.getElementById('core-export')!.onclick = async () => {
    try {
      await host.flush();
      const bundle = await u.exportProject(),
        assetManifest = bundle.worlds.flatMap((w) =>
          Object.entries(w.assets).map(([id, a]) => ({
            world: w.id,
            id,
            sourceName: a.sourceName ?? null,
            path: a.projectPath ?? (a.src.startsWith('assets/') ? a.src : null),
            embedded: a.src.startsWith('data:'),
          }))
        );
      download(
        { ...bundle, exportedAt: new Date().toISOString(), assetManifest },
        'sofia-proyecto-motor.json'
      );
      status(
        'Proyecto exportado con mundos, imágenes, conversaciones, actividades, diseño y decisiones.'
      );
    } catch (e) {
      status((e as Error).message, true);
    }
  };
  document.getElementById('core-import')!.onclick = () =>
    document.getElementById('core-project-file')!.click();
  document.getElementById('core-project-file')!.onchange = async (e) => {
    try {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      if (file.size > 100_000_000) throw Error('El proyecto supera 100 MB.');
      await u.importProject(JSON.parse(await file.text()));
      await render();
      status('Proyecto importado. Se conserva la partida.');
    } catch (e) {
      status((e as Error).message, true);
    }
  };
  async function requestExit() {
    if (leaving) return;
    leaving = true;
    try {
      if (pendingSave) await pendingSave;
      const dirty = unsubmitted || (await u.editorHasChanges());
      let choice: 'save' | 'discard' | 'cancel' = dirty ? await editorCloseDialog() : 'discard';
      if (choice === 'cancel') {
        history.replaceState(null, '', lastCoreHash);
        return;
      }
      if (choice === 'save') {
        const form = editedForm?.isConnected ? editedForm : null;
        if (unsubmitted && form) {
          if (!form.reportValidity()) {
            history.replaceState(null, '', lastCoreHash);
            return;
          }
          await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => {
                window.removeEventListener('sofia-content-saved', done);
                reject(Error('Revisa los campos del formulario antes de cerrar.'));
              }, 8000),
              done = () => {
                clearTimeout(timeout);
                resolve();
              };
            window.addEventListener('sofia-content-saved', done, { once: true });
            form.requestSubmit();
          });
        }
        if (pendingSave) await pendingSave;
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        await host.flush();
      }
      const result = await u.finishEditorSession(choice === 'save');
      selectionCleanup();
      dock.restore();
      document.getElementById('core-canvas-toolbar')?.remove();
      previewAppearance(null);
      entered = false;
      unsubmitted = false;
      editedForm = null;
      generation++;
      document.body.classList.remove(
        'core-mode',
        'core-sheet',
        'core-preview',
        'core-scene-preview',
        'core-hide-tools'
      );
      root.innerHTML = '';
      history.replaceState(null, '', '#/jugar');
      await host.exit(result.sameScene, result.changed);
    } catch (error) {
      history.replaceState(null, '', lastCoreHash);
      status((error as Error).message, true);
    } finally {
      leaving = false;
    }
  }
  document.getElementById('core-play')!.onclick = () => {
    void requestExit();
  };
  window.addEventListener('sofia-scene-ready', () => {
    if (
      !entered ||
      navigationPending ||
      scenePreview ||
      !location.hash.startsWith('#/edicion') ||
      !u.world
    )
      return;
    const actual = u.progress.interior ?? 'surface';
    if (u.world.id !== params().get('world') || actual !== (params().get('scene') ?? 'surface'))
      go('edicion', u.world.id, actual);
  });
  window.addEventListener('hashchange', () => {
    void render();
  });
  void render();
}
