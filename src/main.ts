import PhaserRuntime from 'phaser';
import { bindResponsiveStage } from './engine/responsive-stage';
import { bindExplorationControls } from './engine/exploration-controls';
import { sceneContextAction } from './engine/scene-context';
import { gate } from './engine/progression';
import { initializeLibrary, autoSave } from './engine/save-library';
import { startMenu } from './engine/start-menu';
import { isCoreRoute } from './engine/core-routes';
import { dialogueAppearance, loadPublishedSettings } from './engine/engine-settings';
import { bindDialogueStage } from './engine/dialogue-stage';
import { bindDialogueKeyboard, configureDialoguePanel } from './engine/dialogue-keyboard';
import { restartChanges, applyRestart } from './engine/restart';
import { PLAY_MODE, modeName, canWriteProgress, setProgressWrites } from './engine/play-session';
import { SpaceflightScene } from './engine/spaceflight';
import { collectionFeedback } from './gameplay/phaser/collection-feedback';
import { Universe } from './engine/universe';
import { missionHud } from './engine/mission-hud';
import { bindJoystick, validHotspot } from './navigation';
import { GALAXY_WORLDS } from './galaxy';
import { CAVE_MISSIONS } from './cast';
import { createPlanetScene, planetState } from './planet-scene';
import { ART } from './planet-model';
import { createShipController } from './engine/ship-controller';
import { createInteriorScene, type InteriorEditorState } from './scenes/interior-scene';
import {
  cavePrevious,
  createLegacyActions,
  levels,
  loadLegacySave,
  type Item,
  type Place,
  type Region,
} from './legacy/polis-legacy';

let libraryStartupError = '';
try {
  initializeLibrary(localStorage);
} catch (e) {
  libraryStartupError = (e as Error).message;
}
setProgressWrites(false);

const { save, store } = loadLegacySave();
const el = (id: string) => document.getElementById(id) as HTMLElement;
const htmlEscape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c
  );

if (PLAY_MODE === 'story') document.body.classList.add('story-selecting');

let universe: Universe | null = null;
let gameScene: any;
let hasModal = true;
let changingScene = false;
let editing = false;
let legacyArrival: number | undefined;
const control = { left: false, right: false, axis: 0, jump: false };
const editorState: InteriorEditorState = {
  mode: 'select',
  selection: null,
  selectedRegionStart: null,
  regionsOnly: false,
  undo: [],
  redo: [],
};

const buttons = (...args: [string, string][]) =>
  '<div class="row">' +
  args
    .map(([k, t], i) => `<button data-action="${k}" ${i ? '' : 'class="primary"'}>${t}</button>`)
    .join('') +
  '</div>';

function action(k: string, cb: () => void) {
  const b = document.querySelector(`[data-action="${k}"]`) as HTMLButtonElement | null;
  if (b) b.onclick = cb;
}

function setChangingScene(value: boolean) {
  changingScene = value;
  document.body.classList.toggle('loading-scene', value);
}

function clearControls() {
  control.axis = 0;
  control.left = false;
  control.right = false;
  control.jump = false;
}

function note(message: string) {
  el('toast').textContent = message;
  el('toast').hidden = false;
  setTimeout(() => {
    el('toast').hidden = true;
  }, 2600);
}

function modal(content: string, kind: 'story' | 'dark' | 'light' | 'splash' = 'light') {
  gameScene?.cancelWalk?.();
  gameScene?.input?.keyboard?.resetKeys();
  clearControls();
  hasModal = true;
  el('veil').className = 'visible' + (kind === 'story' ? ' world-dialog' : '');
  el('panel').className =
    'panel' + (kind === 'dark' ? ' dark' : '') + (kind === 'splash' ? ' splash' : '');
  el('panel').removeAttribute('style');
  el('panel').innerHTML =
    kind === 'story' ? '<div class="bubble-content">' + content + '</div>' : content;
  if (kind === 'story') {
    el('panel').classList.add(
      'speech-bubble',
      dialogueAppearance().theme === 'world'
        ? (el('panel')
            .querySelector('[data-dialogue-theme]')
            ?.getAttribute('data-dialogue-theme') ?? 'parchment')
        : dialogueAppearance().theme
    );
    configureDialoguePanel(el('panel'), closeModal);
    el('panel').setAttribute('role', 'dialog');
    el('panel').setAttribute('aria-label', 'Conversación');
  } else {
    el('panel').onclick = null;
    el('panel').removeAttribute('tabindex');
    el('panel').removeAttribute('role');
    el('panel').removeAttribute('aria-label');
  }
  gameScene?.player?.setVelocityX?.(0);
}

function closeModal() {
  document.body.classList.remove('story-map');
  hasModal = false;
  el('veil').className = '';
  gameScene?.player?.setVelocityX?.(0);
  window.dispatchEvent(new Event('sofia-modal-closed'));
}

