import PhaserRuntime from 'phaser';
import { SofiaDefeat, preloadSofiaDefeat } from '../gameplay/phaser/sofia-defeat';
import {
  createTrailFollower,
  recordTrail,
  followTrail,
  type TrailFollower,
} from '../../frameworks/mecanicas/src/platform-follow';
import {
  stepPlatforms,
  supportAt,
  platformCamera,
  platformSettings,
  type PlatformBody,
} from '../../frameworks/mecanicas/src/platformer';
import { drawTiledScene } from '../gameplay/phaser/tiled-scene';
import { runtimeAssetUrl } from '../engine/runtime-assets';
import { crossingPassage } from '../gameplay/room-passage';
import { PhaserCombat } from '../gameplay/phaser/combat';
import { arrivalFacing } from '../gameplay/travel-direction';
import { animatedProp } from '../gameplay/phaser/animated-prop';
import { createInteriorJump, stepInteriorJump } from '../gameplay/interior-jump';
import { preloadSofiaActions, prepareSofiaActions } from '../gameplay/sofia-actions';
import { hitZone, canvasPoint } from '../gameplay/hit-test';
import { canWalkPath } from '../gameplay/side-path';
import { gate } from '../engine/progression';
import { attachHeldLamp, preloadHeldLamp } from '../engine/held-lamp';
import { connectZoneDoor } from '../worlds/zone-doors';
import {
  handleAt,
  smallestZone,
  transformZone,
  zoneHandles,
  type ZoneHandle,
} from '../engine/zone-geometry';
import { zoneName } from '../engine/scene-toolbox';
import { ObjectHints } from '../engine/object-hints';
import { RoomLight } from '../engine/room-lighting';
import { facingFlip } from '../facing';
import { groundAt as templateGround, characterAsset } from '../worlds/templates';
import { backgroundTexture } from '../engine/background';
import { setEditorChoices } from '../editor-controls';
import type { Universe } from '../engine/universe';
import { prepareSofia, SOFIA_SCALE, SOFIA_HEIGHT } from '../sofia';
import { toward } from '../navigation';
import { COMPANION_FRAMES, CAVE_PROPS, castSprite, castPortrait } from '../cast';
import { createCompanion as makeCompanion } from '../companion';
import { followSide, type Follower } from '../companion-model';
import { ART } from '../planet-model';
import {
  cavePrevious,
  levels,
  type Item,
  type ItemType,
  type LegacySave,
  type Place,
  type PlaceData,
  type Region,
  type RegionType,
} from '../legacy/polis-legacy';

export interface InteriorEditorState {
  mode: 'select' | 'object' | 'zone';
  selection: { kind: 'item' | 'region'; index: number } | null;
  selectedRegionStart: { x: number; y: number } | null;
  regionsOnly: boolean;
  undo: { items: Item[]; regions: Region[] }[];
  redo: { items: Item[]; regions: Region[] }[];
}

export interface InteriorHost {
  universe: () => Universe | null;
  save: LegacySave;
  store: () => boolean;
  legacyArrival: () => number | undefined;
  clearLegacyArrival: () => void;
  control: { left: boolean; right: boolean; axis: number; jump: boolean };
  isEditing: () => boolean;
  hasModal: () => boolean;
  setHasModal: (v: boolean) => void;
  isShipBusy: () => boolean;
  isChangingScene: () => boolean;
  setChangingScene: (v: boolean) => void;
  editor: InteriorEditorState;
  onSceneActive: (scene: any) => void;
  markReady: () => void;
  hud: () => void;
  note: (msg: string) => void;
  closeModal: () => void;
  interactWith: (item: Item) => void;
}

const el = (id: string) => document.getElementById(id) as HTMLElement;
const htmlEscape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] || c
  );

