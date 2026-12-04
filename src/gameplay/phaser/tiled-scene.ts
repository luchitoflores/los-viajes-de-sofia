import type Phaser from 'phaser';
import { tiledPlacements, type TiledMap } from '../../maps/tiled';
export function drawTiledScene(scene: Phaser.Scene, map: TiledMap, asset: (id: string) => string) {
  if (map.backgroundcolor) scene.cameras.main.setBackgroundColor(map.backgroundcolor);
  const placements = tiledPlacements(map),
    width = map.width * map.tilewidth,
    height = map.height * map.tileheight;
  const chunks = new Map<string, Phaser.GameObjects.RenderTexture>();
  for (const p of placements) {
    if (p.frame) {
      const texture = scene.textures.get(asset(p.asset));
      if (!texture.has(p.frame.name))
        texture.add(p.frame.name, 0, p.frame.x, p.frame.y, p.frame.w, p.frame.h);
    }
    const view = p.frames?.length
      ? scene.add.sprite(p.x, p.y, asset(p.asset))
      : scene.add.image(p.x, p.y, asset(p.asset), p.frame?.name);
    view
      .setOrigin(0)
      .setDisplaySize(p.w, p.h)
      .setAngle(p.rotation)
      .setFlip(p.flipX, p.flipY)
      .setAlpha(p.alpha)
      .setScrollFactor(p.px, p.py)
      .setDepth(p.depth);
    if (p.tint !== undefined) view.setTint(p.tint);
    if (p.bake) {
      const cw = map.tilewidth * 16,
        ch = map.tileheight * 16,
        x = Math.floor(p.x / cw) * cw,
        y = Math.floor(p.y / ch) * ch,
        key = x + ':' + y;
      let terrain = chunks.get(key);
      if (!terrain) {
        terrain = scene.add
          .renderTexture(x, y, Math.min(cw, width - x), Math.min(ch, height - y))
          .setOrigin(0)
          .setDepth(-10);
        chunks.set(key, terrain);
      }
      terrain.draw(view, p.x - x, p.y - y);
      view.destroy();
      continue;
    }
    if (p.frames?.length) {
      const key = 'tiled-animation-' + p.asset;
      if (!scene.anims.exists(key))
        scene.anims.create({
          key,
          frames: p.frames.map((f) => ({
            key: asset(f.asset),
            duration: Math.max(0, f.duration - p.frames![0].duration),
          })),
          frameRate: 1000 / (p.frames[0].duration || 130),
          repeat: -1,
        });
      (view as Phaser.GameObjects.Sprite).play(key);
    }
    if (p.sway && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      scene.tweens.add({
        targets: view,
        x: p.x + 9,
        alpha: { from: p.alpha * 0.8, to: p.alpha },
        duration: 1700,
        yoyo: true,
        repeat: -1,
      });
  }
  return chunks.values().next().value ?? scene.add.renderTexture(0, 0, 1, 1).setDepth(-10);
}
