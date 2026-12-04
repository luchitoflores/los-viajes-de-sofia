import { SofiaDefeat, preloadSofiaDefeat } from './gameplay/phaser/sofia-defeat';
import {
  createTrailFollower,
  recordTrail,
  followTrail,
  type TrailFollower,
} from '../frameworks/mecanicas/src/platform-follow';
import {
  stepPlatforms,
  supportAt,
  platformCamera,
  platformSettings,
  type PlatformBody,
} from '../frameworks/mecanicas/src/platformer';
import { drawTiledScene } from './gameplay/phaser/tiled-scene';
import type { TilemapSettings } from './worlds/schema';
import { runtimeAssetUrl } from './engine/runtime-assets';
import { bindResponsiveStage } from './engine/responsive-stage';
import { crossingPassage } from './gameplay/room-passage';
import { PhaserCombat } from './gameplay/phaser/combat';
import { collectionFeedback } from './gameplay/phaser/collection-feedback';
import { missionHud } from './engine/mission-hud';
import { arrivalFacing } from './gameplay/travel-direction';
import { animatedProp } from './gameplay/phaser/animated-prop';
import { createInteriorJump, stepInteriorJump } from './gameplay/interior-jump';
import { preloadSofiaActions, prepareSofiaActions } from './gameplay/sofia-actions';
import { hitZone, canvasPoint } from './gameplay/hit-test';
import { canWalkPath } from './gameplay/side-path';
import { sceneContextAction } from './engine/scene-context';
import { gate } from './engine/progression';
import { attachHeldLamp, preloadHeldLamp } from './engine/held-lamp';
import { bindExplorationControls } from './engine/exploration-controls';
import { connectZoneDoor } from './worlds/zone-doors';
import {
  handleAt,
  smallestZone,
  transformZone,
  zoneHandles,
  type ZoneHandle,
} from './engine/zone-geometry';
import { zoneName } from './engine/scene-toolbox';
import { initializeLibrary, autoSave } from './engine/save-library';
import { startMenu } from './engine/start-menu';
import { bindCoreWorkbench, isCoreRoute } from './engine/core-workbench';
import { ObjectHints } from './engine/object-hints';
import { dialogueAppearance, loadPublishedSettings } from './engine/engine-settings';
import { RoomLight } from './engine/room-lighting';
import { bindDialogueStage } from './engine/dialogue-stage';
import { bindDialogueKeyboard, configureDialoguePanel } from './engine/dialogue-keyboard';
import { restartChanges, applyRestart } from './engine/restart';
import {
  PLAY_MODE,
  profileKey,
  selectMode,
  modeName,
  canWriteProgress,
  setProgressWrites,
} from './engine/play-session';
import { facingFlip, radialDifference } from './facing';
import {
  board,
  dockShip,
  SpaceflightScene,
  type Boarding,
  type ShipPose,
} from './engine/spaceflight';
import { surfacePoint, radians, angleDiff } from './planet-model';
import { groundAt as templateGround, characterAsset } from './worlds/templates';
import { backgroundTexture } from './engine/background';
import { setEditorChoices } from './editor-controls';
import { Universe } from './engine/universe';
import { prepareSofia, SOFIA_SCALE, SOFIA_HEIGHT } from './sofia';
import { bindJoystick, toward, validHotspot } from './navigation';
import { GALAXY_WORLDS } from './galaxy';
import { COMPANION_FRAMES, CAVE_PROPS, CAVE_MISSIONS, castSprite, castPortrait } from './cast';
import { createCompanion as makeCompanion } from './companion';
import { followSide, type Follower } from './companion-model';
import PhaserRuntime from 'phaser';
import { createPlanetScene, planetState } from './planet-scene';
import { ART } from './planet-model';
let libraryStartupError = '';
try {
  initializeLibrary(localStorage);
} catch (e) {
  libraryStartupError = (e as Error).message;
}
setProgressWrites(false);
/** Sofía y los mundos de las ideas. Juego REAL en Phaser 3, compilable con TypeScript y Vite.
 * El motor se carga desde la distribución oficial de Phaser 3.90.0; el código se verifica con tsc estricto.
 */
type Place =
  | 'universal'
  | 'polis'
  | 'library'
  | 'entrance'
  | 'shadows'
  | 'ascent'
  | 'exterior'
  | 'medieval'
  | 'modern'
  | 'contemporary';
type RegionType =
  'floor' | 'solid' | 'door' | 'stairs' | 'water' | 'dialogue' | 'event' | 'elevator';
type ItemType =
  | 'scroll'
  | 'torch'
  | 'warden'
  | 'lamp'
  | 'prisoner'
  | 'shadows'
  | 'chains'
  | 'stair'
  | 'door'
  | 'plato'
  | 'ship'
  | 'vase'
  | 'philosopher';
type Item = {
  collectOnTouch?: boolean;
  passage?: 'manual' | 'left' | 'right';
  spriteId?: string;
  lockFacing?: boolean;
  id: string;
  type: ItemType;
  x: number;
  y: number;
  label: string;
  characterId?: string;
  instanceId?: string;
  scale?: number;
  rotation?: number;
  flip?: boolean;
  to?: Place;
  who?: string;
  asset?: string;
  behavior?: string;
  integrated?: boolean;
  hotspot?: { x: number; y: number; w: number; h: number };
};
type Region = {
  oneWay?: boolean;
  hazard?: boolean;
  objectId?: string;
  bottom?: number;
  id: string;
  type: RegionType;
  x: number;
  y: number;
  w: number;
  h: number;
  to?: Place;
};
type PlaceData = {
  height?: number;
  tilemap?: TilemapSettings;
  entryFall?: { height: number };
  encounters?: import('./gameplay/combat').CombatEncounter[];
  viewport?: { width: number; height: number };
  template?: string;
  backgroundGround?: number;
  name: string;
  subtitle: string;
  bg: string;
  width: number;
  spawn: { x: number; y: number; facing?: 1 | -1 };
  floor: number;
  items: Item[];
  regions: Region[];
};
const bottom = (w: number, y = 472): Region => ({ id: 'suelo', type: 'floor', x: 0, y, w, h: 70 });
const levels: Record<Place, PlaceData> = {
  universal: {
    name: 'Universo',
    subtitle: '',
    bg: 'planet-terrain.png',
    width: 1600,
    spawn: { x: 160, y: 470 },
    floor: 470,
    items: [],
    regions: [],
  },
  polis: {
    name: 'Planeta de la Polis',
    subtitle: 'Un pequeño mundo de preguntas',
    bg: 'planet-terrain.png',
    width: 1900,
    spawn: { x: 120, y: 470 },
    floor: 470,
    items: [],
    regions: [],
  },
  library: {
    name: 'Biblioteca de la Polis',
    subtitle: 'Entre libros y preguntas',
    bg: 'polis-library-v2.png',
    width: 1600,
    spawn: { x: 130, y: 470 },
    floor: 470,
    items: [
      {
        id: 'library-scroll',
        type: 'scroll',
        x: 800,
        y: 470,
        label: 'El archivo de la Polis',
        integrated: true,
        hotspot: { x: 800, y: 395, w: 140, h: 100 },
      },
    ],
    regions: [bottom(1600)],
  },
  entrance: {
    name: 'La caverna de Platón',
    subtitle: 'I · La llegada',
    bg: 'polis-cave-entry-v3.png',
    width: 1910,
    spawn: { x: 120, y: 470 },
    floor: 470,
    items: [
      {
        id: 'lamp',
        type: 'lamp',
        x: 320,
        y: 470,
        label: 'Encender lámpara',
        integrated: true,
        hotspot: { x: 350, y: 355, w: 120, h: 80 },
      },
      {
        id: 'vase',
        type: 'vase',
        x: 685,
        y: 470,
        label: 'Cántaro griego',
        integrated: true,
        hotspot: { x: 685, y: 385, w: 115, h: 135 },
      },
      {
        id: 'gate',
        type: 'door',
        x: 1700,
        y: 470,
        label: 'Entrar a la cámara de sombras',
        to: 'shadows',
        integrated: true,
        hotspot: { x: 1680, y: 395, w: 180, h: 180 },
      },
    ],
    regions: [bottom(1910)],
  },
  shadows: {
    name: 'La caverna de Platón',
    subtitle: 'II · Las sombras',
    bg: 'polis-cave-shadows-v3.png',
    width: 1940,
    spawn: { x: 130, y: 470 },
    floor: 470,
    items: [
      { id: 'prisoner', type: 'prisoner', x: 480, y: 470, label: 'Conversar con el prisionero' },
      {
        id: 'shadows',
        type: 'shadows',
        x: 1040,
        y: 470,
        label: 'Investigar las sombras',
        integrated: true,
        hotspot: { x: 1050, y: 390, w: 160, h: 140 },
      },
      { id: 'warden', type: 'warden', x: 1190, y: 470, label: 'El guardián de las sombras' },
      {
        id: 'chains',
        type: 'chains',
        x: 510,
        y: 470,
        label: 'Abrir las cadenas',
        hotspot: { x: 480, y: 422, w: 40, h: 40 },
      },
      {
        id: 'gate',
        type: 'door',
        x: 1770,
        y: 470,
        label: 'Camino hacia la luz',
        to: 'ascent',
        integrated: true,
        hotspot: { x: 1770, y: 395, w: 180, h: 180 },
      },
    ],
    regions: [bottom(1940)],
  },
  ascent: {
    name: 'La caverna de Platón',
    subtitle: 'III · El ascenso',
    bg: 'polis-ascent-v2.png',
    width: 1920,
    spawn: { x: 140, y: 470 },
    floor: 470,
    items: [
      { id: 'stair', type: 'stair', x: 465, y: 470, label: 'Subir por las escaleras' },
      {
        id: 'gate',
        type: 'door',
        x: 1790,
        y: 274,
        label: 'Salir a la luz',
        to: 'exterior',
        integrated: true,
        hotspot: { x: 1790, y: 274, w: 190, h: 160 },
      },
    ],
    regions: [
      { id: 'suelo', type: 'floor', x: 0, y: 470, w: 465, h: 70 },
      { id: 'suelo_alto', type: 'floor', x: 1300, y: 274, w: 620, h: 100 },
      { id: 'escalera', type: 'stairs', x: 460, y: 274, w: 840, h: 196 },
    ],
  },
  exterior: {
    name: 'El mundo de las ideas',
    subtitle: 'IV · La luz',
    bg: 'exterior.webp',
    width: 1900,
    spawn: { x: 125, y: 470 },
    floor: 470,
    items: [
      { id: 'plato', type: 'plato', x: 860, y: 470, label: 'Hablar con Platón' },
      { id: 'ship', type: 'ship', x: 1680, y: 470, label: 'Regresar a la galaxia' },
    ],
    regions: [bottom(1900)],
  },
  medieval: {
    name: 'Planeta de Fe y Razón',
    subtitle: 'Visita breve',
    bg: 'mmid.webp',
    width: 1600,
    spawn: { x: 150, y: 470 },
    floor: 470,
    items: [
      { id: 'mentor', type: 'philosopher', who: 'agus', x: 880, y: 470, label: 'San Agustín' },
      { id: 'ship', type: 'ship', x: 1470, y: 470, label: 'Regresar a la galaxia' },
    ],
    regions: [bottom(1600)],
  },
  modern: {
    name: 'Planeta de la Duda',
    subtitle: 'Visita breve',
    bg: 'dmid.webp',
    width: 1600,
    spawn: { x: 150, y: 470 },
    floor: 470,
    items: [
      { id: 'mentor', type: 'philosopher', who: 'desc', x: 870, y: 470, label: 'Descartes' },
      { id: 'ship', type: 'ship', x: 1470, y: 470, label: 'Regresar a la galaxia' },
    ],
    regions: [bottom(1600)],
  },
  contemporary: {
    name: 'Ciudad de los Ojos',
    subtitle: 'Visita breve',
    bg: 'cmid.webp',
    width: 1600,
    spawn: { x: 150, y: 470 },
    floor: 470,
    items: [
      { id: 'mentor', type: 'philosopher', who: 'fouc', x: 880, y: 470, label: 'Foucault' },
      { id: 'ship', type: 'ship', x: 1470, y: 470, label: 'Regresar a la galaxia' },
    ],
    regions: [bottom(1600)],
  },
};
const thinkers = [
  {
    id: 'diog',
    name: 'Diógenes',
    era: 'c. 412–323 a. C.',
    image: 'av_npc.webp',
    idea: 'Filósofo cínico originario de Sinope. Defendía vivir según la naturaleza, con lo mínimo, y se burlaba de las convenciones sociales. La tradición cuenta que dormía en un gran tonel y que caminaba con una lámpara en pleno día buscando a un se',
  },
  {
    id: 'beau',
    name: 'Simone de Beauvoir',
    era: '1908–1986',
    image: 'av_beau.webp',
    idea: 'Filósofa, escritora y feminista francesa. Con El segundo sexo (1949) mostró que gran parte de lo que se considera «femenino» es una construcción social e histórica. Defendió que la libertad de las mujeres exige cambiar las condiciones que l',
  },
  {
    id: 'camus',
    name: 'Camus',
    era: '1913–1960',
    image: 'av_camus.webp',
    idea: 'Escritor y filósofo franco-argelino, criado en Argelia. Pensó el absurdo: el choque entre nuestro deseo de sentido y el silencio del mundo. Rechazó tanto la resignación como el «salto de fe» y propuso la rebeldía lúcida y la solidaridad.',
  },
  {
    id: 'aver',
    name: 'Averroes',
    era: '1126–1198',
    image: 'av_aver.webp',
    idea: 'Ibn Rushd nació en Córdoba (al-Ándalus). Fue juez y médico, y comentó casi toda la obra de Aristóteles, por lo que en Europa lo llamaron «el Comentador». Defendió que la filosofía y la religión no se contradicen: cada una llega a la verdad ',
  },
  {
    id: 'ockh',
    name: 'Guillermo de Ockham',
    era: 'c. 1287–1347',
    image: 'av_ockh.webp',
    idea: 'Nació en Ockham (Inglaterra) y fue fraile franciscano. Sostuvo que solo existen cosas individuales y que los universales son nombres (nominalismo). Su principio de economía se conoce como la navaja de Ockham. Chocó con el papa Juan XXII y m',
  },
  {
    id: 'rous',
    name: 'Rousseau',
    era: '1712–1778',
    image: 'av_rous.webp',
    idea: 'Nació en Ginebra. Sostuvo que el ser humano nace libre y con una bondad natural (compasión, amor de sí) que la desigualdad y las instituciones sociales tienden a corromper. Propuso un contrato social basado en la voluntad general y una educ',
  },
  {
    id: 'plat',
    name: 'Platón',
    era: '427–347 a. C.',
    image: 'av_plat.webp',
    idea: 'Exploró la relación entre apariencia, conocimiento, justicia y el mundo de las Formas. Su alegoría de la caverna reflexiona sobre la educación y el difícil tránsito hacia un conocimiento más riguroso.',
  },
  {
    id: 'socr',
    name: 'Sócrates',
    era: 'c. 469–399 a. C.',
    image: 'av_socr.webp',
    idea: 'Sus diálogos ponen a prueba definiciones, supuestos y modos de vivir.',
  },
  {
    id: 'aris',
    name: 'Aristóteles',
    era: '384–322 a. C.',
    image: 'av_aris.webp',
    idea: 'Reflexionó sobre conocimiento, causas, ética y formas de vida en comunidad.',
  },
  {
    id: 'agus',
    name: 'Agustín de Hipona',
    era: '354–430',
    image: 'av_agus.webp',
    idea: 'Investigó la interioridad, la memoria, el tiempo y la relación entre fe y razón.',
  },
  {
    id: 'toma',
    name: 'Tomás de Aquino',
    era: '1225–1274',
    image: 'av_toma.webp',
    idea: 'Desarrolló argumentos filosóficos sobre Dios y la relación entre filosofía y teología.',
  },
  {
    id: 'desc',
    name: 'René Descartes',
    era: '1596–1650',
    image: 'av_desc.webp',
    idea: 'Con su duda metódica buscó un punto de certeza desde el que fundamentar el conocimiento.',
  },
  {
    id: 'hume',
    name: 'David Hume',
    era: '1711–1776',
    image: 'av_hume.webp',
    idea: 'Analizó la experiencia, las impresiones y los límites de nuestras inferencias.',
  },
  {
    id: 'kant',
    name: 'Immanuel Kant',
    era: '1724–1804',
    image: 'av_kant.webp',
    idea: 'Investigó las condiciones que hacen posible nuestra experiencia del conocimiento.',
  },
  {
    id: 'nietz',
    name: 'Friedrich Nietzsche',
    era: '1844–1900',
    image: 'av_nietz.webp',
    idea: 'Examinó la crisis de los valores tradicionales y la posibilidad de nuevas formas de afirmación de la vida.',
  },
  {
    id: 'sartre',
    name: 'Jean-Paul Sartre',
    era: '1905–1980',
    image: 'av_sartre.webp',
    idea: 'Pensó la libertad humana, la situación y nuestra responsabilidad al elegir.',
  },
  {
    id: 'fouc',
    name: 'Michel Foucault',
    era: '1926–1984',
    image: 'av_fouc.webp',
    idea: 'Investigó históricamente la relación entre saber, poder, vigilancia y formación de sujetos.',
  },
];
thinkers.forEach((p) => (p.image = castPortrait(p.id)));
const ideas = [
  {
    id: 'appearance',
    name: 'Apariencia y realidad',
    text: 'Las sombras muestran algo, pero no agotan lo que las produce.',
  },
  {
    id: 'allegory',
    name: 'Alegoría de la caverna',
    text: 'La educación exige examinar creencias y volver a dialogar con los demás.',
  },
  {
    id: 'opinion',
    name: 'Opinión y conocimiento',
    text: 'No basta repetir lo que otros creen conocer.',
  },
  {
    id: 'memory',
    name: 'Memoria y tiempo',
    text: 'La memoria, la atención y la expectativa organizan el tiempo vivido.',
  },
  {
    id: 'doubt',
    name: 'Duda metódica',
    text: 'Examinar creencias para buscar fundamentos de certeza.',
  },
  {
    id: 'power',
    name: 'Vigilancia y disciplina',
    text: 'El poder puede orientar conductas mediante normas y observación.',
  },
];
interface Save {
  positions: Record<string, number>;
  level: Place;
  flags: Record<string, boolean>;
  learned: string[];
  met: string[];
  memories: string[];
  seen: Place[];
  userScenes: Record<string, { items: Item[]; regions: Region[] }>;
}
const storage = profileKey('sofia_phaser_real_v02');
let save: Save = {
  positions: {},
  level: 'polis',
  flags: {},
  learned: [],
  met: [],
  memories: [],
  seen: ['polis'],
  userScenes: {},
};
try {
  const s = JSON.parse(localStorage.getItem(storage) || 'null') as Partial<Save> | null;
  if (s && s.level && s.level !== 'universal' && levels[s.level])
    save = {
      ...save,
      ...s,
      flags: s.flags || {},
      learned: s.learned || [],
      met: s.met || [],
      memories: s.memories || [],
      seen: s.seen || ['entrance'],
      userScenes: s.userScenes || {},
    };
} catch {}
// Las partidas anteriores podían liberar al prisionero sin la nueva prueba de la llave.
if (save.flags.freed) save.flags.caveKey = true;
if (!save.positions || typeof save.positions !== 'object' || Array.isArray(save.positions))
  save.positions = {};
