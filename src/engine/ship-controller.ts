import type PhaserRuntime from 'phaser';
import { board, dockShip, type Boarding, type ShipPose } from './spaceflight';
import { PLAY_MODE } from './play-session';
import { GALAXY_WORLDS } from '../galaxy';
import { surfacePoint, radians, angleDiff } from '../planet-model';
import type { Universe } from './universe';
import type { Place } from '../legacy/polis-legacy';

export interface ShipHost {
  universe: () => Universe | null;
  gameScene: () => any;
  isEditing: () => boolean;
  hasModal: () => boolean;
  isChangingScene: () => boolean;
  legacyLevel: () => Place;
  clearControls: () => void;
  closeModal: () => void;
  note: (msg: string) => void;
}

export function createShipController(host: ShipHost) {
  let dockedShip: { view: PhaserRuntime.GameObjects.Image; pose: ShipPose } | null = null;
  let boarding: Boarding | null = null;
  let shipBusy = false;

  const shipView = (item: any): PhaserRuntime.GameObjects.Image => {
    const s = host.gameScene();
    const view =
      s.views?.get(item.id) ??
      s.propViews?.find((v: any) => v.id === item.id && v.obj.type === 'Image')?.obj;
    if (!view) throw Error('No se encontró la nave en este escenario.');
    return view;
  };

  const shipPose = (item: any): ShipPose => {
    const view = shipView(item);
    return {
      x: view.x,
      y: view.y,
      rotation: view.rotation,
      width: view.displayWidth,
      height: view.displayHeight,
    };
  };

  const lockShip = (value: boolean) => {
    const s = host.gameScene();
    shipBusy = value;
    s.cinematic = value;
    s.cancelWalk?.();
    host.clearControls();
    s.player?.setVelocity?.(0, 0);
    if (s.player?.body) s.player.body.enable = !value;
    document.body.classList.toggle('ship-cinematic', value);
  };

  async function boardCurrentShip(item: any) {
    if (shipBusy || host.isEditing() || host.hasModal()) return;
    const u = host.universe();
    if (u?.active && !u.canDepart()) {
      host.note(u.departureMessage());
      return;
    }
    try {
      lockShip(true);
      document.body.classList.add('ship-boarding');
      dockedShip = { view: shipView(item), pose: shipPose(item) };
      boarding = await board(host.gameScene(), host.gameScene().player, dockedShip.pose);
      document.body.classList.remove('ship-boarding');
      await u?.openShipMenu();
    } catch (e) {
      boarding?.dispose();
      boarding = null;
      lockShip(false);
      document.body.classList.remove('ship-boarding');
      host.note((e as Error).message);
    }
  }

  async function leaveShip() {
    host.closeModal();
    document.body.classList.add('ship-boarding');
    try {
      await boarding?.leave();
    } catch (e) {
      host.note((e as Error).message);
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
    const u = host.universe();
    const currentScene = host.gameScene();
    const originScene = boarding?.scene ?? currentScene;
    const source = u?.active
      ? u.world!.assets[u.world!.terrain].src.replace(/^assets\//, '')
      : (GALAXY_WORLDS.find((w) => w.place === host.legacyLevel())?.image ?? 'world-polis.png');
    const departure = boarding ? dockedShip : null;
    const pilot = boarding?.pilot;
    const skin =
      departure?.view ??
      (fromMap
        ? currentScene.views?.get(currentScene.objects.find((o: any) => o.kind === 'ship')?.id)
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
                const s = host.gameScene();
                if (!host.isChangingScene() && s?.sys.isActive() && s?.player?.active) ready();
                else if (performance.now() > deadline)
                  fail(Error('No se pudo preparar el aterrizaje.'));
                else requestAnimationFrame(poll);
              };
              poll();
            });
            const s = host.gameScene();
            const ship = s.objects.find((o: any) => o.kind === 'ship' && o.interaction === 'ship');
            if (!ship) throw Error('El destino no tiene punto de aterrizaje.');
            lockShip(true);
            const hostNpc =
              s.objects.find(
                (o: any) =>
                  o.kind === 'philosopher' &&
                  (!u?.world || o.characterId === u.world.philosopher.id)
              ) ?? s.objects.find((o: any) => o.kind === 'philosopher');
            const angle = hostNpc
              ? radians(hostNpc.angleDeg) +
                (angleDiff(radians(ship.angleDeg), radians(hostNpc.angleDeg)) < 0 ? -1 : 1) *
                  radians(8)
              : radians(ship.angleDeg + 18);
            const point = surfacePoint(angle, ship.height);
            s.bodyState = { angle, height: ship.height, velocity: 0, grounded: true };
            s.player.setPosition(point.x, point.y).setRotation(angle).setAlpha(1);
            s.overview = false;
            s.cameraAngle = -angle;
            const center = surfacePoint(angle, 90);
            s.center.set(center.x, center.y);
            s.cameras.main.setRotation(-angle).setZoom(1).centerOn(center.x, center.y);
            dockedShip = { view: shipView(ship), pose: shipPose(ship) };
            boarding = await board(s, s.player, dockedShip.pose, true);
            const landing = dockShip(s, dockedShip.view, dockedShip.pose, boarding.pilot, true);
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

  return {
    isBusy: () => shipBusy,
    boardCurrentShip,
    leaveShip,
    flyToWorld,
  };
}