const ship = createShipController({
  universe: () => universe,
  gameScene: () => gameScene,
  isEditing: () => editing,
  hasModal: () => hasModal,
  isChangingScene: () => changingScene,
  legacyLevel: () => save.level,
  clearControls,
  closeModal,
  note,
});

function hud() {
  if (universe?.active) {
    const inside = !!universe.progress.interior;
    document.body.classList.toggle('radial', !inside);
    el('planet-exit').hidden =
      (!inside && !universe.canReturnPortal) ||
      (inside && !!universe.world!.journey?.physicalDoors);
    el('planet-exit').textContent =
      !inside ||
      (universe.canReturnPortal &&
        !universe.progress.trail.length &&
        universe.progress.entryPortalScene === universe.progress.interior)
        ? 'Volver al portal'
        : universe.progress.trail.at(-1)?.interior
          ? 'Volver al escenario anterior'
          : 'Volver al planeta';
    el('planet-view').hidden = inside;
    missionHud(universe.world!, universe.progress.flags);
    document.querySelector('footer span:last-child')!.textContent = universe.world!.title;
    return;
  }
  document.querySelector('footer span:last-child')!.textContent =
    'Miniplaneta de la Polis · Phaser 3';
  el('planet-exit').textContent =
    cavePrevious[save.level] && cavePrevious[save.level] !== 'polis'
      ? 'Volver al escenario anterior'
      : 'Salir a la Polis';
  document.body.classList.toggle('radial', save.level === 'polis');
  el('planet-exit').hidden =
    save.level === 'polis' || (!planetState.returnAnchor && !cavePrevious[save.level]);
  el('planet-view').hidden = save.level !== 'polis';
  if (save.level === 'polis' && universe?.canReturnPortal) {
    el('planet-exit').hidden = false;
    el('planet-exit').textContent = 'Volver al portal';
  }
  let message = '';
  const f = save.flags;
  if (save.level === 'polis') message = 'Explora la circunferencia y conversa con Sócrates.';
  else if (save.level === 'entrance')
    message = f.lamp ? 'Entra en la cámara de sombras.' : 'Encuentra y enciende tu lámpara.';
  else if (save.level === 'shadows')
    message = !f.prisoner
      ? 'Conversa con el prisionero.'
      : !f.shadows
        ? 'Investiga el origen de las sombras.'
        : !f.freed
          ? 'Libera al prisionero.'
          : 'Encuentra el sendero hacia la luz.';
  else if (save.level === 'ascent') message = 'Sube las escaleras y sigue la luz.';
  else if (save.level === 'exterior')
    message = f.plato ? 'Explora otros mundos.' : 'Habla con Platón.';
  else message = 'Conversa con el pensador y explora.';
  el('quest').textContent = '□ ' + message;
  el('chapter').textContent = levels[save.level].name.toUpperCase();
  el('progress-title').textContent =
    save.level === 'library' ? 'Biblioteca' : save.level === 'exterior' ? 'La luz' : 'La caverna';
  el('subchapter').textContent = levels[save.level].subtitle;
  const n =
    save.level === 'entrance' ? 0 : save.level === 'shadows' ? 1 : save.level === 'ascent' ? 2 : 3;
  Array.from(el('milestones').children).forEach((x, i) => x.classList.toggle('active', i <= n));
  el('xp-bar').style.width =
    Math.min(95, 20 + save.learned.length * 14 + save.met.length * 8) + '%';
}

function warp(next: Place) {
  if (PLAY_MODE === 'story' && ['medieval', 'modern', 'contemporary'].includes(next)) {
    note('Estas visitas están disponibles en el modo Libre.');
    return;
  }
  if (!gameScene) {
    note('El escenario se está preparando. Inténtalo en un momento.');
    return;
  }
  if (!universe?.active && save.level === 'ascent' && next === 'exterior' && save.flags.freed)
    legacy.mark('caveCompleted');
  if (universe?.active) universe.deactivate();
  closeModal();
  setChangingScene(true);
  hasModal = true;
  clearControls();
  editing = false;
  document.body.classList.remove('editing');
  el('editor').hidden = true;
  save.level = next;
  if (!save.seen.includes(next)) save.seen.push(next);
  store();
  gameScene.scene.start(next === 'polis' ? 'Planet' : 'World', { place: next });
  hud();
}

const legacy = createLegacyActions({
  save,
  store,
  el,
  buttons,
  action,
  modal,
  closeModal,
  note,
  hud,
  universe: () => universe,
  gameScene: () => gameScene,
  warp,
  boardShip: (item) => ship.boardCurrentShip(item),
  setLegacyArrival: (x) => {
    legacyArrival = x;
  },
});