for (const [key, x] of Object.entries(save.positions))
  if (!Number.isFinite(x) || x < 0 || x > 10000) delete save.positions[key];
function store() {
  if (!canWriteProgress()) return true;
  try {
    localStorage.setItem(storage, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
const el = (id: string) => document.getElementById(id) as HTMLElement;
const htmlEscape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c
  );
if (PLAY_MODE === 'story') document.body.classList.add('story-selecting');
let dockedShip: { view: PhaserRuntime.GameObjects.Image; pose: ShipPose } | null = null;
let boarding: Boarding | null = null;
let shipBusy = false;
let universe: Universe | null = null;
let gameScene: any;
let hasModal = true;
let changingScene: boolean = false;
let editing = false;
let control = { left: false, right: false, axis: 0, jump: false };
let editorMode: 'select' | 'object' | 'zone' = 'select';
let selection: { kind: 'item' | 'region'; index: number } | null = null;
let selectedRegionStart: { x: number; y: number } | null = null;
let regionsOnly = false;
let editRedo: { items: Item[]; regions: Region[] }[] = [];
let editUndo: { items: Item[]; regions: Region[] }[] = [];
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
function modal(content: string, kind: 'story' | 'dark' | 'light' | 'splash' = 'light') {
  gameScene?.cancelWalk?.();
  gameScene?.input?.keyboard?.resetKeys();
  control.axis = 0;
  control.left = false;
  control.right = false;
  control.jump = false;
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
function shipView(item: any): PhaserRuntime.GameObjects.Image {
  const view =
    gameScene.views?.get(item.id) ??
    gameScene.propViews?.find((v: any) => v.id === item.id && v.obj.type === 'Image')?.obj;
  if (!view) throw Error('No se encontró la nave en este escenario.');
  return view;
}
function shipPose(item: any): ShipPose {
  const view = shipView(item);
  return {
    x: view.x,
    y: view.y,
    rotation: view.rotation,
    width: view.displayWidth,
    height: view.displayHeight,
  };
}
function lockShip(value: boolean) {
  shipBusy = value;
  gameScene.cinematic = value;
  gameScene.cancelWalk?.();
  control.axis = 0;
  control.left = false;
  control.right = false;
  control.jump = false;
  gameScene.player?.setVelocity?.(0, 0);
  if (gameScene.player?.body) gameScene.player.body.enable = !value;
  document.body.classList.toggle('ship-cinematic', value);
}
async function boardCurrentShip(item: any) {
  if (shipBusy || editing || hasModal) return;
  if (universe?.active && !universe.canDepart()) {
    note(universe.departureMessage());
    return;
  }
  try {
    lockShip(true);
    document.body.classList.add('ship-boarding');
    dockedShip = { view: shipView(item), pose: shipPose(item) };
    boarding = await board(gameScene, gameScene.player, dockedShip.pose);
    document.body.classList.remove('ship-boarding');
    await universe?.openShipMenu();
  } catch (e) {
    boarding?.dispose();
    boarding = null;
    lockShip(false);
    document.body.classList.remove('ship-boarding');
    note((e as Error).message);
  }
}
async function leaveShip() {
  closeModal();
  document.body.classList.add('ship-boarding');
  try {
    await boarding?.leave();
  } catch (e) {
    note((e as Error).message);
  } finally {
    boarding?.dispose();
    boarding = null;
    lockShip(false);
    document.body.classList.remove('ship-boarding');
  }
}
async function flyToWorld(
  image: string,
  name: string,
  load: () => Promise<void>,
  fromMap = false,
  direction: 1 | -1 = 1,
  via: { id: string; name: string; image: string }[] = []
) {
  if (!boarding && !fromMap) throw Error('Primero sube a la nave.');
  if (fromMap && PLAY_MODE !== 'story') throw Error('El embarque se realiza desde la nave.');
  const originScene = boarding?.scene ?? gameScene;
  const source = universe?.active
    ? universe.world!.assets[universe.world!.terrain].src.replace(/^assets\//, '')
    : (GALAXY_WORLDS.find((w) => w.place === save.level)?.image ?? 'world-polis.png');
  const departure = boarding ? dockedShip : null,
    pilot = boarding?.pilot;
  const skin =
    departure?.view ??
    (fromMap
      ? gameScene.views?.get(gameScene.objects.find((o: any) => o.kind === 'ship')?.id)
      : undefined);
  const shipSource = skin
    ? originScene.textures.getBase64(skin.texture.key)
    : 'assets/polis-ship.png';
  document.body.classList.add('ship-boarding');
  try {
    lockShip(true);
    if (departure && pilot)
      await dockShip(originScene, departure.view, departure.pose, pilot, false);
    document.body.classList.remove('ship-boarding');
    document.body.classList.add('ship-in-flight');
    await new Promise<void>((resolve, reject) =>
      originScene.scene.launch('Spaceflight', {
        source,
        destination: image,
        name,
        shipSource,
        fromMap,
        direction,
        via,
        done: (error?: unknown) => (error ? reject(error) : resolve()),
        arrive: async (reveal: () => void) => {
          boarding?.dispose();
          boarding = null;
          await load();
          await new Promise<void>((ready, fail) => {
            const deadline = performance.now() + 30000;
            const poll = () => {
              if (!changingScene && gameScene?.sys.isActive() && gameScene?.player?.active) ready();
              else if (performance.now() > deadline)
                fail(Error('No se pudo preparar el aterrizaje.'));
              else requestAnimationFrame(poll);
            };
            poll();
          });
          const ship = gameScene.objects.find(
            (o: any) => o.kind === 'ship' && o.interaction === 'ship'
          );
          if (!ship) throw Error('El destino no tiene punto de aterrizaje.');
          lockShip(true);
          const host =
            gameScene.objects.find(
              (o: any) =>
                o.kind === 'philosopher' &&
                (!universe?.world || o.characterId === universe.world.philosopher.id)
            ) ?? gameScene.objects.find((o: any) => o.kind === 'philosopher');
          const angle = host
              ? radians(host.angleDeg) +
                (angleDiff(radians(ship.angleDeg), radians(host.angleDeg)) < 0 ? -1 : 1) *
                  radians(8)
              : radians(ship.angleDeg + 18),
            point = surfacePoint(angle, ship.height);
          gameScene.bodyState = { angle, height: ship.height, velocity: 0, grounded: true };
          gameScene.player.setPosition(point.x, point.y).setRotation(angle).setAlpha(1);
          gameScene.overview = false;
          gameScene.cameraAngle = -angle;
          const center = surfacePoint(angle, 90);
          gameScene.center.set(center.x, center.y);
          gameScene.cameras.main.setRotation(-angle).setZoom(1).centerOn(center.x, center.y);
          dockedShip = { view: shipView(ship), pose: shipPose(ship) };
          boarding = await board(gameScene, gameScene.player, dockedShip.pose, true);
          const landing = dockShip(
            gameScene,
            dockedShip.view,
            dockedShip.pose,
            boarding.pilot,
            true
          );
          reveal();
          await landing;
          await boarding.leave();
          boarding = null;
        },
      })
    );
  } finally {
    if (departure?.view.active) departure.view.setPosition(departure.pose.x, departure.pose.y);
    boarding?.dispose();
    boarding = null;
    dockedShip = null;
    lockShip(false);
    document.body.classList.remove('ship-in-flight', 'ship-arriving', 'ship-boarding');
  }
}
function note(message: string) {
  el('toast').textContent = message;
  el('toast').hidden = false;
  setTimeout(() => {
    el('toast').hidden = true;
  }, 2600);
}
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
  if (ok)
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
  if (shipBusy || changingScene || editing) return;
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
function unlock(kind: 'idea' | 'mentor' | 'memory', id: string) {
  let array = kind === 'idea' ? save.learned : kind === 'mentor' ? save.met : save.memories;
  if (!array.includes(id)) {
    array.push(id);
    store();
    note('✦ Nuevo descubrimiento para tu colección');
  }
}
function mark(id: string) {
  save.flags[id] = true;
  store();
  hud();
}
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
    mark('caveCompleted');
  if (universe?.active) universe.deactivate();
  closeModal();
  setChangingScene(true);
  hasModal = true;
  control.left = false;
  control.right = false;
  control.jump = false;
  control.axis = 0;
  editing = false;
  document.body.classList.remove('editing');
  el('editor').hidden = true;
  save.level = next;
  if (!save.seen.includes(next)) save.seen.push(next);
  store();
  gameScene.scene.start(next === 'polis' ? 'Planet' : 'World', { place: next });
  hud();
}
function intro() {
  modal(
    `<div class="splash-text"><div class="eyebrow">AVENTURA FILOSÓFICA · EL PRIMER PLANETA</div><h1>Sofía y los mundos de las ideas</h1><p>Una pequeña astronauta sigue una brújula que no busca el norte: busca preguntas. En un pequeño planeta descubrirá su primer desafío.</p>${buttons(['start', save.flags.plato ? 'Continuar viaje' : 'Comenzar aventura'], ['map', 'Galaxia de las ideas'])}<p><small>Toca el lugar al que quieras ir. Toca objetos y personajes para descubrirlos.</small></p></div><img class="hero" src="assets/sofia_7.png" alt="Sofía">`,
    'splash'
  );
  action('start', () => {
    save.flags.intro = true;
    store();
    closeModal();
    if (save.level === 'polis') universe?.legacyWelcome();
  });
  action('map', atlas);
}
const cavePrevious: Partial<Record<Place, Place>> = {
  entrance: 'polis',
  shadows: 'entrance',
  ascent: 'shadows',
  exterior: 'ascent',
  library: 'polis',
};
let legacyArrival: number | undefined;
function returnLegacy() {
  const previous = cavePrevious[save.level] ?? 'polis';
  if (previous !== 'polis') {
    const items = save.userScenes[previous]?.items ?? levels[previous].items;
    const door = items.find((o) => o.type === 'door' && o.to === save.level);
    legacyArrival = door ? Math.max(40, door.x - 110) : levels[previous].width - 160;
  }
  warp(previous);
}
let selectedWorld = 0;
function atlas() {
  if (universe) universe.showAtlas();
  else legacyAtlas();
}
function legacyAtlas() {
  const current = GALAXY_WORLDS[selectedWorld];
  modal(
    `<div class="galaxy-heading"><span class="eyebrow">EL VIAJE DE SOFÍA</span><h2>Prototipos conservados</h2><p>La Polis y las visitas anteriores, con sus partidas.</p></div><div class="world-orbit" aria-label="Mundos de las ideas">${GALAXY_WORLDS.map((world, index) => `<button class="orbit-world ${index === selectedWorld ? 'is-selected' : ''}" data-world="${index}" aria-label="${world.name}" aria-pressed="${index === selectedWorld}"><span class="world-sphere"><img src="assets/${world.image}" alt="Miniplaneta ilustrado de ${world.name}" draggable="false"></span><span class="world-sign">${world.name}</span><span class="world-era">${world.era}</span></button>`).join('')}</div><div class="galaxy-info"><img src="assets/${castPortrait(current.mentor)}" alt=""><div><b>${current.name}</b><p>${current.description}</p><small>${current.tag}${save.seen.includes(current.place) ? ' · Visitado' : ''}${save.met.includes(current.mentor) ? ' · Filósofo descubierto' : ''}</small></div></div><div class="galaxy-actions"><button data-action="world-prev" aria-label="Mundo anterior">←</button><button class="primary" data-action="explore-world">Explorar este mundo</button><button data-action="world-next" aria-label="Mundo siguiente">→</button><button data-action="return">Volver al juego</button></div>`,
    'dark'
  );
  el('panel').classList.add('galaxy-panel');
  document.querySelectorAll('[data-world]').forEach(
    (button) =>
      ((button as HTMLButtonElement).onclick = () => {
        const index = Number((button as HTMLElement).dataset.world);
        if (index === selectedWorld) warp(GALAXY_WORLDS[index].place);
        else {
          selectedWorld = index;
          legacyAtlas();
        }
      })
  );
  action('world-prev', () => {
    selectedWorld = (selectedWorld + GALAXY_WORLDS.length - 1) % GALAXY_WORLDS.length;
    legacyAtlas();
  });
  action('world-next', () => {
    selectedWorld = (selectedWorld + 1) % GALAXY_WORLDS.length;
    legacyAtlas();
  });
  action('explore-world', () => warp(current.place));
  action('return', closeModal);
}

function collection(
  tab: 'philosophers' | 'concepts' | 'memories' | 'worlds' | 'inventory' = 'philosophers'
) {
  if (universe?.catalog) {
    universe.collection(tab);
    return;
  }
  let inner = '';
  if (tab === 'philosophers')
    inner = thinkers
      .map((x) => {
        let ok = save.met.includes(x.id);
        return `<div class="album-entry ${ok ? '' : 'locked'}"><img src="assets/${x.image}" alt=""><div><b>${ok ? x.name : 'Pensador por descubrir'}</b><p>${ok ? x.era + ' · ' + x.idea : 'Encuentra al personaje en uno de los planetas.'}</p></div></div>`;
      })
      .join('');
  if (tab === 'concepts')
    inner = ideas
      .map((x) => {
        let ok = save.learned.includes(x.id);
        return `<div class="album-entry ${ok ? '' : 'locked'}"><div><b>${ok ? '✦ ' + x.name : 'Concepto por descubrir'}</b><p>${ok ? x.text : 'Las ideas se desbloquean al comprender los desafíos.'}</p></div></div>`;
      })
      .join('');
  if (tab === 'worlds')
    inner = save.seen
      .map(
        (id) =>
          `<div class="album-entry"><img src="assets/${levels[id].bg}" alt=""><div><b>${levels[id].name}</b><p>${levels[id].subtitle} · Visitado</p></div></div>`
      )
      .join('');
  if (tab === 'memories')
    inner = save.memories.length
      ? save.memories
          .map(
            (id) =>
              `<div class="album-entry"><img src="assets/${id === 'prisoner' ? 'portrait-prisoner.png' : 'exterior.webp'}" alt=""><div><b>${id === 'prisoner' ? 'El primer prisionero liberado' : 'El camino hacia la luz'}</b><p>${id === 'prisoner' ? 'Sofía ayudó a alguien a dejar atrás sus cadenas.' : 'La pregunta abrió un mundo nuevo.'}</p></div></div>`
          )
          .join('')
      : '<p>Todavía no has registrado recuerdos. Los momentos importantes aparecerán aquí.</p>';
  modal(
    `<div class="eyebrow">EL ÁLBUM DE SOFÍA</div><h2>Mis descubrimientos</h2><div class="tabs">${(
      [
        ['philosophers', 'Filósofos'],
        ['concepts', 'Conceptos'],
        ['worlds', 'Mundos'],
        ['memories', 'Recuerdos'],
      ] as const
    )
      .map(
        ([id, text]) =>
          `<button data-collection="${id}" class="${tab === id ? 'selected' : ''}">${text}</button>`
      )
      .join(
        ''
      )}</div><div class="album-list">${inner}</div>${buttons(['return', 'Volver a explorar'])}`
  );
  document
    .querySelectorAll('[data-collection]')
    .forEach(
      (b) =>
        ((b as HTMLButtonElement).onclick = () =>
          collection((b as HTMLButtonElement).dataset.collection as typeof tab))
    );
  action('return', closeModal);
}
function freePrisoner() {
  if (save.flags.freed) {
    closeModal();
    return;
  }
  if (!save.flags.caveKey) {
    note('El guardián conserva la llave. Investiga las sombras y conversa con él.');
    return;
  }
  mark('freed');
  unlock('memory', 'prisoner');
  gameScene?.redrawProps?.();
  gameScene?.attachCompanion?.();
  modal(
    `<img class="portrait" src="assets/portrait-prisoner.png" alt="Tu nuevo compañero"><div class="character-tag">Prisionero liberado</div><h2>El camino se hace acompañado</h2><p>—La luz me da miedo, pero ya no quiero quedarme inmóvil mirando la pared. Si tú avanzas, caminaré contigo.</p><p>Caminará contigo hasta la salida de la caverna. Allí termina su recorrido; el filósofo será tu guía en este mundo.</p>${buttons(['close', 'Caminar juntos hacia la luz'])}`,
    'story'
  );
  action('close', closeModal);
}
const knowledgeTrial = [
  {
    question: '«Todos dicen que estas sombras son la realidad; por eso no necesito examinarlas».',
    correct: 'doxa',
    why: 'La aceptación de una opinión no basta para justificarla.',
  },
  {
    question:
      '«Comparé la figura, el objeto y la fuente de luz; puedo explicar cómo se produce esta sombra».',
    correct: 'episteme',
    why: 'Aquí se buscan razones y causas, en lugar de limitarse a repetir una apariencia.',
  },
  {
    question: '«Ese objeto me parece enorme desde aquí; no hay nada más que investigar».',
    correct: 'doxa',
    why: 'Una impresión sin examen puede depender de la distancia y de la perspectiva.',
  },
  {
    question: '«Pongo a prueba mi definición y respondo a los contraejemplos con argumentos».',
    correct: 'episteme',
    why: 'El conocimiento exige justificación y examen; la etiqueta no convierte por sí sola una creencia en verdadera.',
  },
] as const;
let knowledgeStep = 0;
function talkWarden() {
  if (save.flags.caveKey) {
    modal(
      `<img class="portrait" src="assets/portrait-warden.png" alt="Guardián"><div class="character-tag">Guardián de las sombras</div><p>—Ya tienes la llave. Lo que hagas con ella también será una forma de responder a lo que has aprendido.</p>${buttons(['close', 'Volver con el prisionero'])}`,
      'story'
    );
    action('close', closeModal);
    return;
  }
  if (!save.flags.shadows) {
    modal(
      `<img class="portrait" src="assets/portrait-warden.png" alt="Guardián"><div class="character-tag">Guardián de las sombras</div><p>—Antes de pedir una llave, mira cómo nacen las sombras. Escucha al prisionero y relaciona cada silueta con el objeto que la produce.</p>${buttons(['close', 'Investigar el origen de las sombras'])}`,
      'story'
    );
    action('close', closeModal);
    return;
  }
  modal(
    `<img class="portrait" src="assets/portrait-warden.png" alt="Guardián"><div class="character-tag">Guardián de las sombras</div><h2>Una llave y una distinción</h2><p>—Una opinión puede resultar verdadera, pero repetirla no es lo mismo que justificarla. Si distingues doxa y episteme, te confiaré la llave.</p>${buttons(['trial', 'Examinar las afirmaciones'], ['close', 'Seguir investigando'])}`,
    'story'
  );
  action('trial', () => {
    knowledgeStep = 0;
    renderKnowledgeTrial();
  });
  action('close', closeModal);
}
function renderKnowledgeTrial() {
  if (knowledgeStep === knowledgeTrial.length) {
    mark('caveKey');
    unlock('idea', 'opinion');
    modal(
      `<img class="portrait" src="assets/${CAVE_PROPS.key}" alt="Llave de las cadenas"><div class="eyebrow">RECOMPENSA · LA LLAVE</div><h2>Ahora puedes abrir las cadenas</h2><p>Regresa al prisionero. La llave abre el hierro; las preguntas abren el camino.</p>${buttons(['close', 'Volver a buscarlo'])}`
    );
    action('close', closeModal);
    return;
  }
  const trial = knowledgeTrial[knowledgeStep];
  modal(
    `<div class="eyebrow">DOXA Y EPISTEME · ${knowledgeStep + 1}/${knowledgeTrial.length}</div><h2>¿Opinión o conocimiento justificado?</h2><p>${trial.question}</p>${buttons(['doxa', 'Doxa · opinión'], ['episteme', 'Episteme · conocimiento justificado'])}<p id="trial-feedback" aria-live="polite"></p>${buttons(['close', 'Volver al camino'])}`
  );
  for (const answer of ['doxa', 'episteme'])
    action(answer, () => {
      if (answer === trial.correct) {
        knowledgeStep++;
        renderKnowledgeTrial();
      } else el('trial-feedback').textContent = 'Examina de nuevo: ' + trial.why;
    });
  action('close', closeModal);
}
function talkPrisoner() {
  if (save.flags.caveKey && !save.flags.freed) {
    modal(
      `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><p>—Has vuelto con la llave. Tengo miedo a la luz, pero quiero descubrir qué hay más allá. ¿Caminaremos juntos?</p>${buttons(['free', 'Abrir las cadenas y acompañarlo'], ['close', 'Todavía quiero investigar'])}`,
      'story'
    );
    action('free', freePrisoner);
    action('close', closeModal);
    return;
  }
  mark('prisoner');
  modal(
    `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><h2>«Solo conozco estas sombras»</h2><p>—Desde que nací solo he visto las sombras de esta pared. Para nosotros, eso es la realidad. ¿Qué podría haber fuera de aquí?</p>${buttons(['ask', '¿Cómo sabes que son reales?'], ['try', '¿Te gustaría descubrirlo?'])}`,
    'story'
  );
  action('ask', () => {
    modal(
      `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><p>—Nunca me había hecho esa pregunta... Tal vez repetimos lo que nos enseñaron sin haberlo examinado.</p>${buttons(['continue', 'Investigar las sombras'])}`,
      'story'
    );
    action('continue', closeModal);
  });
  action('try', () => {
    modal(
      `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><p>—Temo abandonar todo lo que he conocido. Si descubres qué proyecta esas figuras, quizá me atreva a intentarlo.</p>${buttons(['continue', 'Voy a descubrirlo'])}`,
      'story'
    );
    action('continue', closeModal);
  });
}
const puzzle = [
  ['Caballo', 'shadow_horse.webp'],
  ['Guerrero', 'shadow_warrior.webp'],
  ['Árbol', 'shadow_tree.webp'],
] as const;
let puzzleStep = 0;
function puzzleGame() {
  puzzleStep = 0;
  renderPuzzle();
}
function renderPuzzle() {
  if (puzzleStep === 3) {
    mark('shadows');
    unlock('idea', 'appearance');
    modal(
      `<div class="eyebrow">DESCUBRIMIENTO</div><h2>¡Las sombras tienen un origen!</h2><p>Las siluetas dependían de objetos y de la luz. Tus primeras impresiones no bastaban para conocer lo que sucedía.</p><div class="tag-reward"><b>✦ Apariencia y realidad</b><p>Has desbloqueado tu primera idea filosófica.</p></div>${buttons(['close', 'Continuar la aventura'])}`
    );
    action('close', closeModal);
    return;
  }
  const answer = puzzle[puzzleStep];
  modal(
    `<div class="eyebrow">MINIJUEGO · LAS SOMBRAS</div><h2>¿Qué produce esta sombra?</h2><p>Observa la imagen y selecciona su causa.</p><div class="mini-steps">${puzzle.map((_, i) => `<i class="${i < puzzleStep ? 'ok' : ''}"></i>`).join('')}</div><div class="mini-layout"><div class="shadow-art"><img src="assets/${answer[1]}" alt="Silueta de la caverna"></div><div class="options">${puzzle.map(([name]) => `<button data-answer="${name}">${name}</button>`).join('')}</div></div><p id="feedback">Reconoce los contornos antes de responder.</p>${buttons(['close', 'Salir del reto'])}`
  );
  document.querySelectorAll('[data-answer]').forEach(
    (b) =>
      ((b as HTMLButtonElement).onclick = () => {
        if ((b as HTMLButtonElement).dataset.answer === answer[0]) {
          puzzleStep++;
          renderPuzzle();
        } else
          el('feedback').textContent = 'Esa no parece la causa de la sombra. Inténtalo de nuevo.';
      })
  );
  action('close', closeModal);
}
function talkPlato() {
  mark('plato');
  unlock('mentor', 'plat');
  unlock('idea', 'allegory');
  unlock('idea', 'opinion');
  unlock('memory', 'light');
  modal(
    `<img class="portrait" src="assets/portrait-plat.png" alt="Platón"><div class="character-tag">Platón · Mentor</div><h2>«Conocer exige volver a preguntar»</h2><p>—La caverna es una alegoría de la educación. Las sombras nos recuerdan que nuestras primeras creencias pueden ser insuficientes.</p><p>—Sofía, tu compañero ha comenzado a descubrir lo que existe fuera de la caverna. Aquí concluye el rescate: el prisionero se queda en libertad junto a la salida. Me encontrarás aquí cuando quieras conversar sobre lo que has descubierto.</p><div class="tag-reward"><b>✦ Platón desbloqueado · Nuevos conceptos y recuerdos</b></div>${buttons(['album', 'Ver mis descubrimientos'], ['return-cave', 'Volver a visitar la caverna'], ['map', 'Ver los mundos'])}`,
    'story'
  );
  action('album', () => collection('philosophers'));
  action('return-cave', () => warp('shadows'));
  action('map', atlas);
}
function interactWith(item: Item) {
  gameScene?.faceCharacter?.(item.characterId ?? item.id);
  if (universe?.active) {
    universe.interact(item.id);
    return;
  }
  if (item.type === 'lamp') {
    mark('lamp');
    modal(
      `<div class="eyebrow">DESCUBRIMIENTO</div><h2>Una lámpara encendida</h2><p>Sofía ilumina la caverna. La luz permite distinguir objetos que antes permanecían ocultos.</p>${buttons(['close', 'Seguir explorando'])}`
    );
    action('close', closeModal);
  } else if (item.type === 'door') {
    if (item.id === 'planet-return') {
      returnLegacy();
      return;
    }
    if (item.id === 'gate' && save.level === 'entrance' && !save.flags.lamp) {
      note('Enciende antes tu lámpara.');
      return;
    }
    if (item.id === 'gate' && save.level === 'shadows' && !save.flags.freed) {
      note('Ayuda primero al prisionero.');
      return;
    }
    if (item.to) warp(item.to);
  } else if (item.type === 'warden') talkWarden();
  else if (item.type === 'prisoner') talkPrisoner();
  else if (item.type === 'shadows') {
    if (save.flags.prisoner) puzzleGame();
    else note('Habla primero con el prisionero.');
  } else if (item.type === 'chains') freePrisoner();
  else if (item.type === 'stair') gameScene?.climb?.();
  else if (item.type === 'plato') talkPlato();
  else if (item.type === 'ship') void boardCurrentShip(item);
  else if (item.type === 'philosopher') {
    const id = item.who || 'socr';
    unlock('mentor', id);
    if (id === 'agus') unlock('idea', 'memory');
    if (id === 'desc') unlock('idea', 'doubt');
    if (id === 'fouc') unlock('idea', 'power');
    const p = thinkers.find((x) => x.id === id);
    modal(
      `<img class="portrait" src="assets/${p?.image || 'portrait-socr.png'}"><div class="character-tag">${p?.name || 'Filósofo'}</div><h2>Una nueva pregunta</h2><p>${p?.idea || 'Toda pregunta merece atención.'}</p><p>Este es un escenario de exploración. Su misión completa aún está por desarrollar.</p>${buttons(['close', 'Continuar'])}`
    );
    action('close', closeModal);
  } else
    (modal(
      `<div class="eyebrow">OBJETO DEL ENTORNO</div><h2>${item.label}</h2><p>Los objetos también permiten descubrir cómo vivían y pensaban los habitantes del lugar.</p>${buttons(['close', 'Continuar'])}`
    ),
      action('close', closeModal));
}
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
    control.left = false;
    control.right = false;
    control.jump = false;
    control.axis = 0;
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
    flyTo: flyToWorld,
    cancelShip: () => {
      void leaveShip();
    },
    lift: (id) => gameScene?.rideElevator?.(id),
    legacyMet: (id) => save.met.includes(id),
    editScene: (inside) => openUniversal(inside, true),
    useResource: async (id, asset) => {
      const key = 'library-' + id;
      if (!gameScene.textures.exists(key))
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
      if (index === undefined) legacyAtlas();
      else warp(GALAXY_WORLDS[index].place);
    },
    release: (keep) => {
      for (const key of gameScene?.textures?.getTextureKeys?.() ?? [])
        if (
          key.startsWith('universe-asset-') &&
          ![...keep].some((source) => key === source || key.startsWith(source + '-'))
        )
          gameScene.textures.remove(key);
    },
  });
  await universe.boot();
  const PlanetScene = createPlanetScene({
    legacyTerrainArt: () => universe?.legacyTerrainArt(),
    legacyHostArt: () => universe?.legacyHostArt(),
    board: (item) => {
      void boardCurrentShip(item);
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
    blocked: () => hasModal || shipBusy,
    editing: () => editing,
    axis: () => control.axis || Number(control.right) - Number(control.left),
    mode: () => editorMode,
    conversationPending: (id) =>
      universe?.active ? universe.conversationPending(id) : !save.met.includes('socr'),
    note,
    enter: (place) => warp(place),
    galaxy: atlas,
    collect: (item) => {
      mark('polis:' + item.id);
      modal(
        `<div class="eyebrow">DESCUBRIMIENTO EN LA POLIS</div><h2>${htmlEscape(item.label)}</h2><img class="portrait" src="assets/${ART[item.kind].file}" alt=""><p>Has conservado este objeto en tus descubrimientos. Su ausencia en la superficie también se guarda.</p>${buttons(['close', 'Seguir explorando'])}`
      );
      action('close', closeModal);
    },
    talk: () => {
      if (universe?.meetLegacyHost()) return;
      unlock('mentor', 'socr');
      modal(
        `<img class="portrait" src="assets/portrait-socr.png" alt="Sócrates"><div class="character-tag">Sócrates</div><h2>¿Qué hace justa a una ciudad?</h2><p>—Has dado la vuelta a un mundo, Sofía. Ahora examina una idea: ¿es justo algo solo porque todos lo aceptan?</p>${buttons(['reasons', 'Quiero examinar sus razones.'], ['example', 'Buscaré un contraejemplo.'])}`,
        'story'
      );
      const answer = () => {
        unlock('idea', 'opinion');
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
  class MainScene extends Phaser.Scene {
    combat: PhaserCombat | null = null;
    defeat: SofiaDefeat | null = null;
    escortTrail: TrailFollower | null = null;
    platformBody: PlatformBody | null = null;
    platformAnchor = 0;
    platformRespawn = 0;
    lastPlatformSave = 0;
    followerBody: PlatformBody | null = null;
    entryFalling = false;
    blockedPassage: string | null = null;
    jumpState = createInteriorJump();
    jumpQueued = false;
    lastGroundTap = 0;
    backgroundView: any = null;
    terrainCollider: any = null;
    heldLamp: ReturnType<typeof attachHeldLamp>;
    authoringSource: unknown = null;
    hints: ObjectHints | null = null;
    roomLight: RoomLight | null = null;
    place: Place = 'entrance';
    dataDef: PlaceData = levels.entrance;
    player: any;
    objects: Item[] = [];
    regions: Region[] = [];
    ground: any;
    graphics: any;
    editorLabels: any[] = [];
    propViews: any[] = [];
    cursors: any;
    climbing = false;
    timer = 0;
    companion: any = null;
    follower: Follower | null = null;
    editingStart: { x: number; y: number } | null = null;
    dragItem: Item | null = null;
    destination: number | null = null;
    pending: Item | null = null;
    liftYs: Record<string, number> = {};
    activeLift: { id: string; target: number; x: number } | null = null;
    constructor() {
      super('World');
    }
    init(data: { place?: Place }) {
      this.authoringSource = universe?.world;
      el('properties').innerHTML =
        '<small>Selecciona un elemento para modificar sus propiedades.</small>';
      editUndo = [];
      editRedo = [];
      selection = null;
      selectedRegionStart = null;
      this.editingStart = null;
      this.zoneGesture = null;
      const definition = universe?.getInterior();
      this.place = definition
        ? 'universal'
        : universe?.active
          ? 'polis'
          : Object.hasOwn(levels, data?.place || save.level)
            ? data?.place || save.level
            : 'polis';
      this.dataDef = definition ?? levels[this.place];
      this.defeat = null;
      this.escortTrail = null;
      this.platformBody = null;
      this.followerBody = null;
      this.entryFalling = false;
      this.jumpState = createInteriorJump();
      this.jumpQueued = false;
      this.lastGroundTap = 0;
      this.climbing = false;
      this.liftYs = universe?.liftState() ?? {};
      this.activeLift = null;
      this.companion = null;
      this.follower = null;
      this.roomLight = null;
      this.cancelWalk();
    }
    preload() {
      if (this.place === 'polis') return;
      const tilemap = this.dataDef.tilemap;
      if (tilemap) preloadSofiaDefeat(this as unknown as PhaserRuntime.Scene);
      if (tilemap && !this.cache.json.exists('tiled-' + tilemap.src))
        this.load.json('tiled-' + tilemap.src, tilemap.src);
      preloadSofiaActions(this as unknown as PhaserRuntime.Scene);
      preloadHeldLamp(
        this as unknown as PhaserRuntime.Scene,
        universe?.equipmentSettings()?.lamp.asset
      );
      const items = universe?.active
          ? this.dataDef.items
          : (save.userScenes[this.place]?.items ?? this.dataDef.items),
        mentors = items
          .filter((o) => !o.asset && (o.type === 'philosopher' || o.type === 'plato'))
          .map((o) => (o.type === 'plato' ? 'plat' : (o.who ?? 'socr')));
      for (const item of items)
        if (item.asset && !universe?.active) {
          const a = universe?.resourceArt(item.asset);
          if (a) {
            universe?.legacyResources.add(item.asset);
            if (!this.textures.exists(a.file)) this.load.image(a.file, a.src);
          }
        }
      const imgs = [
        ...Array.from({ length: 8 }, (_, i) => `sofia_${i}.png`),
        ...COMPANION_FRAMES,
        ...(!universe?.active
          ? [...Object.values(ART).map((a) => a.file), ...Object.values(CAVE_PROPS)]
          : items
              .filter((o) => !o.integrated && !o.asset)
              .flatMap((o) => {
                const file = (
                  {
                    warden: CAVE_PROPS.warden,
                    lamp: CAVE_PROPS.lamp,
                    torch: CAVE_PROPS.lamp,
                    shadows: CAVE_PROPS.shadows,
                    chains: CAVE_PROPS.chains,
                    scroll: CAVE_PROPS.scroll,
                    vase: 'polis-vase.png',
                    ship: 'polis-ship.png',
                    door: 'polis-door.png',
                  } as Record<string, string>
                )[o.type];
                return file ? [file] : [];
              })),
        ...mentors.map(castSprite),
        ...mentors.map(castPortrait),
        ...(!universe?.active
          ? [this.dataDef.bg, 'portrait-prisoner.png', 'portrait-warden.png']
          : []),
      ];
      imgs.push('av_sofia.png');
      for (const f of new Set(imgs))
        if (!this.textures.exists(f)) this.load.image(f, runtimeAssetUrl('assets/' + f));
      for (const source of universe?.context?.sources ?? [])
        if (!this.textures.exists(source.key)) this.load.image(source.key, source.url);
    }

    create() {
      if (this.place === 'polis') {
        this.scene.start('Planet');
        return;
      }
      if (changingScene) {
        setChangingScene(false);
        hasModal = false;
      }
      gameScene = this;
      markReady();
      el('editor').hidden = !editing;
      this.ground = null;
      const D = this.dataDef;
      if (universe?.active) {
        hasModal = false;
        el('veil').className = '';
        if (editing) universe.editorTools();
        universe.onInterior();
      } else {
        save.level = this.place;
        if (!save.seen.includes(this.place)) save.seen.push(this.place);
        store();
      }
      const custom = universe?.active ? undefined : save.userScenes[this.place];
      this.objects = JSON.parse(JSON.stringify(custom?.items || D.items));
      if (
        !universe?.active &&
        cavePrevious[this.place] &&
        !this.objects.some((o) => o.id === 'planet-return')
      )
        this.objects.unshift({
          id: 'planet-return',
          type: 'door',
          x: 60,
          y: D.floor,
          label: 'Volver al escenario anterior',
          to: cavePrevious[this.place],
          integrated: true,
          hotspot: {
            x: 60,
            y: ['entrance', 'shadows'].includes(this.place) ? 395 : D.floor,
            w: 120,
            h: 190,
          },
        });
      this.regions = JSON.parse(JSON.stringify(custom?.regions || D.regions));
      const viewport =
        D.viewport ??
        (universe?.active
          ? (universe.world!.viewport ?? { width: 960, height: 540 })
          : { width: 960, height: 540 });
      this.scale.setGameSize(viewport.width, viewport.height);
      this.cameras.main.setViewport(0, 0, viewport.width, viewport.height);
      this.physics.world.setBounds(
        0,
        D.tilemap?.cameraMinY ?? 0,
        D.width,
        (D.height ?? viewport.height) - (D.tilemap?.cameraMinY ?? 0)
      );
      if (D.tilemap) {
        this.backgroundView = drawTiledScene(
          this as unknown as PhaserRuntime.Scene,
          this.cache.json.get('tiled-' + D.tilemap.src),
          (id) => universe!.asset(id).file
        );
      } else {
        const texture = backgroundTexture(
          this as unknown as PhaserRuntime.Scene,
          D.bg,
          D.backgroundGround,
          D.width,
          viewport.height,
          D.floor
        );
        this.backgroundView = this.add
          .image(D.width / 2, viewport.height / 2, texture)
          .setDisplaySize(D.width, viewport.height)
          .setDepth(-60)
          .setScrollFactor(1, 1);
      }
      // El interior comparte la piedra, la paleta y la arquitectura del exterior de la Polis.

      // All surfaces and obstacles are Phaser Arcade Physics static bodies.
      this.regions.forEach((z) => this.attachCollision(z));
      if (D.template === 'elevator' && universe?.active) {
        const art = universe.asset('platform');
        for (const region of this.regions.filter((r) => r.type === 'floor' && r.y < D.floor))
          this.add
            .image(region.x + region.w / 2, region.y, art.file)
            .setOrigin(0.5, 0)
            .setDisplaySize(region.w, 28)
            .setDepth(-5);
      }
      prepareSofia(this as unknown as PhaserRuntime.Scene);
      prepareSofiaActions(this as unknown as PhaserRuntime.Scene);
      this.player = this.physics.add
        .sprite(D.spawn.x, D.tilemap ? D.spawn.y : this.groundAt(D.spawn.x), 'sofia-stable-0')
        .setDepth(20)
        .setOrigin(0.5, 304 / 314)
        .setScale(
          SOFIA_SCALE * (D.tilemap ? D.tilemap.actorHeight / SOFIA_HEIGHT : viewport.height / 540)
        );
      if (D.tilemap) this.defeat = new SofiaDefeat(this.player);
      if (D.entryFall && !editing && !D.tilemap) {
        this.entryFalling = true;
        this.jumpState = {
          airborne: true,
          y: this.groundAt(D.spawn.x) - D.entryFall.height,
          velocity: 0,
          held: false,
        };
        this.player.setY(this.jumpState.y);
      }
      this.player.setCollideWorldBounds(true);
      this.player.setSize(100, 241);
      this.player.setOffset(90, 63);
      this.player.body.allowGravity = false;
      this.player.setMaxVelocity(280, 750);
      if (this.ground && !D.tilemap)
        this.terrainCollider = this.physics.add.collider(
          this.player,
          this.ground,
          undefined,
          (_hero: any, terrain: any) => terrain.getData('regionType') === 'solid'
        );
      if (!universe?.active) {
        const x = legacyArrival ?? save.positions[this.place];
        if (x !== undefined)
          this.player.setPosition(
            Math.max(35, Math.min(D.width - 35, x)),
            this.groundAt(Math.max(35, Math.min(D.width - 35, x)))
          );
        legacyArrival = undefined;
      }
      this.player.setFlipX((D.spawn.facing ?? arrivalFacing(this.player.x, D.width)) === -1);
      this.player.play('sofia-idle');
      this.attachCompanion();
      this.cameras.main.setBounds(
        0,
        D.tilemap?.cameraMinY ?? 0,
        D.width,
        (D.height ?? viewport.height) - (D.tilemap?.cameraMinY ?? 0)
      );
      if (D.tilemap) {
        this.player.setCollideWorldBounds(false);
        this.platformBody = {
          x: this.player.x,
          y: D.entryFall && !editing ? D.spawn.y - D.entryFall.height : this.player.y,
          velocity: 0,
          airborne:
            !editing &&
            (!!D.entryFall ||
              Math.abs(
                supportAt(this.regions, this.player.x, this.player.y, Infinity) - this.player.y
              ) > 2),
          held: false,
        };
        this.player.setY(this.platformBody.y);
        this.jumpState = { ...this.platformBody };
        this.platformAnchor = this.platformBody.airborne
          ? Math.max(560, this.platformBody.y)
          : this.platformBody.y;
        this.cameras.main.stopFollow();
        this.cameras.main.scrollX = Math.max(
          0,
          Math.min(D.width - viewport.width, this.player.x - viewport.width / 2)
        );
        this.cameras.main.scrollY = Math.max(
          this.platformBody.airborne ? 0 : (D.tilemap.cameraMinY ?? 0),
          Math.min((D.height ?? viewport.height) - viewport.height, this.player.y - 560)
        );
      } else this.cameras.main.startFollow(this.player, true, 0.09, 0.09, 0, 28);
      // Arcade finishes its horizontal step after update; align the feet before rendering.
      const settleFeet = () => {
        if (
          this.player?.body &&
          !this.dataDef.tilemap &&
          !editing &&
          !shipBusy &&
          !this.activeLift &&
          !this.climbing &&
          !hasModal
        ) {
          this.player.setY(
            this.jumpState.airborne ? this.jumpState.y : this.groundAt(this.player.x)
          );
          this.player.body.updateFromGameObject();
        }
      };
      this.events.on('postupdate', settleFeet);
      this.events.once('shutdown', () => this.events.off('postupdate', settleFeet));
      if (D.tilemap)
        this.input.on('wheel', (_p: any, _over: any, dx: number, dy: number) => {
          if (!editing) return;
          const c = this.cameras.main;
          c.scrollX = Math.max(0, Math.min(D.width - this.scale.width, c.scrollX + dx));
          c.scrollY = Math.max(0, Math.min((D.height ?? 720) - this.scale.height, c.scrollY + dy));
        });
      this.cursors = this.input.keyboard.createCursorKeys();
      this.propViews = [];
      this.objects.forEach((o) => this.createProp(o));
      this.graphics = this.add.graphics().setDepth(90);
      el('near-hint').hidden = true;
      this.hints = new ObjectHints(
        this as unknown as PhaserRuntime.Scene,
        () => !editing && !hasModal && !shipBusy,
        'itemId',
        (id) => this.objects.find((o) => o.id === id) as Item & { tooltip?: string }
      );
      this.input.on('pointerdown', (p: any) => this.onEditorDown(p));
      this.input.on('pointermove', (p: any) => this.onEditorMove(p));
      this.input.on('pointerup', (p: any, over: any[]) => {
        this.onEditorUp(p);
        this.tap(p, over);
      });
      if (universe?.active) {
        const lighting = universe.world!.interiors[universe.progress.interior!].lighting;
        if (lighting)
          this.roomLight = new RoomLight(
            this as unknown as PhaserRuntime.Scene,
            lighting,
            () => universe!.progress.flags,
            () => ({
              on: universe!.lamp().on,
              radius: universe!.equipmentSettings()!.lamp.radius,
              intensity: universe!.equipmentSettings()!.lamp.intensity,
              focused: universe!.equipmentSettings()!.lamp.focused ?? true,
              facing: this.player.flipX ? -1 : 1,
            })
          );
      }
      this.heldLamp = attachHeldLamp(
        this as unknown as PhaserRuntime.Scene,
        this.player,
        () => universe?.equipmentSettings()?.lamp ?? null,
        () => (universe?.active ? universe.lamp() : { equipped: false, on: false }),
        () => editing || shipBusy || !!this.defeat?.busy
      );
      this.setupCombat();
      hud();
      this.drawEditor();
    }
    setupCombat() {
      this.combat?.destroy();
      this.combat = null;
      if (!universe?.active || !this.dataDef.encounters?.length) return;
      this.combat = new PhaserCombat(
        this as unknown as PhaserRuntime.Scene,
        this.dataDef.encounters,
        {
          hero: () => ({ x: this.player.x, y: this.player.y, facing: this.player.flipX ? -1 : 1 }),
          flags: () => universe!.progress.flags,
          record: (id) => universe!.combatRecord(id),
          asset: (id) => universe!.asset(id).file,
          blocked: () => hasModal || shipBusy || changingScene,
          editing: () => editing,
          floorAt: (x) => this.groundAt(x),
          canMove: (a, b) => canWalkPath(a, b, this.regions, (x) => this.groundAt(x)),
          push: (dx) => {
            if (this.platformBody) {
              this.platformBody.x = Math.max(
                35,
                Math.min(this.dataDef.width - 35, this.platformBody.x + dx)
              );
              this.player.setPosition(this.platformBody.x, this.platformBody.y);
              return;
            }
            const x = Math.max(35, Math.min(this.dataDef.width - 35, this.player.x + dx));
            if (
              !this.jumpState.airborne &&
              canWalkPath(this.player.x, x, this.regions, (v) => this.groundAt(v))
            )
              this.player.setPosition(x, this.groundAt(x));
          },
          checkpoint: (x) => {
            this.cancelWalk();
            this.jumpState = createInteriorJump();
            const y = this.groundAt(x);
            if (this.platformBody)
              Object.assign(this.platformBody, { x, y, velocity: 0, airborne: false, held: false });
            this.player.setVelocity(0, 0).setPosition(x, y).setAlpha(1);
          },
          approach: (x) => {
            this.destination = x;
            this.pending = null;
          },
          begin: (id, ready) => {
            this.cancelWalk();
            universe!.beginCombat(id, ready);
          },
          victory: (id) => universe!.winCombat(id),
          defeat: (id, retry) => universe!.loseCombat(id, retry),
        }
      );
    }
    applyEditorDefinition() {
      if (!universe?.active) return;
      const missing = (universe.context?.sources ?? []).filter((a) => !this.textures.exists(a.key));
      if (missing.length) {
        let failed = false;
        const fail = () => {
          failed = true;
          note('No se pudo cargar el recurso de esta escena.');
        };
        this.load.on('loaderror', fail);
        for (const a of missing) this.load.image(a.key, a.url);
        this.load.once('complete', () => {
          this.load.off('loaderror', fail);
          if (!failed) this.applyEditorDefinition();
        });
        this.load.start();
        return;
      }
      const D = universe.getInterior();
      if (!D) return;
      this.dataDef = D;
      this.authoringSource = universe.world;
      this.objects = structuredClone(D.items);
      this.regions = structuredClone(D.regions);
      const viewport = D.viewport ?? universe.world!.viewport ?? { width: 960, height: 540 };
      this.scale.setGameSize(viewport.width, viewport.height);
      this.cameras.main
        .setViewport(0, 0, viewport.width, viewport.height)
        .setBounds(
          0,
          D.tilemap?.cameraMinY ?? 0,
          D.width,
          (D.height ?? viewport.height) - (D.tilemap?.cameraMinY ?? 0)
        );
      this.physics.world.setBounds(
        0,
        D.tilemap?.cameraMinY ?? 0,
        D.width,
        (D.height ?? viewport.height) - (D.tilemap?.cameraMinY ?? 0)
      );
      if (!D.tilemap) {
        const key = backgroundTexture(
          this as unknown as PhaserRuntime.Scene,
          D.bg,
          D.backgroundGround,
          D.width,
          viewport.height,
          D.floor
        );
        this.backgroundView
          ?.setTexture(key)
          .setPosition(D.width / 2, viewport.height / 2)
          .setDisplaySize(D.width, viewport.height);
      }
      this.terrainCollider?.destroy();
      this.ground?.clear(true, true);
      this.ground?.destroy();
      this.ground = null;
      this.regions.forEach((r) => this.attachCollision(r));
      if (this.ground && !D.tilemap)
        this.terrainCollider = this.physics.add.collider(
          this.player,
          this.ground,
          undefined,
          (_hero: any, terrain: any) => terrain.getData('regionType') === 'solid'
        );
      if (!this.roomLight && D.lighting)
        this.roomLight = new RoomLight(
          this as unknown as PhaserRuntime.Scene,
          D.lighting,
          () => universe!.progress.flags,
          () => ({
            on: universe!.lamp().on,
            radius: universe!.equipmentSettings()!.lamp.radius,
            intensity: universe!.equipmentSettings()!.lamp.intensity,
            focused: universe!.equipmentSettings()!.lamp.focused ?? true,
            facing: this.player.flipX ? -1 : 1,
          })
        );
      this.roomLight?.configure(D.lighting ?? { darkness: 0 });
      this.activeLift = null;
      this.climbing = false;
      this.cancelWalk();
      this.jumpState = createInteriorJump();
      this.redrawProps();
      this.setupCombat();
    }
    attachCollision(z: Region) {
      if (z.type !== 'floor' && z.type !== 'solid') return;
      const rect = this.add
        .rectangle(z.x + z.w / 2, z.y + z.h / 2, z.w, z.h, 0x000000, 0)
        .setVisible(false)
        .setData('regionType', z.type);
      this.physics.add.existing(rect, true);
      if (!this.ground) this.ground = this.physics.add.staticGroup();
      this.ground.add(rect);
    }
    createProp(o: Item) {
      let view: any = null;
      const x = o.x,
        y = this.itemY(o),
        isLift = !!(
          universe?.active &&
          o.behavior &&
          universe.world!.interactions[o.behavior]?.actions.some((a) => a.type === 'lift')
        );
      if (
        (universe?.active && !editing && !universe.isVisible(o.id)) ||
        universe?.isCollected(o.id) ||
        (!universe?.active && save.flags.freed && (o.type === 'prisoner' || o.type === 'chains'))
      )
        return;
      const h = o.hotspot ?? {
        x: o.x,
        y: o.y,
        w: o.type === 'door' ? 130 : 85,
        h:
          o.type === 'door'
            ? 160
            : o.type === 'philosopher' || o.type === 'plato' || o.characterId
              ? SOFIA_HEIGHT * (this.scale.height / 540) * (o.scale ?? 1)
              : 120,
      };
      const zone = this.add
        .zone(h.x, h.y, h.w, h.h)
        .setOrigin(0.5, isLift ? 0.5 : 1)
        .setDepth(40)
        .setData('itemId', o.id)
        .setInteractive({ useHandCursor: true });
      this.propViews.push({ id: o.id, obj: zone });
      if (o.integrated || o.type === 'stair') return;
      const artId = universe?.active ? characterAsset(universe.world!, o) : o.asset;
      if (artId && (universe?.active || universe?.resourceArt(artId))) {
        const a = universe!.active ? universe!.asset(artId) : universe!.resourceArt(artId)!;
        view = animatedProp(this as unknown as PhaserRuntime.Scene, x, y, a).setDepth(14);
      } else if (o.type === 'prisoner') {
        if (!universe?.active && save.flags.freed) return;
        view = makeCompanion(this as unknown as PhaserRuntime.Scene, 108)
          .setPosition(x, y)
          .setDepth(13);
        this.tweens.add({
          targets: view,
          alpha: { from: 0.88, to: 1 },
          repeat: -1,
          yoyo: true,
          duration: 1400,
        });
      } else if (o.type === 'plato' || o.type === 'philosopher') {
        const key = castSprite(o.type === 'plato' ? 'plat' : o.who || 'socr');
        view = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(14);
        view.setScale((SOFIA_HEIGHT * (this.scale.height / 540)) / view.height);
      } else if (o.type === 'warden') {
        view = this.add.image(x, y, CAVE_PROPS.warden).setOrigin(0.5, 1).setDepth(13);
        view.setScale(124 / view.height);
      } else if (o.type === 'lamp' || o.type === 'torch')
        view = this.add
          .image(x, y, CAVE_PROPS.lamp)
          .setOrigin(0.5, 1)
          .setDisplaySize(48, 64)
          .setDepth(14);
      else if (o.type === 'shadows')
        view = this.add
          .image(x, y, CAVE_PROPS.shadows)
          .setOrigin(0.5, 1)
          .setDisplaySize(90, 110)
          .setDepth(14);
      else if (o.type === 'chains') {
        if (!universe?.active && save.flags.freed) return;
        view = this.add
          .image(x - 30, y - 48, CAVE_PROPS.chains)
          .setOrigin(0.5, 1)
          .setDisplaySize(40, 62)
          .setDepth(15);
      } else if (o.type === 'scroll')
        view = this.add
          .image(x, y, CAVE_PROPS.scroll)
          .setOrigin(0.5, 1)
          .setDisplaySize(58, 40)
          .setDepth(15);
      else if (o.type === 'vase')
        view = this.add
          .image(x, y, 'polis-vase.png')
          .setOrigin(0.5, 1)
          .setDisplaySize(42, 55)
          .setDepth(15);
      else if (o.type === 'door' || o.type === 'ship')
        view = this.add
          .image(
            x,
            y,
            o.type === 'ship'
              ? 'polis-ship.png'
              : ['entrance', 'shadows', 'ascent'].includes(this.place)
                ? 'polis-cave.png'
                : 'polis-door.png'
          )
          .setOrigin(0.5, 1)
          .setDisplaySize(o.type === 'ship' ? 115 : 70, o.type === 'ship' ? 130 : 110)
          .setDepth(13);
      if (
        view &&
        o.type === 'door' &&
        artId &&
        universe?.active &&
        universe.world!.assets[artId].animation
      ) {
        const open = gate(universe.world!, universe.progress, o.behavior).allowed;
        view
          .setData('portal-behavior', o.behavior)
          .setData('is-portal', true)
          .setData('portal-open', open)
          .setAlpha(editing || open ? 1 : 0.18);
        if (!open && !editing) view.anims?.stop();
      }
      if (view) {
        view.setData('fixed-facing', !!o.lockFacing);
        if (isLift) view.setOrigin(0.5, 0);
        view.setRotation(((o.rotation ?? 0) * Math.PI) / 180).setFlipX(o.flip ?? false);
        if (o.scale) view.setScale(view.scaleX * o.scale, view.scaleY * o.scale);
        if (o.type === 'philosopher' || o.type === 'plato')
          view.setScale(
            ((this.dataDef.tilemap?.actorHeight ?? SOFIA_HEIGHT * (this.scale.height / 540)) /
              view.height) *
              (o.scale ?? 1)
          );
        this.propViews.push({ id: o.id, obj: view });
      }
    }
    updatePortals() {
      if (!universe?.active || editing) return;
      for (const v of this.propViews) {
        const obj = v.obj;
        if (!obj.getData('is-portal')) continue;
        const open = gate(
          universe.world!,
          universe.progress,
          obj.getData('portal-behavior')
        ).allowed;
        if (open === obj.getData('portal-open')) continue;
        obj.setData('portal-open', open).setAlpha(open ? 1 : 0.18);
        if (open && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
          obj.play(obj.getData('idle-animation'));
        else obj.anims?.stop();
      }
    }
    update(_: number, delta: number) {
      this.timer += delta / 1000;
      if (!this.player) return;
      if (this.defeat?.busy) {
        this.player.setVelocity(0, 0);
        this.roomLight?.update(this.time.now, this.player, editing);
        this.defeat.update(delta / 1000);
        return;
      }
      this.combat?.update(delta / 1000);
      this.updatePortals();
      el('near-hint').hidden = true;
      this.roomLight?.update(this.time.now, this.player, editing);
      if (universe?.active && !hasModal && !editing && !shipBusy && !this.jumpState.airborne)
        universe.sceneEvent(this.player.x);
      this.updateCompanion(delta / 1000);
      if (!editing) this.faceNearbyCharacters();
      if (shipBusy) {
        this.player.setVelocity(0, 0);
        return;
      }
      if (this.platformBody) {
        this.updatePlatforms(delta / 1000);
        return;
      }
      if (this.entryFalling && !editing && !hasModal) {
        const fall = stepInteriorJump(
          this.jumpState,
          false,
          this.groundAt(this.player.x),
          delta / 1000,
          (SOFIA_HEIGHT * this.scale.height) / 540
        );
        this.cancelWalk();
        this.player.setVelocity(0, 0).setY(fall.y).play('sofia-fall', true);
        if (!fall.airborne) {
          this.entryFalling = false;
          universe?.rememberInterior(this.player.x, this.player.flipX ? -1 : 1);
        }
        return;
      }
      if (this.activeLift && !editing && !hasModal) {
        const lift = this.activeLift,
          previous = this.liftYs[lift.id] ?? this.dataDef.floor,
          step = 100 * Math.min(delta / 1000, 0.05),
          y =
            previous +
            Math.sign(lift.target - previous) * Math.min(Math.abs(lift.target - previous), step);
        this.liftYs[lift.id] = y;
        this.player.setVelocity(0, 0).setPosition(lift.x, y).play('sofia-idle', true);
        const region = this.regions.find((r) => r.id === lift.id);
        if (!region) {
          this.activeLift = null;
          return;
        }
        for (const v of this.propViews.filter((v) => {
          const item = this.objects.find((o) => o.id === v.id);
          return (
            item?.behavior &&
            universe?.active &&
            universe.world!.interactions[item.behavior]?.actions.some(
              (a) => a.type === 'lift' && a.target === lift.id
            )
          );
        }))
          v.obj.setPosition(region.x + region.w / 2, y);
        if (Math.abs(y - lift.target) < 0.1) {
          this.activeLift = null;
          universe?.rememberLift(lift.id, y);
        }
        return;
      }
      if (editing) {
        this.player.setVelocityX(0);
        this.player.play('sofia-idle', true);
        this.cancelWalk();
        return;
      }
      if (hasModal || this.climbing) {
        this.player.setVelocityX(0);
        this.player.play('sofia-idle', true);
        this.cancelWalk();
        return;
      }
      const pressed = control.jump || this.jumpQueued;
      this.jumpQueued = false;
      if (pressed) this.cancelWalk();
      const manual =
        control.axis ||
        Number(control.right || this.cursors?.right?.isDown) -
          Number(control.left || this.cursors?.left?.isDown);
      if (manual) this.cancelWalk();
      if (
        !this.jumpState.airborne &&
        this.pending &&
        Math.abs(this.player.x - this.itemX(this.pending)) < this.pendingDistance() &&
        Math.abs(this.player.y - this.itemY(this.pending)) < 90
      ) {
        const item = this.pending;
        this.cancelWalk();
        this.player.setVelocityX(0);
        interactWith(item);
        return;
      }
      const axis =
        manual ||
        (this.destination === null
          ? 0
          : toward(this.player.x, this.destination, 220, delta / 1000));
      if (!axis && this.destination !== null) this.cancelWalk();

      let vx = axis * 220;
      if (
        !this.jumpState.airborne &&
        !pressed &&
        !canWalkPath(
          this.player.x,
          this.player.x + vx * Math.min(delta / 1000, 0.05),
          this.regions,
          (x) => this.groundAt(x)
        )
      ) {
        vx = 0;
        this.cancelWalk();
      }
      if (universe?.active && !this.jumpState.airborne) {
        const passage = crossingPassage(
          this.objects.filter((o) => universe!.isVisible(o.id)),
          this.player.x,
          this.player.x + vx * Math.min(delta / 1000, 0.05),
          this.player.y,
          (x) => this.groundAt(x)
        );
        if (passage) {
          const status = universe.passageStatus(passage.id);
          if (status.allowed) {
            this.cancelWalk();
            this.player.setVelocity(0, 0);
            universe.interact(passage.id);
            return;
          }
          vx = 0;
          this.cancelWalk();
          if (this.blockedPassage !== passage.id)
            note(status.text ?? 'Este camino aún está bloqueado. Consulta Objetivos.');
          this.blockedPassage = passage.id;
        } else if (this.blockedPassage) {
          const blocked = this.objects.find((o) => o.id === this.blockedPassage);
          if (!blocked || Math.abs(this.player.x - blocked.x) > 90) this.blockedPassage = null;
        }
      }
      const jump = stepInteriorJump(
        this.jumpState,
        pressed,
        this.groundAt(this.player.x),
        delta / 1000,
        (SOFIA_HEIGHT * this.scale.height) / 540
      );
      this.player.setVelocity(vx, 0);
      this.player.setY(jump.y);
      if (vx) this.player.setFlipX(vx < 0);
      this.player.play(
        jump.airborne
          ? jump.velocity < -55
            ? 'sofia-rise'
            : jump.velocity > 55
              ? 'sofia-fall'
              : 'sofia-apex'
          : vx
            ? 'sofia-walk'
            : 'sofia-idle',
        true
      );
      const nearby = this.closest(),
        hint = nearby && universe?.collectionHint(nearby.id);
      el('near-hint').hidden = !hint;
      el('near-hint').textContent = hint ?? '';
      if (this.timer % 1.5 < 0.02 && Math.abs(this.player.body.velocity.x) > 0) {
        if (universe?.active) universe.rememberInterior(this.player.x, this.player.flipX ? -1 : 1);
        else {
          save.level = this.place;
          save.positions[this.place] = this.player.x;
          store();
        }
      }
    }
    updatePlatforms(dt: number) {
      const s = this.platformBody!,
        D = this.dataDef,
        c = D.tilemap!;
      this.player.setVelocity(0, 0);
      if (editing || hasModal || this.climbing) {
        s.x = this.player.x;
        s.y = this.player.y;
        this.player.play('sofia-idle', true);
        return;
      }
      const pressed = control.jump || this.jumpQueued;
      this.jumpQueued = false;
      if (pressed) this.cancelWalk();
      const manual =
        control.axis ||
        Number(control.right || this.cursors?.right?.isDown) -
          Number(control.left || this.cursors?.left?.isDown);
      if (manual) this.cancelWalk();
      if (
        !s.airborne &&
        this.pending &&
        Math.abs(s.x - this.itemX(this.pending)) < this.pendingDistance() &&
        Math.abs(s.y - this.itemY(this.pending)) < 100
      ) {
        const item = this.pending;
        this.cancelWalk();
        interactWith(item);
        return;
      }
      const axis =
        manual || (this.destination === null ? 0 : toward(s.x, this.destination, c.speed, dt));
      if (!axis && this.destination !== null) this.cancelWalk();
      if (!s.airborne && universe?.active) {
        const passage = crossingPassage(
          this.objects.filter((o) => universe!.isVisible(o.id)),
          s.x,
          s.x + axis * c.speed * Math.min(dt, 0.05),
          s.y,
          (x) => this.groundAt(x)
        );
        if (passage) {
          const status = universe.passageStatus(passage.id);
          if (status.allowed) {
            this.cancelWalk();
            universe.interact(passage.id);
            return;
          } else {
            if (this.blockedPassage !== passage.id) note(status.text ?? 'Camino bloqueado.');
            this.blockedPassage = passage.id;
            return;
          }
        }
      }
      const wasAirborne = s.airborne,
        wasHeld = s.held;
      stepPlatforms(s, axis, pressed, dt, this.regions, {
        ...platformSettings,
        ...c,
        width: D.width,
        height: D.height ?? 720,
      });
      if (this.escortTrail && (axis || wasAirborne || s.airborne || wasHeld !== pressed))
        recordTrail(this.escortTrail, { axis, pressed, dt, at: this.time.now });
      this.jumpState = { y: s.y, velocity: s.velocity, airborne: s.airborne, held: s.held };
      this.player.setPosition(s.x, s.y);
      if (axis) this.player.setFlipX(axis < 0);
      this.player.play(
        s.airborne
          ? s.velocity < -55
            ? 'sofia-rise'
            : s.velocity > 55
              ? 'sofia-fall'
              : 'sofia-apex'
          : axis
            ? 'sofia-walk'
            : 'sofia-idle',
        true
      );
      if (!s.airborne) this.platformAnchor = s.y;
      const cam = this.cameras.main,
        v = { x: cam.scrollX, y: cam.scrollY };
      platformCamera(
        v,
        s,
        this.platformAnchor,
        this.scale,
        { width: D.width, height: D.height ?? 720, floor: D.floor, minY: c.cameraMinY },
        dt
      );
      cam.setScroll(v.x, v.y);
      const danger = this.regions.some(
        (r) =>
          r.hazard && s.x + 18 > r.x && s.x - 18 < r.x + r.w && s.y > r.y && s.y - 95 < r.y + r.h
      );
      if ((danger || s.y > (D.height ?? 720) + 100) && this.time.now > this.platformRespawn) {
        this.cancelWalk();
        this.player.setY(Math.min(s.y, this.cameras.main.scrollY + this.scale.height - 24));
        this.defeat!.begin(() => {
          this.platformRespawn = this.time.now + 1000;
          Object.assign(s, {
            x: D.spawn.x,
            y: D.spawn.y,
            velocity: 0,
            airborne: false,
            held: false,
          });
          if (this.escortTrail) {
            this.escortTrail = createTrailFollower(s, this.player.flipX ? -1 : 1);
            this.followerBody = this.escortTrail.body;
          }
          this.player.setPosition(s.x, s.y).play('sofia-idle');
          this.jumpState = { ...s };
          this.platformAnchor = s.y;
          this.cameras.main.setScroll(
            Math.max(0, s.x - this.scale.width / 2),
            Math.max(c.cameraMinY ?? 0, s.y - 560)
          );
          this.input.keyboard.resetKeys();
          control.axis = 0;
          control.left = false;
          control.right = false;
          control.jump = false;
          this.jumpQueued = false;
        });
        return;
      }
      for (const item of this.objects)
        if (
          item.collectOnTouch &&
          universe?.active &&
          !universe.isCollected(item.id) &&
          Math.abs(s.x - item.x) < 42 &&
          Math.abs(s.y - 55 - (item.y - 16)) < 80
        ) {
          universe.interact(item.id);
          break;
        }
      if (this.time.now - this.lastPlatformSave > 700 && !s.airborne) {
        this.lastPlatformSave = this.time.now;
        universe?.rememberInterior(s.x, this.player.flipX ? -1 : 1, s.y);
      }
    }
    selectForEdit(id: string) {
      const index = this.objects.findIndex((o) => o.id === id);
      if (index >= 0) {
        selection = { kind: 'item', index };
        this.showProps();
        this.drawEditor();
      }
    }
    speakingCharacter: string | undefined;
    conversationTargets() {
      const targets = this.objects
        .filter(
          (o) =>
            (o.characterId || ['philosopher', 'plato', 'prisoner', 'warden'].includes(o.type)) &&
            !(save.flags.freed && !universe?.active && o.type === 'prisoner') &&
            (!universe?.active || universe.isVisible(o.id))
        )
        .flatMap((o) => {
          const view = this.propViews.find(
            (v) => v.id === o.id && (v.obj.type === 'Image' || v.obj.type === 'Sprite')
          )?.obj;
          return view && (!this.roomLight || this.roomLight.visibleAt(view.x, view.y, this.player))
            ? [
                {
                  id: o.id,
                  characterId: o.characterId,
                  name: o.label,
                  pending: universe?.active
                    ? universe.conversationPending(o.id)
                    : o.type === 'prisoner'
                      ? !save.flags.prisoner
                      : o.type === 'warden'
                        ? !save.flags.caveKey
                        : o.type === 'plato'
                          ? !save.flags.plato
                          : !save.met.includes(o.who ?? 'socr'),
                  view,
                },
              ]
            : [];
        });
      const c = universe?.active ? universe.companion() : null;
      if (c && this.companion)
        targets.push({
          id: 'companion',
          characterId: c.characterId,
          name: c.name,
          pending: universe!.conversationPending('companion'),
          view: this.companion,
        });
      return [...targets, ...(this.combat?.conversationTargets() ?? [])];
    }
    approachCharacter(id: string) {
      if (editing || hasModal || shipBusy) return;
      if (id === 'companion') {
        universe?.talkCompanion();
        return;
      }
      const item = this.objects.find((o) => o.id === id);
      if (item) {
        this.destination = this.itemX(item);
        this.pending = item;
      }
    }
    faceCharacter(id: string) {
      this.speakingCharacter = id;
      if (this.combat?.faceCharacter(id)) return;
      const companion = universe?.active ? universe.companion() : null;
      if (companion?.characterId === id && this.companion) {
        this.companion.setFlipX(this.player.x < this.companion.x);
        if (this.follower) this.follower.facing = this.player.x < this.companion.x ? -1 : 1;
        this.player.setFlipX(this.companion.x < this.player.x);
        return;
      }
      const item = this.objects.find((o) => o.characterId === id || o.id === id);
      if (!item) return;
      const view = this.propViews.find(
        (v) => v.id === item.id && (v.obj.type === 'Image' || v.obj.type === 'Sprite')
      )?.obj;
      if (!view) return;
      if (!view.getData('fixed-facing'))
        view.setFlipX(facingFlip(this.player.x - view.x, view.flipX));
      this.player.setFlipX(facingFlip(view.x - this.player.x, this.player.flipX));
    }
    private faceNearbyCharacters() {
      for (const item of this.objects.filter(
        (o) => o.characterId || ['philosopher', 'plato', 'prisoner', 'warden'].includes(o.type)
      )) {
        const view = this.propViews.find(
          (v) => v.id === item.id && (v.obj.type === 'Image' || v.obj.type === 'Sprite')
        )?.obj;
        if (view && !view.getData('fixed-facing') && Math.abs(view.x - this.player.x) < 350)
          view.setFlipX(facingFlip(this.player.x - view.x, view.flipX));
      }
    }
    closest(): Item | null {
      const p = this.player;
      let found: Item | null = null,
        dist = 125,
        allowed = false;
      for (const item of this.objects) {
        if (
          universe?.isCollected(item.id) ||
          (universe?.active && !universe.isVisible(item.id)) ||
          (this.roomLight && !this.roomLight.visibleAt(this.itemX(item), this.itemY(item), p))
        )
          continue;
        if (
          !universe?.active &&
          save.flags.freed &&
          (item.type === 'prisoner' || item.type === 'chains')
        )
          continue;
        if (Math.abs(this.itemY(item) - p.y) > 90) continue;
        const d = Math.abs(this.itemX(item) - p.x) + Math.abs(this.itemY(item) - p.y) * 0.35;
        const valid =
          !universe?.active || gate(universe.world!, universe.progress, item.behavior).allowed;
        if (d < 125 && ((valid && !allowed) || (valid === allowed && d < dist))) {
          dist = d;
          found = item;
          allowed = valid;
        }
      }
      return found;
    }
    interact() {
      if (
        this.defeat?.busy ||
        editing ||
        hasModal ||
        shipBusy ||
        this.climbing ||
        this.jumpState.airborne
      )
        return;
      if (this.combat?.requestInteraction()) return;
      const near = this.closest();
      if (near) interactWith(near);
      else note('Acércate a una persona, objeto o puerta.');
    }
    cancelWalk() {
      this.destination = null;
      this.pending = null;
    }
    tap(p: any, over: any[]) {
      if (this.defeat?.busy) return;
      if (p.downElement !== this.game.canvas || p.upElement !== this.game.canvas) return;
      if (this.hints?.consume()) return;
      if (editing || hasModal || shipBusy || p.button > 0) return;
      if (p.downY - p.y > 40 && Math.abs(p.downX - p.x) < 100 && p.getDuration() < 650) {
        this.jumpQueued = true;
        this.cancelWalk();
        return;
      }
      if (over.some((v) => v.getData('combatEnemy'))) return;
      if (over.some((v) => v.getData('itemId') === 'companion')) {
        universe?.talkCompanion();
        return;
      }
      const event = p.event?.changedTouches?.[0] ?? p.event,
        screen =
          typeof event?.clientX === 'number'
            ? canvasPoint(
                { x: event.clientX, y: event.clientY },
                this.game.canvas.getBoundingClientRect(),
                this.scale
              )
            : p;
      const point = this.cameras.main.getWorldPoint(screen.x, screen.y),
        zoneId = hitZone(
          point,
          this.propViews
            .filter((v) => v.obj.type === 'Zone')
            .map((v) => ({ id: v.id, ...v.obj.getBounds() }))
        );
      const item =
        this.objects.find((o) => o.id === zoneId) ??
        over.map((v) => this.objects.find((o) => o.id === v.getData('itemId'))).find(Boolean);
      if (!item) {
        const now = this.time.now;
        if (now - this.lastGroundTap < 320 && this.lastGroundTap > 0) {
          this.jumpQueued = true;
          this.lastGroundTap = 0;
        } else this.lastGroundTap = now;
      }
      this.destination = Math.max(
        35,
        Math.min(this.dataDef.width - 35, item ? this.itemX(item) : point.x)
      );
      this.pending = item ?? null;
    }
    climb() {
      if (this.place === 'ascent') {
        this.pending = null;
        this.destination = 1360;
      }
    }
    escortPrisoner() {
      if (universe?.active) return !!universe.companion();
      return (
        Boolean(save.flags.freed) &&
        !save.flags.caveCompleted &&
        !save.flags.plato &&
        ['shadows', 'ascent'].includes(this.place)
      );
    }
    itemX(item: Item) {
      return item.x;
    }
    itemY(item: Item) {
      if (this.dataDef.tilemap) return item.y;
      const action =
        universe?.active && item.behavior
          ? universe.world!.interactions[item.behavior]?.actions.find((a) => a.type === 'lift')
          : undefined;
      return action && 'target' in action && !editing
        ? (this.liftYs[action.target] ?? item.y)
        : universe?.active && !item.characterId && !editing
          ? this.groundAt(item.x)
          : item.y;
    }
    pendingDistance() {
      if (this.pending?.type === 'door' && universe?.world?.journey) return 30;
      const b =
        this.pending?.behavior && universe?.active
          ? universe.world!.interactions[this.pending.behavior]
          : undefined;
      return b?.actions.some((a) => a.type === 'lift')
        ? 10
        : this.pending &&
            (this.pending.characterId ||
              ['philosopher', 'plato', 'prisoner', 'warden'].includes(this.pending.type))
          ? 110
          : 75;
    }
    attachCompanion() {
      if (this.companion || !this.escortPrisoner()) return;
      this.companion = makeCompanion(
        this as unknown as PhaserRuntime.Scene,
        this.dataDef.tilemap?.actorHeight ?? (SOFIA_HEIGHT * this.scale.height) / 540
      );
      const direction = this.player.flipX ? -1 : 1;
      this.follower = {
        x: this.player.x - direction * 65,
        y: this.player.y,
        lift: 0,
        velocity: 0,
        moving: false,
        facing: direction,
      };
      this.companion
        .setPosition(this.follower.x, this.follower.y)
        .setFlipX(direction < 0)
        .setInteractive({ useHandCursor: true })
        .setData('itemId', 'companion')
        .setData(
          'characterId',
          universe?.active ? universe.companion()?.characterId : 'legacy-prisoner'
        );
      if (universe?.active) {
        this.companion.setAlpha(0);
        this.tweens.add({ targets: this.companion, alpha: 1, duration: 450 });
      }
    }
    groundAt(x: number) {
      if (this.dataDef.tilemap)
        return supportAt(
          this.regions,
          x,
          this.player?.y ?? this.dataDef.spawn.y,
          this.dataDef.floor
        );
      return templateGround({ floor: this.dataDef.floor, regions: this.regions }, x, this.liftYs);
    }
    rideElevator(id: string) {
      const r = this.regions.find((z) => z.id === id && z.type === 'elevator');
      if (!r) {
        note('No existe ese ascensor.');
        return;
      }
      const y = this.liftYs[id] ?? this.dataDef.floor;
      if (Math.abs(this.player.y - y) > 80) {
        note('La plataforma está en otro nivel.');
        return;
      }
      if (this.player.x < r.x + 3 || this.player.x > r.x + r.w - 3) {
        this.destination = r.x + r.w / 2;
        this.pending =
          this.objects.find(
            (o) =>
              o.behavior &&
              universe?.world?.interactions[o.behavior]?.actions.some(
                (a) => a.type === 'lift' && a.target === id
              )
          ) ?? null;
        return;
      }
      this.cancelWalk();
      this.activeLift = {
        id,
        target: Math.abs(y - r.y) < 2 ? this.dataDef.floor : r.y,
        x: this.player.x,
      };
      closeModal();
    }

    updateCompanion(dt: number) {
      if (!this.escortPrisoner()) {
        this.companion?.destroy();
        this.companion = null;
        this.follower = null;
        this.escortTrail = null;
        this.followerBody = null;
        return;
      }
      this.attachCompanion();
      this.companion?.setVisible(!editing);
      if (!this.follower) return;
      if (this.platformBody) {
        const c = this.dataDef.tilemap!;
        this.escortTrail ??= createTrailFollower(this.platformBody, this.player.flipX ? -1 : 1);
        const t = this.escortTrail;
        this.followerBody = t.body;
        if (!editing && !hasModal)
          followTrail(t, this.platformBody, this.time.now, dt, this.regions, {
            ...platformSettings,
            ...c,
            width: this.dataDef.width,
            height: this.dataDef.height ?? 720,
          });
        this.follower.x = t.body.x;
        this.follower.y = t.body.y;
        this.follower.facing = t.facing;
        this.follower.moving = t.moving;
        this.companion.setPosition(t.body.x, t.body.y).setVisible(!editing);
        if (!hasModal) this.companion.setFlipX(t.facing < 0);
        this.companion.play(
          t.moving && !hasModal && !editing ? 'companion-walk' : 'companion-idle',
          true
        );
        return;
      }
      if (!editing && !hasModal)
        followSide(
          this.follower,
          this.player.x,
          this.player.flipX ? -1 : 1,
          (x) => this.groundAt(x),
          dt,
          false
        );
      this.companion
        .setPosition(this.follower.x, this.follower.y)
        .setFlipX(this.follower.facing < 0);
      this.companion.play(
        this.follower.moving && !hasModal && !editing ? 'companion-walk' : 'companion-idle',
        true
      );
    }

    // Editor: the game uses world-space coords and exports editable level data as JSON.
    snapshot() {
      editRedo = [];
      editUndo.push({
        items: JSON.parse(JSON.stringify(this.objects)),
        regions: JSON.parse(JSON.stringify(this.regions)),
      });
      if (editUndo.length > 30) editUndo.shift();
    }
    saveEdit() {
      for (const r of this.regions) {
        const o = r.objectId ? this.objects.find((o) => o.id === r.objectId) : undefined;
        if (o) {
          o.x = r.x + r.w / 2;
          o.y = r.y + r.h;
          o.hotspot = { x: o.x, y: o.y, w: r.w, h: r.h };
        }
      }
      if (universe?.active) {
        if (!universe.saveInterior(this.objects, this.regions)) {
          const original = universe.getInterior()!;
          this.objects = original.items;
          this.regions = original.regions;
          selection = null;
          el('properties').innerHTML = 'Selecciona un elemento para modificar sus propiedades.';
          this.redrawProps();
          this.drawEditor();
          return false;
        }
        return true;
      }
      save.userScenes[this.place] = {
        items: JSON.parse(JSON.stringify(this.objects)),
        regions: JSON.parse(JSON.stringify(this.regions)),
      };
      store();
    }
    undoEdit() {
      const prev = editUndo.pop();
      if (!prev) {
        note('No hay cambios para deshacer');
        return;
      }
      editRedo.push(structuredClone({ items: this.objects, regions: this.regions }));
      this.objects = prev.items;
      this.regions = prev.regions;
      selection = null;
      el('properties').innerHTML = 'Selecciona un elemento para modificar sus propiedades.';
      this.saveEdit();
      this.redrawProps();
      this.drawEditor();
    }
    redrawProps() {
      this.propViews.forEach((v) => v.obj.destroy());
      this.propViews = [];
      this.objects.forEach((o) => this.createProp(o));
    }
    exportEdit() {
      this.saveEdit();
      if (universe?.active) {
        universe.exportWorld();
        return;
      }
      const blob = new Blob(
        [
          JSON.stringify(
            {
              scene: this.place,
              items: this.objects,
              regions: this.regions,
              resources: universe?.resourcesFor(this.objects),
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sofia-${this.place}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      note('Nivel exportado a JSON');
    }
    redoEdit() {
      const next = editRedo.pop();
      if (!next) {
        note('No hay cambios para rehacer');
        return;
      }
      editUndo.push(structuredClone({ items: this.objects, regions: this.regions }));
      this.objects = next.items;
      this.regions = next.regions;
      selection = null;
      this.saveEdit();
      this.redrawProps();
      this.drawEditor();
      el('properties').innerHTML = 'Selecciona un elemento para modificar sus propiedades.';
    }
    deleteSelected() {
      if (!selection) return;
      this.snapshot();
      if (selection.kind === 'item') this.objects.splice(selection.index, 1);
      else {
        const r = this.regions[selection.index];
        if (r.objectId) this.objects = this.objects.filter((o) => o.id !== r.objectId);
        this.regions.splice(selection.index, 1);
      }
      selection = null;
      this.saveEdit();
      this.redrawProps();
      this.drawEditor();
      el('properties').innerHTML = '<small>Elemento eliminado.</small>';
    }
    private zoneGesture: {
      index: number;
      handle: ZoneHandle;
      start: { x: number; y: number };
      original: Region;
    } | null = null;
    editorPoint(p: any) {
      const pt = this.cameras.main.getWorldPoint(p.x, p.y);
      return { x: Math.round(pt.x), y: Math.round(pt.y) };
    }
    cancelEditorGesture() {
      selectedRegionStart = null;
      if (this.zoneGesture) {
        this.regions[this.zoneGesture.index] = this.zoneGesture.original;
        this.zoneGesture = null;
      }
      this.editingStart = null;
      this.drawEditor();
    }
    onEditorDown(p: any) {
      if (!editing || p.downElement !== this.game.canvas) return;
      const { x, y } = this.editorPoint(p);
      if (editorMode === 'select' && selection?.kind === 'region') {
        const r = this.regions[selection.index],
          handle = r && handleAt(r, x, y, 14 / this.cameras.main.zoom);
        if (handle) {
          this.snapshot();
          this.zoneGesture = {
            index: selection.index,
            handle,
            start: { x, y },
            original: {
              ...r,
              ...(r.type === 'stairs' ? { bottom: r.bottom ?? this.dataDef.floor } : {}),
            },
          };
          return;
        }
      }

      if (editorMode === 'object') {
        this.snapshot();
        const token = (el('object-kind') as HTMLSelectElement).value,
          characterId = token.startsWith('character:') ? token.slice(10) : undefined,
          asset = characterId
            ? universe!.world!.characters![characterId].spriteId
            : token.startsWith('asset:')
              ? token.slice(6)
              : undefined,
          kind = asset
            ? universe?.active
              ? universe.world!.assets[asset].kind
              : universe!.libraryAssets[asset].kind
            : undefined,
          type = (
            asset
              ? kind === 'philosopher'
                ? 'philosopher'
                : kind === 'door'
                  ? 'door'
                  : 'scroll'
              : token
          ) as ItemType;
        const item: Item = {
          id: 'object-' + crypto.randomUUID(),
          type,
          x,
          y,
          label:
            (el('object-name') as HTMLInputElement).value.trim() ||
            (characterId
              ? universe!.world!.characters![characterId].name.slice(0, 140)
              : asset
                ? ((universe?.active
                    ? universe.world!.assets[asset].label
                    : universe!.libraryAssets[asset].label) ?? asset)
                : type),
          ...(asset ? { asset } : {}),
          ...(characterId ? { characterId } : {}),
        };
        if (characterId) {
          item.instanceId = item.id;
          item.y = this.groundAt(x);
        }
        this.objects.push(item);
        selection = { kind: 'item', index: this.objects.length - 1 };
        this.saveEdit();
        this.redrawProps();
        this.drawEditor();
        this.showProps();
        editorMode = 'select';
        window.dispatchEvent(new CustomEvent('sofia-editor-placed'));
        this.drawEditor();
        return;
      }
      if (editorMode === 'zone') {
        selectedRegionStart = { x, y };
        return;
      }
      selection = null;
      if (!regionsOnly)
        this.objects.forEach((o, i) => {
          const h = o.hotspot,
            view = this.propViews.find((v) => v.id === o.id && v.obj.type === 'Image')?.obj;
          const inside = h
            ? x >= h.x - h.w / 2 && x <= h.x + h.w / 2 && y >= h.y - h.h && y <= h.y
            : !!view?.getBounds().contains(x, y);
          if (inside) selection = { kind: 'item', index: i };
        });
      if (!selection) {
        const index = smallestZone(this.regions, x, y);
        if (index >= 0) selection = { kind: 'region', index };
      }
      if (selection) {
        this.editingStart = { x, y };
        this.snapshot();
        if (selection.kind === 'region') {
          const r = this.regions[selection.index];
          this.zoneGesture = {
            index: selection.index,
            handle: 'move',
            start: { x, y },
            original: {
              ...r,
              ...(r.type === 'stairs' ? { bottom: r.bottom ?? this.dataDef.floor } : {}),
            },
          };
        }
        this.showProps();
        this.drawEditor();
      }
    }

    onEditorMove(p: any) {
      if (!editing) return;
      const { x, y } = this.editorPoint(p);
      if (p.isDown && this.zoneGesture) {
        const z = this.zoneGesture;
        Object.assign(
          this.regions[z.index],
          transformZone(
            z.original,
            z.handle,
            x - z.start.x,
            y - z.start.y,
            this.dataDef.width,
            this.dataDef.height ?? this.scale.height
          )
        );
        this.drawEditor();
        return;
      }
      if (p.isDown && editorMode === 'select' && selection?.kind === 'item') {
        const o = this.objects[selection.index];
        if (o && this.editingStart) {
          const dx = x - this.editingStart.x,
            dy = y - this.editingStart.y;
          if (o.hotspot) {
            o.hotspot.x += dx;
            o.hotspot.y += dy;
          }
          o.x += dx;
          o.y += dy;
          this.editingStart = { x, y };
          this.redrawProps();
          this.drawEditor();
        }
      } else if (p.isDown && selectedRegionStart) {
        this.drawEditor(x, y);
      }
    }
    onEditorUp(p: any) {
      if (!editing) return;
      if (p.upElement !== this.game.canvas) {
        this.cancelEditorGesture();
        return;
      }
      const { x, y } = this.editorPoint(p);
      if (this.zoneGesture) {
        this.zoneGesture = null;
        this.editingStart = null;
        this.saveEdit();
        this.showProps();
        this.drawEditor();
        return;
      }
      if (selectedRegionStart) {
        this.snapshot();
        const start = selectedRegionStart;
        selectedRegionStart = null;
        if (Math.hypot(x - start.x, y - start.y) < 8) {
          this.drawEditor();
          return;
        }
        const z: Region = {
          id: 'zone_' + Date.now(),
          type: (el('zone-kind') as HTMLSelectElement).value as RegionType,
          x: Math.min(start.x, x),
          y: Math.min(start.y, y),
          w: Math.max(12, Math.abs(x - start.x)),
          h: Math.max(12, Math.abs(y - start.y)),
        };
        if (z.type === 'stairs') z.bottom = z.y + z.h;
        const index = z.type === 'floor' ? 0 : this.regions.length;
        this.regions.splice(index, 0, z);
        selection = { kind: 'region', index };
        editorMode = 'select';
        window.dispatchEvent(new CustomEvent('sofia-editor-placed'));
        this.saveEdit();
        this.showProps();
        this.drawEditor();
      } else if (selection) {
        this.editingStart = null;
        this.saveEdit();
        this.showProps();
        this.drawEditor();
      }
    }
    drawEditor(currentX?: number, currentY?: number) {
      if (!this.graphics) return;
      const status = document.getElementById('scene-edit-status');
      if (status)
        status.textContent =
          'Modo edición · ' +
          (editorMode === 'zone'
            ? 'Dibujando ' + zoneName((el('zone-kind') as HTMLSelectElement).value)
            : editorMode === 'object'
              ? 'Colocando objeto / NPC'
              : 'Seleccionar' + (regionsOnly ? ' zonas' : ''));
      const list = document.getElementById('scene-zone-list') as HTMLSelectElement | null;
      if (list) {
        setEditorChoices(list, [
          { value: '', label: 'Selecciona una zona' },
          ...this.regions.map((r) => ({ value: r.id, label: zoneName(r.type) + ' · ' + r.id })),
        ]);
        list.value = selection?.kind === 'region' ? (this.regions[selection.index]?.id ?? '') : '';
      }
      el('editor').dataset.selectionLabel =
        selection?.kind === 'item'
          ? (this.objects[selection.index]?.label ?? 'Objeto')
          : selection?.kind === 'region'
            ? zoneName(this.regions[selection.index]?.type ?? '')
            : 'Sin selección';
      el('editor').dataset.selectedObject =
        selection?.kind === 'item' ? (this.objects[selection.index]?.id ?? '') : '';
      el('edit-help').textContent =
        'Para añadir: elige un recurso, pulsa Añadir objeto / NPC arriba y toca una vez el escenario. Volverás a Seleccionar. Elimina la selección desde la barra superior; Deshacer permite recuperarla.';
      const g = this.graphics;
      g.clear();
      this.editorLabels.forEach((label) => label.destroy());
      this.editorLabels = [];
      if (!editing) return;
      setEditorChoices(
        el('object-kind') as HTMLSelectElement,
        universe?.active
          ? universe.context!.palette.map((a) => ({
              value:
                'characterId' in a && a.characterId
                  ? 'character:' + a.characterId
                  : 'asset:' + a.id,
              label: a.label,
            }))
          : [
              ...['vase', 'scroll', 'torch', 'door', 'philosopher'].map((value, i) => ({
                value,
                label: ['Cántaro', 'Pergamino', 'Lámpara', 'Puerta', 'Filósofo'][i],
              })),
              ...(universe?.legacyPalette() ?? []).map((a) => ({
                value:
                  'characterId' in a && a.characterId
                    ? 'character:' + a.characterId
                    : 'asset:' + a.id,
                label: a.label,
              })),
            ]
      );
      const colors: Record<RegionType, number> = {
        floor: 0x54eaa5,
        solid: 0xed7085,
        stairs: 0xba85ed,
        door: 0x8fd4ff,
        water: 0x75cfe7,
        dialogue: 0xffc27d,
        event: 0xf4a8d6,
        elevator: 0x75cfe7,
      };
      this.regions.forEach((z, i) => {
        g.fillStyle(colors[z.type], 0.22);
        g.lineStyle(
          selection?.kind === 'region' && selection.index === i ? 4 : 2,
          colors[z.type],
          0.9
        );
        g.fillRect(z.x, z.y, z.w, z.h);
        g.strokeRect(z.x, z.y, z.w, z.h);
        this.editorLabel(
          z.x + 4,
          z.y + 3,
          zoneName(z.type) + ' · ' + z.id,
          (
            {
              floor: 'Por aquí camina Sofía',
              solid: 'Impide el paso',
              stairs: 'Une dos alturas sin saltar',
              door: 'Acceso a otra escena',
              water: 'Zona de agua',
              dialogue: 'Zona de conversación',
              event: 'Zona de evento',
              elevator: 'Permite cambiar de altura',
            } as Record<string, string>
          )[z.type],
          z.w
        );
        if (z.type === 'stairs') {
          g.lineStyle(3, 0xffedac);
          g.lineBetween(z.x, z.bottom ?? this.dataDef.floor, z.x + z.w, z.y);
        }
        if (selection?.kind === 'region' && selection.index === i) {
          for (const p of Object.values(zoneHandles(z))) {
            const size = 10 / this.cameras.main.zoom;
            g.fillStyle(0xffffff);
            g.fillRect(p[0] - size / 2, p[1] - size / 2, size, size);
          }
        }
      });
      this.objects.forEach((o, i) => {
        const box = o.hotspot ?? { x: o.x, y: o.y, w: 85, h: 120 };
        g.lineStyle(1, 0xffd68c, 0.8);
        g.strokeRect(box.x - box.w / 2, box.y - box.h, box.w, box.h);
        this.editorLabel(
          box.x - box.w / 2 + 4,
          box.y - box.h + 3,
          o.label || o.id,
          o.type === 'door'
            ? 'Entrada · clic para configurar'
            : o.type === 'philosopher'
              ? 'Personaje · conversación'
              : 'Objeto · zona de interacción',
          box.w
        );
        if (selection?.kind === 'item' && selection.index === i) {
          g.lineStyle(3, 0xa0fdf0, 0.9);
          g.strokeRect(o.x - 40, o.y - 170, 80, 174);
        }
      });
      if (selectedRegionStart && currentX !== undefined && currentY !== undefined) {
        g.fillStyle(0x8ceafa, 0.25);
        g.lineStyle(2, 0xffffff);
        const x = Math.min(selectedRegionStart.x, currentX),
          y = Math.min(selectedRegionStart.y, currentY),
          w = Math.abs(currentX - selectedRegionStart.x),
          h = Math.abs(currentY - selectedRegionStart.y);
        g.fillRect(x, y, w, h);
        g.strokeRect(x, y, w, h);
      }
    }
    editorLabel(x: number, y: number, title: string, detail: string, width: number) {
      const label = this.add
        .text(x, y, title + '\n' + detail, {
          fontFamily: 'Arial',
          fontSize: '12px',
          color: '#ffffff',
          backgroundColor: '#142238',
          padding: { x: 5, y: 3 },
          wordWrap: { width: Math.max(100, Math.min(width - 8, 240)) },
        })
        .setDepth(92)
        .setAlpha(0.94);
      this.editorLabels.push(label);
    }
    showProps() {
      const obj =
        selection?.kind === 'item'
          ? this.objects[selection.index]
          : selection?.kind === 'region'
            ? this.regions[selection.index]
            : null;
      if (!obj) return;
      const o = obj as any;
      window.dispatchEvent(
        new CustomEvent('sofia-editor-selected', {
          detail: { id: selection?.kind === 'item' ? o.id : '' },
        })
      );
      el('properties').innerHTML =
        `<b>${htmlEscape(selection?.kind === 'region' ? zoneName(o.type) : o.label || 'Objeto seleccionado')}</b><div class="propgrid"><label>X<input id="prop-x" type="number" value="${o.x}"></label><label>Y<input id="prop-y" type="number" value="${o.y}"></label>${selection?.kind === 'region' ? `<label>Anchura<input id="prop-w" type="number" value="${o.w}"></label><label>Altura<input id="prop-h" type="number" value="${o.h}"></label>` : ''}${selection?.kind === 'item' ? `<label>Tamaño<input id="prop-scale" type="number" step=".05" value="${o.scale ?? 1}"></label><label>Giro<input id="prop-rotation" type="number" value="${o.rotation ?? 0}"></label><label>Orientación<select id="prop-flip"><option value="false">Normal</option><option value="true" ${o.flip ? 'selected' : ''}>Reflejada</option></select></label><label class="wide">Etiqueta<input id="prop-label" value="${htmlEscape(o.label || '')}"></label>` : ''}</div>`;
      if (selection?.kind === 'region') {
        el('properties').insertAdjacentHTML(
          'afterbegin',
          `<label>Tipo de zona<select id="prop-zone-type">${['floor', 'solid', 'stairs', 'door', 'water', 'dialogue', 'event', 'elevator'].map((type) => `<option value="${type}" ${type === o.type ? 'selected' : ''}>${zoneName(type)}</option>`).join('')}</select></label>${o.type === 'stairs' ? `<label>Apoyo izquierdo (Y)<input id="prop-bottom" type="number" value="${o.bottom ?? this.dataDef.floor}"></label><small>Y indica el apoyo derecho de la pendiente.</small>` : ''}`
        );
        el('prop-zone-type').onchange = () => {
          this.snapshot();
          o.type = (el('prop-zone-type') as HTMLSelectElement).value;
          if (o.type !== 'door' && o.objectId) {
            this.objects = this.objects.filter((item) => item.id !== o.objectId);
            delete o.objectId;
            this.redrawProps();
          }
          if (o.type === 'stairs' && o.bottom === undefined) o.bottom = o.y + o.h;
          this.saveEdit();
          this.drawEditor();
          this.showProps();
        };
        const bottom = document.getElementById('prop-bottom') as HTMLInputElement | null;
        if (bottom)
          bottom.onchange = () => {
            this.snapshot();
            o.bottom = Number(bottom.value);
            this.saveEdit();
            this.drawEditor();
          };
      }
      if (selection?.kind === 'region' && o.type === 'door' && universe?.world) {
        const w = universe.world;
        el('properties').insertAdjacentHTML(
          'beforeend',
          `<label>Conectar esta entrada con<select id="prop-zone-door-target"><option value="return">Regresar por donde entré</option><option value="surface">Superficie</option>${Object.entries(
            w.interiors
          )
            .filter(([id]) => id !== universe!.progress.interior)
            .map(([id, i]) => `<option value="${id}">${htmlEscape(i.name)}</option>`)
            .join(
              ''
            )}</select></label><button id="prop-zone-door-connect">Guardar conexión de la entrada</button>`
        );
        const linked = o.objectId ? this.objects.find((item) => item.id === o.objectId) : undefined,
          doorAction = linked?.behavior
            ? w.interactions[linked.behavior]?.actions.find(
                (a) => a.type === 'enter' || a.type === 'return' || a.type === 'surface'
              )
            : undefined;
        if (doorAction)
          (el('prop-zone-door-target') as HTMLSelectElement).value =
            doorAction.type === 'enter' ? doorAction.target : doorAction.type;
        el('prop-zone-door-connect').onclick = async () => {
          try {
            this.saveEdit();
            const candidate = connectZoneDoor(
              universe!.world!,
              universe!.progress.interior!,
              o.id,
              (el('prop-zone-door-target') as HTMLSelectElement).value
            );
            await universe!.saveAuthoring(candidate);
            this.authoringSource = universe!.world;
            const room = universe!.world!.interiors[universe!.progress.interior!];
            this.objects = structuredClone(room.items);
            this.regions = structuredClone(room.regions);
            this.redrawProps();
            this.drawEditor();
            this.showProps();
            note('Entrada conectada. Usa Probar escena para recorrerla.');
          } catch (e) {
            note((e as Error).message);
          }
        };
      }
      if (selection?.kind === 'item') {
        const box = o.hotspot ?? { x: o.x, y: o.y, w: 85, h: 120 };
        el('properties').insertAdjacentHTML(
          'beforeend',
          `<label><input id="prop-integrated" type="checkbox" ${o.integrated ? 'checked' : ''}> Objeto dibujado en el fondo</label><div class="propgrid">${(['x', 'y', 'w', 'h'] as const).map((k) => `<label>Zona ${k}<input id="hit-${k}" type="number" value="${box[k]}"></label>`).join('')}</div>`
        );
        (el('prop-integrated') as HTMLInputElement).onchange = () => {
          this.snapshot();
          o.integrated = (el('prop-integrated') as HTMLInputElement).checked;
          this.saveEdit();
          this.redrawProps();
          this.drawEditor();
        };
        for (const key of ['x', 'y', 'w', 'h']) {
          (el('hit-' + key) as HTMLInputElement).onchange = () => {
            const v = Number((el('hit-' + key) as HTMLInputElement).value);
            if (!Number.isFinite(v) || ((key === 'w' || key === 'h') && (v < 24 || v > 800)))
              return;
            this.snapshot();
            o.hotspot = { ...box, [key]: v };
            this.saveEdit();
            this.redrawProps();
            this.drawEditor();
            this.showProps();
          };
        }
      }
      ['x', 'y', 'w', 'h', 'label', 'scale', 'rotation', 'flip'].forEach((key) => {
        const e = document.getElementById('prop-' + key) as HTMLInputElement | null;
        e?.addEventListener('change', () => {
          if (key === 'label') o[key] = e.value;
          else if (key === 'flip') o[key] = e.value === 'true';
          else {
            const value = Number(e.value);
            if (
              !Number.isFinite(value) ||
              ((key === 'w' || key === 'h') && value < 12) ||
              (key === 'scale' && (value < 0.15 || value > 3)) ||
              (key === 'rotation' && Math.abs(value) > 360)
            ) {
              note('Valor fuera de rango.');
              return;
            }
            o[key] = value;
          }
          this.saveEdit();
          this.redrawProps();
          this.drawEditor();
        });
      });
      if (universe?.active && selection?.kind === 'item') universe.objectProperties(o);
    }
  }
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
  // UI control wiring after the scene bootstraps.
  bindJoystick(
    el('joystick'),
    (axis) => {
      control.axis = axis;
      gameScene?.cancelWalk?.();
    },
    () => !hasModal && !editing && !shipBusy,
    () => universe?.equipmentSettings()?.controls.deadZone ?? 0.15
  );
  bindExplorationControls({
    weapon: () => gameScene?.combat?.attackAction() ?? null,
    blocked: () =>
      hasModal ||
      editing ||
      shipBusy ||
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
        (item) => interactWith(item as Item)
      ),
  });
  bindDialogueKeyboard();
  bindDialogueStage(
    () => gameScene,
    () =>
      editing ||
      hasModal ||
      shipBusy ||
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
    )
      control.jump = true;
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
        if (kind === 'galaxy') atlas();
        else if (kind === 'editor') startEditor();
        else collection(kind as 'philosophers' | 'concepts' | 'worlds' | 'memories' | 'inventory');
      })
  );
  el('pause').onclick = () => {
    saveGame(false);
    modal(
      `<div class="eyebrow">PAUSA</div><h2>Un descanso para pensar</h2><p>En interiores: Espacio, ↑ o W para saltar. En móvil, desliza hacia arriba sobre el escenario. Un toque sigue dirigiendo a Sofía.</p><p>Tu progreso se guarda en este navegador.</p><p>Modo ${modeName(PLAY_MODE)} · Guardado automático local.</p>${buttons(['continue', 'Continuar'], ['save-game', 'Guardar con nombre'], ['play-modes', 'Menú principal'], ['change-mode', 'Cambiar modo'], ['core-settings', 'Motor y edición'], ['restart-menu', 'Empezar de nuevo'], ['galaxy', 'Galaxia'])}`
    );
    action('continue', closeModal);
    action('save-game', menus.save);
    action('play-modes', playMenu);
    action('change-mode', menus.chooseMode);
    action('restart-menu', restartMenu);
    action('core-settings', () => {
      location.hash = '/edicion';
    });
    action('galaxy', atlas);
  };
  window.addEventListener('sofia-editor-tool', (e) => {
    const d = (e as CustomEvent).detail;
    if (!['select', 'object', 'zone'].includes(d?.mode)) return;
    gameScene?.cancelEditorGesture?.();
    editorMode = d.mode;
    regionsOnly = !!d.regionsOnly;
    if (
      d.zoneType &&
      (el('zone-kind') as HTMLSelectElement).querySelector('option[value="' + d.zoneType + '"]')
    )
      (el('zone-kind') as HTMLSelectElement).value = d.zoneType;
    selection = null;
    gameScene?.drawEditor?.();
  });
  window.addEventListener('sofia-editor-select-zone', (e) => {
    const id = (e as CustomEvent).detail?.id,
      index = gameScene?.regions?.findIndex((r: Region) => r.id === id);
    if (index >= 0) {
      editorMode = 'select';
      selection = { kind: 'region', index };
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
        editorMode = (b as HTMLButtonElement).dataset.tool as typeof editorMode;
        selection = null;
        document
          .querySelectorAll('[data-tool]')
          .forEach((x) => x.classList.toggle('chosen', x === b));
        gameScene?.drawEditor();
      })
  );
  window.addEventListener('sofia-editor-placed', () => {
    editorMode = 'select';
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
      )
        throw Error('invalid');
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
    } else if (save.level === 'polis' && universe?.canReturnPortal)
      universe.backPortal().catch((e) => note(e.message));
    else returnLegacy();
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
    if (!hasModal && !editing && !shipBusy && !changingScene) saveGame(false);
  }, 15000);
  window.addEventListener('blur', () => {
    gameScene?.input?.keyboard?.resetKeys();
    saveGame(false);
    control.left = false;
    control.right = false;
    control.jump = false;
    control.axis = 0;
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
    control.axis = 0;
    control.left = false;
    control.right = false;
    control.jump = false;
    editing = true;
    document.body.classList.add('editing');
    el('editor').hidden = false;
    selection = null;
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
  let editorReturnWrites = false;
  let editorReturnBody: any = null;
  bindCoreWorkbench({
    exit: async (sameScene, changed) => {
      editing = false;
      hasModal = false;
      el('veil').className = '';
      el('editor').hidden = true;
      document.body.classList.remove('editing');
      control.axis = 0;
      control.left = false;
      control.right = false;
      control.jump = false;
      setProgressWrites(editorReturnWrites);
      if (!universe?.active) {
        playMenu();
        return;
      }
      const inside = universe!.progress.interior;
      if (sameScene && !changed && gameScene?.sys.isActive()) {
        if (inside) {
          gameScene.applyEditorDefinition();
          const x = universe!.progress.interiorX ?? gameScene.dataDef.spawn.x;
          const y = universe!.progress.interiorY ?? gameScene.groundAt(x);
          gameScene.player.setPosition(x, y);
          if (gameScene.platformBody)
            Object.assign(gameScene.platformBody, {
              x,
              y,
              velocity: 0,
              airborne: false,
              held: false,
            });
          gameScene.player.setFlipX(universe!.progress.interiorFacing === -1);
          gameScene.redrawProps();
          gameScene.drawEditor();
        } else {
          gameScene.currentContext = universe!.context;
          gameScene.objects = structuredClone(universe!.progress.planet.objects);
          gameScene.bodyState = editorReturnBody ?? {
            ...gameScene.bodyState,
            angle: universe!.progress.planet.angle,
          };
          gameScene.redrawProps?.();
          gameScene.drawEditor?.();
        }
        gameScene.cancelWalk?.();
        hud();
      } else inside ? openUniversal(true) : openUniversal(false);
    },
    universe: universe!,
    selectObject: (id) => gameScene?.selectForEdit?.(id),
    enter: () => {
      editorReturnWrites = canWriteProgress();
      editorReturnBody = gameScene?.bodyState ? structuredClone(gameScene.bodyState) : null;
      if (canWriteProgress()) saveGame(false);
      setProgressWrites(false);
      gameScene?.cancelWalk?.();
      control.axis = 0;
      control.left = false;
      control.right = false;
      control.jump = false;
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
      if (universe?.active && current && gameScene?.saveEdit?.() === false)
        throw Error('Corrige el escenario antes de continuar.');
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
  if (isCoreRoute()) return;
  const resumeMode = !!sessionStorage.getItem('sofia-start-slot');
  sessionStorage.removeItem('sofia-start-slot');
  if (resumeMode) resumeGame();
  else playMenu();
  if (libraryStartupError) note(libraryStartupError);
}
startPhaser().catch((e) => {
  el('panel').textContent = 'No se pudo iniciar el juego: ' + (e as Error).message;
});
