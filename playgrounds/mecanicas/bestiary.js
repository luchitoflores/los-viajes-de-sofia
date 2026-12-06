import {combatPreset} from '../../src/gameplay/combat.ts';

export const bestiary = {
  sombra: {
    ...combatPreset,
    id:'lab-sombra-platon', name:'Sombra de Platón', asset:'bestiario-sombra',
    x:550, y:460, scale:1, behavior:'chase', speed:90,
    zone:{min:230,max:760}, hitbox:{width:93,height:85}, triggerRadius:230,
    checkpoint:{x:390,y:460}, victoryFlag:'lab-sombra-platon-won',
    attack:{...combatPreset.attack,type:'contact',interval:1.15}
  },
  velo: {
    ...combatPreset,
    id:'lab-velo-escepticismo', name:'Velo del Escepticismo', asset:'bestiario-velo',
    x:590, y:422, scale:1.02, grounded:false, behavior:'patrol', speed:55,
    zone:{min:505,max:755}, hitbox:{width:79,height:96}, triggerRadius:240,
    checkpoint:{x:390,y:460}, victoryFlag:'lab-velo-escepticismo-won',
    attack:{...combatPreset.attack,interval:1.55,speed:212,radius:13}
  },
  piedra: {
    ...combatPreset,
    id:'lab-piedra-estoico', name:'Piedra del Estoico', asset:'bestiario-piedra',
    x:590, y:460, scale:1.12, hp:5, behavior:'static', speed:0,
    zone:{min:555,max:655}, hitbox:{width:84,height:109}, triggerRadius:245,
    checkpoint:{x:390,y:460}, victoryFlag:'lab-piedra-estoico-won',
    attack:{...combatPreset.attack,interval:2.45,speed:153,radius:19}
  }
};

export const bestiaryAnimation = asset => 'idle-'+asset;

export function preloadBestiary(scene) {
  for(const {asset} of Object.values(bestiary)){
    scene.load.spritesheet(asset,'./assets/'+asset+'.png',{frameWidth:160,frameHeight:160});
  }
  scene.load.image('bestiario-hiperuraneo','./assets/bestiario-hiperuraneo.png');
}

export function registerBestiary(scene) {
  for(const {asset} of Object.values(bestiary)){
    scene.anims.create({
      key:bestiaryAnimation(asset),
      frames:scene.anims.generateFrameNumbers(asset,{start:0,end:5}),
      frameRate:asset==='bestiario-piedra'?4:8,
      repeat:-1
    });
  }
}
