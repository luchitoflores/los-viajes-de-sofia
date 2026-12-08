import { runtimeAssetUrl } from './runtime-assets';
import { sceneAssetIds, restoreSceneVisuals, type SceneVisualPack } from '../worlds/scene-assets';
import { restorePlatoRescue } from '../worlds/plato-rescue';
import { restoreCombatContent, type CombatPack } from '../worlds/combat-compatibility';
import { restorePlatoSearch, type PlatoSearchPack } from '../worlds/plato-search';
import {
  syncInventoryFlags,
  ownsItem,
  objectItem,
  itemCommandStatus,
  executeItemCommand,
} from '../worlds/inventory-operations';
import { activeObjective, stageComplete, syncMissionProgress } from '../worlds/mission-progress';
import { enrichCollections, grantKnowledge, type CollectionExtra } from '../worlds/knowledge';
import { collectionView } from './collection-view';
import { draftSnapshot, restoreDraftSnapshot, finishDraftSnapshot, hasDraftWrites } from './drafts';
import { engineSettings, saveSettings } from './engine-settings';
import { arrivalFacing, flightPath, travelDirection } from '../gameplay/travel-direction';
import { setRoomFloor } from '../worlds/room-floor';
import {
  mechanicsFor,
  lampState,
  commandLamp,
  syncEquipmentFlags,
  type LampCommand,
} from '../worlds/equipment';
import { pendingConversation } from './conversation-status';
import { notifyObjectiveChange } from './objective-notice';
import { restorePlatoContinuity } from '../worlds/plato-compatibility';
import { jsonResource } from './json-resource';
import { parseProject, type ProjectBundle } from '../worlds/project';
import { meets, visibleObject } from '../worlds/narrative';
import { editDialogues } from './dialogue-editor';
import {
  PLAY_MODE,
  profileKey,
  parseStory,
  storyAccess,
  modeName,
  canWriteProgress,
  type StoryRoute,
} from './play-session';
import { ensureShip } from '../worlds/spaceport';
import {
  identifyHost,
  characterRecords,
  applyCharacters,
  addCharacter,
  parseCharacter,
  type CharacterRecord,
} from '../worlds/characters';
import {
  TEMPLATE_IDS,
  TEMPLATE_NAMES,
  TEMPLATE_BACKGROUNDS,
  type TemplateId,
  characterAsset,
} from '../worlds/templates';
import {
  compileBatch,
  connectInstruction,
  resolveSpawn,
  validateConnections,
} from '../worlds/generator';
import { BUILTIN_ASSETS, createWorld, addInterior } from '../worlds/authoring';
import { CAST_IDS } from '../cast';
import { GALAXY_WORLDS } from '../galaxy';
import {
  parseWorld,
  parseAsset,
  configurePrimaryBehavior,
  validAssetSource,
  validId,
  type WorldDefinition,
  type WorldObject,
  type InteriorItem,
  type Region,
  type Action,
  type Behavior,
  type Asset,
  type InventoryCommand,
} from '../worlds/schema';
import { parseCatalog, planetsOnRoute, registerWorld, type Catalog } from '../worlds/catalog';
import { freshProgress, restoreProgress, gate, reward, type WorldProgress } from './progression';
import {
  readDraft,
  readDrafts,
  writeDraft,
  readResources,
  writeResources,
  readCharacters,
  writeCharacter,
  writeDraftBatch,
} from './drafts';
import { ContentPlayer, escape, bind } from './content-player';
import { ART, type PlanetObject, type PlanetSave } from '../planet-model';
import type { PlanetContext } from '../planet-scene';
export interface UniverseHost {
  objectives?: () => void;
  nearbyCharacters?: () => string[];
  pickup?: (id: string, name: string, text: string) => void;
  showModes: () => void;
  faceCharacter: (id: string) => void;
  legacyFlags: () => Record<string, boolean>;
  flyTo: (
    image: string,
    name: string,
    load: () => Promise<void>,
    fromMap?: boolean,
    direction?: 1 | -1,
    via?: { id: string; name: string; image: string }[]
  ) => Promise<void>;
  cancelShip: () => void;
  editScene: (inside: boolean) => void;
  useResource: (id: string, asset: Asset) => Promise<void>;
  lift: (id: string) => void;
  legacyMet: (id: string) => boolean;
  ready: () => Promise<void>;
  show: (html: string, kind?: 'story' | 'dark' | 'light') => void;
  close: () => void;
  note: (text: string) => void;
  surface: () => void;
  interior: () => void;
  refresh: () => void;
  snapshot: () => void;
  restart: () => void;
  position: () => { angle: number; height: number; x?: number; y?: number };
  legacy: (index?: number) => void;
  release: (keep: Set<string>) => void;
}
const KEY = profileKey('sofia-universe-progress-v1'),
  CATALOG_KEY = 'sofia-universe-catalog-v1';
const hash = (src: string) => {
  let h = 2166136261;
  for (let i = 0; i < src.length; i++) h = Math.imul(h ^ src.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36) + '-' + src.length;
};
const button = (id: string, text: string) => `<button data-run="${id}">${escape(text)}</button>`;
export class Universe {
  private combatPack: CombatPack | undefined;
  private searchPack: PlatoSearchPack | undefined;
  private inventoryWorlds = new Map<string, WorldDefinition>();
  private collectionExtras: Record<string, CollectionExtra> = {};
  private editorSession: {
    world: WorldDefinition | null;
    progress: WorldProgress | null;
    last: string | null;
    worlds: WorldDefinition[];
    drafts: Awaited<ReturnType<typeof draftSnapshot>>;
    settings: ReturnType<typeof engineSettings>;
    catalog: Catalog | null;
    catalogRaw: string | null;
    resources: Record<string, Asset>;
    characters: Record<string, CharacterRecord>;
    overrides: Record<string, CharacterRecord>;
  } | null = null;
  resetEditorPreview() {
    if (!this.world || !this.current) return;
    const inside = this.current.interior;
    this.current = freshProgress(this.world);
    this.current.introComplete = true;
    this.current.interior = inside;
    this.current.interiorX = inside ? this.world.interiors[inside].spawn.x : null;
  }
  async beginEditorSession() {
    if (this.editorSession) return;
    this.editorSession = {
      world: this.world ? structuredClone(this.world) : null,
      progress: this.current ? structuredClone(this.current) : null,
      last: this.last,
      worlds: await this.definitions(),
      drafts: await draftSnapshot(),
      settings: engineSettings(),
      catalog: this.catalog ? structuredClone(this.catalog) : null,
      catalogRaw: localStorage.getItem(CATALOG_KEY),
      resources: structuredClone(this.libraryAssets),
      characters: structuredClone(this.characterCatalog),
      overrides: structuredClone(this.characterOverrides),
    };
  }
  async editorHasChanges() {
    const s = this.editorSession;
    if (!s) return false;
    const settings =
      JSON.stringify(engineSettings()) !== JSON.stringify(s.settings) ||
      JSON.stringify(this.catalog) !== JSON.stringify(s.catalog);
    if (!hasDraftWrites())
      return (
        settings ||
        (!!this.world &&
          JSON.stringify(this.world) !==
            JSON.stringify(s.worlds.find((w) => w.id === this.world!.id)))
      );
    return (
      settings ||
      JSON.stringify(await this.definitions()) !== JSON.stringify(s.worlds) ||
      JSON.stringify(this.characterOverrides) !== JSON.stringify(s.overrides)
    );
  }
  async finishEditorSession(keep: boolean) {
    const s = this.editorSession;
    if (!s) return { sameScene: false, changed: false };
    const changed = await this.editorHasChanges(),
      sameScene = this.world?.id === s.world?.id && this.current?.interior === s.progress?.interior,
      latest =
        keep && s.world ? (await this.definitions()).find((w) => w.id === s.world!.id) : undefined;
    if (!keep) await restoreDraftSnapshot(s.drafts);
    else finishDraftSnapshot();
    if (!keep && changed) {
      this.inventoryWorlds = new Map(s.worlds.map((w) => [w.id, w]));
      this.catalog = s.catalog;
      s.catalogRaw === null
        ? localStorage.removeItem(CATALOG_KEY)
        : localStorage.setItem(CATALOG_KEY, s.catalogRaw);
      saveSettings(s.settings);
      for (const id of Object.keys(this.libraryAssets)) delete this.libraryAssets[id];
      Object.assign(this.libraryAssets, s.resources);
      for (const id of Object.keys(this.characterCatalog)) delete this.characterCatalog[id];
      Object.assign(this.characterCatalog, s.characters);
      this.characterOverrides = s.overrides;
    }
    this.world = latest ?? s.world;
    this.current = this.world && s.progress ? restoreProgress(this.world, s.progress) : s.progress;
    this.last = s.last;
    this.eventBusy = false;
    this.visitEvents.clear();
    if (this.world) this.makeContext();
    this.editorSession = null;
    return { sameScene, changed: keep && changed };
  }