export function createInteriorScene(host: InteriorHost) {
  const Phaser: any = PhaserRuntime;

  return class MainScene extends Phaser.Scene {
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
    speakingCharacter: string | undefined;
    private zoneGesture: {
      index: number;
      handle: ZoneHandle;
      start: { x: number; y: number };
      original: Region;
    } | null = null;

    constructor() {
      super('World');
    }

    init(data: { place?: Place }) {
      const u = host.universe();
      this.authoringSource = u?.world;
      el('properties').innerHTML =
        '<small>Selecciona un elemento para modificar sus propiedades.</small>';
      host.editor.undo = [];
      host.editor.redo = [];
      host.editor.selection = null;
      host.editor.selectedRegionStart = null;
      this.editingStart = null;
      this.zoneGesture = null;
      const definition = u?.getInterior();
      this.place = definition
        ? 'universal'
        : u?.active
          ? 'polis'
          : Object.hasOwn(levels, data?.place || host.save.level)
            ? data?.place || host.save.level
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
      this.liftYs = u?.liftState() ?? {};
      this.activeLift = null;
      this.companion = null;
      this.follower = null;
      this.roomLight = null;
      this.cancelWalk();
    }

    preload() {
      if (this.place === 'polis') return;
      const u = host.universe();
      const tilemap = this.dataDef.tilemap;
      if (tilemap) preloadSofiaDefeat(this as unknown as PhaserRuntime.Scene);
      if (tilemap && !this.cache.json.exists('tiled-' + tilemap.src)) {
        this.load.json('tiled-' + tilemap.src, tilemap.src);
      }
      preloadSofiaActions(this as unknown as PhaserRuntime.Scene);
      preloadHeldLamp(this as unknown as PhaserRuntime.Scene, u?.equipmentSettings()?.lamp.asset);
      const items = u?.active
        ? this.dataDef.items
        : (host.save.userScenes[this.place]?.items ?? this.dataDef.items);
      const mentors = items
        .filter((o) => !o.asset && (o.type === 'philosopher' || o.type === 'plato'))
        .map((o) => (o.type === 'plato' ? 'plat' : (o.who ?? 'socr')));
      for (const item of items) {
        if (item.asset && !u?.active) {
          const a = u?.resourceArt(item.asset);
          if (a) {
            u?.legacyResources.add(item.asset);
            if (!this.textures.exists(a.file)) this.load.image(a.file, a.src);
          }
        }
      }
      const imgs = [
        ...Array.from({ length: 8 }, (_, i) => `sofia_${i}.png`),
        ...COMPANION_FRAMES,
        ...(!u?.active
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
        ...(!u?.active ? [this.dataDef.bg, 'portrait-prisoner.png', 'portrait-warden.png'] : []),
      ];
      imgs.push('av_sofia.png');
      for (const f of new Set(imgs)) {
        if (!this.textures.exists(f)) this.load.image(f, runtimeAssetUrl('assets/' + f));
      }
      for (const source of u?.context?.sources ?? []) {
        if (!this.textures.exists(source.key)) this.load.image(source.key, source.url);
      }
    }

    create() {
      if (this.place === 'polis') {
        this.scene.start('Planet');
        return;
      }
      const u = host.universe();
      const editing = host.isEditing();
      if (host.isChangingScene()) {
        host.setChangingScene(false);
        host.setHasModal(false);
      }
      host.onSceneActive(this);
      host.markReady();
      el('editor').hidden = !editing;
      this.ground = null;
      const D = this.dataDef;
      if (u?.active) {
        host.setHasModal(false);
        el('veil').className = '';
        if (editing) u.editorTools();
        u.onInterior();
      } else {
        host.save.level = this.place;
        if (!host.save.seen.includes(this.place)) host.save.seen.push(this.place);
        host.store();
      }
      const custom = u?.active ? undefined : host.save.userScenes[this.place];
      this.objects = JSON.parse(JSON.stringify(custom?.items || D.items));
      if (
        !u?.active &&
        cavePrevious[this.place] &&
        !this.objects.some((o) => o.id === 'planet-return')
      ) {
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
      }
      this.regions = JSON.parse(JSON.stringify(custom?.regions || D.regions));
      const viewport =
        D.viewport ??
        (u?.active
          ? (u.world!.viewport ?? { width: 960, height: 540 })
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
          (id) => u!.asset(id).file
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
      // All surfaces and obstacles are Phaser Arcade Physics static bodies.
      this.regions.forEach((z) => this.attachCollision(z));
      if (D.template === 'elevator' && u?.active) {
        const art = u.asset('platform');
        for (const region of this.regions.filter((r) => r.type === 'floor' && r.y < D.floor)) {
          this.add
            .image(region.x + region.w / 2, region.y, art.file)
            .setOrigin(0.5, 0)
            .setDisplaySize(region.w, 28)
            .setDepth(-5);
        }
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
      if (this.ground && !D.tilemap) {
        this.terrainCollider = this.physics.add.collider(
          this.player,
          this.ground,
          undefined,
          (_hero: any, terrain: any) => terrain.getData('regionType') === 'solid'
        );
      }
      if (!u?.active) {
        const x = host.legacyArrival() ?? host.save.positions[this.place];
        if (x !== undefined) {
          const clampedX = Math.max(35, Math.min(D.width - 35, x));
          this.player.setPosition(clampedX, this.groundAt(clampedX));
        }
        host.clearLegacyArrival();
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
      } else {
        this.cameras.main.startFollow(this.player, true, 0.09, 0.09, 0, 28);
      }
      // Arcade finishes its horizontal step after update; align the feet before rendering.
      const settleFeet = () => {
        if (
          this.player?.body &&
          !this.dataDef.tilemap &&
          !host.isEditing() &&
          !host.isShipBusy() &&
          !this.activeLift &&
          !this.climbing &&
          !host.hasModal()
        ) {
          this.player.setY(
            this.jumpState.airborne ? this.jumpState.y : this.groundAt(this.player.x)
          );
          this.player.body.updateFromGameObject();
        }
      };
      this.events.on('postupdate', settleFeet);
      this.events.once('shutdown', () => this.events.off('postupdate', settleFeet));
      if (D.tilemap) {
        this.input.on('wheel', (_p: any, _over: any, dx: number, dy: number) => {
          if (!host.isEditing()) return;
          const c = this.cameras.main;
          c.scrollX = Math.max(0, Math.min(D.width - this.scale.width, c.scrollX + dx));
          c.scrollY = Math.max(0, Math.min((D.height ?? 720) - this.scale.height, c.scrollY + dy));
        });
      }
      this.cursors = this.input.keyboard.createCursorKeys();
      this.propViews = [];
      this.objects.forEach((o) => this.createProp(o));
      this.graphics = this.add.graphics().setDepth(90);
      el('near-hint').hidden = true;
      this.hints = new ObjectHints(
        this as unknown as PhaserRuntime.Scene,
        () => !host.isEditing() && !host.hasModal() && !host.isShipBusy(),
        'itemId',
        (id) => this.objects.find((o) => o.id === id) as Item & { tooltip?: string }
      );
      this.input.on('pointerdown', (p: any) => this.onEditorDown(p));
      this.input.on('pointermove', (p: any) => this.onEditorMove(p));
      this.input.on('pointerup', (p: any, over: any[]) => {
        this.onEditorUp(p);
        this.tap(p, over);
      });
      if (u?.active) {
        const lighting = u.world!.interiors[u.progress.interior!].lighting;
        if (lighting) {
          this.roomLight = new RoomLight(
            this as unknown as PhaserRuntime.Scene,
            lighting,
            () => u.progress.flags,
            () => ({
              on: u.lamp().on,
              radius: u.equipmentSettings()!.lamp.radius,
              intensity: u.equipmentSettings()!.lamp.intensity,
              focused: u.equipmentSettings()!.lamp.focused ?? true,
              facing: this.player.flipX ? -1 : 1,
            })
          );
        }
      }
      this.heldLamp = attachHeldLamp(
        this as unknown as PhaserRuntime.Scene,
        this.player,
        () => host.universe()?.equipmentSettings()?.lamp ?? null,
        () => (host.universe()?.active ? host.universe()!.lamp() : { equipped: false, on: false }),
        () => host.isEditing() || host.isShipBusy() || !!this.defeat?.busy
      );
      this.setupCombat();
      host.hud();
      this.drawEditor();
    }

    setupCombat() {
      const u = host.universe();
      this.combat?.destroy();
      this.combat = null;
      if (!u?.active || !this.dataDef.encounters?.length) return;
      this.combat = new PhaserCombat(
        this as unknown as PhaserRuntime.Scene,
        this.dataDef.encounters,
        {
          hero: () => ({ x: this.player.x, y: this.player.y, facing: this.player.flipX ? -1 : 1 }),
          flags: () => u.progress.flags,
          record: (id) => u.combatRecord(id),
          asset: (id) => u.asset(id).file,
          blocked: () => host.hasModal() || host.isShipBusy() || host.isChangingScene(),
          editing: () => host.isEditing(),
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
            ) {
              this.player.setPosition(x, this.groundAt(x));
            }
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
            u.beginCombat(id, ready);
          },
          victory: (id) => u.winCombat(id),
          defeat: (id, retry) => u.loseCombat(id, retry),
        }
      );
    }

    applyEditorDefinition() {
      const u = host.universe();
      if (!u?.active) return;
      const missing = (u.context?.sources ?? []).filter((a) => !this.textures.exists(a.key));
      if (missing.length) {
        let failed = false;
        const fail = () => {
          failed = true;
          host.note('No se pudo cargar el recurso de esta escena.');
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
      const D = u.getInterior();
      if (!D) return;
      this.dataDef = D;
      this.authoringSource = u.world;
      this.objects = structuredClone(D.items);
      this.regions = structuredClone(D.regions);
      const viewport = D.viewport ?? u.world!.viewport ?? { width: 960, height: 540 };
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
      if (this.ground && !D.tilemap) {
        this.terrainCollider = this.physics.add.collider(
          this.player,
          this.ground,
          undefined,
          (_hero: any, terrain: any) => terrain.getData('regionType') === 'solid'
        );
      }
      if (!this.roomLight && D.lighting) {
        this.roomLight = new RoomLight(
          this as unknown as PhaserRuntime.Scene,
          D.lighting,
          () => u.progress.flags,
          () => ({
            on: u.lamp().on,
            radius: u.equipmentSettings()!.lamp.radius,
            intensity: u.equipmentSettings()!.lamp.intensity,
            focused: u.equipmentSettings()!.lamp.focused ?? true,
            facing: this.player.flipX ? -1 : 1,
          })
        );
      }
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
      const u = host.universe();
      const editing = host.isEditing();
      let view: any = null;
      const x = o.x;
      const y = this.itemY(o);
      const isLift = !!(
        u?.active &&
        o.behavior &&
        u.world!.interactions[o.behavior]?.actions.some((a) => a.type === 'lift')
      );
      if (
        (u?.active && !editing && !u.isVisible(o.id)) ||
        u?.isCollected(o.id) ||
        (!u?.active && host.save.flags.freed && (o.type === 'prisoner' || o.type === 'chains'))
      ) {
        return;
      }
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
      const artId = u?.active ? characterAsset(u.world!, o) : o.asset;
      if (artId && (u?.active || u?.resourceArt(artId))) {
        const a = u!.active ? u!.asset(artId) : u!.resourceArt(artId)!;
        view = animatedProp(this as unknown as PhaserRuntime.Scene, x, y, a).setDepth(14);
      } else if (o.type === 'prisoner') {
        if (!u?.active && host.save.flags.freed) return;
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
      } else if (o.type === 'lamp' || o.type === 'torch') {
        view = this.add
          .image(x, y, CAVE_PROPS.lamp)
          .setOrigin(0.5, 1)
          .setDisplaySize(48, 64)
          .setDepth(14);
      } else if (o.type === 'shadows') {
        view = this.add
          .image(x, y, CAVE_PROPS.shadows)
          .setOrigin(0.5, 1)
          .setDisplaySize(90, 110)
          .setDepth(14);
      } else if (o.type === 'chains') {
        if (!u?.active && host.save.flags.freed) return;
        view = this.add
          .image(x - 30, y - 48, CAVE_PROPS.chains)
          .setOrigin(0.5, 1)
          .setDisplaySize(40, 62)
          .setDepth(15);
      } else if (o.type === 'scroll') {
        view = this.add
          .image(x, y, CAVE_PROPS.scroll)
          .setOrigin(0.5, 1)
          .setDisplaySize(58, 40)
          .setDepth(15);
      } else if (o.type === 'vase') {
        view = this.add
          .image(x, y, 'polis-vase.png')
          .setOrigin(0.5, 1)
          .setDisplaySize(42, 55)
          .setDepth(15);
      } else if (o.type === 'door' || o.type === 'ship') {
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
      }
      if (view && o.type === 'door' && artId && u?.active && u.world!.assets[artId].animation) {
        const open = gate(u.world!, u.progress, o.behavior).allowed;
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
        if (o.type === 'philosopher' || o.type === 'plato') {
          view.setScale(
            ((this.dataDef.tilemap?.actorHeight ?? SOFIA_HEIGHT * (this.scale.height / 540)) /
              view.height) *
              (o.scale ?? 1)
          );
        }
        this.propViews.push({ id: o.id, obj: view });
      }
    }

    updatePortals() {
      const u = host.universe();
      if (!u?.active || host.isEditing()) return;
      for (const v of this.propViews) {
        const obj = v.obj;
        if (!obj.getData('is-portal')) continue;
        const open = gate(u.world!, u.progress, obj.getData('portal-behavior')).allowed;
        if (open === obj.getData('portal-open')) continue;
        obj.setData('portal-open', open).setAlpha(open ? 1 : 0.18);
        if (open && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          obj.play(obj.getData('idle-animation'));
        } else obj.anims?.stop();
      }
    }

    update(_: number, delta: number) {
      const u = host.universe();
      const editing = host.isEditing();
      const hasModal = host.hasModal();
      const shipBusy = host.isShipBusy();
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
      if (u?.active && !hasModal && !editing && !shipBusy && !this.jumpState.airborne) {
        u.sceneEvent(this.player.x);
      }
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
          u?.rememberInterior(this.player.x, this.player.flipX ? -1 : 1);
        }
        return;
      }
      if (this.activeLift && !editing && !hasModal) {
        const lift = this.activeLift;
        const previous = this.liftYs[lift.id] ?? this.dataDef.floor;
        const step = 100 * Math.min(delta / 1000, 0.05);
        const y =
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
            u?.active &&
            u.world!.interactions[item.behavior]?.actions.some(
              (a) => a.type === 'lift' && a.target === lift.id
            )
          );
        })) {
          v.obj.setPosition(region.x + region.w / 2, y);
        }
        if (Math.abs(y - lift.target) < 0.1) {
          this.activeLift = null;
          u?.rememberLift(lift.id, y);
        }
        return;
      }
      if (editing || hasModal || this.climbing) {
        this.player.setVelocityX(0);
        this.player.play('sofia-idle', true);
        this.cancelWalk();
        return;
      }
      const pressed = host.control.jump || this.jumpQueued;
      this.jumpQueued = false;
      if (pressed) this.cancelWalk();
      const manual =
        host.control.axis ||
        Number(host.control.right || this.cursors?.right?.isDown) -
          Number(host.control.left || this.cursors?.left?.isDown);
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
        host.interactWith(item);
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
      if (u?.active && !this.jumpState.airborne) {
        const passage = crossingPassage(
          this.objects.filter((o) => u.isVisible(o.id)),
          this.player.x,
          this.player.x + vx * Math.min(delta / 1000, 0.05),
          this.player.y,
          (x) => this.groundAt(x)
        );
        if (passage) {
          const status = u.passageStatus(passage.id);
          if (status.allowed) {
            this.cancelWalk();
            this.player.setVelocity(0, 0);
            u.interact(passage.id);
            return;
          }
          vx = 0;
          this.cancelWalk();
          if (this.blockedPassage !== passage.id) {
            host.note(status.text ?? 'Este camino aún está bloqueado. Consulta Objetivos.');
          }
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
      const nearby = this.closest();
      const hint = nearby && u?.collectionHint(nearby.id);
      el('near-hint').hidden = !hint;
      el('near-hint').textContent = hint ?? '';
      if (this.timer % 1.5 < 0.02 && Math.abs(this.player.body.velocity.x) > 0) {
        if (u?.active) {
          u.rememberInterior(this.player.x, this.player.flipX ? -1 : 1);
        } else {
          host.save.level = this.place;
          host.save.positions[this.place] = this.player.x;
          host.store();
        }
      }
    }

    updatePlatforms(dt: number) {
      const u = host.universe();
      const s = this.platformBody!;
      const D = this.dataDef;
      const c = D.tilemap!;
      this.player.setVelocity(0, 0);
      if (host.isEditing() || host.hasModal() || this.climbing) {
        s.x = this.player.x;
        s.y = this.player.y;
        this.player.play('sofia-idle', true);
        return;
      }
      const pressed = host.control.jump || this.jumpQueued;
      this.jumpQueued = false;
      if (pressed) this.cancelWalk();
      const manual =
        host.control.axis ||
        Number(host.control.right || this.cursors?.right?.isDown) -
          Number(host.control.left || this.cursors?.left?.isDown);
      if (manual) this.cancelWalk();
      if (
        !s.airborne &&
        this.pending &&
        Math.abs(s.x - this.itemX(this.pending)) < this.pendingDistance() &&
        Math.abs(s.y - this.itemY(this.pending)) < 100
      ) {
        const item = this.pending;
        this.cancelWalk();
        host.interactWith(item);
        return;
      }
      const axis =
        manual || (this.destination === null ? 0 : toward(s.x, this.destination, c.speed, dt));
      if (!axis && this.destination !== null) this.cancelWalk();
      if (!s.airborne && u?.active) {
        const passage = crossingPassage(
          this.objects.filter((o) => u.isVisible(o.id)),
          s.x,
          s.x + axis * c.speed * Math.min(dt, 0.05),
          s.y,
          (x) => this.groundAt(x)
        );
        if (passage) {
          const status = u.passageStatus(passage.id);
          if (status.allowed) {
            this.cancelWalk();
            u.interact(passage.id);
            return;
          } else {
            if (this.blockedPassage !== passage.id) host.note(status.text ?? 'Camino bloqueado.');
            this.blockedPassage = passage.id;
            return;
          }
        }
      }
      const wasAirborne = s.airborne;
      const wasHeld = s.held;
      stepPlatforms(s, axis, pressed, dt, this.regions, {
        ...platformSettings,
        ...c,
        width: D.width,
        height: D.height ?? 720,
      });
      if (this.escortTrail && (axis || wasAirborne || s.airborne || wasHeld !== pressed)) {
        recordTrail(this.escortTrail, { axis, pressed, dt, at: this.time.now });
      }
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
      const cam = this.cameras.main;
      const v = { x: cam.scrollX, y: cam.scrollY };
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
          host.control.axis = 0;
          host.control.left = false;
          host.control.right = false;
          host.control.jump = false;
          this.jumpQueued = false;
        });
        return;
      }
      for (const item of this.objects) {
        if (
          item.collectOnTouch &&
          u?.active &&
          !u.isCollected(item.id) &&
          Math.abs(s.x - item.x) < 42 &&
          Math.abs(s.y - 55 - (item.y - 16)) < 80
        ) {
          u.interact(item.id);
          break;
        }
      }
      if (this.time.now - this.lastPlatformSave > 700 && !s.airborne) {
        this.lastPlatformSave = this.time.now;
        u?.rememberInterior(s.x, this.player.flipX ? -1 : 1, s.y);
      }
    }

    selectForEdit(id: string) {
      const index = this.objects.findIndex((o) => o.id === id);
      if (index >= 0) {
        host.editor.selection = { kind: 'item', index };
        this.showProps();
        this.drawEditor();
      }
    }

    conversationTargets() {
      const u = host.universe();
      const targets = this.objects
        .filter(
          (o) =>
            (o.characterId || ['philosopher', 'plato', 'prisoner', 'warden'].includes(o.type)) &&
            !(host.save.flags.freed && !u?.active && o.type === 'prisoner') &&
            (!u?.active || u.isVisible(o.id))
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
                  pending: u?.active
                    ? u.conversationPending(o.id)
                    : o.type === 'prisoner'
                      ? !host.save.flags.prisoner
                      : o.type === 'warden'
                        ? !host.save.flags.caveKey
                        : o.type === 'plato'
                          ? !host.save.flags.plato
                          : !host.save.met.includes(o.who ?? 'socr'),
                  view,
                },
              ]
            : [];
        });
      const c = u?.active ? u.companion() : null;
      if (c && this.companion) {
        targets.push({
          id: 'companion',
          characterId: c.characterId,
          name: c.name,
          pending: u!.conversationPending('companion'),
          view: this.companion,
        });
      }
      return [...targets, ...(this.combat?.conversationTargets() ?? [])];
    }

    approachCharacter(id: string) {
      if (host.isEditing() || host.hasModal() || host.isShipBusy()) return;
      if (id === 'companion') {
        host.universe()?.talkCompanion();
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
      const u = host.universe();
      const companion = u?.active ? u.companion() : null;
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
        if (view && !view.getData('fixed-facing') && Math.abs(view.x - this.player.x) < 350) {
          view.setFlipX(facingFlip(this.player.x - view.x, view.flipX));
        }
      }
    }

    closest(): Item | null {
      const u = host.universe();
      const p = this.player;
      let found: Item | null = null;
      let dist = 125;
      let allowed = false;
      for (const item of this.objects) {
        if (
          u?.isCollected(item.id) ||
          (u?.active && !u.isVisible(item.id)) ||
          (this.roomLight && !this.roomLight.visibleAt(this.itemX(item), this.itemY(item), p))
        ) {
          continue;
        }
        if (
          !u?.active &&
          host.save.flags.freed &&
          (item.type === 'prisoner' || item.type === 'chains')
        )
          continue;
        if (Math.abs(this.itemY(item) - p.y) > 90) continue;
        const d = Math.abs(this.itemX(item) - p.x) + Math.abs(this.itemY(item) - p.y) * 0.35;
        const valid = !u?.active || gate(u.world!, u.progress, item.behavior).allowed;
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
        host.isEditing() ||
        host.hasModal() ||
        host.isShipBusy() ||
        this.climbing ||
        this.jumpState.airborne
      )
        return;
      if (this.combat?.requestInteraction()) return;
      const near = this.closest();
      if (near) host.interactWith(near);
      else host.note('Acércate a una persona, objeto o puerta.');
    }

    cancelWalk() {
      this.destination = null;
      this.pending = null;
    }

    tap(p: any, over: any[]) {
      if (this.defeat?.busy) return;
      if (p.downElement !== this.game.canvas || p.upElement !== this.game.canvas) return;
      if (this.hints?.consume()) return;
      if (host.isEditing() || host.hasModal() || host.isShipBusy() || p.button > 0) return;
      if (p.downY - p.y > 40 && Math.abs(p.downX - p.x) < 100 && p.getDuration() < 650) {
        this.jumpQueued = true;
        this.cancelWalk();
        return;
      }
      if (over.some((v) => v.getData('combatEnemy'))) return;
      if (over.some((v) => v.getData('itemId') === 'companion')) {
        host.universe()?.talkCompanion();
        return;
      }
      const event = p.event?.changedTouches?.[0] ?? p.event;
      const screen =
        typeof event?.clientX === 'number'
          ? canvasPoint(
              { x: event.clientX, y: event.clientY },
              this.game.canvas.getBoundingClientRect(),
              this.scale
            )
          : p;
      const point = this.cameras.main.getWorldPoint(screen.x, screen.y);
      const zoneId = hitZone(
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
      const u = host.universe();
      if (u?.active) return !!u.companion();
      return (
        Boolean(host.save.flags.freed) &&
        !host.save.flags.caveCompleted &&
        !host.save.flags.plato &&
        ['shadows', 'ascent'].includes(this.place)
      );
    }

    itemX(item: Item) {
      return item.x;
    }

    itemY(item: Item) {
      const u = host.universe();
      const editing = host.isEditing();
      if (this.dataDef.tilemap) return item.y;
      const action =
        u?.active && item.behavior
          ? u.world!.interactions[item.behavior]?.actions.find((a) => a.type === 'lift')
          : undefined;
      return action && 'target' in action && !editing
        ? (this.liftYs[action.target] ?? item.y)
        : u?.active && !item.characterId && !editing
          ? this.groundAt(item.x)
          : item.y;
    }

    pendingDistance() {
      const u = host.universe();
      if (this.pending?.type === 'door' && u?.world?.journey) return 30;
      const b =
        this.pending?.behavior && u?.active
          ? u.world!.interactions[this.pending.behavior]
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
      const u = host.universe();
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
        .setData('characterId', u?.active ? u.companion()?.characterId : 'legacy-prisoner');
      if (u?.active) {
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
      const u = host.universe();
      const r = this.regions.find((z) => z.id === id && z.type === 'elevator');
      if (!r) {
        host.note('No existe ese ascensor.');
        return;
      }
      const y = this.liftYs[id] ?? this.dataDef.floor;
      if (Math.abs(this.player.y - y) > 80) {
        host.note('La plataforma está en otro nivel.');
        return;
      }
      if (this.player.x < r.x + 3 || this.player.x > r.x + r.w - 3) {
        this.destination = r.x + r.w / 2;
        this.pending =
          this.objects.find(
            (o) =>
              o.behavior &&
              u?.world?.interactions[o.behavior]?.actions.some(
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
      host.closeModal();
    }

    updateCompanion(dt: number) {
      const editing = host.isEditing();
      const hasModal = host.hasModal();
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
        if (!editing && !hasModal) {
          followTrail(t, this.platformBody, this.time.now, dt, this.regions, {
            ...platformSettings,
            ...c,
            width: this.dataDef.width,
            height: this.dataDef.height ?? 720,
          });
        }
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
      if (!editing && !hasModal) {
        followSide(
          this.follower,
          this.player.x,
          this.player.flipX ? -1 : 1,
          (x) => this.groundAt(x),
          dt,
          false
        );
      }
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
      host.editor.redo = [];
      host.editor.undo.push({
        items: JSON.parse(JSON.stringify(this.objects)),
        regions: JSON.parse(JSON.stringify(this.regions)),
      });
      if (host.editor.undo.length > 30) host.editor.undo.shift();
    }

    saveEdit() {
      const u = host.universe();
      for (const r of this.regions) {
        const o = r.objectId ? this.objects.find((o) => o.id === r.objectId) : undefined;
        if (o) {
          o.x = r.x + r.w / 2;
          o.y = r.y + r.h;
          o.hotspot = { x: o.x, y: o.y, w: r.w, h: r.h };
        }
      }
      if (u?.active) {
        if (!u.saveInterior(this.objects, this.regions)) {
          const original = u.getInterior()!;
          this.objects = original.items;
          this.regions = original.regions;
          host.editor.selection = null;
          el('properties').innerHTML = 'Selecciona un elemento para modificar sus propiedades.';
          this.redrawProps();
          this.drawEditor();
          return false;
        }
        return true;
      }
      host.save.userScenes[this.place] = {
        items: JSON.parse(JSON.stringify(this.objects)),
        regions: JSON.parse(JSON.stringify(this.regions)),
      };
      host.store();
    }

    undoEdit() {
      const prev = host.editor.undo.pop();
      if (!prev) {
        host.note('No hay cambios para deshacer');
        return;
      }
      host.editor.redo.push(structuredClone({ items: this.objects, regions: this.regions }));
      this.objects = prev.items;
      this.regions = prev.regions;
      host.editor.selection = null;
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
      const u = host.universe();
      this.saveEdit();
      if (u?.active) {
        u.exportWorld();
        return;
      }
      const blob = new Blob(
        [
          JSON.stringify(
            {
              scene: this.place,
              items: this.objects,
              regions: this.regions,
              resources: u?.resourcesFor(this.objects),
            },
            null,
            2
          ),
        ],
        {
          type: 'application/json',
        }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sofia-${this.place}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      host.note('Nivel exportado a JSON');
    }

    redoEdit() {
      const next = host.editor.redo.pop();
      if (!next) {
        host.note('No hay cambios para rehacer');
        return;
      }
      host.editor.undo.push(structuredClone({ items: this.objects, regions: this.regions }));
      this.objects = next.items;
      this.regions = next.regions;
      host.editor.selection = null;
      this.saveEdit();
      this.redrawProps();
      this.drawEditor();
      el('properties').innerHTML = 'Selecciona un elemento para modificar sus propiedades.';
    }

    deleteSelected() {
      if (!host.editor.selection) return;
      this.snapshot();
      if (host.editor.selection.kind === 'item') {
        this.objects.splice(host.editor.selection.index, 1);
      } else {
        const r = this.regions[host.editor.selection.index];
        if (r.objectId) this.objects = this.objects.filter((o) => o.id !== r.objectId);
        this.regions.splice(host.editor.selection.index, 1);
      }
      host.editor.selection = null;
      this.saveEdit();
      this.redrawProps();
      this.drawEditor();
      el('properties').innerHTML = '<small>Elemento eliminado.</small>';
    }

    editorPoint(p: any) {
      const pt = this.cameras.main.getWorldPoint(p.x, p.y);
      return { x: Math.round(pt.x), y: Math.round(pt.y) };
    }

    cancelEditorGesture() {
      host.editor.selectedRegionStart = null;
      if (this.zoneGesture) {
        this.regions[this.zoneGesture.index] = this.zoneGesture.original;
        this.zoneGesture = null;
      }
      this.editingStart = null;
      this.drawEditor();
    }

    onEditorDown(p: any) {
      if (!host.isEditing() || p.downElement !== this.game.canvas) return;
      const u = host.universe();
      const { x, y } = this.editorPoint(p);
      if (host.editor.mode === 'select' && host.editor.selection?.kind === 'region') {
        const r = this.regions[host.editor.selection.index];
        const handle = r && handleAt(r, x, y, 14 / this.cameras.main.zoom);
        if (handle) {
          this.snapshot();
          this.zoneGesture = {
            index: host.editor.selection.index,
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

      if (host.editor.mode === 'object') {
        this.snapshot();
        const token = (el('object-kind') as HTMLSelectElement).value;
        const characterId = token.startsWith('character:') ? token.slice(10) : undefined;
        const asset = characterId
          ? u!.world!.characters![characterId].spriteId
          : token.startsWith('asset:')
            ? token.slice(6)
            : undefined;
        const kind = asset
          ? u?.active
            ? u.world!.assets[asset].kind
            : u!.libraryAssets[asset].kind
          : undefined;
        const type = (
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
              ? u!.world!.characters![characterId].name.slice(0, 140)
              : asset
                ? ((u?.active ? u.world!.assets[asset].label : u!.libraryAssets[asset].label) ??
                  asset)
                : type),
          ...(asset ? { asset } : {}),
          ...(characterId ? { characterId } : {}),
        };
        if (characterId) {
          item.instanceId = item.id;
          item.y = this.groundAt(x);
        }
        this.objects.push(item);
        host.editor.selection = { kind: 'item', index: this.objects.length - 1 };
        this.saveEdit();
        this.redrawProps();
        this.drawEditor();
        this.showProps();
        host.editor.mode = 'select';
        window.dispatchEvent(new CustomEvent('sofia-editor-placed'));
        this.drawEditor();
        return;
      }
      if (host.editor.mode === 'zone') {
        host.editor.selectedRegionStart = { x, y };
        return;
      }
      host.editor.selection = null;
      if (!host.editor.regionsOnly) {
        this.objects.forEach((o, i) => {
          const h = o.hotspot;
          const view = this.propViews.find((v) => v.id === o.id && v.obj.type === 'Image')?.obj;
          const inside = h
            ? x >= h.x - h.w / 2 && x <= h.x + h.w / 2 && y >= h.y - h.h && y <= h.y
            : !!view?.getBounds().contains(x, y);
          if (inside) host.editor.selection = { kind: 'item', index: i };
        });
      }
      if (!host.editor.selection) {
        const index = smallestZone(this.regions, x, y);
        if (index >= 0) host.editor.selection = { kind: 'region', index };
      }
      if (host.editor.selection) {
        this.editingStart = { x, y };
        this.snapshot();
        if (host.editor.selection.kind === 'region') {
          const r = this.regions[host.editor.selection.index];
          this.zoneGesture = {
            index: host.editor.selection.index,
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
      if (!host.isEditing()) return;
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
      if (p.isDown && host.editor.mode === 'select' && host.editor.selection?.kind === 'item') {
        const o = this.objects[host.editor.selection.index];
        if (o && this.editingStart) {
          const dx = x - this.editingStart.x;
          const dy = y - this.editingStart.y;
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
      } else if (p.isDown && host.editor.selectedRegionStart) {
        this.drawEditor(x, y);
      }
    }

    onEditorUp(p: any) {
      if (!host.isEditing()) return;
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
      if (host.editor.selectedRegionStart) {
        this.snapshot();
        const start = host.editor.selectedRegionStart;
        host.editor.selectedRegionStart = null;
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
        host.editor.selection = { kind: 'region', index };
        host.editor.mode = 'select';
        window.dispatchEvent(new CustomEvent('sofia-editor-placed'));
        this.saveEdit();
        this.showProps();
        this.drawEditor();
      } else if (host.editor.selection) {
        this.editingStart = null;
        this.saveEdit();
        this.showProps();
        this.drawEditor();
      }
    }

    drawEditor(currentX?: number, currentY?: number) {
      if (!this.graphics) return;
      const u = host.universe();
      const ed = host.editor;
      const status = document.getElementById('scene-edit-status');
      if (status) {
        status.textContent =
          'Modo edición · ' +
          (ed.mode === 'zone'
            ? 'Dibujando ' + zoneName((el('zone-kind') as HTMLSelectElement).value)
            : ed.mode === 'object'
              ? 'Colocando objeto / NPC'
              : 'Seleccionar' + (ed.regionsOnly ? ' zonas' : ''));
      }
      const list = document.getElementById('scene-zone-list') as HTMLSelectElement | null;
      if (list) {
        setEditorChoices(list, [
          { value: '', label: 'Selecciona una zona' },
          ...this.regions.map((r) => ({ value: r.id, label: zoneName(r.type) + ' · ' + r.id })),
        ]);
        list.value =
          ed.selection?.kind === 'region' ? (this.regions[ed.selection.index]?.id ?? '') : '';
      }
      el('editor').dataset.selectionLabel =
        ed.selection?.kind === 'item'
          ? (this.objects[ed.selection.index]?.label ?? 'Objeto')
          : ed.selection?.kind === 'region'
            ? zoneName(this.regions[ed.selection.index]?.type ?? '')
            : 'Sin selección';
      el('editor').dataset.selectedObject =
        ed.selection?.kind === 'item' ? (this.objects[ed.selection.index]?.id ?? '') : '';
      el('edit-help').textContent =
        'Para añadir: elige un recurso, pulsa Añadir objeto / NPC arriba y toca una vez el escenario. Volverás a Seleccionar. Elimina la selección desde la barra superior; Deshacer permite recuperarla.';
      const g = this.graphics;
      g.clear();
      this.editorLabels.forEach((label) => label.destroy());
      this.editorLabels = [];
      if (!host.isEditing()) return;
      setEditorChoices(
        el('object-kind') as HTMLSelectElement,
        u?.active
          ? u.context!.palette.map((a) => ({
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
              ...(u?.legacyPalette() ?? []).map((a) => ({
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
          ed.selection?.kind === 'region' && ed.selection.index === i ? 4 : 2,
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
        if (ed.selection?.kind === 'region' && ed.selection.index === i) {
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
        if (ed.selection?.kind === 'item' && ed.selection.index === i) {
          g.lineStyle(3, 0xa0fdf0, 0.9);
          g.strokeRect(o.x - 40, o.y - 170, 80, 174);
        }
      });
      if (ed.selectedRegionStart && currentX !== undefined && currentY !== undefined) {
        g.fillStyle(0x8ceafa, 0.25);
        g.lineStyle(2, 0xffffff);
        const x = Math.min(ed.selectedRegionStart.x, currentX);
        const y = Math.min(ed.selectedRegionStart.y, currentY);
        const w = Math.abs(currentX - ed.selectedRegionStart.x);
        const h = Math.abs(currentY - ed.selectedRegionStart.y);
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
      const u = host.universe();
      const ed = host.editor;
      const obj =
        ed.selection?.kind === 'item'
          ? this.objects[ed.selection.index]
          : ed.selection?.kind === 'region'
            ? this.regions[ed.selection.index]
            : null;
      if (!obj) return;
      const o = obj as any;
      window.dispatchEvent(
        new CustomEvent('sofia-editor-selected', {
          detail: { id: ed.selection?.kind === 'item' ? o.id : '' },
        })
      );
      el('properties').innerHTML =
        `<b>${htmlEscape(ed.selection?.kind === 'region' ? zoneName(o.type) : o.label || 'Objeto seleccionado')}</b><div class="propgrid"><label>X<input id="prop-x" type="number" value="${o.x}"></label><label>Y<input id="prop-y" type="number" value="${o.y}"></label>${ed.selection?.kind === 'region' ? `<label>Anchura<input id="prop-w" type="number" value="${o.w}"></label><label>Altura<input id="prop-h" type="number" value="${o.h}"></label>` : ''}${ed.selection?.kind === 'item' ? `<label>Tamaño<input id="prop-scale" type="number" step=".05" value="${o.scale ?? 1}"></label><label>Giro<input id="prop-rotation" type="number" value="${o.rotation ?? 0}"></label><label>Orientación<select id="prop-flip"><option value="false">Normal</option><option value="true" ${o.flip ? 'selected' : ''}>Reflejada</option></select></label><label class="wide">Etiqueta<input id="prop-label" value="${htmlEscape(o.label || '')}"></label>` : ''}</div>`;
      if (ed.selection?.kind === 'region') {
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
        if (bottom) {
          bottom.onchange = () => {
            this.snapshot();
            o.bottom = Number(bottom.value);
            this.saveEdit();
            this.drawEditor();
          };
        }
      }
      if (ed.selection?.kind === 'region' && o.type === 'door' && u?.world) {
        const w = u.world;
        el('properties').insertAdjacentHTML(
          'beforeend',
          `<label>Conectar esta entrada con<select id="prop-zone-door-target"><option value="return">Regresar por donde entré</option><option value="surface">Superficie</option>${Object.entries(
            w.interiors
          )
            .filter(([id]) => id !== u.progress.interior)
            .map(([id, i]) => `<option value="${id}">${htmlEscape(i.name)}</option>`)
            .join(
              ''
            )}</select></label><button id="prop-zone-door-connect">Guardar conexión de la entrada</button>`
        );
        const linked = o.objectId ? this.objects.find((item) => item.id === o.objectId) : undefined;
        const doorAction = linked?.behavior
          ? w.interactions[linked.behavior]?.actions.find(
              (a) => a.type === 'enter' || a.type === 'return' || a.type === 'surface'
            )
          : undefined;
        if (doorAction) {
          (el('prop-zone-door-target') as HTMLSelectElement).value =
            doorAction.type === 'enter' ? doorAction.target : doorAction.type;
        }
        el('prop-zone-door-connect').onclick = async () => {
          try {
            this.saveEdit();
            const candidate = connectZoneDoor(
              u.world!,
              u.progress.interior!,
              o.id,
              (el('prop-zone-door-target') as HTMLSelectElement).value
            );
            await u.saveAuthoring(candidate);
            this.authoringSource = u.world;
            const room = u.world!.interiors[u.progress.interior!];
            this.objects = structuredClone(room.items);
            this.regions = structuredClone(room.regions);
            this.redrawProps();
            this.drawEditor();
            this.showProps();
            host.note('Entrada conectada. Usa Probar escena para recorrerla.');
          } catch (e) {
            host.note((e as Error).message);
          }
        };
      }
      if (ed.selection?.kind === 'item') {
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
              host.note('Valor fuera de rango.');
              return;
            }
            o[key] = value;
          }
          this.saveEdit();
          this.redrawProps();
          this.drawEditor();
        });
      });
      if (u?.active && ed.selection?.kind === 'item') u.objectProperties(o);
    }
  };
}