function saveGame(notify = true) {
  if (!canWriteProgress()) return true;
  if (!gameScene?.player) return false;
  if (gameScene.sys.settings.key === 'Planet') gameScene.persist?.();
  else if (universe?.active)
    universe.rememberInterior(
      gameScene.player.x,
      gameScene.player.flipX ? -1 : 1,
      gameScene.player.y
    );
  else save.positions[save.level] = gameScene.player.x;
  let ok = store() && (universe?.flush() ?? true);
  if (ok) {
    try {
      const w = universe?.world;
      autoSave(
        localStorage,
        PLAY_MODE,
        w
          ? [
              w.title,
              universe?.progress.interior
                ? w.interiors[universe.progress.interior].name
                : 'Superficie',
            ].join(' · ')
          : (levels[save.level]?.name ?? 'Polis'),
        w?.missions.length
          ? w.missions.filter((m) => universe!.progress.flags.includes(m.flag)).length +
              '/' +
              w.missions.length +
              ' objetivos'
          : w?.role === 'home'
            ? 'Planeta de partida'
            : 'Exploración'
      );
    } catch (e) {
      ok = false;
      note((e as Error).message);
    }
  }
  if (notify)
    note(
      ok
        ? 'Partida guardada · Modo ' + modeName(PLAY_MODE)
        : 'No se pudo guardar en este dispositivo.'
    );
  return ok;
}

function resumeGame() {
  setProgressWrites(true);
  if (PLAY_MODE === 'story' && universe?.world?.role !== 'home') universe?.openStoryMap();
  else {
    document.body.classList.remove('story-selecting');
    closeModal();
    gameScene?.presentIntroduction?.();
  }
}

const menus = startMenu({
  show: (html) => modal(html, 'dark'),
  save: () => saveGame(false),
  resume: resumeGame,
  close: closeModal,
  note,
  reload: (start) => {
    setProgressWrites(false);
    if (start) sessionStorage.setItem('sofia-start-slot', '1');
    location.reload();
  },
});

function playMenu() {
  menus.open();
}

function closeRestart() {
  if (PLAY_MODE === 'story' && universe?.awaitingStoryEntry) universe.openStoryMap();
  else closeModal();
}

function restartMenu() {
  if (ship.isBusy() || changingScene || editing) return;
  if (!saveGame(false)) {
    note('No se pudo guardar la partida antes de preparar el reinicio.');
    return;
  }
  const world =
    universe?.world?.id ??
    (['polis', 'library', 'entrance', 'shadows', 'ascent', 'exterior'].includes(save.level)
      ? 'plato'
      : null);
  const name = universe?.world?.title ?? 'Platón · Polis y caverna';
  modal(
    `<div class="eyebrow">EMPEZAR DE NUEVO</div><h2>¿Qué quieres reiniciar?</h2><p>Modo actual: <b>${modeName(PLAY_MODE)}</b>. Las otras partidas y los escenarios creados se conservan.</p>${buttons(...(world ? [['restart-world', 'Reiniciar este mundo: ' + name] as [string, string]] : []), ['restart-mode', 'Reiniciar esta partida · ' + modeName(PLAY_MODE)], ['cancel-restart', 'Cancelar'])}`,
    'dark'
  );
  const confirm = (id: string | null) => {
    const later =
      id &&
      PLAY_MODE === 'story' &&
      universe?.story &&
      universe.story.stages.findIndex((s) => s.world === id) < universe.story.stages.length - 1;
    modal(
      `<div class="eyebrow">CONFIRMAR REINICIO</div><h2>${id ? 'Reiniciar ' + htmlEscape(name) : 'Reiniciar esta partida · ' + modeName(PLAY_MODE)}</h2><p>${id ? 'Se borrarán las conversaciones, decisiones, objetos recogidos y avances de este mundo.' : 'Se reiniciará el progreso activo de esta partida y volverás al planeta de partida. Tus puntos guardados con nombre seguirán disponibles.'}</p>${later ? '<p>Los planetas posteriores volverán a bloquearse hasta completar esta etapa; sus avances se conservarán.</p>' : ''}<p>Las otras partidas y tus mundos, imágenes y objetos del editor se conservan.</p>${buttons(['confirm-restart', id ? 'Sí, reiniciar este mundo' : 'Sí, reiniciar esta partida'], ['cancel-restart', 'Cancelar'])}`,
      'dark'
    );
    action('cancel-restart', closeRestart);
    document.querySelector<HTMLElement>('[data-action="cancel-restart"]')?.focus();
    action('confirm-restart', () => {
      const button = document.querySelector<HTMLButtonElement>('[data-action="confirm-restart"]')!;
      button.disabled = true;
      try {
        const changes = restartChanges(localStorage, PLAY_MODE, id);
        setProgressWrites(false);
        applyRestart(localStorage, changes);
        location.reload();
      } catch (e) {
        setProgressWrites(true);
        button.disabled = false;
        note('No se pudo reiniciar: ' + (e as Error).message);
      }
    });
  };
  action('restart-world', () => confirm(world));
  action('restart-mode', () => confirm(null));
  action('cancel-restart', closeRestart);
}

