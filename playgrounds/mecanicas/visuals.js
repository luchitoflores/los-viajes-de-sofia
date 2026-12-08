import {LAMP_HANDS} from '../../src/gameplay/phaser/held-tool.ts';

const sprites = ['horse','tree','warrior','vase','weak','sound','mask','open','bolt','ember','light','emitter'];
export const laboratoryProjectile = {sofia:'lab-bolt',enemy:'lab-ember'};
const targets = {
  fallacies: ['weak','sound'],
  badFaith: ['mask','open']
};

export function preloadVisuals(scene) {
  for (const name of [...sprites,...['horse','tree','warrior','vase'].map(name=>'shadow-'+name)]) scene.load.image('lab-'+name,'./assets/mecanicas-'+name+'.png');
}

export function createTarget(scene, definition, mode, x, y) {
  const isShadow=mode==='shadows';
  const name=isShadow?'shadow-'+definition.sprite:targets[mode][definition.valid?0:1];
  return scene.add.image(x,y,'lab-'+name).setDisplaySize(96,96).setDepth(5);
}

export function shotPose(ship, foot, aim) {
  const fallback=foot&&ship.flipX?-1:1;
  const direction=aim??{x:fallback,y:0};
  const [handX,handY]=LAMP_HANDS[ship.texture.key]??LAMP_HANDS['sofia-stable-0'];
  const sign=direction.x===0?fallback:Math.sign(direction.x);
  const x=foot?ship.x+handX*ship.scaleX*sign:ship.x;
  const y=foot?ship.y+handY*ship.scaleY:ship.y;
  return {x,y,dx:direction.x,dy:direction.y,barrel:foot?19:ship.displayHeight/2};
}
