import {combatPreset} from '../../src/gameplay/combat.ts';

export const shadowAnimations = {
  'sombra-rastreadora': 'rastreadora-humo',
  'sombra-veladora': 'veladora-humo'
};

export function preloadShadows(scene) {
  for (const asset of Object.keys(shadowAnimations)) {
    scene.load.spritesheet(asset, './assets/' + asset + '.png', {frameWidth: 160, frameHeight: 160});
  }
  scene.load.image('sombra-eco', './assets/sombra-eco.png');
}

export function registerShadowAnimations(scene) {
  for (const [asset, key] of Object.entries(shadowAnimations)) {
    scene.anims.create({
      key,
      frames: scene.anims.generateFrameNumbers(asset, {start: 0, end: 5}),
      frameRate: asset === 'sombra-rastreadora' ? 9 : 6,
      repeat: -1
    });
  }
}

export const shadowEncounters = [
  {
    ...combatPreset,
    id: 'lab-rastreadora', name: 'Rastreadora', asset: 'sombra-rastreadora',
    x: 525, y: 460, scale: 1.05, behavior: 'chase', speed: 78,
    zone: {min: 230, max: 625}, hitbox: {width: 94, height: 83}, triggerRadius: 220,
    checkpoint: {x: 350, y: 460}, victoryFlag: 'lab-rastreadora-disipada',
    attack: {...combatPreset.attack, type: 'contact', interval: 1.1}
  },
  {
    ...combatPreset,
    id: 'lab-veladora', name: 'Veladora', asset: 'sombra-veladora',
    x: 794, y: 460, scale: 1.2, behavior: 'patrol', speed: 38,
    zone: {min: 715, max: 850}, hitbox: {width: 76, height: 120}, triggerRadius: 205,
    checkpoint: {x: 590, y: 460}, victoryFlag: 'lab-veladora-disipada',
    requires: ['lab-rastreadora-disipada'],
    attack: {...combatPreset.attack, interval: 1.65, speed: 205, radius: 17, asset: 'sombra-eco'}
  }
];