  world: WorldDefinition | null = null;
  context: PlanetContext | undefined;
  catalog: Catalog | null = null;
  private current: WorldProgress | null = null;
  private saved: Record<string, unknown> = {};
  private last: string | null = null;
  private loadGeneration = 0;
  private travelBusy = false;
  private legacyWorld: WorldDefinition | null = null;
  private legacyProgress: WorldProgress | null = null;
  private legacyPlayer: ContentPlayer;
  private journeys: {
    world: string;
    interior: string | null;
    x: number | null;
    angle: number;
    height: number;
    trail?: { interior: string | null; x: number | null }[];
    entry?: string | null;
  }[] = [];
  private characterMemory: Record<string, string[]> = {};
  story: StoryRoute | null = null;
  private eventBusy = false;
  private storyEntry = false;
  private choosingFlight = false;
  private flightBusy = false;
  private characterOverrides: Record<string, CharacterRecord> = {};
  readonly characterCatalog: Record<string, CharacterRecord> = {};
  readonly libraryAssets: Record<string, Asset> = { ...BUILTIN_ASSETS };
  readonly legacyResources = new Set<string>();
  readonly unavailableWorlds = new Map<string, string>();
  private publishedSources = new Map<string, string>();
  private visitEvents = new Set<string>();
  private checkedImages = new Set<string>();
  private sceneVisuals: SceneVisualPack | null = null;
  readonly player: ContentPlayer;
  constructor(private host: UniverseHost) {
    this.player = new ContentPlayer(
      () => this.world!,
      () => this.progress,
      {
        face: host.faceCharacter,
        show: host.show,
        close: host.close,
        save: () => {
          this.store();
          this.host.refresh();
        },
        atlas: () => this.showAtlas(),
        remember: (id, dialogue) => this.rememberCharacter(id, dialogue),
      }
    );
    this.legacyPlayer = new ContentPlayer(
      () => this.legacyWorld!,
      () => this.legacyProgress!,
      {
        face: host.faceCharacter,
        show: host.show,
        close: host.close,
        save: () => this.saveProgress(this.legacyWorld!.id, this.legacyProgress!),
        atlas: () => this.showAtlas(),
        remember: (id, dialogue) => this.rememberCharacter(id, dialogue),
      }
    );
  }
  canVisit(id: string) {
    return (
      this.catalog?.planets.find((p) => p.id === id)?.kind === 'home' ||
      PLAY_MODE === 'free' ||
      storyAccess(this.story, id, (world, flags, legacy) =>
        legacy
          ? flags.every((f) => this.host.legacyFlags()[f])
          : flags.every((f) => (this.saved[world] as Partial<WorldProgress>)?.flags?.includes(f))
      )
    );
  }
  get active() {
    return this.world !== null;
  }
  get progress() {
    if (!this.current) throw Error('No hay un planeta activo.');
    return this.current;
  }
  private async definition(entry: Catalog['planets'][number]) {
    const finish = (raw: WorldDefinition) => {
      let w = restorePlatoContinuity(raw);
      if (this.searchPack) w = restorePlatoSearch(w, this.searchPack);
      if (this.combatPack) w = restoreCombatContent(w, this.combatPack);
      if (this.combatPack?.rescue) w = restorePlatoRescue(w, this.combatPack.rescue);
      if (this.sceneVisuals) w = restoreSceneVisuals(w, this.sceneVisuals);
      w = parseWorld(enrichCollections(w, this.collectionExtras[entry.id]));
      this.inventoryWorlds.set(w.id, w);
      return w;
    };
    const draft = await readDraft(entry.id);
    if (
      draft &&
      ((draft as WorldDefinition).journey ||
        Object.keys((draft as WorldDefinition).interiors ?? {}).length)
    )
      return finish(parseWorld(draft));
    let published;
    try {
      published = await jsonResource(entry.source, !!draft);
    } catch (e) {
      const fallback = this.publishedSources.get(entry.id);
      if (!fallback || fallback === entry.source) throw e;
      published = await jsonResource(fallback);
    }
    if (draft && published?.journey)
      return finish(
        parseWorld({
          ...published,
          dialogues: { ...published.dialogues, ...(draft as WorldDefinition).dialogues },
        })
      );
    return finish(parseWorld(draft ?? published));
  }
  async boot() {
    try {
      const library = await jsonResource('engine-project.json', true);
      if (library) {
        if (
          library.format !== 'sofia-engine-library' ||
          library.version !== 1 ||
          !library.resources ||
          !Array.isArray(library.characters)
        )
          throw Error('Biblioteca publicada inválida.');
        for (const [id, a] of Object.entries(library.resources)) {
          if (!validId(id)) throw Error('ID de recurso publicado inválido.');
          this.libraryAssets[id] = parseAsset(a);
        }
        for (const raw of library.characters) {
          const c = parseCharacter(raw);
          this.characterCatalog[c.id] = c;
          this.characterOverrides[c.id] = c;
        }
      }
    } catch (e) {
      this.host.note((e as Error).message);
    }
    try {
      for (const [id, asset] of Object.entries(await readResources()))
        if (validId(id)) this.libraryAssets[id] = parseAsset(asset);
    } catch (e) {
      this.host.note((e as Error).message);
    }
    try {
      for (const raw of await readDrafts()) {
        try {
          this.rememberResources(parseWorld(raw));
        } catch {
          this.host.note('Hay un borrador inválido en la biblioteca; se conserva sin cargarlo.');
        }
      }
    } catch (e) {
      this.host.note((e as Error).message);
    }
    try {
      this.catalog = parseCatalog(await jsonResource('worlds/index.json'));
      this.publishedSources = new Map(this.catalog.planets.map((p) => [p.id, p.source]));
      const custom = localStorage.getItem(CATALOG_KEY);
      if (custom) {
        const extra = parseCatalog(JSON.parse(custom));
        const merge = <T extends { id: string }>(a: T[], b: T[]) => [
          ...new Map(
            [...a, ...b].map((v) => [v.id, { ...a.find((old) => old.id === v.id), ...v }])
          ).values(),
        ];
        this.catalog = parseCatalog({
          ...this.catalog,
          galaxies: merge(this.catalog.galaxies, extra.galaxies),
          systems: merge(this.catalog.systems, extra.systems),
          themes: merge(this.catalog.themes, extra.themes),
          planets: merge(
            this.catalog.planets.filter(
              (p) =>
                !extra.planets.some(
                  (custom) => custom.philosopherId === p.philosopherId && custom.id !== p.id
                )
            ),
            extra.planets
          ).sort((a, b) => {
            const rank = (id: string) => {
              const i = extra.planets.findIndex((p) => p.id === id);
              return i < 0 ? 999999 : i;
            };
            return rank(a.id) - rank(b.id);
          }),
        });
      }
    } catch {
      this.host.note(
        'No se pudo cargar el atlas de autores. Los prototipos anteriores siguen disponibles.'
      );
      return;
    }
    try {
      const c = await jsonResource('collections.json', true);
      if (
        c?.format === 'sofia-collections' &&
        c.version === 1 &&
        c.worlds &&
        typeof c.worlds === 'object'
      )
        this.collectionExtras = c.worlds;
    } catch {}
    try {
      const pack = await jsonResource('worlds/plato-combat.json', true);
      if (pack) this.combatPack = pack;
    } catch (e) {
      this.host.note((e as Error).message);
    }
    try {
      const pack = await jsonResource('worlds/plato-search-introduction.json', true);
      if (pack) this.searchPack = pack;
    } catch (e) {
      this.host.note((e as Error).message);
    }
    try {
      this.sceneVisuals = await jsonResource('worlds/plato-visuals.json', true);
    } catch (e) {
      this.host.note((e as Error).message);
    }
    try {
      this.story = parseStory(
        await jsonResource('worlds/story.json'),
        this.catalog.planets.map((p) => p.id)
      );
    } catch (e) {
      this.host.note((e as Error).message);
    }
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (
        value?.version === 1 &&
        value.worlds &&
        typeof value.worlds === 'object' &&
        !Array.isArray(value.worlds)
      ) {
        for (const [id, p] of Object.entries(value.worlds)) if (validId(id)) this.saved[id] = p;
        if (validId(value.last)) this.last = value.last;
        if (Array.isArray(value.journeys))
          this.journeys = value.journeys
            .filter(
              (p: any) =>
                p &&
                validId(p.world) &&
                (p.interior === null || validId(p.interior)) &&
                (p.x === null || Number.isFinite(p.x)) &&
                Number.isFinite(p.angle) &&
                Number.isFinite(p.height)
            )
            .slice(-50);
        if (value.characterMemory && typeof value.characterMemory === 'object')
          for (const [id, values] of Object.entries(value.characterMemory))
            if (validId(id) && Array.isArray(values))
              this.characterMemory[id] = values
                .filter((v) => typeof v === 'string' && v.length < 250)
                .slice(-200);
      }
    } catch {
      this.host.note(
        'No se pudo leer el progreso del universo; las partidas anteriores se conservan.'
      );
    }
    for (const entry of this.catalog.planets) {
      try {
        const w = identifyHost(await this.definition(entry));
        this.rememberCharacters(w);
        if (w.journey) delete entry.legacy;
        if (w.journey?.legacyCompletionFlags?.every((f) => this.host.legacyFlags()[f])) {
          const p = restoreProgress(w, this.saved[w.id]);
          reward(p, { flags: [w.journey.completionFlag, 'legacy-completion-preserved'] });
          this.saved[w.id] = p;
        }
      } catch (e) {
        this.unavailableWorlds.set(entry.id, (e as Error).message);
      }
    }
    try {
      for (const c of await readCharacters()) {
        const record = parseCharacter(c);
        this.characterCatalog[c.id] = record;
        this.characterOverrides[c.id] = record;
      }
    } catch (e) {
      this.host.note((e as Error).message);
    }
    if (this.last && !this.catalog?.planets.some((p) => p.id === this.last)) this.last = null;
    if (!this.last && !this.legacyWorld && !this.world && this.catalog?.planets.length)
      this.last =
        this.catalog.planets.find((p) => p.kind === 'home')?.id ??
        this.story?.stages[0]?.world ??
        this.catalog.planets[0].id;
    const candidates = [
      ...new Set(
        [this.last, ...this.catalog.planets.map((p) => p.id)].filter((id): id is string => !!id)
      ),
    ];
    for (const id of candidates) {
      if (this.unavailableWorlds.has(id)) continue;
      try {
        await this.load(id, false);
        break;
      } catch (e) {
        this.unavailableWorlds.set(id, (e as Error).message);
      }
    }
    if (this.unavailableWorlds.size)
      this.host.note(
        'Hay mundos importados pendientes de recuperar. Puedes seguir jugando y reimportarlos desde el motor.'
      );
  }
  private saveProgress(id: string, p: WorldProgress) {
    if (!canWriteProgress()) return true;
    if (this.world?.id === id) this.host.objectives?.();
    if (this.world?.id === id)
      notifyObjectiveChange(this.world, this.saved[id] as Partial<WorldProgress> | undefined, p);
    this.saved[id] = {
      ...structuredClone(p),
      planet: { ...structuredClone(p.planet), objects: [] },
    };
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          version: 1,
          last: this.world?.id ?? this.last,
          worlds: this.saved,
          journeys: this.journeys,
          characterMemory: this.characterMemory,
        })
      );
    } catch {
      this.host.note(
        'No se pudo guardar el progreso. Mantén esta pestaña abierta y vuelve a intentar guardar.'
      );
      return false;
    }
    return true;
  }
  flush() {
    if (this.world && this.current) return this.saveProgress(this.world.id, this.current);
    if (this.legacyWorld && this.legacyProgress)
      return this.saveProgress(this.legacyWorld.id, this.legacyProgress);
    return true;
  }
  store() {
    if (this.world && this.current) {
      syncInventoryFlags(this.world, this.current, this.carriedItems());
      syncMissionProgress(this.world, this.current);
      const earned = grantKnowledge(this.world, this.current);
      if (earned.length && canWriteProgress())
        this.host.note(
          'Nuevo pergamino: ' +
            earned.map((id) => this.world!.memories[id].name).join(', ') +
            '. Consulta Pergaminos.'
        );
      syncEquipmentFlags(
        this.current,
        mechanicsFor(this.world),
        this.current.interior ?? 'surface'
      );
      this.last = this.world.id;
      this.saveProgress(this.world.id, this.current);
    }
  }
  async load(id: string, open = true, edit = false, byShip = false) {
    if (open && !edit && this.world && this.world.id !== id && !this.canDepart())
      throw Error(this.departureMessage());
    const generation = ++this.loadGeneration;
    const entry = this.catalog?.planets.find((p) => p.id === id);
    if (!entry) throw Error('Ese planeta no está disponible.');
    if (this.unavailableWorlds.has(id))
      throw Error('Este mundo necesita recuperar su archivo desde el motor.');
    if (open && !edit && !this.canVisit(id))
      throw Error('Completa la etapa anterior del modo Historia.');
    const response = await this.definition(entry);
    const w = applyCharacters(identifyHost(parseWorld(response)), this.characterOverrides);
    if (w.id !== id || w.philosopher.id !== entry.philosopherId)
      throw Error('La identidad del planeta no coincide con el atlas.');
    if (open) await this.host.ready();
    if (generation !== this.loadGeneration) return;
    if (open) this.journeys = [];
    if (entry.legacy && !w.journey) {
      this.store();
      this.world = null;
      this.context = undefined;
      this.current = null;
      this.legacyWorld = w;
      this.legacyProgress = restoreProgress(w, this.saved[id]);
      if (this.host.legacyMet(w.philosopher.id)) this.legacyProgress.introComplete = true;
      this.last = id;
      this.saveProgress(id, this.legacyProgress);
      if (open) this.host.legacy(0);
      return;
    }
    this.legacyWorld = null;
    this.legacyProgress = null;
    this.world = w;
    this.rememberResources(w);
    this.current = restoreProgress(w, this.saved[id]);
    if (open) {
      this.current.pendingArrival = null;
      this.current.entryPortalScene = null;
    }
    if (byShip) {
      this.current.interior = null;
      this.current.interiorX = null;
      this.current.trail = [];
      this.current.planet.returnAnchor = null;
    }
    for (const [id, memory] of Object.entries(this.characterMemory))
      if (memory.length && !this.current.flags.includes('met:' + id))
        this.current.flags.push('met:' + id);
    if (!this.current.introComplete) {
      this.current.interior = null;
      this.current.interiorX = null;
      this.current.trail = [];
    }
    this.makeContext();
    this.store();
    if (open) {
      if (edit) this.host.editScene(!!this.progress.interior);
      else this.progress.interior ? this.host.interior() : this.host.surface();
    }
  }
  legacyTerrainArt() {
    const a = this.legacyWorld?.assets[this.legacyWorld.terrain];
    return a
      ? { file: a.src.replace(/^assets\//, ''), src: a.src, width: a.width, height: a.height }
      : undefined;
  }
  legacyHostArt() {
    const a = this.legacyWorld?.assets.mentor;
    return a
      ? { file: a.src.replace(/^assets\//, ''), src: a.src, width: a.width, height: a.height }
      : undefined;
  }
  legacyInteraction(kind: string) {
    if (
      this.legacyProgress &&
      !this.legacyProgress.introComplete &&
      !['philosopher', 'ship'].includes(kind)
    ) {
      this.legacyPlayer.message('Conoce primero al filósofo de la Polis: tócalo para conversar.');
      return true;
    }
    return false;
  }
  get canReturnPortal() {
    return this.journeys.length > 0;
  }
  legacyWelcome() {
    /* Llegada silenciosa: esperar al clic en el anfitrión. */
  }
  meetLegacyHost() {
    if (this.legacyWorld && this.legacyProgress) {
      this.legacyPlayer.dialogue(this.legacyWorld.intro);
      return true;
    }
    return false;
  }
  private rememberCharacter(id: string, dialogue: string) {
    if (!validId(id) || (!this.world && !this.legacyWorld)) return;
    const memory = (this.characterMemory[id] ??= []),
      entry = (this.world?.id ?? this.legacyWorld!.id) + ':' + dialogue;
    if (!memory.includes(entry)) memory.push(entry);
    if (this.active) {
      if (!this.progress.flags.includes('met:' + id)) this.progress.flags.push('met:' + id);
      this.store();
    } else if (this.legacyWorld && this.legacyProgress)
      this.saveProgress(this.legacyWorld.id, this.legacyProgress);
  }
  async travel(id: string, spawn = 'surface') {
    if (this.travelBusy) return;
    this.travelBusy = true;
    try {
      if (!this.catalog?.planets.some((p) => p.id === id)) throw Error('Ese planeta no existe.');
      if (!this.canVisit(id))
        throw Error('Este destino se abrirá al completar la etapa anterior de Historia.');
      if (!this.world) throw Error('Abre un mundo configurable para utilizar este portal.');
      const position = this.host.position(),
        origin = {
          world: this.world.id,
          interior: this.progress.interior,
          x: this.progress.interior ? (position.x ?? this.progress.interiorX) : null,
          angle: position.angle,
          height: position.height,
          trail: structuredClone(this.progress.trail),
          entry: this.progress.entryPortalScene,
        };
      if (origin.interior) this.progress.interiorX = origin.x;
      else this.progress.planet.angle = origin.angle;
      this.store();
      const target = this.catalog.planets.find((p) => p.id === id)!,
        raw = await this.definition(target),
        definition = parseWorld(raw);
      resolveSpawn(definition, spawn);
      this.host.show('<p>Abriendo portal…</p>', 'dark');
      await this.load(id, false);
      this.journeys.push(origin);
      if (this.journeys.length > 50) this.journeys.shift();
      if (target.legacy) {
        this.last = id;
        this.saveProgress(id, this.legacyProgress!);
        this.host.legacy(0);
        return;
      }
      const arrival = resolveSpawn(this.world!, spawn);
      this.progress.entryPortalScene = arrival.scene;
      this.progress.pendingArrival =
        arrival.scene !== 'surface' && !this.progress.introComplete ? spawn : null;
      this.progress.trail = [];
      if (arrival.scene === 'surface' || !this.progress.introComplete) {
        this.progress.interior = null;
        this.progress.interiorX = null;
        this.progress.planet.returnAnchor = null;
        this.progress.planet.angle =
          ((arrival.scene === 'surface' ? arrival.angle! : this.world!.surface.spawnAngle) *
            Math.PI) /
          180;
        this.store();
        this.host.surface();
      } else {
        this.progress.interior = arrival.scene;
        this.progress.interiorX = arrival.x!;
        this.progress.interiorFacing = arrivalFacing(
          arrival.x!,
          this.world!.interiors[arrival.scene].width
        );
        this.store();
        this.host.interior();
      }
    } catch (e) {
      this.host.close();
      throw e;
    } finally {
      this.travelBusy = false;
    }
  }
  async backPortal() {
    const origin = this.journeys.at(-1);
    if (!origin) {
      this.showAtlas();
      return;
    }
    if (this.travelBusy) return;
    this.travelBusy = true;
    try {
      this.host.show('<p>Regresando por el portal…</p>', 'dark');
      await this.load(origin.world, false);
      this.journeys.pop();
      if (!this.active) {
        this.saveProgress(origin.world, this.legacyProgress!);
        this.host.legacy(0);
        return;
      }
      this.progress.interior = origin.interior;
      this.progress.interiorX = origin.x;
      if (origin.interior)
        this.progress.interiorFacing = arrivalFacing(
          origin.x ?? this.world!.interiors[origin.interior].spawn.x,
          this.world!.interiors[origin.interior].width
        );
      this.progress.planet.angle = origin.angle;
      if (origin.trail)
        this.progress.trail = origin.trail
          .filter(
            (p) =>
              p &&
              (p.interior === null ||
                (validId(p.interior) && Object.hasOwn(this.world!.interiors, p.interior))) &&
              (p.x === null || Number.isFinite(p.x))
          )
          .slice(-100);
      this.progress.entryPortalScene = origin.entry ?? null;
      this.progress.planet.returnAnchor = {
        id: 'portal-return',
        angle: origin.angle,
        height: origin.height,
      };
      this.store();
      origin.interior ? this.host.interior() : this.host.surface();
    } catch (e) {
      this.host.close();
      throw e;
    } finally {
      this.travelBusy = false;
    }
  }

  private async checkAssets(w: WorldDefinition) {
    await this.checkImages([...Object.values(w.assets).map((a) => a.src), w.philosopher.portrait]);
  }
  private async checkImages(sources: string[]) {
    const pending = [...new Set(sources)].filter((src) => !this.checkedImages.has(src));
    // Limit simultaneous image decodes so queued files do not expire before loading.
    for (let start = 0; start < pending.length; start += 6)
      await Promise.all(
        pending.slice(start, start + 6).map(
          (src) =>
            new Promise<void>((resolve, reject) => {
              const image = new Image(),
                timer = setTimeout(
                  () => reject(Error('El recurso tardó demasiado: ' + src.slice(0, 90))),
                  30000
                );
              image.onload = () => {
                clearTimeout(timer);
                if (image.naturalWidth > 4096 || image.naturalHeight > 4096)
                  reject(Error('La imagen supera 4096 píxeles.'));
                else {
                  this.checkedImages.add(src);
                  resolve();
                }
              };
              image.onerror = () => {
                clearTimeout(timer);
                reject(Error('No se pudo cargar una imagen del mundo: ' + src.slice(0, 90)));
              };
              image.src = src;
            })
        )
      );
  }

  private makeContext() {
    const w = this.world!,
      p = this.progress;
    const assets = Object.fromEntries(
      Object.entries(w.assets).map(([id, a]) => [
        id,
        { ...a, file: `universe-asset-${w.id}-${id}-${hash(a.src)}` },
      ])
    );
    ensureShip(p.planet.objects, w.surface.spawnAngle);
    const backgrounds = new Set([
      w.terrain,
      ...Object.values(w.interiors).map((i) => i.background),
    ]);
    this.context = {
      introduction: w.surface.introduction
        ? {
            settings: w.surface.introduction,
            seen: () => p.flags.includes('camera-introduction-seen'),
            complete: () => {
              reward(p, { flags: ['camera-introduction-seen'] });
              this.saveProgress(w.id, p);
            },
          }
        : undefined,
      terrainScale: w.surface.terrainScale,
      id: w.id,
      state: p.planet,
      terrain: assets[w.terrain].file,
      get sources() {
        return sceneAssetIds(w, p.interior).map((id) => ({
          key: assets[id].file,
          url: runtimeAssetUrl(assets[id].src),
        }));
      },
      separateObjects: true,
      art: (item) => assets[characterAsset(w, item) ?? ''] ?? ART[item.kind],
      palette: [
        ...Object.entries(assets)
          .filter(([id]) => !backgrounds.has(id))
          .map(([id, a]) => ({ id, kind: a.kind, label: a.label ?? id, art: a })),
        ...Object.entries(w.characters ?? {}).map(([id, c]) => ({
          id: c.spriteId,
          characterId: id,
          kind: 'philosopher' as const,
          label: c.name,
          art: assets[c.spriteId],
        })),
      ],
      save: (state) => {
        if (this.world !== w) return;
        p.planet = state;
        this.saveProgress(w.id, p);
      },
      edited: (objects) => {
        w.surface.objects = objects as WorldObject[];
        this.saveDraft(w);
      },
      properties: (item) => this.objectProperties(item as WorldObject),
      exportWorld: () => this.exportWorld(),
      validateObjects: (objects) => {
        parseWorld({ ...w, surface: { ...w.surface, objects } });
      },
    };
  }
  private async saveDraft(w = this.world!) {
    try {
      await writeDraft(parseWorld(w));
    } catch (e) {
      this.host.note((e as Error).message);
    }
  }
  deactivate() {
    this.loadGeneration++;
    this.store();
    this.world = null;
    this.current = null;
    this.context = undefined;
    this.last = null;
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          version: 1,
          last: null,
          worlds: this.saved,
          journeys: this.journeys,
          characterMemory: this.characterMemory,
        })
      );
    } catch {
      this.host.note('No se pudo guardar el cambio de mundo.');
    }
  }
  onSurface(_showIntro = true) {
    if (!this.active) return;
    this.progress.interior = null;
    this.progress.interiorX = null;
    this.releaseAssets();
    this.store();
  }
  beginPlay() {
    /* La presentación se abre solo al elegir al anfitrión. */
  }
  meetHost() {
    if (this.active && !this.progress.introComplete)
      this.player.dialogue(this.world!.intro, (complete) => {
        if (complete && this.progress.pendingArrival) {
          const id = this.progress.pendingArrival;
          this.progress.pendingArrival = null;
          try {
            const point = resolveSpawn(this.world!, id);
            this.progress.interior = point.scene === 'surface' ? null : point.scene;
            this.progress.interiorX = point.x ?? null;
            this.store();
            this.progress.interior ? this.host.interior() : this.host.surface();
          } catch (e) {
            this.host.close();
            this.host.note((e as Error).message);
          }
        } else this.host.close();
      });
  }
  private pendingInteriorEntry = false;
  onInterior() {
    this.pendingInteriorEntry = false;
    this.eventBusy = false;
    this.visitEvents.clear();
    this.releaseAssets();
    this.store();
  }
  releaseAssets() {
    this.host.release(new Set(this.context?.sources.map((a) => a.key) ?? []));
  }
  getInterior() {
    if (!this.world || !this.progress.interior) return null;
    const i = this.world.interiors[this.progress.interior];
    if (!i) return null;
    return {
      ...structuredClone(i),
      entryFall: this.pendingInteriorEntry ? i.entryFall : undefined,
      items: i.items.map((o) => ({ ...structuredClone(o), asset: characterAsset(this.world!, o) })),
      bg: this.asset(i.background).file,
      spawn: {
        x: this.progress.interiorX ?? i.spawn.x,
        y: this.progress.interiorY ?? i.spawn.y,
        facing:
          this.progress.interiorFacing ??
          arrivalFacing(this.progress.interiorX ?? i.spawn.x, i.width),
      },
    };
  }
  asset(id: string) {
    const a = this.world!.assets[id];
    return { ...a, file: `universe-asset-${this.world!.id}-${id}-${hash(a.src)}` };
  }
  liftState() {
    if (!this.world || !this.progress.interior) return {};
    return Object.fromEntries(
      this.world.interiors[this.progress.interior].regions
        .filter((r) => r.type === 'elevator')
        .map((r) => {
          const saved = this.progress.mechanisms[this.progress.interior + ':' + r.id];
          return [
            r.id,
            saved === undefined
              ? this.world!.interiors[this.progress.interior!].floor
              : Math.max(
                  r.y,
                  Math.min(this.world!.interiors[this.progress.interior!].floor, saved)
                ),
          ];
        })
    );
  }
  rememberLift(id: string, y: number) {
    if (!this.world || !this.progress.interior || !Number.isFinite(y)) return;
    this.progress.mechanisms[this.progress.interior + ':' + id] = y;
    this.progress.interiorX = this.host.position().x ?? this.progress.interiorX;
    this.store();
  }
  rememberInterior(x: number, facing?: 1 | -1, y?: number) {
    if (!this.active) return;
    this.progress.interiorX = x;
    if (y !== undefined && Number.isFinite(y)) this.progress.interiorY = y;
    if (facing) this.progress.interiorFacing = facing;
    this.store();
  }
  isCollected(id: string) {
    return this.active && this.progress.planet.collected.includes(id);
  }
  collectionHint(id: string) {
    const o = this.active ? this.findObject(id) : undefined;
    return o &&
      !this.isCollected(id) &&
      gate(this.world!, this.progress, o.behavior).allowed &&
      this.world!.interactions[o.behavior ?? '']?.actions.some(
        (a) => a.type === 'collect' && a.enabled !== false && meets(this.progress.flags, a)
      )
      ? 'Recoger: ' + o.label
      : null;
  }
  passageStatus(id: string) {
    const o = this.findObject(id),
      w = this.world;
    if (!o || !w) return { allowed: false, text: 'Paso no disponible.' };
    const check = gate(w, this.progress, o.behavior);
    if (!check.allowed) return check;
    const actions = w.interactions[o.behavior ?? '']?.actions ?? [];
    const active = actions.filter((a) => a.enabled !== false && meets(this.progress.flags, a));
    return active.some((a) => ['enter', 'return', 'surface'].includes(a.type))
      ? { allowed: true }
      : {
          allowed: false,
          text: active.find((a) => 'text' in a)?.text ?? 'Este camino aún está bloqueado.',
        };
  }
  conversationPending(id: string) {
    if (!this.world) return false;
    const object = id === 'companion' ? this.companion() : this.findObject(id);
    if (!object) return false;
    if (!this.progress.introComplete)
      return id !== 'companion' && object.characterId === this.world.philosopher.id;
    const b = object.behavior ? this.world.interactions[object.behavior] : undefined;
    if (!gate(this.world, this.progress, object.behavior).allowed) return false;
    return (
      b?.actions.some(
        (a) =>
          a.enabled !== false &&
          meets(this.progress.flags, a) &&
          a.type === 'talk' &&
          pendingConversation(this.world!, this.progress, a.target)
      ) ?? false
    );
  }
  private findObject(id: string) {
    return (
      (this.progress.planet.objects.find((o) => o.id === id) as WorldObject | undefined) ??
      Object.values(this.world!.interiors)
        .flatMap((i) => i.items)
        .find((o) => o.id === id)
    );
  }
  interact(id: string) {
    if (!this.world) return false;
    const object = this.findObject(id);
    if (!object) return true;
    const b = object.behavior ? this.world.interactions[object.behavior] : undefined,
      g = gate(this.world, this.progress, object.behavior);
    if (!g.allowed) {
      if (g.intro) {
        if (
          'kind' in object &&
          object.kind === 'philosopher' &&
          object.characterId === this.world.philosopher.id
        ) {
          this.host.faceCharacter(object.characterId);
          this.meetHost();
        } else
          this.player.message(
            'Conoce primero al filósofo de este mundo: acércate y tócalo para conversar.'
          );
      } else this.player.message(g.text!);
      return true;
    }
    if (this.isCollected(id)) return true;
    if (!this.progress.planet.discovered.includes(id)) this.progress.planet.discovered.push(id);
    if (!b) this.player.message('Observas ' + object.label + '.');
    else this.runActions(id, b.actions, 0);
    this.store();
    return true;
  }
  private inventoryOwners() {
    const result: { world: WorldDefinition; progress: WorldProgress }[] = [];
    for (const w of this.inventoryWorlds.values())
      if (w.inventoryItems) {
        const p = this.world?.id === w.id ? this.progress : restoreProgress(w, this.saved[w.id]);
        result.push({ world: w, progress: p });
      }
    return result;
  }
  private carriedItems() {
    return canWriteProgress()
      ? this.inventoryOwners().flatMap(({ world, progress }) =>
          Object.keys(world.inventoryItems ?? {}).filter((id) => ownsItem(world, progress, id))
        )
      : [];
  }
  inventoryOptions(itemId: string) {
    const source = this.inventoryOwners().find(
        ({ world }) => world.inventoryItems?.[itemId]
      )?.world,
      item = this.world?.inventoryItems?.[itemId] ?? source?.inventoryItems?.[itemId];
    return Object.entries(item?.commands ?? {}).map(([key, op]) => {
      const command = key as InventoryCommand,
        check = this.world
          ? itemCommandStatus(
              this.world,
              this.progress,
              itemId,
              command,
              this.progress.interior ?? 'surface',
              this.carriedItems(),
              this.host.nearbyCharacters?.()
            )
          : { allowed: false, reason: 'Abre un mundo para utilizar este objeto.' };
      if (check.allowed && item?.equipment === 'lamp' && !this.lamp().available) {
        check.allowed = false;
        check.reason = 'La linterna no se puede utilizar en esta escena.';
      }
      return { command, label: op.label, ...check };
    });
  }
  private executeInventory(item: string, command: InventoryCommand) {
    const w = this.world!;
    const check = this.inventoryOptions(item).find((c) => c.command === command);
    if (!check?.allowed) throw Error(check?.reason ?? 'Acción de inventario no configurada.');
    const actions = executeItemCommand(
      w,
      this.progress,
      item,
      command,
      this.progress.interior ?? 'surface',
      this.carriedItems(),
      this.host.nearbyCharacters?.()
    );
    if (command === 'give' || w.inventoryItems?.[item]?.commands?.[command]?.consume)
      for (const owner of this.inventoryOwners())
        if (owner.world.id !== w.id && ownsItem(owner.world, owner.progress, item)) {
          (owner.progress.inventoryState ??= {})[item] = {
            ...owner.progress.inventoryState?.[item],
            given: command === 'give',
            consumed: true,
          };
          syncInventoryFlags(owner.world, owner.progress);
          this.saveProgress(owner.world.id, owner.progress);
        }
    this.store();
    return actions;
  }
  useInventory(item: string, command: InventoryCommand) {
    try {
      const actions = this.executeInventory(item, command);
      this.host.close();
      this.runActions('inventory:' + item, actions, 0);
    } catch (e) {
      this.host.note((e as Error).message);
    }
  }
  private encounter(id: string) {
    return Object.values(this.world?.interiors ?? {})
      .flatMap((i) => i.encounters ?? [])
      .find((e) => e.id === id);
  }
  combatRecord(id: string) {
    return this.progress.combats?.[id];
  }
  beginCombat(id: string, ready: () => void) {
    const c = this.encounter(id);
    if (!c || !meets(this.progress.flags, c)) return;
    const start = () => {
      (this.progress.combats ??= {})[id] = {
        state: 'active',
        attempts: this.combatRecord(id)?.attempts ?? 0,
      };
      this.store();
      this.host.close();
      ready();
    };
    if (c.beforeDialogue)
      this.player.dialogue(c.beforeDialogue, (complete) => {
        if (complete) start();
        else this.host.close();
      });
    else start();
  }
  winCombat(id: string) {
    const c = this.encounter(id);
    if (!c || this.combatRecord(id)?.state === 'defeated') return;
    (this.progress.combats ??= {})[id] = {
      state: 'defeated',
      attempts: this.combatRecord(id)?.attempts ?? 0,
    };
    reward(this.progress, { flags: [c.victoryFlag] });
    reward(this.progress, c.reward);
    this.store();
    this.host.refresh();
    if (c.afterDialogue) this.player.dialogue(c.afterDialogue, () => this.host.close());
  }
  loseCombat(id: string, retry: () => void) {
    this.host.show(
      '<h2>Vuelve a intentarlo</h2><p>Tu aprendizaje se conserva. Recuperarás la vida en el punto de inicio del encuentro.</p>' +
        button('combat-retry', 'Reintentar'),
      'dark'
    );
    bind('combat-retry', () => {
      (this.progress.combats ??= {})[id] = {
        state: 'active',
        attempts: (this.combatRecord(id)?.attempts ?? 0) + 1,
      };
      this.store();
      this.host.close();
      retry();
    });
  }
  equipmentSettings() {
    return this.world ? mechanicsFor(this.world) : null;
  }
  travelOrder() {
    return [...(this.catalog?.planets ?? [])]
      .sort((a, b) => Number(b.kind === 'home') - Number(a.kind === 'home'))
      .map((p) => p.id);
  }
  flightDirection(to: string) {
    return travelDirection(this.travelOrder(), this.world?.id ?? this.last ?? '', to);
  }
  flightStops(to: string) {
    return flightPath(this.travelOrder(), this.world?.id ?? this.last ?? '', to).map((id) => {
      const p = this.catalog!.planets.find((p) => p.id === id)!;
      return {
        id,
        name: p.name,
        image:
          p.thumbnail?.replace(/^assets\//, '') ??
          GALAXY_WORLDS[['ancient', 'medieval', 'modern', 'contemporary'].indexOf(p.galaxy)]
            ?.image ??
          'world-polis.png',
      };
    });
  }
  reorderPlanet(id: string, step: 1 | -1) {
    if (!this.catalog) throw Error('Atlas no disponible.');
    const next = structuredClone(this.catalog),
      i = next.planets.findIndex((p) => p.id === id),
      j = i + step;
    if (
      i < 0 ||
      j < 0 ||
      j >= next.planets.length ||
      next.planets[i].kind === 'home' ||
      next.planets[j].kind === 'home'
    )
      return;
    [next.planets[i], next.planets[j]] = [next.planets[j], next.planets[i]];
    this.catalog = parseCatalog(next);
    localStorage.setItem(CATALOG_KEY, JSON.stringify(this.catalog));
  }

  lamp() {
    const c = this.equipmentSettings();
    return c
      ? lampState(this.progress, c, this.progress.interior ?? 'surface')
      : { owned: false, available: false, equipped: false, on: false };
  }
  useLamp(command: LampCommand) {
    const c = this.equipmentSettings();
    if (!c || !commandLamp(this.progress, c, command, this.progress.interior ?? 'surface'))
      return false;
    for (const [id, item] of Object.entries(this.world!.inventoryItems ?? {}))
      if (item.equipment === 'lamp') {
        const state = ((this.progress.inventoryState ??= {})[id] ??= {});
        state.equipped = this.lamp().equipped;
        if (this.lamp().on) state.used = true;
      }
    if (this.lamp().on) reward(this.progress, { flags: c.lamp.onUseFlags });
    this.store();
    this.host.refresh();
    return true;
  }
  private runActions(id: string, actions: Action[], index: number, done?: () => void) {
    const a = actions[index];
    if (!a) {
      this.host.close();
      done?.();
      this.host.refresh();
      return;
    }
    const next = () => this.runActions(id, actions, index + 1, done),
      p = this.progress,
      w = this.world!;
    if (a.enabled === false || !meets(p.flags, a)) {
      next();
      return;
    }
    if (a.type === 'equipment') {
      this.useLamp(a.command);
      next();
      return;
    }
    if (a.type === 'inventory') {
      try {
        const chain = this.executeInventory(a.item, a.command);
        this.runActions(id, [...chain, ...actions.slice(index + 1)], 0, done);
      } catch (e) {
        this.eventBusy = false;
        this.player.message((e as Error).message, () => this.host.close());
      }
      return;
    }
    if (a.type === 'record') {
      reward(p, a.reward);
      this.store();
      this.host.refresh();
      next();
      return;
    }
    if (a.type === 'talk') {
      const object = this.findObject(id);
      if (object?.characterId) this.host.faceCharacter(object.characterId);
      this.player.dialogue(a.target, (complete) => {
        if (complete) next();
        else {
          this.eventBusy = false;
          this.host.close();
        }
      });
      return;
    }
    if (a.type === 'portal') {
      this.travel(a.target, a.spawn).catch((e) => this.host.note(e.message));
      return;
    }
    if (a.type === 'return-world') {
      this.backPortal().catch((e) => this.host.note(e.message));
      return;
    }
    if (a.type === 'lift') {
      this.host.lift(a.target);
      return;
    }
    if (a.type === 'activity') {
      this.host.show(
        `<div data-dialogue-speaker="sofia"></div><div class="character-tag">Sofía</div><p>¿Quieres realizar la actividad «${escape(w.activities[a.target].title)}»?</p><div class="row">${button('play-activity', 'Sí')}${button('leave-activity', 'No')}</div>`,
        'story'
      );
      bind('play-activity', () =>
        this.player.activity(a.target, (complete) => {
          if (complete) next();
          else {
            this.eventBusy = false;
            this.host.close();
          }
        })
      );
      bind('leave-activity', () => {
        this.eventBusy = false;
        this.host.close();
      });
      return;
    }
    if (a.type === 'enter') {
      const position = this.host.position();
      this.pendingInteriorEntry = !p.interior;
      if (p.interior === a.target) {
        this.host.close();
        return;
      }
      if (p.trail.length >= 100) {
        this.host.note('Demasiadas puertas encadenadas. Regresa primero.');
        return;
      }
      p.trail.push({
        interior: p.interior,
        x: p.interior ? (position.x ?? p.interiorX) : null,
        y: p.interior ? (position.y ?? this.progress.interiorY) : null,
      });
      if (!p.interior) {
        p.planet.angle = position.angle;
        p.planet.returnAnchor = { id, angle: position.angle, height: position.height };
      }
      p.interior = a.target;
      p.interiorX = w.interiors[a.target].spawn.x;
      p.interiorY = w.interiors[a.target].spawn.y;
      if (
        (this.findObject(id) as InteriorItem | undefined)?.passage === 'left' &&
        w.interiors[a.target].tilemap
      ) {
        const door = w.interiors[a.target].items.find((o) => o.passage === 'right');
        if (door) {
          p.interiorX = door.x - 70;
          p.interiorY = door.y;
        }
      }
      p.interiorFacing = arrivalFacing(p.interiorX, w.interiors[a.target].width);
      this.store();
      this.host.interior();
      return;
    }
    if (a.type === 'surface') {
      p.interior = null;
      p.interiorX = null;
      p.trail = [];
      this.store();
      this.host.surface();
      return;
    }
    if (a.type === 'return') {
      this.leaveInterior();
      return;
    }
    if (a.type === 'concept' || a.type === 'memory') {
      const category = a.type === 'concept' ? 'concepts' : 'memories',
        entry = w[category][a.target];
      reward(p, { [category]: [a.target] });
      this.store();
      this.player.message(entry.text, next, entry.name);
      return;
    }
    if (!('text' in a)) throw Error('Acción sin contenido.');
    if ('reward' in a) {
      reward(p, a.reward);
      this.host.refresh();
    }
    if (a.type === 'collect' && !p.planet.collected.includes(id)) {
      const item = a.item ? w.inventoryItems?.[a.item] : undefined;
      this.host.pickup?.(
        id,
        item?.name ?? this.findObject(id)?.label ?? id,
        item?.functionality ?? a.text
      );
      p.planet.collected.push(id);
      if (item?.equipment === 'lamp' && !p.equipment?.lamp)
        (p.equipment ??= {}).lamp = { equipped: false, on: false };
      syncInventoryFlags(w, p, this.carriedItems());
      this.host.refresh();
    }
    this.store();
    if (a.type === 'collect') {
      next();
      return;
    }
    this.player.message(a.text, next);
  }
  canDepart() {
    return !this.world?.journey?.physicalDoors || !this.progress.interior;
  }
  departureMessage() {
    return 'Regresa por las entradas de la caverna hasta la superficie para subir a tu nave. No necesitas completar las misiones para viajar.';
  }
  isVisible(id: string) {
    return !this.world || visibleObject(this.world, this.progress.flags, id);
  }
  companion() {
    const c = this.world?.journey?.companion;
    return c &&
      this.progress.interior &&
      c.scenes.includes(this.progress.interior) &&
      meets(this.progress.flags, c)
      ? {
          ...c,
          behavior: c.encounters?.[this.progress.interior] ?? c.behavior,
          name: this.world!.characters![c.characterId].name,
        }
      : null;
  }
  talkCompanion() {
    const c = this.companion();
    if (c) {
      const allowed = gate(this.world!, this.progress, c.behavior);
      if (!allowed.allowed) {
        this.host.note(allowed.text ?? 'Esta conversación todavía no está disponible.');
        return;
      }
      this.host.faceCharacter(c.characterId);
      this.runActions('companion', this.world!.interactions[c.behavior].actions, 0);
    }
  }
  sceneEvent(x: number) {
    if (!this.world || !this.progress.interior || this.eventBusy) return;
    syncEquipmentFlags(
      this.progress,
      mechanicsFor(this.world),
      this.progress.interior ?? 'surface'
    );
    const scene = this.progress.interior,
      room = this.world.interiors[scene],
      p = this.progress;
    const event = room.events?.find(
      (e) =>
        x >= e.from &&
        x <= e.to &&
        meets(p.flags, e) &&
        meets(p.flags, this.world!.interactions[e.behavior]) &&
        (e.repeat === 'visit'
          ? !this.visitEvents.has(scene + ':' + e.id)
          : !p.flags.includes('event:' + scene + ':' + e.id))
    );
    if (!event) return;
    this.eventBusy = true;
    this.runActions(event.id, this.world.interactions[event.behavior].actions, 0, () => {
      this.visitEvents.add(scene + ':' + event.id);
      if (event.repeat !== 'visit') reward(p, { flags: ['event:' + scene + ':' + event.id] });
      this.eventBusy = false;
      this.store();
    });
  }
  leaveInterior() {
    if (!this.active) return;
    if (
      this.canReturnPortal &&
      !this.progress.trail.length &&
      this.progress.entryPortalScene === this.progress.interior
    ) {
      this.backPortal().catch((e) => this.host.note(e.message));
      return;
    }
    const previous = this.progress.trail.pop();
    this.progress.interior = previous?.interior ?? null;
    this.progress.interiorX = previous?.x ?? null;
    this.progress.interiorY =
      previous?.y ??
      (this.progress.interior ? this.world!.interiors[this.progress.interior].spawn.y : null);
    if (this.progress.interior)
      this.progress.interiorFacing = arrivalFacing(
        this.progress.interiorX ?? this.world!.interiors[this.progress.interior].spawn.x,
        this.world!.interiors[this.progress.interior].width
      );
    this.store();
    this.progress.interior ? this.host.interior() : this.host.surface();
  }
  saveInterior(items: InteriorItem[], regions: Region[]) {
    if (!this.world || !this.progress.interior) return false;
    const candidate = structuredClone(this.world);
    candidate.interiors[this.progress.interior].items = structuredClone(items);
    candidate.interiors[this.progress.interior].regions = structuredClone(regions);
    try {
      parseWorld(candidate);
    } catch (e) {
      this.host.note((e as Error).message);
      return false;
    }
    const i = this.world.interiors[this.progress.interior];
    i.items = structuredClone(items);
    i.regions = structuredClone(regions);
    this.saveDraft();
    return true;
  }

  get awaitingStoryEntry() {
    return this.storyEntry;
  }
  openStoryMap() {
    this.storyEntry = true;
    document.body.classList.add('story-selecting');
    return this.showAtlas();
  }
  openShipMenu() {
    this.choosingFlight = true;
    return this.showAtlas();
  }
  private planetCard(p: Catalog['planets'][number]) {
    if (this.unavailableWorlds.has(p.id))
      return `<button data-planet="${escape(p.id)}" disabled><strong>${escape(p.name)}</strong><small>Archivo pendiente de recuperar en el motor</small></button>`;
    const locked = !this.canVisit(p.id),
      stage = this.story?.stages.findIndex((s) => s.world === p.id) ?? -1;
    const previous =
      stage > 0
        ? this.catalog?.planets.find((v) => v.id === this.story!.stages[stage - 1].world)?.name
        : null;
    const reason = locked
      ? previous
        ? 'Completa la etapa de ' + previous + ' para desbloquear este mundo.'
        : 'Este mundo aún no está disponible en Historia.'
      : 'Viajar a ' + p.name;
    const image =
      p.thumbnail?.replace(/^assets\//, '') ??
      GALAXY_WORLDS[['ancient', 'medieval', 'modern', 'contemporary'].indexOf(p.galaxy)]?.image ??
      'world-polis.png';
    const status =
      p.kind === 'home'
        ? 'Nuestro hogar'
        : locked
          ? 'Bloqueado'
          : PLAY_MODE === 'story'
            ? 'Disponible'
            : p.legacy
              ? 'Polis y caverna conservadas'
              : p.id === 'sartre'
                ? 'Experiencias conservadas'
                : 'Arte provisional';
    return `<div class="illustrated-world ${locked ? 'planet-locked' : 'planet-open'}"><button data-planet="${p.id}" ${locked ? 'disabled aria-disabled="true"' : ''} aria-label="${escape(p.name + ' · ' + (locked ? 'Bloqueado. ' + reason : 'Disponible'))}" title="${escape(reason)}"><span class="world-sphere"><img src="assets/${image}" alt="Planeta de ${escape(p.name)}">${locked ? '<span class="world-lock" aria-hidden="true"></span>' : ''}</span><strong class="world-sign">${PLAY_MODE === 'story' && stage >= 0 ? `${stage + 1} · ` : ''}${escape(p.name)}</strong><small class="planet-state">${status}</small></button></div>`;
  }
  async showAtlas(route: { galaxy?: string; system?: string; theme?: string } = {}) {
    document.body.classList.toggle('story-map', PLAY_MODE === 'story');
    const c = this.catalog;
    if (!c) {
      this.host.show(
        `<h2>Universo de las Ideas</h2><p>El atlas de autores no está disponible.</p>${button('legacy', 'Abrir los prototipos conservados')}`
      );
      bind('legacy', () => this.host.legacy());
      return;
    }
    const systems = route.galaxy ? c.systems.filter((s) => s.galaxy === route.galaxy) : [],
      planets = route.system || route.theme ? planetsOnRoute(c, route) : [];
    const title = route.system
      ? c.systems.find((s) => s.id === route.system)!.name
      : route.theme
        ? c.themes.find((t) => t.id === route.theme)!.name
        : route.galaxy
          ? c.galaxies.find((g) => g.id === route.galaxy)!.name
          : 'Universo de las Ideas';
    let body = '';
    const ordered = this.travelOrder().map((id) => c.planets.find((p) => p.id === id)!);
    if (!route.galaxy && !route.theme)
      body = `<div class="universe-grid planet-grid">${ordered.map((p) => this.planetCard(p)).join('')}</div><h3>Atlas histórico</h3>${c.galaxies.map((g) => `<button data-galaxy="${g.id}">${escape(g.name)}</button>`).join('')}<h3>Rutas temáticas</h3>${c.themes.map((t) => `<button data-theme="${t.id}">${escape(t.name)}</button>`).join('')}`;
    else if (route.galaxy && !route.system)
      body = systems.length
        ? `<div class="universe-grid">${systems.map((s) => `<button data-system="${s.id}"><strong>${escape(s.name)}</strong><small>Corriente filosófica</small></button>`).join('')}</div>`
        : '<p>Aún no hay planetas configurados en esta galaxia.</p>';
    else
      body = planets.length
        ? `<div class="universe-grid planet-grid">${planets.map((p) => this.planetCard(p)).join('')}</div>`
        : '<p>Aún no hay planetas publicados para esta ruta. Latinoamérica es una ruta temática, no otra época histórica.</p>';

    this.host.show(
      `<div class="eyebrow">${this.choosingFlight ? 'A bordo · Elige tu destino' : route.system ? 'Sistema solar' : route.galaxy ? 'Galaxia' : route.theme ? 'Ruta temática' : 'Atlas filosófico'}</div><h2>${escape(title)}</h2><p class="mode-caption">Modo ${modeName(PLAY_MODE)}${PLAY_MODE === 'story' ? ' · Sigue la ruta y completa los objetivos para abrir el siguiente planeta.' : ''}</p>${body}<div class="row">${Object.keys(route).length ? button('universe', 'Ver el universo') : ''}${this.choosingFlight || PLAY_MODE === 'story' ? '' : button('legacy', 'Explorar mis mundos ilustrados')}${this.storyEntry ? button('story-modes', 'Cambiar modo') : button('resume', this.choosingFlight ? 'Bajar de la nave' : 'Volver al viaje')}</div>`,
      'dark'
    );
    document.getElementById('panel')!.classList.add('universe-panel');
    document
      .querySelectorAll<HTMLElement>('#panel [data-galaxy]')
      .forEach((b) => (b.onclick = () => this.showAtlas({ galaxy: b.dataset.galaxy })));
    document
      .querySelectorAll<HTMLElement>('#panel [data-system]')
      .forEach(
        (b) =>
          (b.onclick = () => this.showAtlas({ galaxy: route.galaxy, system: b.dataset.system }))
      );
    document
      .querySelectorAll<HTMLElement>('#panel [data-theme]')
      .forEach((b) => (b.onclick = () => this.showAtlas({ theme: b.dataset.theme })));
    document.querySelectorAll<HTMLElement>('#panel [data-planet]').forEach(
      (b) =>
        (b.onclick = async () => {
          if (this.flightBusy) return;
          b.setAttribute('disabled', '');
          try {
            this.store();
            const id = b.dataset.planet!;
            if (this.world?.id === id && this.progress.interior && !this.canDepart()) {
              this.storyEntry = false;
              document.body.classList.remove('story-selecting');
              this.host.close();
              return;
            }
            if (this.choosingFlight || PLAY_MODE === 'story') {
              this.flightBusy = true;
              const entry = c.planets.find((p) => p.id === id)!;
              const image =
                entry.thumbnail?.replace(/^assets\//, '') ??
                GALAXY_WORLDS[
                  ['ancient', 'medieval', 'modern', 'contemporary'].indexOf(entry.galaxy)
                ]?.image ??
                'world-polis.png';
              await this.host.flyTo(
                image,
                entry.name,
                () => this.load(id, true, false, true),
                !this.choosingFlight,
                this.flightDirection(id),
                this.flightStops(id)
              );
              this.choosingFlight = false;
              this.storyEntry = false;
            } else await this.load(id);
          } catch (e) {
            if (this.choosingFlight) {
              this.choosingFlight = false;
              this.host.cancelShip();
            }
            if (this.storyEntry) this.showAtlas();
            this.host.note((e as Error).message);
          } finally {
            this.flightBusy = false;
            b.removeAttribute('disabled');
          }
        })
    );
    document
      .querySelectorAll<HTMLElement>('#panel [data-existing-world]')
      .forEach((b) => (b.onclick = () => this.host.legacy(Number(b.dataset.existingWorld))));
    bind('story-modes', this.host.showModes);
    bind('universe', () => this.showAtlas());
    bind('legacy', () => this.host.legacy());
    bind('resume', () => {
      if (this.choosingFlight) {
        this.choosingFlight = false;
        this.host.cancelShip();
        return;
      }
      this.host.close();
    });
  }
  objectives() {
    if (!this.world) return;
    const stage =
      PLAY_MODE === 'story' ? this.story?.stages.find((s) => s.world === this.world!.id) : null;
    this.host.show(
      `<h2>${escape(this.world.title)}</h2>${stage ? `<p><b>Etapa de Historia</b> · ${escape(stage.goal)}</p>` : ''}<ol class="cave-missions">${this.world.missions.map((m) => `<li class="${this.progress.flags.includes(m.flag) ? 'done' : ''}"><small class="mission-status">${this.progress.flags.includes(m.flag) ? '✓ Cumplido' : 'Pendiente'}</small><b>${escape(m.title)}</b><p>${escape(m.goal)}</p>${m.stages ? `<ol class="mission-stages">${m.stages.map((stage) => `<li class="${stageComplete(stage, this.progress.flags) ? 'done' : ''}">${stageComplete(stage, this.progress.flags) ? '✓' : '○'} ${escape(stage.title)} · ${escape(stage.goal)}</li>`).join('')}</ol>` : ''}</li>`).join('')}</ol>${button('close', 'Volver al camino')}`
    );
    bind('close', this.host.close);
  }
  async collection(kind: string) {
    try {
      const worlds = await this.definitions();
      collectionView(worlds, kind, {
        inventoryOptions: (id) => this.inventoryOptions(id),
        useInventory: (id, command) => this.useInventory(id, command),
        progress: (w) =>
          this.world?.id === w.id ? this.progress : restoreProgress(w, this.saved[w.id]),
        met: (w) =>
          !!(this.world?.id === w.id
            ? this.progress.introComplete
            : restoreProgress(w, this.saved[w.id]).introComplete) ||
          !!this.characterMemory[w.philosopher.id]?.length ||
          this.host.legacyMet(w.philosopher.id),
        show: (html) => this.host.show(html, 'dark'),
        close: this.host.close,
      });
    } catch (error) {
      this.host.note((error as Error).message);
    }
  }
  exportWorld() {
    if (!this.world) return;
    const value = parseWorld(this.world);
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `sofia-world-${value.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async definitions() {
    if (!this.catalog) throw Error('Carga primero el atlas.');
    const worlds: WorldDefinition[] = [];
    for (const p of this.catalog.planets)
      try {
        const w = this.world?.id === p.id ? structuredClone(this.world) : await this.definition(p);
        this.unavailableWorlds.delete(p.id);
        worlds.push(w);
      } catch (e) {
        this.unavailableWorlds.set(p.id, (e as Error).message);
      }
    return worlds;
  }
  async openEditor(id: string, scene: string | null = null) {
    const same = this.world?.id === id && this.current?.interior === scene;
    if (!same) await this.load(id, false, true);
    if (this.world?.id !== id) throw Error('La selección cambió antes de cargar.');
    if (!this.world) throw Error('Este prototipo se edita desde su editor conservado.');
    if (scene && !this.world.interiors[scene]) throw Error('Escena inexistente.');
    this.current = freshProgress(this.world);
    this.current.introComplete = true;
    this.current.interior = scene;
    this.current.interiorX = scene ? this.world.interiors[scene].spawn.x : null;
    this.makeContext();
    if (!same) this.host.editScene(!!scene);
    return same;
  }
  async saveAuthoring(candidate: WorldDefinition) {
    const w = parseWorld(candidate);
    await writeDraft(w);
    this.inventoryWorlds.set(w.id, w);
    this.rememberResources(w);
    if (this.world?.id === w.id) {
      this.world = w;
      this.progress.planet.objects = structuredClone(w.surface.objects);
      this.makeContext();
    }
  }
  async flushAuthoring() {
    if (this.world) await writeDraft(parseWorld(this.world));
  }
  async uploadAsset(
    file: File,
    label: string,
    projectPath: string,
    target: 'sprite' | 'background' | 'terrain',
    scene: string | null,
    objectId?: string
  ) {
    if (!this.world) throw Error('Carga un mundo primero.');
    const w = structuredClone(this.world),
      asset = await this.readImage(file, target === 'terrain'),
      id = 'image-' + crypto.randomUUID();
    asset.label = label || asset.label;
    if (projectPath) asset.projectPath = projectPath;
    asset.width = Math.max(5, Math.min(2048, asset.width));
    if (target === 'terrain') {
      asset.width = asset.height = 1012;
      w.terrain = id;
      w.surface.terrainScale = 1;
    } else if (target === 'background') {
      if (!scene || !w.interiors[scene])
        throw Error('Selecciona un interior para cambiar su fondo.');
      asset.width = w.interiors[scene].width;
      asset.height = w.interiors[scene].viewport?.height ?? w.viewport?.height ?? 540;
      w.interiors[scene].background = id;
    } else if (objectId) {
      const o =
        w.surface.objects.find((o) => o.id === objectId) ??
        Object.values(w.interiors)
          .flatMap((i) => i.items)
          .find((o) => o.id === objectId);
      if (!o) throw Error('Objeto inexistente.');
      if (o.characterId)
        throw Error('La apariencia de un personaje se cambia desde su identidad en el catálogo.');
      o.asset = id;
      o.integrated = false;
    }
    w.assets[id] = asset;
    await this.saveAuthoring(w);
    return id;
  }
  previewContent(
    w: WorldDefinition,
    kind: 'dialogue' | 'activity',
    id: string,
    node?: string,
    flags: string[] = []
  ) {
    const p = freshProgress(w);
    p.introComplete = true;
    p.flags = flags;
    if (node) p.cursors[id] = node;
    const player = new ContentPlayer(
      () => w,
      () => p,
      {
        face: this.host.faceCharacter,
        show: this.host.show,
        close: this.host.close,
        save: () => {},
        atlas: this.host.close,
      }
    );
    if (kind === 'dialogue') player.dialogue(id);
    else player.activity(id);
  }
  async exportProject(): Promise<ProjectBundle> {
    await this.flushAuthoring();
    const worlds = await this.definitions();
    if (this.unavailableWorlds.size)
      throw Error(
        'Recupera primero los mundos pendientes para exportar un proyecto completo. Sus referencias y progreso siguen guardados.'
      );
    const characters = [
      ...new Map(worlds.flatMap((w) => characterRecords(w)).map((c) => [c.id, c])).values(),
    ];
    return parseProject({
      format: 'sofia-project',
      version: 1,
      catalog: this.catalog,
      worlds,
      characters,
      resources: this.libraryAssets,
      settings: engineSettings(),
    });
  }
  async importProject(raw: unknown) {
    const p = parseProject(raw);
    for (const w of p.worlds) await this.checkAssets(w);
    const beforeCatalog = localStorage.getItem(CATALOG_KEY),
      beforeSettings = engineSettings();
    try {
      localStorage.setItem(CATALOG_KEY, JSON.stringify(p.catalog));
      saveSettings(p.settings);
      await writeDraftBatch(p.worlds, p.characters, p.resources);
    } catch (e) {
      try {
        beforeCatalog === null
          ? localStorage.removeItem(CATALOG_KEY)
          : localStorage.setItem(CATALOG_KEY, beforeCatalog);
        saveSettings(beforeSettings);
      } catch {}
      throw e;
    }
    this.catalog = p.catalog;
    this.unavailableWorlds.clear();
    for (const w of p.worlds) this.rememberResources(w);
    for (const c of p.characters) {
      this.characterCatalog[c.id] = c;
      this.characterOverrides[c.id] = c;
    }
    Object.assign(this.libraryAssets, p.resources);
    const current = this.world ? p.worlds.find((w) => w.id === this.world!.id) : undefined;
    if (current) {
      this.world = current;
      this.current = restoreProgress(current, this.current);
      this.makeContext();
    } else {
      this.world = null;
      this.current = null;
      this.context = undefined;
    }
  }
  async importBatch(raw: unknown) {
    if (!this.catalog) throw Error('Carga primero el atlas.');
    const existing = await this.definitions(),
      batch = compileBatch(raw, this.catalog, existing);
    await Promise.all(batch.worlds.map((w) => this.checkAssets(w)));
    await writeDraftBatch(batch.worlds);
    localStorage.setItem(CATALOG_KEY, JSON.stringify(batch.catalog));
    this.catalog = batch.catalog;
    for (const w of batch.worlds) this.rememberResources(w);
    this.host.close();
    this.host.note('Lote guardado: ' + batch.worlds.map((w) => w.philosopher.name).join(', '));
    this.editorTools();
  }
  connectionForm() {
    if (!this.world) return;
    this.host.show(
      `<h2>Conectar escenas</h2><p>Escribe, por ejemplo: Conecta Camus con Sartre. También: Conecta montaña de Camus con estudio de Kant.</p><form id="connection-form"><label>Instrucción<input id="connection-instruction" required maxlength="300"></label><p id="authoring-error" role="alert"></p><button type="submit">Crear conexión validada</button><button type="button" data-run="cancel-authoring">Cancelar</button></form>`
    );
    bind('cancel-authoring', this.host.close);
    document.getElementById('connection-form')!.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const existing = await this.definitions(),
          worlds = connectInstruction(
            (document.getElementById('connection-instruction') as HTMLInputElement).value,
            existing,
            this.catalog!
          ),
          changed = worlds.filter(
            (w) => JSON.stringify(w) !== JSON.stringify(existing.find((i) => i.id === w.id))
          );
        await writeDraftBatch(changed);
        const current = changed.find((w) => w.id === this.world!.id);
        if (current) await this.applyDefinition(current);
        else this.host.close();
        this.host.note('Conexión creada. El regreso conserva el punto de entrada.');
      } catch (e) {
        document.getElementById('authoring-error')!.textContent = (e as Error).message;
      }
    };
  }
  async importWorld(raw: unknown, edit = false) {
    const w = parseWorld(raw);
    if (!this.catalog) throw Error('Carga primero el atlas.');
    const catalog = registerWorld(this.catalog, w, `worlds/import-${hash(w.id)}.json`);
    validateConnections(
      [...(await this.definitions()).filter((other) => other.id !== w.id), w],
      catalog
    );
    await this.checkAssets(w);
    const records = characterRecords(w)
      .filter((c) => !this.characterOverrides[c.id])
      .map(parseCharacter);
    await writeDraftBatch([w], records);
    for (const record of records) {
      this.characterCatalog[record.id] = record;
      this.characterOverrides[record.id] = record;
    }
    localStorage.setItem(CATALOG_KEY, JSON.stringify(catalog));
    this.catalog = catalog;
    this.unavailableWorlds.delete(w.id);
    this.store();
    await this.load(w.id, true, edit);
    this.host.note('Mundo importado. El progreso se conserva por sus identificadores.');
  }
  private commitObject(
    object: WorldObject | InteriorItem,
    patch: Partial<WorldObject & InteriorItem>,
    behavior?: Behavior
  ) {
    const candidate = structuredClone(this.world!);
    candidate.surface.objects = structuredClone(this.progress.planet.objects as WorldObject[]);
    const target =
      candidate.surface.objects.find((o) => o.id === object.id) ??
      Object.values(candidate.interiors)
        .flatMap((i) => i.items)
        .find((o) => o.id === object.id);
    if (!target) throw Error('Selecciona de nuevo el objeto.');
    Object.assign(target, patch);
    if (behavior && patch.behavior) candidate.interactions[patch.behavior] = behavior;
    parseWorld(candidate);
    this.host.snapshot();
    const source = this.findObject(object.id)!;
    Object.assign(source, patch);
    Object.assign(object, patch);
    if (behavior && patch.behavior) this.world!.interactions[patch.behavior] = behavior;
    this.world!.surface.objects = this.progress.planet.objects as WorldObject[];
    this.saveDraft();
    this.host.refresh();
  }
  objectProperties(object: WorldObject | InteriorItem) {
    if (!this.world) return;
    const w = this.world,
      root = document.getElementById('properties')!;
    root.querySelector('#universal-object')?.remove();
    const b = object.behavior ? w.interactions[object.behavior] : undefined,
      first = b?.actions[0];
    root.insertAdjacentHTML(
      'beforeend',
      `<label>Descripción al señalar o mantener pulsado<textarea id="world-object-tooltip" maxlength="600">${escape(object.tooltip ?? '')}</textarea></label><fieldset id="universal-object"><legend>Comportamiento reutilizable</legend><small>ID permanente: ${escape(object.id)}</small><label>Recurso<select id="world-object-asset"><option value="">Recurso del prototipo</option>${Object.keys(
        w.assets
      )
        .filter(
          (id) => id !== w.terrain && !Object.values(w.interiors).some((i) => i.background === id)
        )
        .map(
          (id) =>
            `<option value="${id}" ${id === object.asset ? 'selected' : ''}>${escape(id)}</option>`
        )
        .join('')}</select></label><label>Acción<select id="world-action">${[
        'examine',
        'talk',
        'collect',
        'activate',
        'open',
        'activity',
        'unlock',
        'enter',
        'concept',
        'memory',
        'return',
        'portal',
        'return-world',
        'surface',
        'lift',
      ]
        .map(
          (type) =>
            `<option value="${type}" ${type === (first?.type ?? 'examine') ? 'selected' : ''}>${
              (
                {
                  examine: 'Examinar',
                  talk: 'Hablar',
                  collect: 'Recoger',
                  activate: 'Activar',
                  open: 'Abrir',
                  activity: 'Minijuego',
                  unlock: 'Desbloquear',
                  enter: 'Entrar',
                  concept: 'Concepto',
                  memory: 'Recuerdo',
                  return: 'Volver al escenario anterior',
                  surface: 'Salir del interior al planeta',
                  portal: 'Portal a otro planeta',
                  'return-world': 'Regresar por el portal',
                  lift: 'Usar ascensor',
                } as Record<string, string>
              )[type]
            }</option>`
        )
        .join(
          ''
        )}</select></label><label>Destino<select id="world-target"></select></label><label>Texto<textarea id="world-action-text" maxlength="2500">${escape(first && 'text' in first ? first.text : object.label)}</textarea></label><label>Requiere marcas (separadas por comas)<input id="world-requires" value="${escape((b?.requires ?? []).join(', '))}"></label><label>Marcas de recompensa<input id="world-rewards" value="${escape(first && 'reward' in first ? (first.reward?.flags ?? []).join(', ') : '')}"></label><button id="world-save-behavior">Aplicar comportamiento</button></fieldset>`
    );
    root.insertAdjacentHTML(
      'beforeend',
      `<label>Identidad de esta aparición<select id="world-instance-character"><option value="">Objeto sin identidad</option>${Object.entries(
        w.characters ?? {}
      )
        .map(
          ([id, c]) =>
            `<option value="${id}" ${id === object.characterId ? 'selected' : ''}>${escape(c.name)}</option>`
        )
        .join(
          ''
        )}</select></label>${object.characterId ? '<button id="world-edit-identity">Editar apariencia e identidad compartida</button>' : ''}`
    );
    const identity = document.getElementById('world-instance-character') as HTMLSelectElement;
    identity.onchange = () => {
      try {
        const id = identity.value;
        this.commitObject(object, {
          characterId: id || undefined,
          instanceId: id ? object.id : undefined,
          ...(id
            ? {
                asset: w.characters![id].spriteId,
                label: w.characters![id].name,
                ...('kind' in object
                  ? { kind: 'philosopher' as const }
                  : { type: 'philosopher' as const }),
              }
            : {}),
        });
      } catch (e) {
        this.host.note((e as Error).message);
      }
    };
    if (object.characterId) {
      document.getElementById('world-object-asset')!.closest('label')!.hidden = true;
      document.getElementById('world-edit-identity')!.onclick = () =>
        this.npcCatalogForm(object.characterId);
    }
    if ('type' in object && object.type === 'door') {
      root.insertAdjacentHTML(
        'beforeend',
        `<label>Cómo cruzar este acceso<select id="world-passage"><option value="manual">Tocar / hacer clic (puerta o portal)</option><option value="left">Caminar hacia la izquierda</option><option value="right">Caminar hacia la derecha</option></select></label><small>El paso conserva sus requisitos. Si está bloqueado, Sofía se detiene y muestra un aviso breve.</small>`
      );
      const passage = document.getElementById('world-passage') as HTMLSelectElement;
      passage.value = object.passage ?? 'manual';
      passage.onchange = () => {
        try {
          this.commitObject(object, { passage: passage.value as 'manual' | 'left' | 'right' });
        } catch (e) {
          this.host.note((e as Error).message);
        }
      };
    }
    if (object.characterId && 'type' in object) {
      root.insertAdjacentHTML(
        'beforeend',
        `<label>Aspecto solo de esta aparición<select id="world-instance-sprite"><option value="">Usar el aspecto compartido del personaje</option>${Object.entries(
          w.assets
        )
          .filter(([, a]) => a.kind === 'philosopher')
          .map(
            ([id, a]) =>
              `<option value="${id}" ${id === object.spriteId ? 'selected' : ''}>${escape(a.label ?? id)}</option>`
          )
          .join(
            ''
          )}</select></label><label class="story-check"><input type="checkbox" id="world-instance-fixed" ${object.lockFacing ? 'checked' : ''}> Mantener orientación (espaldas / encadenado)</label><small>Conserva identidad y diálogos. Otra aparición puede mostrar al mismo personaje libre.</small>`
      );
      document.getElementById('world-instance-sprite')!.onchange = (e) => {
        try {
          this.commitObject(object, {
            spriteId: (e.target as HTMLSelectElement).value || undefined,
          });
        } catch (error) {
          this.host.note((error as Error).message);
        }
      };
      document.getElementById('world-instance-fixed')!.onchange = (e) => {
        try {
          this.commitObject(object, { lockFacing: (e.target as HTMLInputElement).checked });
        } catch (error) {
          this.host.note((error as Error).message);
        }
      };
    }
    const control = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
    const hint = document.getElementById('world-object-tooltip') as HTMLTextAreaElement;
    hint.onchange = () => {
      try {
        this.commitObject(object, { tooltip: hint.value.trim() || undefined });
      } catch (e) {
        this.host.note((e as Error).message);
      }
    };
    const targets = () => {
      const type = control<HTMLSelectElement>('world-action').value;
      const entries =
        type === 'talk'
          ? Object.keys(w.dialogues)
          : type === 'activity'
            ? Object.keys(w.activities)
            : type === 'enter'
              ? Object.keys(w.interiors)
              : type === 'concept'
                ? Object.keys(w.concepts)
                : type === 'memory'
                  ? Object.keys(w.memories)
                  : type === 'portal'
                    ? this.catalog!.planets.map((p) => p.id)
                    : type === 'lift'
                      ? Object.values(w.interiors).flatMap((i) =>
                          i.regions.filter((r) => r.type === 'elevator').map((r) => r.id)
                        )
                      : [];
      control<HTMLSelectElement>('world-target').innerHTML = entries.length
        ? entries
            .map(
              (id) =>
                `<option value="${id}" ${first && 'target' in first && first.target === id ? 'selected' : ''}>${escape(id)}</option>`
            )
            .join('')
        : '<option value="">No requiere destino</option>';
    };
    targets();
    control<HTMLSelectElement>('world-action').onchange = targets;
    control<HTMLSelectElement>('world-object-asset').onchange = () => {
      try {
        const id = control<HTMLSelectElement>('world-object-asset').value;
        this.commitObject(object, {
          asset: id || undefined,
          ...('kind' in object && id ? { kind: w.assets[id].kind } : {}),
        });
      } catch (e) {
        this.host.note((e as Error).message);
      }
    };
    control<HTMLButtonElement>('world-save-behavior').onclick = () => {
      try {
        const type = control<HTMLSelectElement>('world-action').value as Action['type'],
          text = control<HTMLTextAreaElement>('world-action-text').value,
          target = control<HTMLSelectElement>('world-target').value,
          flags = control<HTMLInputElement>('world-rewards')
            .value.split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          requires = control<HTMLInputElement>('world-requires')
            .value.split(',')
            .map((s) => s.trim())
            .filter(Boolean);
        const action: Action =
          type === 'return' || type === 'return-world' || type === 'surface'
            ? { type }
            : ['talk', 'activity', 'enter', 'concept', 'memory', 'portal', 'lift'].includes(type)
              ? ({ type, target } as Action)
              : type === 'examine'
                ? { type, text }
                : ({ type, text, reward: { flags } } as Action);
        const id = 'action-' + crypto.randomUUID();
        this.commitObject(object, { behavior: id }, configurePrimaryBehavior(b, action, requires));
        this.host.note('Comportamiento aplicado.');
      } catch (e) {
        this.host.note((e as Error).message);
      }
    };
  }
  private rememberCharacters(w: WorldDefinition) {
    for (const c of characterRecords(w))
      if (!this.characterCatalog[c.id]) this.characterCatalog[c.id] = c;
  }
  private rememberResources(w: WorldDefinition) {
    this.rememberCharacters(w);
    for (const [id, a] of Object.entries(w.assets))
      this.libraryAssets['resource-' + hash(a.src)] = { ...a, label: a.label ?? id };
  }
  resourceArt(id: string) {
    const a = this.libraryAssets[id];
    return a ? { ...a, file: 'library-' + id } : undefined;
  }
  legacyPalette() {
    return [...this.legacyResources].map((id) => ({
      id,
      kind: this.libraryAssets[id].kind,
      label: this.libraryAssets[id].label ?? id,
      art: this.resourceArt(id)!,
    }));
  }
  private async applyDefinition(candidate: WorldDefinition) {
    const w = parseWorld(candidate);
    await writeDraft(w);
    this.world = w;
    this.progress.planet = { ...this.progress.planet, objects: structuredClone(w.surface.objects) };
    this.rememberResources(w);
    this.makeContext();
    this.host.close();
    this.host.restart();
  }
  private editScene(id: string | null) {
    this.progress.interior = id;
    this.progress.interiorX = id ? this.world!.interiors[id].spawn.x : null;
    this.progress.interiorY = id ? this.world!.interiors[id].spawn.y : null;
    this.progress.trail = [];
    this.store();
    this.host.close();
    this.host.editScene(!!id);
  }
  newWorldForm() {
    this.host.show(
      `<h2>Crear mundo</h2><p>Se crea un borrador con recursos provisionales reutilizados. El contenido filosófico y el arte final se diseñan después.</p><form id="new-world-form"><label>Nombre del mundo<input id="new-world-title" required maxlength="160"></label><label>Nombre del filósofo<input id="new-world-author" required maxlength="160"></label><label>ID permanente del filósofo<input id="new-world-author-id" required pattern="[a-z][a-z0-9-]{0,60}" placeholder="ejemplo: platon"></label><label>Época<select id="new-world-galaxy">${this.catalog!.galaxies.map((g) => `<option value="${g.id}">${escape(g.name)}</option>`).join('')}</select></label><label>Personaje provisional<select id="new-world-cast">${CAST_IDS.map((id) => `<option value="${id}">${id}</option>`).join('')}</select></label><label>Diálogo de presentación<textarea id="new-world-intro" required maxlength="2500">Este mundo está en construcción. Aquí irá la pregunta que inicia la aventura.</textarea></label><p id="authoring-error" role="alert"></p><button type="submit">Crear y editar</button><button type="button" data-run="cancel-authoring">Cancelar</button></form>`
    );
    bind('cancel-authoring', this.host.close);
    document.getElementById('new-world-form')!.onsubmit = async (e) => {
      e.preventDefault();
      const value = (id: string) => (document.getElementById(id) as HTMLInputElement).value.trim();
      const submit = document.querySelector<HTMLButtonElement>(
        '#new-world-form button[type=submit]'
      )!;
      submit.disabled = true;
      try {
        const authorId = value('new-world-author-id');
        const w = createWorld({
          id: 'world-' + crypto.randomUUID(),
          title: value('new-world-title'),
          authorId,
          author: value('new-world-author'),
          galaxy: value('new-world-galaxy'),
          cast: value('new-world-cast'),
          intro: value('new-world-intro'),
        });
        await this.importWorld(w, true);
      } catch (e) {
        document.getElementById('authoring-error')!.textContent = (e as Error).message;
        submit.disabled = false;
      }
    };
  }
  async library() {
    try {
      for (const raw of await readDrafts()) this.rememberResources(parseWorld(raw));
      if (this.world) this.rememberResources(this.world);
    } catch (e) {
      this.host.note((e as Error).message);
    }
    const entries = Object.entries(this.libraryAssets).filter(([, a]) => a.height < 500);
    this.host.show(
      `<h2>Biblioteca de objetos y personajes</h2><p>Recursos existentes y recursos importados de tus mundos. Al añadir uno, ponle nombre y colócalo con la herramienta Objetos. Los elementos estáticos pintados pueden usar una zona invisible.</p><label>Buscar<input id="library-search" type="search"></label><div class="resource-library">${entries.map(([id, a]) => `<button data-library-asset="${id}"><img src="${escape(a.src)}" alt=""><span>${escape(a.label ?? id)}</span></button>`).join('')}</div>${button('close-library', 'Volver al editor')}`
    );
    bind('close-library', this.host.close);
    document.getElementById('library-search')!.oninput = (e) => {
      const query = (e.target as HTMLInputElement).value.toLocaleLowerCase();
      document
        .querySelectorAll<HTMLElement>('[data-library-asset]')
        .forEach((b) => (b.hidden = !b.textContent!.toLocaleLowerCase().includes(query)));
    };
    document.querySelectorAll<HTMLButtonElement>('[data-library-asset]').forEach(
      (b) =>
        (b.onclick = async () => {
          b.disabled = true;
          try {
            const id = b.dataset.libraryAsset!,
              asset = this.libraryAssets[id];
            if (this.world) {
              const candidate = structuredClone(this.world);
              candidate.assets[id] = asset;
              await this.applyDefinition(candidate);
            } else {
              await writeResources({ [id]: asset });
              await this.host.useResource(id, asset);
              this.legacyResources.add(id);
              this.host.close();
              this.host.refresh();
            }
            this.host.note(
              'Recurso disponible en la biblioteca de objetos. Selecciónalo y toca el escenario.'
            );
          } catch (e) {
            this.host.note((e as Error).message);
            b.disabled = false;
          }
        })
    );
  }
  resourcesFor(objects: { asset?: string }[]) {
    return Object.fromEntries(
      objects
        .filter((o) => o.asset && this.libraryAssets[o.asset])
        .map((o) => [o.asset!, this.libraryAssets[o.asset!]])
    );
  }
  async importResources(raw: unknown) {
    if (raw === undefined) return;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length > 200)
      throw Error('Biblioteca importada inválida.');
    const resources: Record<string, Asset> = {};
    for (const [id, a] of Object.entries(raw)) {
      if (!validId(id)) throw Error('ID de recurso inválido.');
      resources[id] = parseAsset(a);
      if (this.libraryAssets[id] && this.libraryAssets[id].src !== resources[id].src)
        throw Error('El ID del recurso ya pertenece a otra imagen.');
    }
    await this.checkImages(Object.values(resources).map((a) => a.src));
    for (const [id, a] of Object.entries(resources)) await this.host.useResource(id, a);
    await writeResources(resources);
    Object.assign(this.libraryAssets, resources);
    for (const id of Object.keys(resources)) this.legacyResources.add(id);
  }
  private backgrounds() {
    return Object.entries({ ...this.libraryAssets, ...this.world?.assets }).filter(
      ([, a]) => a.height >= 500
    );
  }
  interiorForm() {
    const backgrounds = this.backgrounds();
    this.host.show(
      `<h2>Crear interior</h2><p>Se conectará mediante una puerta con la escena que estás editando. La puerta de regreso lleva a esa escena.</p><form id="new-interior-form"><label>Nombre<input id="new-interior-name" required maxlength="160"></label><label>Plantilla<select id="new-interior-template">${TEMPLATE_IDS.map((id) => `<option value="${id}">${TEMPLATE_NAMES[id]}</option>`).join('')}</select></label><label>Fondo<select id="new-interior-background">${backgrounds.map(([id, a]) => `<option value="${escape(id)}">${escape(a.label ?? id)}</option>`).join('')}</select></label><p id="authoring-error" role="alert"></p><button type="submit">Crear y editar interior</button><button type="button" data-run="cancel-authoring">Cancelar</button></form>`
    );
    bind('cancel-authoring', this.host.close);
    document.getElementById('new-interior-template')!.onchange = (e) => {
      const template = (e.target as HTMLSelectElement).value as TemplateId,
        src = 'assets/' + TEMPLATE_BACKGROUNDS[template];
      const option = backgrounds.find(([, a]) => a.src === src);
      if (option)
        (document.getElementById('new-interior-background') as HTMLSelectElement).value = option[0];
    };
    document.getElementById('new-interior-form')!.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const name = (
            document.getElementById('new-interior-name') as HTMLInputElement
          ).value.trim(),
          selected = (document.getElementById('new-interior-background') as HTMLSelectElement)
            .value,
          id = 'room-' + crypto.randomUUID();
        const w = addInterior(
          this.world!,
          id,
          name,
          backgrounds.find(([key]) => key === selected)![1],
          this.progress.interior,
          (document.getElementById('new-interior-template') as HTMLSelectElement)
            .value as TemplateId
        );
        await writeDraft(w);
        this.world = w;
        this.progress.planet = {
          ...this.progress.planet,
          objects: structuredClone(w.surface.objects),
        };
        this.makeContext();
        this.editScene(id);
      } catch (e) {
        document.getElementById('authoring-error')!.textContent = (e as Error).message;
      }
    };
  }
  sceneForm() {
    const w = this.world!,
      interior = this.progress.interior,
      room = interior ? w.interiors[interior] : null,
      height = room?.viewport?.height ?? w.viewport?.height ?? 540;
    if (room?.tilemap) {
      this.host.show(
        `<h2>Escenario de Tiled</h2><p>Terreno, plataformas y decoración se editan en Tiled. Aquí puedes ajustar personajes, diálogos y zonas narrativas.</p><p><a href="${escape(room.tilemap.src)}" download>Descargar mapa TMJ</a> · ${room.width} × ${room.height} px · cámara 1280 × 720.</p><p>En el lienzo del editor, la rueda desplaza la cámara verticalmente.</p><form id="tiled-scene-settings"><label>Nombre<input id="tiled-scene-name" required maxlength="160" value="${escape(room.name)}"></label><button>Guardar nombre</button><button type="button" data-run="cancel-authoring">Cerrar</button></form>`
      );
      bind('cancel-authoring', this.host.close);
      document.getElementById('tiled-scene-settings')!.onsubmit = async (e) => {
        e.preventDefault();
        const candidate = structuredClone(w);
        candidate.interiors[interior!].name = (
          document.getElementById('tiled-scene-name') as HTMLInputElement
        ).value.trim();
        await this.applyDefinition(candidate);
      };
      return;
    }
    this.host.show(
      `<h2>Nombre y fondo</h2><form id="scene-settings-form"><label>Nombre<input id="scene-name" required maxlength="160" value="${escape(room?.name ?? w.title)}"></label><p>Importa una ilustración para ${room ? 'el interior' : 'la superficie circular'}. ${room ? 'El suelo, zonas, objetos y puertas se ajustan en el editor.' : 'Usa un lienzo aproximadamente cuadrado.'}</p><label>Ilustración PNG, WebP o JPEG<input id="scene-background-file" type="file" accept="image/png,image/webp,image/jpeg"></label>${room ? `<label>Suelo físico por donde camina Sofía (Y)<input id="scene-physical-floor" type="number" min="1" max="${height - 12}" value="${room.floor}"></label><small>Más Y = más abajo. Los pisos superiores se conservan.</small><label>Suelo dibujado en la imagen (Y en un lienzo de ${height})<input id="scene-image-floor" type="number" min="1" max="${height - 1}" value="${((room.backgroundGround ?? (room.floor / height) * 540) / 540) * height}"></label>` : `<label>Escala de la ilustración<input id="scene-terrain-scale" type="number" min="0.5" max="2" step="any" value="${w.surface.terrainScale ?? 1}"></label>`}<p id="authoring-error" role="alert"></p><button type="submit">Guardar escena</button><button type="button" data-run="cancel-authoring">Cancelar</button></form>`
    );
    bind('cancel-authoring', this.host.close);
    document.getElementById('scene-background-file')!.onchange = () => {
      const control = document.getElementById('scene-image-floor') as HTMLInputElement | null;
      if (control) control.value = String(room!.floor);
    };
    document.getElementById('scene-settings-form')!.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const candidate = room
            ? setRoomFloor(
                w,
                interior!,
                Number((document.getElementById('scene-physical-floor') as HTMLInputElement).value)
              )
            : structuredClone(w),
          name = (document.getElementById('scene-name') as HTMLInputElement).value.trim(),
          file = (document.getElementById('scene-background-file') as HTMLInputElement).files?.[0];
        if (room) {
          candidate.interiors[interior!].name = name;
          candidate.interiors[interior!].backgroundGround =
            (Number((document.getElementById('scene-image-floor') as HTMLInputElement).value) /
              height) *
            540;
        } else {
          candidate.title = name;
          candidate.surface.terrainScale = Number(
            (document.getElementById('scene-terrain-scale') as HTMLInputElement).value
          );
        }
        if (file) {
          const asset = await this.readImage(file, !room);
          const id = 'background-' + crypto.randomUUID();
          candidate.assets[id] = {
            ...asset,
            width: room ? room.width : 1012,
            height: room ? height : 1012,
            kind: 'rock',
          };
          if (room) candidate.interiors[interior!].background = id;
          else candidate.terrain = id;
        }
        await this.applyDefinition(candidate);
      } catch (e) {
        document.getElementById('authoring-error')!.textContent = (e as Error).message;
      }
    };
  }
  private async readImage(file: File, circular = false): Promise<Asset> {
    if (file.size > 5_000_000 || !['image/png', 'image/webp', 'image/jpeg'].includes(file.type))
      throw Error('Usa PNG, WebP o JPEG de hasta 5 MB.');
    const src = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(Error('No se pudo leer la imagen.'));
      reader.readAsDataURL(file);
    });
    if (!validAssetSource(src)) throw Error('Formato de imagen inválido.');
    const image = new Image();
    image.src = src;
    await image.decode();
    if (
      image.naturalWidth > 4096 ||
      image.naturalHeight > 4096 ||
      image.naturalWidth < 16 ||
      image.naturalHeight < 16
    )
      throw Error('Usa imágenes de entre 16 y 4096 píxeles.');
    if (circular && Math.abs(image.naturalWidth / image.naturalHeight - 1) > 0.1)
      throw Error('La ilustración circular debe estar en un lienzo aproximadamente cuadrado.');
    return {
      src,
      width: (120 * image.naturalWidth) / image.naturalHeight,
      height: 120,
      kind: 'rock',
      label: file.name.slice(0, 140),
      sourceName: file.name.slice(0, 255),
      projectPath:
        'assets/imported/' +
        crypto.randomUUID() +
        '-' +
        file.name
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/\.[^.]+$/, '')
          .replace(/[^a-zA-Z0-9._-]/g, '-')
          .slice(0, 100) +
        '.' +
        (file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/webp' ? 'webp' : 'png'),
    };
  }
  npcCatalogForm(selected?: string) {
    if (!this.world) {
      this.host.note('Abre un mundo configurable para editar identidades de personajes.');
      return;
    }
    const records = Object.values(this.characterCatalog),
      c = selected ? this.characterCatalog[selected] : undefined,
      assets = Object.entries({ ...this.libraryAssets, ...this.world.assets }).filter(
        ([, a]) => a.height < 500
      );
    this.host.show(
      `<h2>Personajes: identidad y apariencia</h2><p>Cambiar la apariencia de una identidad actualiza sus apariciones. Otra identidad que use la misma imagen conserva su apariencia.</p><label>Identidades existentes<select id="npc-existing"><option value="">Crear personaje nuevo</option>${records.map((r) => `<option value="${r.id}" ${r.id === selected ? 'selected' : ''}>${escape(r.name)}</option>`).join('')}</select></label><form id="npc-form"><label>Identidad permanente<input id="npc-id" required maxlength="70" pattern="[a-z][a-z0-9-]{0,69}" value="${escape(c?.id ?? '')}" ${c ? 'readonly' : ''}></label><label>Nombre<input id="npc-name" required maxlength="160" value="${escape(c?.name ?? '')}"></label><label>Personalidad<textarea id="npc-personality" maxlength="2500">${escape(c?.personality ?? '')}</textarea></label><label>Apariencia<select id="npc-sprite">${assets.map(([id, a]) => `<option value="${escape(id)}" ${a.src === c?.sprite.src ? 'selected' : ''}>${escape(a.label ?? id)}</option>`).join('')}</select></label><label>Retrato<select id="npc-portrait">${assets.map(([id, a]) => `<option value="${escape(id)}" ${a.src === c?.portrait.src ? 'selected' : ''}>${escape(a.label ?? id)}</option>`).join('')}</select></label><small>Conversaciones recordadas: ${this.characterMemory[c?.id ?? '']?.length ?? 0}</small><p id="authoring-error" role="alert"></p><button type="submit">Guardar identidad y añadir a la paleta</button><button type="button" data-run="cancel-authoring">Volver al editor</button></form>`
    );
    bind('cancel-authoring', this.host.close);
    document.getElementById('npc-existing')!.onchange = (e) =>
      this.npcCatalogForm((e.target as HTMLSelectElement).value || undefined);
    document.getElementById('npc-form')!.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const value = (id: string) =>
            (document.getElementById(id) as HTMLInputElement).value.trim(),
          id = value('npc-id');
        if (!c && this.characterCatalog[id])
          throw Error('Esa identidad ya existe; selecciónala en el catálogo.');
        const record = parseCharacter({
          id,
          name: value('npc-name'),
          personality: value('npc-personality'),
          sprite: assets.find(([key]) => key === value('npc-sprite'))![1],
          portrait: assets.find(([key]) => key === value('npc-portrait'))![1],
        });
        await writeCharacter(record);
        this.characterCatalog[id] = record;
        this.characterOverrides[id] = record;
        await this.applyDefinition(
          addCharacter(applyCharacters(this.world!, this.characterOverrides), record)
        );
      } catch (e) {
        document.getElementById('authoring-error')!.textContent = (e as Error).message;
      }
    };
  }
  dialogueEditor() {
    const world = this.world ?? this.legacyWorld;
    if (!world) return;
    editDialogues(world, {
      show: (html) => this.host.show(html),
      close: this.host.close,
      save: async (candidate) => {
        if (this.world) await this.applyDefinition(candidate);
        else {
          const w = parseWorld(candidate);
          await writeDraft(w);
          this.legacyWorld = w;
          this.host.close();
          this.host.note(
            'Conversaciones de presentación guardadas. La caverna del prototipo conserva su guion.'
          );
        }
      },
    });
  }
  editorTools() {
    document.getElementById('world-editor-tools')?.remove();
    const tools = document.createElement('div');
    tools.id = 'world-editor-tools';
    tools.innerHTML =
      '<button id="world-new">Crear nuevo mundo</button><button id="world-library">Biblioteca completa de recursos</button><button id="world-npc-catalog">Catálogo de personajes</button><button id="world-dialogue-editor">Editar diálogos</button><button id="world-connect">Conectar con una instrucción</button>';
    document.getElementById('edit-help')!.before(tools);
    tools.querySelector<HTMLButtonElement>('#world-new')!.onclick = () => this.newWorldForm();
    tools.querySelector<HTMLButtonElement>('#world-library')!.onclick = () => this.library();
    tools.querySelector<HTMLButtonElement>('#world-npc-catalog')!.onclick = () =>
      this.npcCatalogForm();
    tools.querySelector<HTMLButtonElement>('#world-dialogue-editor')!.onclick = () =>
      this.dialogueEditor();
    tools.querySelector<HTMLButtonElement>('#world-connect')!.onclick = () =>
      this.world
        ? this.connectionForm()
        : this.host.note('Abre un mundo configurable para crear conexiones automáticas.');
    if (!this.world) return;
    const div = document.createElement('div');
    div.id = 'world-definition-tools';
    div.innerHTML = `<b>Definición del mundo</b><small>${escape(this.world.philosopher.name)} · ${this.world.artStatus === 'provisional' ? 'arte provisional' : 'arte final'}</small><button id="world-import-terrain">Importar ilustración circular</button><label>Tipo de sprite<select id="world-sprite-kind">${Object.keys(
      ART
    )
      .map((k) => `<option value="${k}">${escape(k)}</option>`)
      .join(
        ''
      )}</select></label><label>Nombre del recurso<input id="world-resource-name" maxlength="140" placeholder="Ej.: Llave de bronce"></label><button id="world-import-sprite">Añadir imagen de sprite</button><button id="world-export-all">Exportar mundo completo</button><button id="world-import-all">Importar mundo JSON</button><input id="world-image-file" type="file" accept="image/png,image/webp,image/jpeg" hidden>`;
    tools.append(div);
    const rooms = document.createElement('div');
    rooms.innerHTML = `<h4>Escenarios e interiores</h4><button id="world-edit-surface">Editar superficie</button><button id="world-new-interior">Crear interior conectado</button>${Object.entries(
      this.world.interiors
    )
      .map(
        ([id, i]) => `<button data-edit-interior="${escape(id)}">Editar: ${escape(i.name)}</button>`
      )
      .join('')}<button id="world-room-settings">Nombre y fondo de esta escena</button>`;
    tools.append(rooms);
    rooms.querySelector<HTMLButtonElement>('#world-edit-surface')!.onclick = () =>
      this.editScene(null);
    rooms.querySelector<HTMLButtonElement>('#world-new-interior')!.onclick = () =>
      this.interiorForm();
    rooms.querySelector<HTMLButtonElement>('#world-room-settings')!.onclick = () =>
      this.sceneForm();
    rooms
      .querySelectorAll<HTMLElement>('[data-edit-interior]')
      .forEach((b) => (b.onclick = () => this.editScene(b.dataset.editInterior!)));
    const input = div.querySelector<HTMLInputElement>('#world-image-file')!;
    let terrain = false;
    div.querySelector<HTMLButtonElement>('#world-import-terrain')!.onclick = () => {
      terrain = true;
      input.click();
    };
    div.querySelector<HTMLButtonElement>('#world-import-sprite')!.onclick = () => {
      terrain = false;
      input.click();
    };
    div.querySelector<HTMLButtonElement>('#world-export-all')!.onclick = () => this.exportWorld();
    div.querySelector<HTMLButtonElement>('#world-import-all')!.onclick = () =>
      document.getElementById('import-input')!.click();
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const imported = await this.readImage(file, terrain);
        const candidate = structuredClone(this.world!),
          id = (terrain ? 'terrain-' : 'sprite-') + crypto.randomUUID(),
          kind = div.querySelector<HTMLSelectElement>('#world-sprite-kind')!
            .value as PlanetObject['kind'];
        candidate.assets[id] = {
          label: (
            div.querySelector<HTMLInputElement>('#world-resource-name')!.value.trim() || file.name
          ).slice(0, 140),
          src: imported.src,
          width: terrain ? 1012 : imported.width,
          height: terrain ? 1012 : 120,
          kind: terrain ? 'rock' : kind,
        };
        if (terrain) candidate.terrain = id;
        const parsed = parseWorld(candidate);
        await writeDraft(parsed);
        this.world = parsed;
        this.rememberResources(parsed);
        this.makeContext();
        this.host.restart();
        this.host.note(terrain ? 'Ilustración importada.' : 'Sprite añadido a la biblioteca.');
      } catch (e) {
        this.host.note((e as Error).message);
      } finally {
        input.value = '';
      }
    };
  }
}
