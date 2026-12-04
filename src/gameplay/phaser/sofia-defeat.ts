import type Phaser from 'phaser';
/** Reuse the six aligned frames authored for GDevelop; feet pivot is unchanged. */
export function preloadSofiaDefeat(scene: Phaser.Scene) {
  for (let i = 0; i < 6; i++)
    if (!scene.textures.exists('sofia-defeat-' + i))
      scene.load.image('sofia-defeat-' + i, `lab/gdevelop/assets/sofia-derrota/derrota-0${i}.png`);
}
export class SofiaDefeat {
  phase: 'ready' | 'hurt' | 'dying' | 'hold' = 'ready';
  private elapsed = 0;
  private returned: (() => void) | null = null;
  private hero: Phaser.GameObjects.Sprite;
  constructor(hero: Phaser.GameObjects.Sprite) {
    this.hero = hero;
    const a = hero.scene.anims;
    if (!a.exists('sofia-hurt'))
      a.create({
        key: 'sofia-hurt',
        frames: [0, 1].map((i) => ({ key: 'sofia-defeat-' + i })),
        frameRate: 8,
        repeat: 0,
      });
    if (!a.exists('sofia-defeat'))
      a.create({
        key: 'sofia-defeat',
        frames: Array.from({ length: 6 }, (_, i) => ({ key: 'sofia-defeat-' + i })),
        frameRate: 8,
        repeat: 0,
      });
  }
  get busy() {
    return this.phase !== 'ready';
  }
  begin(returned: () => void) {
    if (this.busy) return;
    this.returned = returned;
    this.elapsed = 0;
    this.phase = 'hurt';
    this.hero.setAlpha(1).setTint(0xffbbbb).play('sofia-hurt');
  }
  update(dt: number) {
    if (!this.busy) return;
    this.elapsed += Math.max(0, Math.min(0.06, dt));
    if (this.elapsed >= 0.12) this.hero.clearTint();
    if (this.phase === 'hurt' && this.elapsed >= 0.28) {
      this.phase = 'dying';
      this.hero.play('sofia-defeat');
    }
    if (this.phase === 'dying' && this.elapsed >= 1.08) {
      this.phase = 'hold';
      this.hero.anims.stop();
      this.hero.setTexture('sofia-defeat-5');
    }
    if (this.elapsed >= 1.6) {
      const returned = this.returned;
      this.cancel();
      returned?.();
    }
  }
  cancel() {
    this.phase = 'ready';
    this.elapsed = 0;
    this.returned = null;
    this.hero.clearTint().setAlpha(1);
    this.hero.anims.stop();
  }
}
