import { parseCombatEncounter, type CombatEncounter } from '../gameplay/combat.ts';
import type { MechanicsSettings } from './equipment';
import type { Conditions, SceneEvent, RoomLighting, Journey } from './narrative';
import { groundAt } from './templates.ts';
import { validObjects, type PlanetObject } from '../planet-model.ts';
export interface SpriteAnimation {
  columns: number;
  rows: number;
  frames: number;
  frameRate: number;
  anchorY: number;
}
export interface Asset {
  animation?: SpriteAnimation;
  sourceName?: string;
  projectPath?: string;
  label?: string;
  src: string;
  width: number;
  height: number;
  kind: PlanetObject['kind'];
}
export interface Character {
  name: string;
  personality: string;
  spriteId: string;
  portraitId?: string;
}
export interface Instance {
  spriteId?: string;
  lockFacing?: boolean;
  tooltip?: string;
  visibleWhen?: Conditions;
  characterId?: string;
  instanceId?: string;
  scale?: number;
  rotation?: number;
  flip?: boolean;
}
export interface WorldObject extends PlanetObject {
  spriteId?: string;
  lockFacing?: boolean;
  tooltip?: string;
  asset?: string;
  behavior?: string;
  characterId?: string;
  instanceId?: string;
}
export interface Hotspot {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface InteriorItem extends Instance {
  collectOnTouch?: boolean;
  passage?: 'manual' | 'left' | 'right';
  id: string;
  type:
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
  x: number;
  y: number;
  label: string;
  asset?: string;
  behavior?: string;
  integrated?: boolean;
  hotspot?: Hotspot;
}
export interface Region {
  oneWay?: boolean;
  hazard?: boolean;
  objectId?: string;
  bottom?: number;
  id: string;
  type: 'floor' | 'solid' | 'door' | 'stairs' | 'water' | 'dialogue' | 'event' | 'elevator';
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface TilemapSettings {
  cameraMinY?: number;
  src: string;
  assets: string[];
  actorHeight: number;
  jumpHeight: number;
  airTime: number;
  maxFall: number;
  speed: number;
  revision: string;
}
export interface Interior {
  height?: number;
  tilemap?: TilemapSettings;
  entryFall?: { height: number };
  encounters?: CombatEncounter[];
  events?: SceneEvent[];
  lighting?: RoomLighting;
  viewport?: { width: number; height: number };
  template?: string;
  backgroundGround?: number;
  name: string;
  subtitle: string;
  background: string;
  width: number;
  floor: number;
  spawn: { x: number; y: number };
  items: InteriorItem[];
  regions: Region[];
}
export interface Reward {
  items?: string[];
  flags?: string[];
  concepts?: string[];
  memories?: string[];
}
export type Action = { enabled?: boolean; requires?: string[]; excludes?: string[] } & (
  | { type: 'record'; reward: Reward }
  | { type: 'examine'; text: string }
  | { type: 'talk' | 'activity' | 'enter' | 'concept' | 'memory'; target: string }
  | { type: 'collect'; item?: string; text: string; reward?: Reward }
  | { type: 'activate' | 'open' | 'unlock'; text: string; reward?: Reward }
  | { type: 'inventory'; item: string; command: 'use' | 'equip' | 'unequip' | 'give' }
  | { type: 'portal'; target: string; spawn?: string }
  | { type: 'lift'; target: string }
  | { type: 'return-world' }
  | { type: 'return' }
  | { type: 'surface' }
  | { type: 'equipment'; command: 'equip' | 'unequip' | 'toggle' | 'turnOn' | 'turnOff' }
);
export interface Behavior {
  excludes?: string[];
  requires?: string[];
  blockedText?: string;
  actions: Action[];
}
export interface Choice {
  requires?: string[];
  excludes?: string[];
  id: string;
  text: string;
  next?: string;
  feedback?: string;
  reward?: Reward;
  consequence?: string;
}
export interface DialogueNode {
  speakerId?: 'sofia' | 'narrator';
  kind?: 'line' | 'decision' | 'branch';
  characterId?: string;
  speaker: string;
  portrait?: string;
  text: string;
  choices: Choice[];
}
export interface Dialogue {
  title?: string;
  entries?: (Conditions & { node: string; label?: string })[];
  style?: 'parchment' | 'ink';
  start: string;
  nodes: Record<string, DialogueNode>;
  reward?: Reward;
}
export type Activity =
  | {
      type: 'question';
      title: string;
      prompt: string;
      options: { id: string; text: string; feedback: string; correct: boolean }[];
      reward?: Reward;
    }
  | {
      type: 'pairs';
      title: string;
      prompt: string;
      pairs: { id: string; left: string; right: string; feedback: string }[];
      reward?: Reward;
    }
  | {
      type: 'classify';
      title: string;
      prompt: string;
      categories: { id: string; label: string }[];
      items: { id: string; text: string; category: string; feedback: string }[];
      reward?: Reward;
    }
  | {
      type: 'decisions';
      title: string;
      prompt: string;
      options: Choice[];
      reasons: { id: string; text: string; feedback: string; adequate: boolean }[];
      reward?: Reward;
    };
export type InventoryCommand = 'use' | 'equip' | 'unequip' | 'give';
export interface ItemOperation {
  recipient?: string;
  label: string;
  blockedText?: string;
  requires?: string[];
  excludes?: string[];
  scenes?: string[];
  consume?: boolean;
  actions: Action[];
}
export interface InventoryDefinition {
  name: string;
  asset: string;
  description: string;
  category: string;
  functionality: string;
  equipment?: 'lamp';
  missions?: string[];
  commands?: Partial<Record<InventoryCommand, ItemOperation>>;
}
export interface MissionStage {
  id: string;
  title: string;
  goal: string;
  completeWhen: string[];
  item?: string;
  requires?: string[];
  excludes?: string[];
}
export interface Mission {
  reward?: Reward;
  flag: string;
  title: string;
  goal: string;
  requires?: string[];
  excludes?: string[];
  stages?: MissionStage[];
}
export interface AuthorProfile {
  life: string;
  works: string[];
  thought: string;
}
export interface KnowledgeScroll {
  id: string;
  title: string;
  sections: { id: string; title: string; text: string; requires?: string[]; excludes?: string[] }[];
}
export interface WorldDefinition {
  inventoryItems?: Record<string, InventoryDefinition>;
  authorProfile?: AuthorProfile;
  knowledgeScrolls?: KnowledgeScroll[];
  mechanics?: MechanicsSettings;
  dialogueLocales?: Record<string, Record<string, string>>;
  storyFlags?: Record<string, { label: string; kind: 'state' | 'event' | 'mission' | 'door' }>;
  role?: 'home';
  journey?: Journey;
  viewport?: { width: number; height: number };
  characters?: Record<string, Character>;
  spawns?: Record<string, { scene: string; x?: number; y?: number; angle?: number }>;
  format: 'sofia-world';
  version: 1;
  id: string;
  title: string;
  summary: string;
  artStatus: 'provisional' | 'final';
  philosopher: { id: string; name: string; portrait: string };
  galaxy: string;
  systems: string[];
  themes: string[];
  assets: Record<string, Asset>;
  terrain: string;
  intro: string;
  surface: {
    introduction?: { holdMs: number; zoomMs: number };
    terrainScale?: number;
    spawnAngle: number;
    objects: WorldObject[];
  };
  interiors: Record<string, Interior>;
  interactions: Record<string, Behavior>;
  dialogues: Record<string, Dialogue>;
  activities: Record<string, Activity>;
  concepts: Record<string, { name: string; text: string }>;
  memories: Record<string, { name: string; text: string }>;
  missions: Mission[];
}
export const validId = (x: unknown): x is string =>
  typeof x === 'string' &&
  /^[a-z][a-z0-9._:-]{0,99}$/.test(x) &&
  !['constructor', 'prototype', '__proto__'].includes(x);
const hasRef = (table: object | undefined, id: unknown) =>
  validId(id) && !!table && Object.hasOwn(table, id);
const record = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x);
const number = (x: unknown, min: number, max: number) =>
  typeof x === 'number' && Number.isFinite(x) && x >= min && x <= max;
const string = (x: unknown, max = 2500) => typeof x === 'string' && x.length > 0 && x.length <= max;
export function validAssetSource(x: unknown): x is string {
  return (
    typeof x === 'string' &&
    ((/^assets\/[a-zA-Z0-9_./ -]+\.(png|webp|jpe?g)$/.test(x) && !x.includes('..')) ||
      (/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(x) && x.length < 8_000_000))
  );
}
function assert(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
export function parseAsset(value: unknown): Asset {
  const a = value as Asset;
  assert(
    record(a) &&
      (a.sourceName === undefined || string(a.sourceName, 255)) &&
      (a.projectPath === undefined ||
        (validAssetSource(a.projectPath) && a.projectPath.startsWith('assets/'))) &&
      (a.label === undefined || string(a.label, 140)) &&
      validAssetSource(a.src) &&
      number(a.width, 5, 2048) &&
      number(a.height, 5, 2048) &&
      validObjects([
        {
          id: 'check',
          kind: a.kind,
          label: 'check',
          angleDeg: 0,
          height: 0,
          scale: 1,
          rotation: 0,
          flip: false,
          interaction: 'none',
          to: 'library',
          collision: false,
          collisionWidth: 5,
          collisionHeight: 5,
        },
      ]),
    'Recurso inválido.'
  );
  if (a.animation) {
    const s = a.animation;
    assert(
      record(s) &&
        Number.isInteger(s.columns) &&
        number(s.columns, 1, 16) &&
        Number.isInteger(s.rows) &&
        number(s.rows, 1, 16) &&
        Number.isInteger(s.frames) &&
        number(s.frames, 2, s.columns * s.rows) &&
        number(s.frameRate, 0.5, 30) &&
        number(s.anchorY, 0, 1),
      'Animación de recurso inválida.'
    );
  }
  return structuredClone(a);
}
export function parseWorld(value: unknown): WorldDefinition {
  assert(record(value), 'El mundo debe ser un objeto JSON.');
  const w = value as unknown as WorldDefinition;
  assert(w.role === undefined || w.role === 'home', 'Tipo de mundo inválido.');
  assert(
    w.format === 'sofia-world' && w.version === 1 && validId(w.id),
    'Formato o ID de mundo inválido.'
  );
  assert(
    string(w.title, 160) && string(w.summary) && ['provisional', 'final'].includes(w.artStatus),
    'Faltan título, resumen o estado del arte.'
  );
  assert(
    record(w.philosopher) &&
      validId(w.philosopher.id) &&
      string(w.philosopher.name, 160) &&
      validAssetSource(w.philosopher.portrait),
    'Filósofo inválido.'
  );
  for (const list of [w.systems, w.themes])
    assert(Array.isArray(list) && list.length <= 30 && list.every(validId), 'Rutas inválidas.');
  assert(validId(w.galaxy), 'Galaxia inválida.');
  for (const key of [
    'assets',
    'interiors',
    'interactions',
    'dialogues',
    'activities',
    'concepts',
    'memories',
  ] as const)
    assert(
      record(w[key]) && Object.keys(w[key]).length <= 200 && Object.keys(w[key]).every(validId),
      'Registro inválido: ' + key
    );
  for (const a of Object.values(w.assets)) parseAsset(a);
  assert(hasRef(w.assets, w.terrain), 'No existe la ilustración circular.');
  assert(
    w.surface?.terrainScale === undefined || number(w.surface.terrainScale, 0.5, 2),
    'Escala del terreno inválida.'
  );
  assert(
    w.surface?.introduction === undefined ||
      (record(w.surface.introduction) &&
        number(w.surface.introduction.holdMs, 0, 5000) &&
        number(w.surface.introduction.zoomMs, 200, 8000)),
    'Presentación de cámara inválida.'
  );
  assert(
    record(w.surface) &&
      number(w.surface.spawnAngle, -36000, 36000) &&
      validObjects(w.surface.objects),
    'Superficie inválida.'
  );
  const height = w.viewport?.height ?? 540;
  if (w.viewport)
    assert(
      record(w.viewport) && w.viewport.width === 1280 && height === 720,
      'La rejilla nueva es 1280 × 720.'
    );
  if (w.characters) {
    assert(
      record(w.characters) &&
        Object.keys(w.characters).length <= 200 &&
        Object.keys(w.characters).every((id) => validId(id) && id.length <= 70),
      'Catálogo de personajes inválido.'
    );
    for (const c of Object.values(w.characters))
      assert(
        record(c) &&
          string(c.name, 160) &&
          typeof c.personality === 'string' &&
          c.personality.length <= 2500 &&
          validId(c.spriteId) &&
          hasRef(w.assets, c.spriteId) &&
          (c.portraitId === undefined || (validId(c.portraitId) && hasRef(w.assets, c.portraitId))),
        'Identidad o apariencia de personaje inválida.'
      );
  }
  const conditions = (value: Conditions | undefined) => {
    if (value === undefined) return;
    assert(record(value), 'Condiciones inválidas.');
    for (const list of [value.requires, value.excludes])
      assert(
        list === undefined || (Array.isArray(list) && list.length <= 50 && list.every(validId)),
        'Estados inválidos.'
      );
  };
  if (w.journey) {
    const j = w.journey;
    assert(
      record(j) &&
        (j.physicalDoors === undefined || typeof j.physicalDoors === 'boolean') &&
        validId(j.completionFlag) &&
        string(j.blockedText),
      'Aventura inválida.'
    );
    if (j.legacyCompletionFlags)
      assert(
        Array.isArray(j.legacyCompletionFlags) &&
          j.legacyCompletionFlags.length > 0 &&
          j.legacyCompletionFlags.every(
            (f) =>
              typeof f === 'string' &&
              /^[a-z][a-z0-9._:-]{0,99}$/i.test(f) &&
              !['constructor', 'prototype', '__proto__'].includes(f)
          ),
        'Migración inválida.'
      );
    if (j.companion) {
      const c = j.companion;
      conditions(c);
      if (c.encounters)
        assert(
          record(c.encounters) &&
            Object.entries(c.encounters).every(
              ([scene, behavior]) => hasRef(w.interiors, scene) && hasRef(w.interactions, behavior)
            ),
          'Encuentro de compañero inválido.'
        );
      assert(
        record(c) &&
          hasRef(w.characters, c.characterId) &&
          hasRef(w.interactions, c.behavior) &&
          Array.isArray(c.scenes) &&
          c.scenes.every((id) => hasRef(w.interiors, id)),
        'Compañero inválido.'
      );
    }
  }
  if (w.mechanics) {
    const m = w.mechanics,
      l = m.lamp,
      c = m.controls;
    assert(
      record(m) &&
        record(l) &&
        record(c) &&
        typeof l.enabled === 'boolean' &&
        (l.focused === undefined || typeof l.focused === 'boolean') &&
        validId(l.flag) &&
        number(l.radius, 60, 600) &&
        number(l.intensity, 0.1, 1) &&
        /^#[0-9a-fA-F]{6}$/.test(l.color) &&
        validAssetSource(l.asset) &&
        number(l.handX, -120, 120) &&
        number(l.handY, -240, 0) &&
        number(l.size, 12, 80) &&
        number(c.deadZone, 0, 0.5) &&
        ['auto', 'lamp'].includes(c.contextual) &&
        ['lamp', 'none'].includes(c.secondary),
      'Equipamiento o controles inválidos.'
    );
    if (l.onUseFlags !== undefined)
      assert(
        Array.isArray(l.onUseFlags) && l.onUseFlags.every(validId),
        'Recompensas de uso de linterna inválidas.'
      );
    if (l.scenes !== undefined)
      assert(
        Array.isArray(l.scenes) &&
          l.scenes.length <= 101 &&
          l.scenes.every((id) => id === 'surface' || hasRef(w.interiors, id)),
        'Ámbito de linterna inválido.'
      );
    conditions(l);
    assert(
      ![...(l.requires ?? []), ...(l.excludes ?? [])].some((f) =>
        ['equipment:lamp:on', 'equipment:lamp:off', 'equipment:lamp:equipped'].includes(f)
      ),
      'Las condiciones de uso no pueden depender de encender o equipar la propia lámpara: impediría recuperarla.'
    );
  }
  if (w.authorProfile) {
    const p = w.authorProfile;
    assert(
      record(p) &&
        string(p.life, 2500) &&
        string(p.thought, 2500) &&
        Array.isArray(p.works) &&
        p.works.length <= 30 &&
        p.works.every((t) => string(t, 300)),
      'Ficha de autor inválida.'
    );
  }
  if (w.knowledgeScrolls) {
    assert(
      Array.isArray(w.knowledgeScrolls) && w.knowledgeScrolls.length <= 50,
      'Colección de pergaminos inválida.'
    );
    const ids = new Set<string>();
    for (const s of w.knowledgeScrolls) {
      assert(
        record(s) &&
          validId(s.id) &&
          !ids.has(s.id) &&
          hasRef(w.memories, s.id) &&
          string(s.title, 160) &&
          Array.isArray(s.sections) &&
          s.sections.length > 0 &&
          s.sections.length <= 100,
        'Pergamino inválido.'
      );
      ids.add(s.id);
      const sections = new Set<string>();
      for (const e of s.sections) {
        conditions(e);
        assert(
          record(e) &&
            validId(e.id) &&
            !sections.has(e.id) &&
            string(e.title, 160) &&
            string(e.text, 2500),
          'Apartado de pergamino inválido.'
        );
        sections.add(e.id);
      }
    }
  }
  const enemyIds = new Set<string>();
  const allIds = new Set<string>();
  const objects: {
    id: string;
    spriteId?: string;
    lockFacing?: boolean;
    asset?: string;
    behavior?: string;
    characterId?: string;
    instanceId?: string;
  }[] = [...w.surface.objects];
  for (const [sceneId, i] of Object.entries(w.interiors)) {
    const viewHeight = i.viewport?.height ?? w.viewport?.height ?? 540,
      height = i.height ?? viewHeight;
    if (i.height !== undefined)
      assert(number(i.height, viewHeight, 10000), 'Altura de mapa inválida.');
    if (i.viewport)
      assert(
        record(i.viewport) && i.viewport.width === 1280 && viewHeight === 720,
        'La rejilla del interior nuevo es 1280 × 720.'
      );
    assert(
      record(i) &&
        string(i.name, 160) &&
        typeof i.subtitle === 'string' &&
        hasRef(w.assets, i.background) &&
        number(i.width, 960, 10000) &&
        number(i.floor, 0, height) &&
        record(i.spawn) &&
        number(i.spawn.x, 0, i.width) &&
        number(i.spawn.y, 0, height) &&
        Array.isArray(i.items) &&
        i.items.length <= 200 &&
        Array.isArray(i.regions) &&
        i.regions.length <= 200,
      'Interior inválido.'
    );
    if (i.tilemap) {
      const m = i.tilemap;
      assert(
        record(m) &&
          typeof m.src === 'string' &&
          /^maps\/[a-zA-Z0-9_./-]+\.(tmj|json)$/.test(m.src) &&
          !m.src.includes('..') &&
          Array.isArray(m.assets) &&
          m.assets.length <= 300 &&
          m.assets.every((id) => hasRef(w.assets, id)) &&
          (m.cameraMinY === undefined || number(m.cameraMinY, -720, 0)) &&
          number(m.actorHeight, 60, 240) &&
          number(m.jumpHeight, 20, 600) &&
          number(m.airTime, 0.2, 2) &&
          number(m.maxFall, 200, 3000) &&
          number(m.speed, 50, 600) &&
          string(m.revision, 100),
        'Mapa Tiled inválido.'
      );
    }
    if (i.backgroundGround !== undefined)
      assert(number(i.backgroundGround, 0.1, 539.9), 'Altura visual del suelo inválida.');
    if (i.template !== undefined)
      assert(
        ['room', 'cave', 'horizontal', 'stairs', 'two-level', 'elevator'].includes(i.template),
        'Plantilla de interior desconocida.'
      );
    if (w.viewport || i.viewport) {
      assert(
        i.floor >= 1 &&
          i.floor <= height - 1 &&
          i.width >= 1280 &&
          (!!i.tilemap || Math.abs(i.spawn.y - groundAt(i, i.spawn.x)) < 2),
        'El suelo y la aparición deben estar dentro del escenario y apoyar los pies.'
      );
      for (const r of i.regions)
        assert(
          r.x >= 0 && r.x + r.w <= i.width + 0.1 && r.y >= 0 && r.y < height,
          'Geometría fuera del escenario.'
        );
    }
    if (i.encounters) {
      assert(
        Array.isArray(i.encounters) && i.encounters.length <= 10,
        'Demasiados encuentros en esta escena.'
      );
      for (const raw of i.encounters) {
        const e = parseCombatEncounter(raw);
        assert(
          (e.reward?.items ?? []).every((id) => hasRef(w.inventoryItems, id)),
          'Objeto de combate inexistente.'
        );
        Object.assign(raw, e);
        assert(
          !enemyIds.has(e.id) &&
            hasRef(w.assets, e.asset) &&
            (e.characterId === undefined || hasRef(w.characters, e.characterId)) &&
            e.zone.max <= i.width &&
            e.y <= height &&
            e.checkpoint.x <= i.width &&
            e.checkpoint.y <= height &&
            (e.beforeDialogue === undefined || hasRef(w.dialogues, e.beforeDialogue)) &&
            (e.afterDialogue === undefined || hasRef(w.dialogues, e.afterDialogue)) &&
            (e.attack.asset === undefined || hasRef(w.assets, e.attack.asset)),
          'Recurso, diálogo, zona o ID de encuentro inválido.'
        );
        enemyIds.add(e.id);
        for (const id of e.reward?.concepts ?? [])
          assert(hasRef(w.concepts, id), 'Concepto de combate inexistente.');
        for (const id of e.reward?.memories ?? [])
          assert(hasRef(w.memories, id), 'Recuerdo de combate inexistente.');
      }
    }
    if (i.entryFall)
      assert(
        record(i.entryFall) && number(i.entryFall.height, 50, i.tilemap ? height : i.floor - 120),
        'Caída de entrada inválida.'
      );
    if (i.lighting) {
      const l = i.lighting;
      assert(
        record(l) &&
          number(l.darkness, 0, 0.98) &&
          (l.lampFlag === undefined || validId(l.lampFlag)),
        'Iluminación inválida.'
      );
      if (l.fadeTo)
        assert(
          record(l.fadeTo) && number(l.fadeTo.x, 1, i.width) && number(l.fadeTo.darkness, 0, 0.98),
          'Gradiente de luz inválido.'
        );
      if (l.lights)
        assert(
          Array.isArray(l.lights) &&
            l.lights.length <= 20 &&
            l.lights.every(
              (v) =>
                record(v) &&
                number(v.x, 0, i.width) &&
                number(v.y, 0, height) &&
                number(v.radius, 30, 1000) &&
                (v.flag === undefined || validId(v.flag))
            ),
          'Luz fija inválida.'
        );
    }
    for (const r of i.regions)
      if (r.objectId !== undefined)
        assert(
          validId(r.objectId) && i.items.some((o) => o.id === r.objectId),
          'La zona tiene una entrada inexistente.'
        );
    if (i.events) {
      const ids = new Set<string>();
      assert(Array.isArray(i.events) && i.events.length <= 50, 'Eventos inválidos.');
      for (const e of i.events) {
        conditions(e);
        assert(
          e.repeat === undefined || e.repeat === 'once' || e.repeat === 'visit',
          'Repetición de evento inválida.'
        );
        assert(
          record(e) &&
            validId(e.id) &&
            validId('event:' + sceneId + ':' + e.id) &&
            !ids.has(e.id) &&
            number(e.from, 0, i.width) &&
            number(e.to, e.from, i.width) &&
            hasRef(w.interactions, e.behavior),
          'Evento inválido.'
        );
        ids.add(e.id);
      }
    }
    for (const o of i.items) {
      conditions(o.visibleWhen);
      assert(
        o.passage === undefined ||
          (o.type === 'door' && ['manual', 'left', 'right'].includes(o.passage)),
        'Paso entre habitaciones inválido.'
      );
      assert(
        record(o) &&
          validId(o.id) &&
          string(o.label, 140) &&
          [
            'scroll',
            'torch',
            'warden',
            'lamp',
            'prisoner',
            'shadows',
            'chains',
            'stair',
            'door',
            'plato',
            'ship',
            'vase',
            'philosopher',
          ].includes(o.type) &&
          number(o.x, -500, 10500) &&
          number(o.y, -500, Math.max(1000, height)) &&
          (o.collectOnTouch === undefined || typeof o.collectOnTouch === 'boolean') &&
          (o.integrated === undefined || typeof o.integrated === 'boolean'),
        'Objeto interior inválido.'
      );
      if (o.hotspot) {
        const h = o.hotspot;
        assert(
          record(h) &&
            number(h.x, -500, 10500) &&
            number(h.y, -500, Math.max(1000, height)) &&
            number(h.w, 24, 800) &&
            number(h.h, 24, 800),
          'Zona interior inválida.'
        );
      }
      assert(
        (o.scale === undefined || number(o.scale, 0.15, 3)) &&
          (o.rotation === undefined || number(o.rotation, -360, 360)) &&
          (o.flip === undefined || typeof o.flip === 'boolean'),
        'Transformación interior inválida.'
      );
      objects.push(o);
    }
    const regions = new Set<string>();
    for (const r of i.regions) {
      assert(
        r.bottom === undefined ||
          (r.type === 'stairs' && number(r.bottom, i.tilemap ? 0 : r.y, height)),
        'Descanso inferior de escalera inválido.'
      );
      assert(
        record(r) &&
          validId(r.id) &&
          !regions.has(r.id) &&
          ['floor', 'solid', 'door', 'stairs', 'water', 'dialogue', 'event', 'elevator'].includes(
            r.type
          ) &&
          number(r.x, -500, 10500) &&
          number(r.y, -500, Math.max(1000, height)) &&
          number(r.w, 1, 10000) &&
          number(r.h, 1, 10000),
        'Región inválida.'
      );
      regions.add(r.id);
    }
  }
  for (const o of objects) {
    assert(
      (o.spriteId === undefined || hasRef(w.assets, o.spriteId)) &&
        (o.lockFacing === undefined || typeof o.lockFacing === 'boolean'),
      'Aspecto de aparición inválido.'
    );
    assert(
      (o.characterId === undefined ||
        (validId(o.characterId) && hasRef(w.characters, o.characterId))) &&
        (o.instanceId === undefined || o.instanceId === o.id),
      'Instancia o identidad de NPC inválida.'
    );
    assert(
      'tooltip' in o ? o.tooltip === undefined || string(o.tooltip as string, 600) : true,
      'Descripción de objeto inválida.'
    );
    assert(validId(o.id) && !allIds.has(o.id), 'ID de objeto duplicado: ' + o.id);
    allIds.add(o.id);
    assert(
      o.asset === undefined || hasRef(w.assets, o.asset),
      'Recurso de objeto inexistente: ' + o.id
    );
    assert(
      o.behavior === undefined || hasRef(w.interactions, o.behavior),
      'Interacción inexistente: ' + o.id
    );
  }
  for (const id of enemyIds) assert(!allIds.has(id), 'El enemigo comparte ID con un objeto o NPC.');
  const reward = (r: Reward | undefined) => {
    if (!r) return;
    assert(record(r), 'Recompensa inválida.');
    for (const key of ['flags', 'concepts', 'memories'] as const) {
      const list = r[key];
      assert(
        list === undefined || (Array.isArray(list) && list.length <= 50 && list.every(validId)),
        'Recompensa inválida.'
      );
      if (key !== 'flags')
        for (const id of list ?? []) assert(hasRef(w[key], id), 'Recompensa sin definición: ' + id);
    }
    if (r.items)
      assert(
        Array.isArray(r.items) &&
          r.items.length <= 50 &&
          r.items.every((id) => validId(id) && hasRef(w.inventoryItems, id)),
        'Objeto de recompensa inexistente.'
      );
  };
  const choice = (c: Choice) => {
    for (const list of [c.requires, c.excludes])
      assert(
        list === undefined || (Array.isArray(list) && list.every(validId)),
        'Condición de respuesta inválida.'
      );
    assert(
      record(c) &&
        validId(c.id) &&
        string(c.text, 600) &&
        (c.feedback === undefined || string(c.feedback)) &&
        (c.consequence === undefined || string(c.consequence)),
      'Opción inválida.'
    );
    reward(c.reward);
  };
  if (w.dialogueLocales !== undefined) {
    assert(record(w.dialogueLocales), 'Catálogos de idioma inválidos.');
    for (const [language, catalog] of Object.entries(w.dialogueLocales)) {
      assert(/^[a-z]{2}(?:-[A-Z]{2})?$/.test(language) && record(catalog), 'Idioma inválido.');
      assert(
        Object.entries(catalog).every(
          ([key, value]) => key.length <= 1200 && typeof value === 'string' && value.length <= 5000
        ),
        'Texto de idioma inválido.'
      );
    }
  }
  if (w.storyFlags !== undefined) {
    assert(
      record(w.storyFlags) && Object.keys(w.storyFlags).every(validId),
      'Registro de acontecimientos inválido.'
    );
    for (const f of Object.values(w.storyFlags))
      assert(
        record(f) && string(f.label, 160) && ['state', 'event', 'mission', 'door'].includes(f.kind),
        'Acontecimiento inválido.'
      );
  }
  if (w.inventoryItems) {
    assert(
      record(w.inventoryItems) &&
        Object.keys(w.inventoryItems).length <= 200 &&
        Object.keys(w.inventoryItems).every(validId),
      'Catálogo de inventario inválido.'
    );
    for (const item of Object.values(w.inventoryItems)) {
      assert(
        record(item) &&
          string(item.name, 140) &&
          hasRef(w.assets, item.asset) &&
          string(item.description) &&
          string(item.category, 80) &&
          string(item.functionality, 600) &&
          (item.equipment === undefined || item.equipment === 'lamp'),
        'Objeto funcional inválido.'
      );
      if (item.missions)
        assert(
          Array.isArray(item.missions) &&
            item.missions.every((id) => w.missions.some((m) => m.flag === id)),
          'Objetivo del objeto inexistente.'
        );
      if (item.commands) {
        assert(
          record(item.commands) &&
            Object.keys(item.commands).every((k) =>
              ['use', 'equip', 'unequip', 'give'].includes(k)
            ),
          'Comandos de objeto inválidos.'
        );
        for (const op of Object.values(item.commands)) {
          conditions(op);
          assert(
            op.recipient === undefined || hasRef(w.characters, op.recipient),
            'Destinatario inexistente.'
          );
          assert(
            record(op) &&
              string(op.label, 140) &&
              (op.consume === undefined || typeof op.consume === 'boolean') &&
              Array.isArray(op.actions) &&
              op.actions.every((a) => a.type !== 'inventory'),
            'Operación inválida o recursiva.'
          );
          if (op.scenes)
            assert(
              Array.isArray(op.scenes) &&
                op.scenes.every((id) => id === 'surface' || hasRef(w.interiors, id)),
              'Escena de uso inexistente.'
            );
        }
      }
    }
  }
  for (const b of [
    ...Object.values(w.interactions),
    ...Object.values(w.inventoryItems ?? {}).flatMap((item) => Object.values(item.commands ?? {})),
  ]) {
    assert(
      record(b) &&
        (b.excludes === undefined || (Array.isArray(b.excludes) && b.excludes.every(validId))) &&
        (b.requires === undefined || (Array.isArray(b.requires) && b.requires.every(validId))) &&
        (b.blockedText === undefined || string(b.blockedText)) &&
        Array.isArray(b.actions) &&
        b.actions.length > 0 &&
        b.actions.length <= 10,
      'Interacción inválida.'
    );
    for (const a of b.actions) {
      assert(record(a), 'Acción inválida.');
      conditions(a);
      assert(
        a.enabled === undefined || typeof a.enabled === 'boolean',
        'Estado de acción inválido.'
      );
      switch (a.type) {
        case 'inventory':
          assert(
            hasRef(w.inventoryItems, a.item) &&
              ['use', 'equip', 'unequip', 'give'].includes(a.command),
            'Operación de inventario inválida.'
          );
          break;
        case 'equipment':
          assert(
            ['equip', 'unequip', 'toggle', 'turnOn', 'turnOff'].includes(a.command),
            'Comando de equipo inválido.'
          );
          break;
        case 'record':
          reward(a.reward);
          break;
        case 'examine':
          assert(string(a.text), 'Examen sin texto.');
          break;
        case 'talk':
          assert(hasRef(w.dialogues, a.target), 'Diálogo inexistente.');
          break;
        case 'activity':
          assert(hasRef(w.activities, a.target), 'Actividad inexistente.');
          break;
        case 'enter':
          assert(hasRef(w.interiors, a.target), 'Puerta sin interior.');
          break;
        case 'concept':
        case 'memory':
          assert(
            hasRef(w[a.type === 'concept' ? 'concepts' : 'memories'], a.target),
            'Descubrimiento inexistente.'
          );
          break;
        case 'collect':
          assert(
            a.item === undefined || hasRef(w.inventoryItems, a.item),
            'Objeto recogible sin ficha.'
          );
        case 'activate':
        case 'open':
        case 'unlock':
          assert(string(a.text), 'Acción sin texto.');
          reward(a.reward);
          break;
        case 'portal':
          assert(
            validId(a.target) && (a.spawn === undefined || validId(a.spawn)),
            'Destino de portal inválido.'
          );
          break;
        case 'lift':
          assert(
            Object.values(w.interiors).some((i) =>
              i.regions.some((r) => r.id === a.target && r.type === 'elevator')
            ),
            'Ascensor inexistente.'
          );
          break;
        case 'return-world':
        case 'return':
        case 'surface':
          break;
        default:
          throw Error('Acción no soportada.');
      }
    }
  }
  assert(hasRef(w.dialogues, w.intro), 'Falta el encuentro inicial.');
  for (const d of Object.values(w.dialogues)) {
    assert(
      record(d) &&
        (d.title === undefined || (string(d.title, 160) && d.title.trim().length > 0)) &&
        (d.style === undefined || ['parchment', 'ink'].includes(d.style)) &&
        record(d.nodes) &&
        Object.keys(d.nodes).length <= 200 &&
        Object.keys(d.nodes).every(validId) &&
        hasRef(d.nodes, d.start),
      'Grafo de diálogo inválido.'
    );
    reward(d.reward);
    if (d.entries) {
      assert(Array.isArray(d.entries) && d.entries.length <= 50, 'Entradas de diálogo inválidas.');
      for (const entry of d.entries) {
        conditions(entry);
        assert(
          record(entry) &&
            (entry.label === undefined || string(entry.label, 160)) &&
            hasRef(d.nodes, entry.node),
          'Entrada de diálogo inexistente.'
        );
      }
    }
    for (const n of Object.values(d.nodes)) {
      assert(
        record(n) &&
          (n.speakerId === undefined || ['sofia', 'narrator'].includes(n.speakerId)) &&
          (n.kind === undefined || ['line', 'decision', 'branch'].includes(n.kind)) &&
          (n.characterId === undefined || hasRef(w.characters, n.characterId)) &&
          string(n.speaker, 160) &&
          (n.portrait === undefined || hasRef(w.assets, n.portrait)) &&
          string(n.text) &&
          Array.isArray(n.choices) &&
          n.choices.length > 0 &&
          n.choices.length <= 8,
        'Nodo de diálogo inválido.'
      );
      if (n.kind === 'line')
        assert(n.choices.length === 1, 'Un diálogo simple tiene una continuación.');
      if (n.kind === 'decision' || n.kind === 'branch')
        assert(n.choices.length >= 2, 'Una decisión necesita al menos dos opciones.');
      const ids = new Set<string>();
      for (const c of n.choices) {
        choice(c);
        assert(
          !ids.has(c.id) && (c.next === undefined || hasRef(d.nodes, c.next)),
          'Opción repetida o destino de diálogo inexistente.'
        );
        ids.add(c.id);
      }
    }
    const visited = new Set<string>(),
      queue = [d.start, ...(d.entries ?? []).map((e) => e.node)];
    let terminal = false;
    while (queue.length) {
      const id = queue.pop()!;
      if (visited.has(id)) continue;
      visited.add(id);
      for (const c of d.nodes[id].choices) {
        if (c.next) queue.push(c.next);
        else terminal = true;
      }
    }
    assert(terminal, 'El diálogo no tiene una salida alcanzable.');
    const exits = new Set(
      Object.entries(d.nodes)
        .filter(([, n]) => n.choices.some((c) => !c.next))
        .map(([id]) => id)
    );
    let changed = true;
    while (changed) {
      changed = false;
      for (const [id, n] of Object.entries(d.nodes))
        if (!exits.has(id) && n.choices.some((c) => c.next && exits.has(c.next))) {
          exits.add(id);
          changed = true;
        }
    }
    assert(
      [...visited].every((id) => exits.has(id)),
      'Hay una rama de diálogo sin salida.'
    );
  }
  for (const a of Object.values(w.activities)) {
    assert(record(a) && string(a.title, 160) && string(a.prompt), 'Actividad inválida.');
    reward(a.reward);
    if (a.type === 'question') {
      assert(
        Array.isArray(a.options) &&
          a.options.length >= 2 &&
          a.options.length <= 8 &&
          a.options.some((o) => o.correct),
        'Pregunta sin alternativas o sin respuesta válida.'
      );
      const ids = new Set<string>();
      for (const o of a.options) {
        assert(
          record(o) &&
            validId(o.id) &&
            !ids.has(o.id) &&
            string(o.text, 600) &&
            string(o.feedback) &&
            typeof o.correct === 'boolean',
          'Opción de pregunta inválida.'
        );
        ids.add(o.id);
      }
    } else if (a.type === 'pairs') {
      assert(
        Array.isArray(a.pairs) && a.pairs.length >= 2 && a.pairs.length <= 20,
        'Parejas inválidas.'
      );
      const ids = new Set<string>();
      for (const p of a.pairs) {
        assert(
          record(p) &&
            validId(p.id) &&
            !ids.has(p.id) &&
            string(p.left, 500) &&
            string(p.right, 500) &&
            string(p.feedback),
          'Pareja inválida.'
        );
        ids.add(p.id);
      }
    } else if (a.type === 'classify') {
      assert(
        Array.isArray(a.categories) &&
          a.categories.length >= 2 &&
          a.categories.length <= 6 &&
          Array.isArray(a.items) &&
          a.items.length > 0 &&
          a.items.length <= 30,
        'Clasificación inválida.'
      );
      const cats = new Set<string>();
      for (const c of a.categories) {
        assert(validId(c.id) && !cats.has(c.id) && string(c.label, 120), 'Categoría inválida.');
        cats.add(c.id);
      }
      const ids = new Set<string>();
      for (const i of a.items) {
        assert(
          validId(i.id) &&
            !ids.has(i.id) &&
            string(i.text, 700) &&
            cats.has(i.category) &&
            string(i.feedback),
          'Evidencia inválida.'
        );
        ids.add(i.id);
      }
    } else if (a.type === 'decisions') {
      assert(
        Array.isArray(a.options) &&
          a.options.length >= 2 &&
          a.options.length <= 8 &&
          Array.isArray(a.reasons) &&
          a.reasons.length >= 2 &&
          a.reasons.length <= 8,
        'Decisión inválida.'
      );
      const ids = new Set<string>();
      for (const c of a.options) {
        choice(c);
        assert(
          !ids.has(c.id) && string(c.consequence),
          'Decisión sin consecuencia o ID duplicado.'
        );
        ids.add(c.id);
      }
      assert(
        a.reasons.some((r) => r.adequate),
        'Falta una argumentación pertinente.'
      );
      ids.clear();
      for (const r of a.reasons) {
        assert(
          validId(r.id) &&
            !ids.has(r.id) &&
            string(r.text, 700) &&
            string(r.feedback) &&
            typeof r.adequate === 'boolean',
          'Argumentación inválida.'
        );
        ids.add(r.id);
      }
    } else throw Error('Minijuego no soportado.');
  }
  for (const defs of [w.concepts, w.memories])
    for (const v of Object.values(defs))
      assert(record(v) && string(v.name, 160) && string(v.text), 'Descubrimiento inválido.');
  assert(
    Array.isArray(w.missions) &&
      w.missions.length <= 50 &&
      w.missions.every((m) => validId(m.flag) && string(m.title, 160) && string(m.goal)),
    'Objetivos inválidos.'
  );
  for (const m of w.missions) {
    conditions(m);
    reward(m.reward);
    if (m.stages) {
      const seen = new Set<string>();
      assert(
        Array.isArray(m.stages) && m.stages.length > 0 && m.stages.length <= 30,
        'Etapas de misión inválidas.'
      );
      for (const stage of m.stages) {
        conditions(stage);
        assert(
          record(stage) &&
            validId(stage.id) &&
            !seen.has(stage.id) &&
            string(stage.title, 160) &&
            string(stage.goal) &&
            Array.isArray(stage.completeWhen) &&
            stage.completeWhen.length > 0 &&
            stage.completeWhen.every(validId) &&
            !stage.completeWhen.includes(m.flag) &&
            (stage.item === undefined || hasRef(w.inventoryItems, stage.item)),
          'Etapa de misión inválida.'
        );
        seen.add(stage.id);
      }
    }
  }
  if (w.spawns) {
    assert(
      record(w.spawns) &&
        Object.keys(w.spawns).length <= 200 &&
        Object.keys(w.spawns).every(validId),
      'Puntos de aparición inválidos.'
    );
    for (const p of Object.values(w.spawns)) {
      assert(record(p), 'Aparición inválida.');
      if (p.scene === 'surface')
        assert(number(p.angle, -36000, 36000), 'Ángulo de aparición inválido.');
      else {
        const i = w.interiors[p.scene];
        assert(
          !!i &&
            number(p.x, 0, i.width) &&
            number(p.y, 0, i.height ?? i.viewport?.height ?? height) &&
            (!(w.viewport || i.viewport) || !!i.tilemap || Math.abs(p.y! - groundAt(i, p.x!)) < 2),
          'Escena o posición de aparición inválida.'
        );
      }
    }
  }
  return structuredClone(w);
}
export function configurePrimaryBehavior(
  previous: Behavior | undefined,
  action: Action,
  requires: string[]
): Behavior {
  action = { ...action };
  const old = previous?.actions[0];
  if (old)
    for (const key of ['enabled', 'requires', 'excludes'] as const)
      if (action[key] === undefined && old[key] !== undefined)
        (action as unknown as Record<string, unknown>)[key] = structuredClone(old[key]);
  if (action.type === 'collect' && old?.type === 'collect' && action.item === undefined && old.item)
    action = { ...action, item: old.item };
  if (
    action.type === 'portal' &&
    old?.type === 'portal' &&
    action.target === old.target &&
    action.spawn === undefined
  )
    action = { ...action, spawn: old.spawn };
  if ('reward' in action && old && 'reward' in old)
    action = { ...action, reward: { ...old.reward, ...action.reward } };
  return { ...previous, requires, actions: [action, ...(previous?.actions.slice(1) ?? [])] };
}
