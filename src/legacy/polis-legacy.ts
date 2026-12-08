import type { TilemapSettings } from '../worlds/schema';
import type { CombatEncounter } from '../gameplay/combat';
import { PLAY_MODE, profileKey, canWriteProgress } from '../engine/play-session';
import { GALAXY_WORLDS } from '../galaxy';
import { CAVE_PROPS, castPortrait } from '../cast';
import type { Universe } from '../engine/universe';

export type Place =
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

export type RegionType =
  'floor' | 'solid' | 'door' | 'stairs' | 'water' | 'dialogue' | 'event' | 'elevator';

export type ItemType =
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

export type Item = {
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

export type Region = {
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

export type PlaceData = {
  height?: number;
  tilemap?: TilemapSettings;
  entryFall?: { height: number };
  encounters?: CombatEncounter[];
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

export interface LegacySave {
  positions: Record<string, number>;
  level: Place;
  flags: Record<string, boolean>;
  learned: string[];
  met: string[];
  memories: string[];
  seen: Place[];
  userScenes: Record<string, { items: Item[]; regions: Region[] }>;
}

const bottom = (w: number, y = 472): Region => ({ id: 'suelo', type: 'floor', x: 0, y, w, h: 70 });

export const levels: Record<Place, PlaceData> = {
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

export const thinkers = [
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
thinkers.forEach((p) => {
  p.image = castPortrait(p.id);
});

export const ideas = [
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

export const cavePrevious: Partial<Record<Place, Place>> = {
  entrance: 'polis',
  shadows: 'entrance',
  ascent: 'shadows',
  exterior: 'ascent',
  library: 'polis',
};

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

const puzzle = [
  ['Caballo', 'shadow_horse.webp'],
  ['Guerrero', 'shadow_warrior.webp'],
  ['Árbol', 'shadow_tree.webp'],
] as const;

export function loadLegacySave(): { save: LegacySave; store: () => boolean } {
  const storage = profileKey('sofia_phaser_real_v02');
  let save: LegacySave = {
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
    const s = JSON.parse(localStorage.getItem(storage) || 'null') as Partial<LegacySave> | null;
    if (s && s.level && s.level !== 'universal' && levels[s.level]) {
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
    }
  } catch {}
  // Las partidas anteriores podían liberar al prisionero sin la nueva prueba de la llave.
  if (save.flags.freed) save.flags.caveKey = true;
  if (!save.positions || typeof save.positions !== 'object' || Array.isArray(save.positions))
    save.positions = {};
  for (const [key, x] of Object.entries(save.positions)) {
    if (!Number.isFinite(x) || x < 0 || x > 10000) delete save.positions[key];
  }
  const store = () => {
    if (!canWriteProgress()) return true;
    try {
      localStorage.setItem(storage, JSON.stringify(save));
      return true;
    } catch {
      return false;
    }
  };
  return { save, store };
}

export interface LegacyHost {
  save: LegacySave;
  store: () => boolean;
  el: (id: string) => HTMLElement;
  buttons: (...args: [string, string][]) => string;
  action: (k: string, cb: () => void) => void;
  modal: (content: string, kind?: 'story' | 'dark' | 'light' | 'splash') => void;
  closeModal: () => void;
  note: (msg: string) => void;
  hud: () => void;
  universe: () => Universe | null;
  gameScene: () => any;
  warp: (next: Place) => void;
  boardShip: (item: Item) => Promise<void>;
  setLegacyArrival: (x: number | undefined) => void;
}

export function createLegacyActions(host: LegacyHost) {
  let knowledgeStep = 0;
  let puzzleStep = 0;
  let selectedWorld = 0;

  function unlock(kind: 'idea' | 'mentor' | 'memory', id: string) {
    const array =
      kind === 'idea' ? host.save.learned : kind === 'mentor' ? host.save.met : host.save.memories;
    if (!array.includes(id)) {
      array.push(id);
      host.store();
      host.note('✦ Nuevo descubrimiento para tu colección');
    }
  }

  function mark(id: string) {
    host.save.flags[id] = true;
    host.store();
    host.hud();
  }

  function returnLegacy() {
    const previous = cavePrevious[host.save.level] ?? 'polis';
    if (previous !== 'polis') {
      const items = host.save.userScenes[previous]?.items ?? levels[previous].items;
      const door = items.find((o) => o.type === 'door' && o.to === host.save.level);
      host.setLegacyArrival(door ? Math.max(40, door.x - 110) : levels[previous].width - 160);
    }
    host.warp(previous);
  }

  function atlas() {
    const u = host.universe();
    if (u) u.showAtlas();
    else legacyAtlas();
  }

  function legacyAtlas() {
    const current = GALAXY_WORLDS[selectedWorld];
    host.modal(
      `<div class="galaxy-heading"><span class="eyebrow">EL VIAJE DE SOFÍA</span><h2>Prototipos conservados</h2><p>La Polis y las visitas anteriores, con sus partidas.</p></div><div class="world-orbit" aria-label="Mundos de las ideas">${GALAXY_WORLDS.map(
        (world, index) =>
          `<button class="orbit-world ${index === selectedWorld ? 'is-selected' : ''}" data-world="${index}" aria-label="${world.name}" aria-pressed="${index === selectedWorld}"><span class="world-sphere"><img src="assets/${world.image}" alt="Miniplaneta ilustrado de ${world.name}" draggable="false"></span><span class="world-sign">${world.name}</span><span class="world-era">${world.era}</span></button>`
      ).join(
        ''
      )}</div><div class="galaxy-info"><img src="assets/${castPortrait(current.mentor)}" alt=""><div><b>${current.name}</b><p>${current.description}</p><small>${current.tag}${host.save.seen.includes(current.place) ? ' · Visitado' : ''}${host.save.met.includes(current.mentor) ? ' · Filósofo descubierto' : ''}</small></div></div><div class="galaxy-actions"><button data-action="world-prev" aria-label="Mundo anterior">←</button><button class="primary" data-action="explore-world">Explorar este mundo</button><button data-action="world-next" aria-label="Mundo siguiente">→</button><button data-action="return">Volver al juego</button></div>`,
      'dark'
    );
    host.el('panel').classList.add('galaxy-panel');
    document.querySelectorAll('[data-world]').forEach(
      (button) =>
        ((button as HTMLButtonElement).onclick = () => {
          const index = Number((button as HTMLElement).dataset.world);
          if (index === selectedWorld) host.warp(GALAXY_WORLDS[index].place);
          else {
            selectedWorld = index;
            legacyAtlas();
          }
        })
    );
    host.action('world-prev', () => {
      selectedWorld = (selectedWorld + GALAXY_WORLDS.length - 1) % GALAXY_WORLDS.length;
      legacyAtlas();
    });
    host.action('world-next', () => {
      selectedWorld = (selectedWorld + 1) % GALAXY_WORLDS.length;
      legacyAtlas();
    });
    host.action('explore-world', () => host.warp(current.place));
    host.action('return', host.closeModal);
  }

  function collection(
    tab: 'philosophers' | 'concepts' | 'memories' | 'worlds' | 'inventory' = 'philosophers'
  ) {
    const u = host.universe();
    if (u?.catalog) {
      u.collection(tab);
      return;
    }
    let inner = '';
    if (tab === 'philosophers') {
      inner = thinkers
        .map((x) => {
          const ok = host.save.met.includes(x.id);
          return `<div class="album-entry ${ok ? '' : 'locked'}"><img src="assets/${x.image}" alt=""><div><b>${ok ? x.name : 'Pensador por descubrir'}</b><p>${ok ? x.era + ' · ' + x.idea : 'Encuentra al personaje en uno de los planetas.'}</p></div></div>`;
        })
        .join('');
    }
    if (tab === 'concepts') {
      inner = ideas
        .map((x) => {
          const ok = host.save.learned.includes(x.id);
          return `<div class="album-entry ${ok ? '' : 'locked'}"><div><b>${ok ? '✦ ' + x.name : 'Concepto por descubrir'}</b><p>${ok ? x.text : 'Las ideas se desbloquean al comprender los desafíos.'}</p></div></div>`;
        })
        .join('');
    }
    if (tab === 'worlds') {
      inner = host.save.seen
        .map(
          (id) =>
            `<div class="album-entry"><img src="assets/${levels[id].bg}" alt=""><div><b>${levels[id].name}</b><p>${levels[id].subtitle} · Visitado</p></div></div>`
        )
        .join('');
    }
    if (tab === 'memories') {
      inner = host.save.memories.length
        ? host.save.memories
            .map(
              (id) =>
                `<div class="album-entry"><img src="assets/${id === 'prisoner' ? 'portrait-prisoner.png' : 'exterior.webp'}" alt=""><div><b>${id === 'prisoner' ? 'El primer prisionero liberado' : 'El camino hacia la luz'}</b><p>${id === 'prisoner' ? 'Sofía ayudó a alguien a dejar atrás sus cadenas.' : 'La pregunta abrió un mundo nuevo.'}</p></div></div>`
            )
            .join('')
        : '<p>Todavía no has registrado recuerdos. Los momentos importantes aparecerán aquí.</p>';
    }
    host.modal(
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
        )}</div><div class="album-list">${inner}</div>${host.buttons(['return', 'Volver a explorar'])}`
    );
    document
      .querySelectorAll('[data-collection]')
      .forEach(
        (b) =>
          ((b as HTMLButtonElement).onclick = () =>
            collection((b as HTMLButtonElement).dataset.collection as typeof tab))
      );
    host.action('return', host.closeModal);
  }

  function freePrisoner() {
    if (host.save.flags.freed) {
      host.closeModal();
      return;
    }
    if (!host.save.flags.caveKey) {
      host.note('El guardián conserva la llave. Investiga las sombras y conversa con él.');
      return;
    }
    mark('freed');
    unlock('memory', 'prisoner');
    host.gameScene()?.redrawProps?.();
    host.gameScene()?.attachCompanion?.();
    host.modal(
      `<img class="portrait" src="assets/portrait-prisoner.png" alt="Tu nuevo compañero"><div class="character-tag">Prisionero liberado</div><h2>El camino se hace acompañado</h2><p>—La luz me da miedo, pero ya no quiero quedarme inmóvil mirando la pared. Si tú avanzas, caminaré contigo.</p><p>Caminará contigo hasta la salida de la caverna. Allí termina su recorrido; el filósofo será tu guía en este mundo.</p>${host.buttons(['close', 'Caminar juntos hacia la luz'])}`,
      'story'
    );
    host.action('close', host.closeModal);
  }

  function renderKnowledgeTrial() {
    if (knowledgeStep === knowledgeTrial.length) {
      mark('caveKey');
      unlock('idea', 'opinion');
      host.modal(
        `<img class="portrait" src="assets/${CAVE_PROPS.key}" alt="Llave de las cadenas"><div class="eyebrow">RECOMPENSA · LA LLAVE</div><h2>Ahora puedes abrir las cadenas</h2><p>Regresa al prisionero. La llave abre el hierro; las preguntas abren el camino.</p>${host.buttons(['close', 'Volver a buscarlo'])}`
      );
      host.action('close', host.closeModal);
      return;
    }
    const trial = knowledgeTrial[knowledgeStep];
    host.modal(
      `<div class="eyebrow">DOXA Y EPISTEME · ${knowledgeStep + 1}/${knowledgeTrial.length}</div><h2>¿Opinión o conocimiento justificado?</h2><p>${trial.question}</p>${host.buttons(['doxa', 'Doxa · opinión'], ['episteme', 'Episteme · conocimiento justificado'])}<p id="trial-feedback" aria-live="polite"></p>${host.buttons(['close', 'Volver al camino'])}`
    );
    for (const answer of ['doxa', 'episteme']) {
      host.action(answer, () => {
        if (answer === trial.correct) {
          knowledgeStep++;
          renderKnowledgeTrial();
        } else host.el('trial-feedback').textContent = 'Examina de nuevo: ' + trial.why;
      });
    }
    host.action('close', host.closeModal);
  }

  function talkWarden() {
    if (host.save.flags.caveKey) {
      host.modal(
        `<img class="portrait" src="assets/portrait-warden.png" alt="Guardián"><div class="character-tag">Guardián de las sombras</div><p>—Ya tienes la llave. Lo que hagas con ella también será una forma de responder a lo que has aprendido.</p>${host.buttons(['close', 'Volver con el prisionero'])}`,
        'story'
      );
      host.action('close', host.closeModal);
      return;
    }
    if (!host.save.flags.shadows) {
      host.modal(
        `<img class="portrait" src="assets/portrait-warden.png" alt="Guardián"><div class="character-tag">Guardián de las sombras</div><p>—Antes de pedir una llave, mira cómo nacen las sombras. Escucha al prisionero y relaciona cada silueta con el objeto que la produce.</p>${host.buttons(['close', 'Investigar el origen de las sombras'])}`,
        'story'
      );
      host.action('close', host.closeModal);
      return;
    }
    host.modal(
      `<img class="portrait" src="assets/portrait-warden.png" alt="Guardián"><div class="character-tag">Guardián de las sombras</div><h2>Una llave y una distinción</h2><p>—Una opinión puede resultar verdadera, pero repetirla no es lo mismo que justificarla. Si distingues doxa y episteme, te confiaré la llave.</p>${host.buttons(['trial', 'Examinar las afirmaciones'], ['close', 'Seguir investigando'])}`,
      'story'
    );
    host.action('trial', () => {
      knowledgeStep = 0;
      renderKnowledgeTrial();
    });
    host.action('close', host.closeModal);
  }

  function talkPrisoner() {
    if (host.save.flags.caveKey && !host.save.flags.freed) {
      host.modal(
        `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><p>—Has vuelto con la llave. Tengo miedo a la luz, pero quiero descubrir qué hay más allá. ¿Caminaremos juntos?</p>${host.buttons(['free', 'Abrir las cadenas y acompañarlo'], ['close', 'Todavía quiero investigar'])}`,
        'story'
      );
      host.action('free', freePrisoner);
      host.action('close', host.closeModal);
      return;
    }
    mark('prisoner');
    host.modal(
      `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><h2>«Solo conozco estas sombras»</h2><p>—Desde que nací solo he visto las sombras de esta pared. Para nosotros, eso es la realidad. ¿Qué podría haber fuera de aquí?</p>${host.buttons(['ask', '¿Cómo sabes que son reales?'], ['try', '¿Te gustaría descubrirlo?'])}`,
      'story'
    );
    host.action('ask', () => {
      host.modal(
        `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><p>—Nunca me había hecho esa pregunta... Tal vez repetimos lo que nos enseñaron sin haberlo examinado.</p>${host.buttons(['continue', 'Investigar las sombras'])}`,
        'story'
      );
      host.action('continue', host.closeModal);
    });
    host.action('try', () => {
      host.modal(
        `<img class="portrait" src="assets/portrait-prisoner.png" alt="Prisionero"><div class="character-tag">Prisionero</div><p>—Temo abandonar todo lo que he conocido. Si descubres qué proyecta esas figuras, quizá me atreva a intentarlo.</p>${host.buttons(['continue', 'Voy a descubrirlo'])}`,
        'story'
      );
      host.action('continue', host.closeModal);
    });
  }

  function renderPuzzle() {
    if (puzzleStep === 3) {
      mark('shadows');
      unlock('idea', 'appearance');
      host.modal(
        `<div class="eyebrow">DESCUBRIMIENTO</div><h2>¡Las sombras tienen un origen!</h2><p>Las siluetas dependían de objetos y de la luz. Tus primeras impresiones no bastaban para conocer lo que sucedía.</p><div class="tag-reward"><b>✦ Apariencia y realidad</b><p>Has desbloqueado tu primera idea filosófica.</p></div>${host.buttons(['close', 'Continuar la aventura'])}`
      );
      host.action('close', host.closeModal);
      return;
    }
    const answer = puzzle[puzzleStep];
    host.modal(
      `<div class="eyebrow">MINIJUEGO · LAS SOMBRAS</div><h2>¿Qué produce esta sombra?</h2><p>Observa la imagen y selecciona su causa.</p><div class="mini-steps">${puzzle.map((_, i) => `<i class="${i < puzzleStep ? 'ok' : ''}"></i>`).join('')}</div><div class="mini-layout"><div class="shadow-art"><img src="assets/${answer[1]}" alt="Silueta de la caverna"></div><div class="options">${puzzle.map(([name]) => `<button data-answer="${name}">${name}</button>`).join('')}</div></div><p id="feedback">Reconoce los contornos antes de responder.</p>${host.buttons(['close', 'Salir del reto'])}`
    );
    document.querySelectorAll('[data-answer]').forEach(
      (b) =>
        ((b as HTMLButtonElement).onclick = () => {
          if ((b as HTMLButtonElement).dataset.answer === answer[0]) {
            puzzleStep++;
            renderPuzzle();
          } else
            host.el('feedback').textContent =
              'Esa no parece la causa de la sombra. Inténtalo de nuevo.';
        })
    );
    host.action('close', host.closeModal);
  }

  function talkPlato() {
    mark('plato');
    unlock('mentor', 'plat');
    unlock('idea', 'allegory');
    unlock('idea', 'opinion');
    unlock('memory', 'light');
    host.modal(
      `<img class="portrait" src="assets/portrait-plat.png" alt="Platón"><div class="character-tag">Platón · Mentor</div><h2>«Conocer exige volver a preguntar»</h2><p>—La caverna es una alegoría de la educación. Las sombras nos recuerdan que nuestras primeras creencias pueden ser insuficientes.</p><p>—Sofía, tu compañero ha comenzado a descubrir lo que existe fuera de la caverna. Aquí concluye el rescate: el prisionero se queda en libertad junto a la salida. Me encontrarás aquí cuando quieras conversar sobre lo que has descubierto.</p><div class="tag-reward"><b>✦ Platón desbloqueado · Nuevos conceptos y recuerdos</b></div>${host.buttons(['album', 'Ver mis descubrimientos'], ['return-cave', 'Volver a visitar la caverna'], ['map', 'Ver los mundos'])}`,
      'story'
    );
    host.action('album', () => collection('philosophers'));
    host.action('return-cave', () => host.warp('shadows'));
    host.action('map', atlas);
  }

  function interactWith(item: Item) {
    host.gameScene()?.faceCharacter?.(item.characterId ?? item.id);
    const u = host.universe();
    if (u?.active) {
      u.interact(item.id);
      return;
    }
    if (item.type === 'lamp') {
      mark('lamp');
      host.modal(
        `<div class="eyebrow">DESCUBRIMIENTO</div><h2>Una lámpara encendida</h2><p>Sofía ilumina la caverna. La luz permite distinguir objetos que antes permanecían ocultos.</p>${host.buttons(['close', 'Seguir explorando'])}`
      );
      host.action('close', host.closeModal);
    } else if (item.type === 'door') {
      if (item.id === 'planet-return') {
        returnLegacy();
        return;
      }
      if (item.id === 'gate' && host.save.level === 'entrance' && !host.save.flags.lamp) {
        host.note('Enciende antes tu lámpara.');
        return;
      }
      if (item.id === 'gate' && host.save.level === 'shadows' && !host.save.flags.freed) {
        host.note('Ayuda primero al prisionero.');
        return;
      }
      if (item.to) host.warp(item.to);
    } else if (item.type === 'warden') talkWarden();
    else if (item.type === 'prisoner') talkPrisoner();
    else if (item.type === 'shadows') {
      if (host.save.flags.prisoner) {
        puzzleStep = 0;
        renderPuzzle();
      } else host.note('Habla primero con el prisionero.');
    } else if (item.type === 'chains') freePrisoner();
    else if (item.type === 'stair') host.gameScene()?.climb?.();
    else if (item.type === 'plato') talkPlato();
    else if (item.type === 'ship') void host.boardShip(item);
    else if (item.type === 'philosopher') {
      const id = item.who || 'socr';
      unlock('mentor', id);
      if (id === 'agus') unlock('idea', 'memory');
      if (id === 'desc') unlock('idea', 'doubt');
      if (id === 'fouc') unlock('idea', 'power');
      const p = thinkers.find((x) => x.id === id);
      host.modal(
        `<img class="portrait" src="assets/${p?.image || 'portrait-socr.png'}"><div class="character-tag">${p?.name || 'Filósofo'}</div><h2>Una nueva pregunta</h2><p>${p?.idea || 'Toda pregunta merece atención.'}</p><p>Este es un escenario de exploración. Su misión completa aún está por desarrollar.</p>${host.buttons(['close', 'Continuar'])}`
      );
      host.action('close', host.closeModal);
    } else {
      host.modal(
        `<div class="eyebrow">OBJETO DEL ENTORNO</div><h2>${item.label}</h2><p>Los objetos también permiten descubrir cómo vivían y pensaban los habitantes del lugar.</p>${host.buttons(['close', 'Continuar'])}`
      );
      host.action('close', host.closeModal);
    }
  }

  return { unlock, mark, returnLegacy, atlas, legacyAtlas, collection, interactWith };
}