/** Sofía y los mundos de las ideas. Juego REAL en Phaser 3, compilable con TypeScript y Vite. */
async function startPhaser(): Promise<void> {
  try {
    await loadPublishedSettings();
  } catch (e) {
    note((e as Error).message);
  }
  const Phaser: any = PhaserRuntime;
  let markReady: () => void = () => {};
  const firstSceneReady = new Promise<void>((resolve) => {
    markReady = () => {
      resolve();
      requestAnimationFrame(() => window.dispatchEvent(new Event('sofia-scene-ready')));
    };
  });

  const openUniversal = (inside: boolean, edit = false) => {
    closeModal();
    setChangingScene(true);
    hasModal = true;
    clearControls();
    editing = edit;
    document.body.classList.toggle('editing', edit);
    el('editor').hidden = true;
    gameScene.scene.start(inside ? 'World' : 'Planet', { place: inside ? 'universal' : 'polis' });
  };

  universe = new Universe({
    objectives: () => {
      if (universe?.active) missionHud(universe.world!, universe.progress.flags);
    },
    pickup: (id, name, text) => collectionFeedback(gameScene, id, name, text),
    nearbyCharacters: () =>
      gameScene
        ?.conversationTargets?.()
        .filter(
          (t: any) =>
            t.characterId &&
            Math.hypot(t.view.x - gameScene.player.x, t.view.y - gameScene.player.y) < 175
        )
        .map((t: any) => t.characterId) ?? [],
    showModes: playMenu,
    faceCharacter: (id) => gameScene?.faceCharacter?.(id),
    legacyFlags: () => save.flags,
    flyTo: ship.flyToWorld,
    cancelShip: () => {
      void ship.leaveShip();
    },
    lift: (id) => gameScene?.rideElevator?.(id),
    legacyMet: (id) => save.met.includes(id),
    editScene: (inside) => openUniversal(inside, true),
    useResource: async (id, asset) => {
      const key = 'library-' + id;
      if (!gameScene.textures.exists(key)) {
        await new Promise<void>((resolve, reject) => {
          gameScene.load.image(key, asset.src);
          const fail = () => reject(Error('No se pudo cargar el recurso.'));
          gameScene.load.once('complete', () => {
            gameScene.load.off('loaderror', fail);
            resolve();
          });
          gameScene.load.once('loaderror', fail);
          gameScene.load.start();
        });
      }
    },
    ready: () => firstSceneReady,
    show: (html, kind) => modal(html, kind),
    close: closeModal,
    note,
    surface: () => openUniversal(false),
    interior: () => openUniversal(true),
    refresh: () => {
      gameScene?.redrawProps?.();
      if (editing) {
        gameScene?.drawEditor?.();
        gameScene?.showProps?.();
      }
    },
    snapshot: () => gameScene?.snapshot?.(),
    restart: () => {
      gameScene?.cancelWalk?.();
      el('editor').hidden = true;
      setChangingScene(true);
      hasModal = true;
      gameScene.scene.restart({ place: universe?.progress.interior ? 'universal' : 'polis' });
    },
    position: () => ({
      ...gameScene?.bodyState,
      angle: gameScene?.bodyState?.angle ?? universe!.progress.planet.angle,
      height: gameScene?.bodyState?.height ?? 0,
      x: gameScene?.player?.x,
      y: gameScene?.player?.y,
    }),
    legacy: (index) => {
      if (!editing && universe?.active && !universe.canDepart()) {
        note(universe.departureMessage());
        return;
      }
      if (index === undefined) legacy.legacyAtlas();
      else warp(GALAXY_WORLDS[index].place);
    },
    release: (keep) => {
      for (const key of gameScene?.textures?.getTextureKeys?.() ?? []) {
        if (
          key.startsWith('universe-asset-') &&
          ![...keep].some((source) => key === source || key.startsWith(source + '-'))
        ) {
          gameScene.textures.remove(key);
        }
      }
    },
  });
  await universe.boot();

  const PlanetScene = createPlanetScene({
    legacyTerrainArt: () => universe?.legacyTerrainArt(),
    legacyHostArt: () => universe?.legacyHostArt(),
    board: (item) => {
      void ship.boardCurrentShip(item);
    },
    exportResources: (objects) => universe?.resourcesFor(objects) ?? {},
    context: () => universe?.context,
    resources: () => universe?.legacyPalette() ?? [],
    resource: (id) => {
      const asset = universe?.resourceArt(id);
      if (asset) universe?.legacyResources.add(id);
      return asset;
    },
    dispatch: (item) =>
      universe?.active
        ? universe.interact(item.id)
        : (universe?.legacyInteraction(item.kind) ?? false),
    available: (id) =>
      !universe?.active ||
      gate(
        universe.world!,
        universe.progress,
        universe.world!.surface.objects.find((o) => o.id === id)?.behavior
      ).allowed,
    equipment: () =>
      universe?.active
        ? { settings: universe.equipmentSettings()!.lamp, state: universe.lamp() }
        : null,
    activate: (scene) => {
      el('editor').hidden = !editing;
      if (universe?.active) {
        gameScene = scene;
        markReady();
        setChangingScene(false);
        hasModal = false;
        el('veil').className = '';
        hud();
        if (editing) universe.editorTools();
        universe.onSurface(!editing);
        return;
      }
      universe?.releaseAssets();
      if (changingScene) {
        setChangingScene(false);
        hasModal = false;
      }
      gameScene = scene;
      markReady();
      save.level = 'polis';
      if (!save.seen.includes('polis')) save.seen.push('polis');
      store();
      hud();
      if (!editing && !hasModal) universe?.legacyWelcome();
    },
    blocked: () => hasModal || ship.isBusy(),
    editing: () => editing,
    axis: () => control.axis || Number(control.right) - Number(control.left),
    mode: () => editorState.mode,
    conversationPending: (id) =>
      universe?.active ? universe.conversationPending(id) : !save.met.includes('socr'),
    note,
    enter: (place) => warp(place),
    galaxy: legacy.atlas,
    collect: (item) => {
      legacy.mark('polis:' + item.id);
      modal(
        `<div class="eyebrow">DESCUBRIMIENTO EN LA POLIS</div><h2>${htmlEscape(item.label)}</h2><img class="portrait" src="assets/${ART[item.kind].file}" alt=""><p>Has conservado este objeto en tus descubrimientos. Su ausencia en la superficie también se guarda.</p>${buttons(['close', 'Seguir explorando'])}`
      );
      action('close', closeModal);
    },
    talk: () => {
      if (universe?.meetLegacyHost()) return;
      legacy.unlock('mentor', 'socr');
      modal(
        `<img class="portrait" src="assets/portrait-socr.png" alt="Sócrates"><div class="character-tag">Sócrates</div><h2>¿Qué hace justa a una ciudad?</h2><p>—Has dado la vuelta a un mundo, Sofía. Ahora examina una idea: ¿es justo algo solo porque todos lo aceptan?</p>${buttons(['reasons', 'Quiero examinar sus razones.'], ['example', 'Buscaré un contraejemplo.'])}`,
        'story'
      );
      const answer = () => {
        legacy.unlock('idea', 'opinion');
        modal(
          `<div class="character-tag">Sócrates</div><p>—La popularidad no basta como prueba. Una definición debe sostenerse con razones y resistir los casos que la cuestionan.</p>${buttons(['close', 'Seguir preguntando'])}`,
          'story'
        );
        action('close', closeModal);
      };
      action('reasons', answer);
      action('example', answer);
    },
  });

  const MainScene = createInteriorScene({
    universe: () => universe,
    save,
    store,
    legacyArrival: () => legacyArrival,
    clearLegacyArrival: () => {
      legacyArrival = undefined;
    },
    control,
    isEditing: () => editing,
    hasModal: () => hasModal,
    setHasModal: (v) => {
      hasModal = v;
    },
    isShipBusy: () => ship.isBusy(),
    isChangingScene: () => changingScene,
    setChangingScene,
    editor: editorState,
    onSceneActive: (scene) => {
      gameScene = scene;
    },
    markReady,
    hud,
    note,
    closeModal,
    interactWith: legacy.interactWith,
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-canvas',
    width: 960,
    height: 540,
    backgroundColor: '#24162a',
    antialias: true,
    pixelArt: false,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: 960,
      height: 540,
    },
    physics: { default: 'arcade', arcade: { gravity: { y: 950 }, debug: false } },
    scene: [MainScene, PlanetScene, SpaceflightScene],
  });
  bindResponsiveStage(game);
  (window as any).__sofiaGame = game;

  bindJoystick(
    el('joystick'),
    (axis) => {
      control.axis = axis;
      gameScene?.cancelWalk?.();
    },
    () => !hasModal && !editing && !ship.isBusy(),
    () => universe?.equipmentSettings()?.controls.deadZone ?? 0.15
  );
  bindExplorationControls({
    weapon: () => gameScene?.combat?.attackAction() ?? null,
    blocked: () =>
      hasModal ||
      editing ||
      ship.isBusy() ||
      changingScene ||
      !gameScene?.player?.active ||
      (document.body.classList.contains('core-mode') &&
        !document.body.classList.contains('core-scene-preview')),
    settings: () =>
      universe?.equipmentSettings()?.controls ?? { contextual: 'auto', secondary: 'none' },
    lamp: () =>
      universe?.active
        ? universe.lamp()
        : { owned: false, available: false, equipped: false, on: false },
    lampCommand: (command) => {
      if (universe?.useLamp(command)) {
        gameScene?.input?.keyboard?.resetKeys();
        note(
          command === 'unequip'
            ? 'Linterna guardada.'
            : universe.lamp().on
              ? 'Linterna encendida.'
              : 'Linterna apagada. Puedes encenderla con L o el botón de luz.'
        );
      }
    },
    target: () =>
      sceneContextAction(
        () => gameScene,
        universe,
        (item) => legacy.interactWith(item as Item)
      ),
  });
  bindDialogueKeyboard();
  bindDialogueStage(
    () => gameScene,
    () =>
      editing ||
      hasModal ||
      ship.isBusy() ||
      changingScene ||
      (document.body.classList.contains('core-mode') &&
        !document.body.classList.contains('core-preview'))
  );

  document.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).matches('input,select,textarea') || editing || hasModal) return;
    if (e.repeat && (e.key === 'Enter' || e.key === 'e')) {
      e.preventDefault();
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key))
      e.preventDefault();
    if (
      (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') &&
      !e.repeat &&
      gameScene?.sys.settings.key === 'World'
    ) {
      control.jump = true;
    }
    if (e.key === 'a' || e.key === 'ArrowLeft') control.left = true;
    if (e.key === 'd' || e.key === 'ArrowRight') control.right = true;
    if (e.key === 'e' || e.key === 'Enter') gameScene?.interact();
  });
  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w')
      control.jump = false;
    if (e.key === 'a' || e.key === 'ArrowLeft') control.left = false;
    if (e.key === 'd' || e.key === 'ArrowRight') control.right = false;
  });

  document.querySelectorAll('[data-tab]').forEach(
    (b) =>
      ((b as HTMLElement).onclick = () => {
        const kind = (b as HTMLElement).dataset.tab;
        if (kind === 'galaxy') legacy.atlas();
        else if (kind === 'editor') startEditor();
        else
          legacy.collection(
            kind as 'philosophers' | 'concepts' | 'worlds' | 'memories' | 'inventory'
          );
      })
  );

  el('pause').onclick = () => {
    saveGame(false);
    modal(
      `<div class="eyebrow">PAUSA</div><h2>Un descanso para pensar</h2><p>En interiores: Espacio, ↑ o W para saltar. En móvil, desliza hacia arriba sobre el escenario. Un toque sigue dirigiendo a Sofía.</p><p>Tu progreso se guarda en este navegador.</p><p>Modo ${modeName(PLAY_MODE)} · Guardado automático local.</p>${buttons(['continue', 'Continuar'], ['save-game', 'Guardar con nombre'], ['play-modes', 'Menú principal'], ['change-mode', 'Cambiar modo'], ['core-settings', 'Motor y edición'], ['restart-menu', 'Empezar de nuevo'], ['galaxy', 'Galaxia'])}`
    );
    el('panel').insertAdjacentHTML('beforeend', '<a class="dev-center-link" href="./laboratorios.html" target="_blank" rel="noopener">Centro de desarrollo · Laboratorios y frameworks</a>');
    action('continue', closeModal);
    action('save-game', menus.save);
    action('play-modes', playMenu);
    action('change-mode', menus.chooseMode);
    action('restart-menu', restartMenu);
    action('core-settings', () => {
      location.hash = '/edicion';
    });
    action('galaxy', legacy.atlas);
  };

  window.addEventListener('sofia-editor-tool', (e) => {
    const d = (e as CustomEvent).detail;
    if (!['select', 'object', 'zone'].includes(d?.mode)) return;
    gameScene?.cancelEditorGesture?.();
    editorState.mode = d.mode;
    editorState.regionsOnly = !!d.regionsOnly;
    if (
      d.zoneType &&
      (el('zone-kind') as HTMLSelectElement).querySelector('option[value="' + d.zoneType + '"]')
    ) {
      (el('zone-kind') as HTMLSelectElement).value = d.zoneType;
    }
    editorState.selection = null;
    gameScene?.drawEditor?.();
  });
  window.addEventListener('sofia-editor-select-zone', (e) => {
    const id = (e as CustomEvent).detail?.id;
    const index = gameScene?.regions?.findIndex((r: Region) => r.id === id);
    if (index >= 0) {
      editorState.mode = 'select';
      editorState.selection = { kind: 'region', index };
      gameScene.showProps();
      gameScene.drawEditor();
    }
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && editing) gameScene?.cancelEditorGesture?.();
  });
  window.addEventListener('blur', () => gameScene?.cancelEditorGesture?.());
  document.querySelectorAll('[data-tool]').forEach(
    (b) =>
      ((b as HTMLButtonElement).onclick = () => {
        editorState.mode = (b as HTMLButtonElement).dataset.tool as typeof editorState.mode;
        editorState.selection = null;
        document
          .querySelectorAll('[data-tool]')
          .forEach((x) => x.classList.toggle('chosen', x === b));
        gameScene?.drawEditor();
      })
  );
  window.addEventListener('sofia-editor-placed', () => {
    editorState.mode = 'select';
    document
      .querySelectorAll<HTMLElement>('[data-edit-mode]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.editMode === 'select')));
  });
  window.addEventListener('sofia-editor-redo', () => {
    if (editing) gameScene?.redoEdit?.();
  });
  document.querySelectorAll('[data-e]').forEach(
    (b) =>
      ((b as HTMLButtonElement).onclick = () => {
        const k = (b as HTMLButtonElement).dataset.e;
        if (k === 'close') stopEditor();
        else if (k === 'save') {
          if (gameScene.saveEdit() !== false) note('Cambios guardados');
        } else if (k === 'undo') gameScene.undoEdit();
        else if (k === 'export') gameScene.exportEdit();
        else if (k === 'import') el('import-input').click();
      })
  );
  el('delete-selection').onclick = () => gameScene?.deleteSelected();
  el('import-input').addEventListener('change', async () => {
    const input = el('import-input') as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > 20_000_000) throw Error('El archivo supera 20 MB');
      const data = JSON.parse(await file.text()) as {
        scene: Place;
        items: Item[];
        regions: Region[];
      };
      if ((data as any).format === 'sofia-blueprints') {
        await universe!.importBatch(data);
        input.value = '';
        return;
      }
      if ((data as any).format === 'sofia-world') {
        await universe!.importWorld(data);
        input.value = '';
        return;
      }
      if ((data as any).format === 'sofia-radial-planet') {
        if (!game.scene.isActive('Planet')) throw Error('Abre primero una superficie circular');
        await universe!.importResources((data as any).resources);
        gameScene.importEdit(data);
        input.value = '';
        return;
      }
      if (universe?.active)
        throw Error('Importa una definición completa de mundo para este planeta.');
      if (
        !levels[data.scene] ||
        !Array.isArray(data.items) ||
        !Array.isArray(data.regions) ||
        data.items.some(
          (o) =>
            !o ||
            (o.hotspot !== undefined && !validHotspot(o.hotspot)) ||
            (o.integrated !== undefined && typeof o.integrated !== 'boolean')
        )
      ) {
        throw Error('invalid');
      }
      await universe!.importResources((data as any).resources);
      save.userScenes[data.scene] = { items: data.items, regions: data.regions };
      store();
      if (save.level === data.scene) gameScene.scene.restart({ place: save.level });
      note('Nivel importado');
    } catch (e) {
      note('No se pudo importar: ' + (e as Error).message);
    }
    input.value = '';
  });

  el('planet-exit').onclick = () => {
    if (changingScene) return;
    if (universe?.active) {
      if (universe.progress.interior) universe.leaveInterior();
      else universe.backPortal().catch((e) => note(e.message));
    } else if (save.level === 'polis' && universe?.canReturnPortal) {
      universe.backPortal().catch((e) => note(e.message));
    } else legacy.returnLegacy();
  };

  el('missions').onclick = () => {
    if (universe?.active) {
      universe.objectives();
      return;
    }
    modal(
      `<div class="eyebrow">EL CAMINO FUERA DE LAS SOMBRAS</div><h2>Misiones de la caverna</h2><ol class="cave-missions">${CAVE_MISSIONS.map((mission, index) => `<li class="${save.flags[mission.flag] ? 'done' : ''}"><small>${save.flags[mission.flag] ? 'Completada' : 'Misión ' + (index + 1)}</small><b>${mission.title}</b><p>${mission.goal}</p></li>`).join('')}</ol>${buttons(['close', 'Volver al camino'])}`
    );
    action('close', closeModal);
  };

  window.addEventListener('pagehide', () => saveGame(false));
  setInterval(() => {
    if (!hasModal && !editing && !ship.isBusy() && !changingScene) saveGame(false);
  }, 15000);
  window.addEventListener('blur', () => {
    gameScene?.input?.keyboard?.resetKeys();
    saveGame(false);
    clearControls();
    gameScene?.cancelWalk?.();
  });

  function startEditor() {
    if (changingScene) return;
    if (universe?.active) {
      saveGame(false);
      location.hash =
        '/edicion?world=' +
        universe.world!.id +
        '&scene=' +
        (universe.progress.interior ?? 'surface');
      return;
    }
    closeModal();
    gameScene?.cancelWalk?.();
    clearControls();
    editing = true;
    document.body.classList.add('editing');
    el('editor').hidden = false;
    editorState.selection = null;
    el('properties').innerHTML =
      '<small>Selecciona un elemento para modificar sus propiedades.</small>';
    universe?.editorTools();
    gameScene?.drawEditor();
  }

  function stopEditor() {
    if (gameScene?.saveEdit() === false) return;
    editing = false;
    document.body.classList.remove('editing');
    el('editor').hidden = true;
    gameScene?.redrawProps?.();
    gameScene?.drawEditor();
    universe?.beginPlay();
    note('Volviste al modo juego');
  }

  await firstSceneReady;
  hud();

  if (!document.getElementById('core-launcher')) {
    const launcher = document.createElement('a');
    launcher.id = 'core-launcher';
    launcher.href = '#/edicion';
    launcher.textContent = 'Abrir motor / edición';
    document.querySelector('footer span')?.append(launcher);
  }

  let editorReturnWrites = false;
  let editorReturnBody: any = null;
  let workbenchLoaded: Promise<void> | null = null;
  const ensureWorkbench = () => {
    if (!workbenchLoaded) {
      workbenchLoaded = import('./engine/core-workbench').then(({ bindCoreWorkbench }) => {
        bindCoreWorkbench({
          exit: async (sameScene, changed) => {
            editing = false;
            hasModal = false;
            el('veil').className = '';
            el('editor').hidden = true;
            document.body.classList.remove('editing');
            clearControls();
            setProgressWrites(editorReturnWrites);
            if (!universe?.active) {
              playMenu();
              return;
            }
            const inside = universe.progress.interior;
            if (sameScene && !changed && gameScene?.sys.isActive()) {
              if (inside) {
                gameScene.applyEditorDefinition();
                const x = universe.progress.interiorX ?? gameScene.dataDef.spawn.x;
                const y = universe.progress.interiorY ?? gameScene.groundAt(x);
                gameScene.player.setPosition(x, y);
                if (gameScene.platformBody) {
                  Object.assign(gameScene.platformBody, {
                    x,
                    y,
                    velocity: 0,
                    airborne: false,
                    held: false,
                  });
                }
                gameScene.player.setFlipX(universe.progress.interiorFacing === -1);
                gameScene.redrawProps();
                gameScene.drawEditor();
              } else {
                gameScene.currentContext = universe.context;
                gameScene.objects = structuredClone(universe.progress.planet.objects);
                gameScene.bodyState = editorReturnBody ?? {
                  ...gameScene.bodyState,
                  angle: universe.progress.planet.angle,
                };
                gameScene.redrawProps?.();
                gameScene.drawEditor?.();
              }
              gameScene.cancelWalk?.();
              hud();
            } else {
              inside ? openUniversal(true) : openUniversal(false);
            }
          },
          universe: universe!,
          selectObject: (id) => gameScene?.selectForEdit?.(id),
          enter: () => {
            editorReturnWrites = canWriteProgress();
            editorReturnBody = gameScene?.bodyState ? structuredClone(gameScene.bodyState) : null;
            if (canWriteProgress()) saveGame(false);
            setProgressWrites(false);
            gameScene?.cancelWalk?.();
            clearControls();
          },
          editing: (mode) => {
            editing = mode !== 'preview';
            document.body.classList.toggle('editing', editing);
            el('editor').hidden = mode !== 'scene';
            if (mode !== 'paused') {
              gameScene?.redrawProps?.();
              gameScene?.drawEditor?.();
            }
            if (mode === 'scene') universe?.editorTools();
          },
          close: closeModal,
          resize: () => {
            gameScene?.scale?.getParentBounds();
            gameScene?.scale?.refresh();
          },
          flush: async () => {
            const current =
              gameScene?.sys.settings.key === 'Planet'
                ? gameScene.currentContext === universe?.context
                : gameScene?.authoringSource === universe?.world;
            if (universe?.active && current && gameScene?.saveEdit?.() === false) {
              throw Error('Corrige el escenario antes de continuar.');
            }
            await universe!.flushAuthoring();
          },
          prepare: async (id, inside, object) => {
            const reused = await universe!.openEditor(id, inside);
            if (reused) {
              if (inside) {
                gameScene.applyEditorDefinition();
              } else {
                gameScene.currentContext = universe!.context;
                gameScene.objects = universe!.progress.planet.objects;
              }
              gameScene.redrawProps?.();
            }
            await new Promise<void>((resolve, reject) => {
              const end = performance.now() + 30000;
              const check = () => {
                const ready =
                  !changingScene &&
                  gameScene?.sys.isActive() &&
                  gameScene?.player?.active &&
                  (inside
                    ? gameScene.place === 'universal' &&
                      gameScene.dataDef.name === universe!.world!.interiors[inside].name
                    : gameScene.currentContext?.id === id);
                if (ready) resolve();
                else if (performance.now() > end) reject(Error('No se pudo cargar la escena.'));
                else requestAnimationFrame(check);
              };
              check();
            });
            el('editor').hidden = false;
            gameScene?.drawEditor?.();
            universe?.editorTools();
            gameScene?.scale?.getParentBounds();
            gameScene?.scale?.refresh();
            if (object) gameScene?.selectForEdit?.(object);
          },
        });
      });
    }
    return workbenchLoaded;
  };

  window.addEventListener('hashchange', () => {
    if (isCoreRoute()) void ensureWorkbench();
  });

  if (isCoreRoute()) {
    await ensureWorkbench();
    return;
  }

  const resumeMode = !!sessionStorage.getItem('sofia-start-slot');
  sessionStorage.removeItem('sofia-start-slot');
  if (resumeMode) resumeGame();
  else playMenu();
  if (libraryStartupError) note(libraryStartupError);
}

startPhaser().catch((e) => {
  el('panel').textContent = 'No se pudo iniciar el juego: ' + (e as Error).message;
});
