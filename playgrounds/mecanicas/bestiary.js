import {combatPreset} from '../../src/gameplay/combat.ts';

export const bestiaryCombat={
  encadenada:{
    chained:true,projectile:'bestiario-proyeccion',
    hint:'Aléjate de la cadena al verla tensarse. Ataca al recuperarse o rodéala cuando bloquee. Esquiva la proyección cuando extienda la mano.'
  },
  sombra:{hint:'La Sombra persigue y golpea de cerca. Salta para esquivarla o usa Golpe (G) frente a ella.'},
  velo:{lanes:{high:112,low:43,minDistance:170,pattern:['high'],fan:.12,fanUp:true},hint:'El Velo abre un abanico de tres orbes azules. Agáchate para dejar que los tres pasen por encima.'},
  eco:{
    lanes:{high:110,low:42,minDistance:170,pattern:['high','high','low'],burst:{count:3,gap:.32}},
    projectile:'bestiario-susurro',
    attackPoses:{windup:.66,strike:.16,recovery:.48,bob:4},
    hint:'El Eco lanza dos susurros altos seguidos y luego uno bajo. Agáchate para los dos primeros y salta el tercero.'
  },
  titiritero:{
    eye:{height:38,halfWidth:19,halfHeight:14,cycle:5.8,closedFor:1.4},
    tether:true,projectile:'bestiario-marioneta',
    attackPoses:{windup:.72,strike:.26,recovery:.62,bob:3},
    hint:'Esquiva la marioneta unida al hilo. Dispara al nudo del pecho cuando se ilumine.'
  },
  guardian:{
    lanes:{high:105,low:22,minDistance:0,pattern:['low']},
    attackPoses:{windup:.82,strike:.23,recovery:.75,bob:0,groundImpact:true},projectile:'bestiario-onda',
    hint:'El Guardián se agacha antes de golpear el piso. Salta sobre la onda de piedra.'
  },
  piedra:{
    lanes:{high:105,low:39,minDistance:170,pattern:['low']},
    eyeFrames:true,
    eye:{height:69,halfWidth:17,halfHeight:12,cycle:5.8,closedFor:1.4},
    hint:'Salta el orbe dorado. Cuando la Piedra abra el ojo, apunta al centro del ojo y dispara.'
  }
};
export const practiceStart=145;
export const practicePlatformHeight=192;
export const practiceFloor=540-practicePlatformHeight;
const practice={
  ...combatPreset,
  x:880, hp:16, triggerRadius:625,
  checkpoint:{x:255,y:practiceFloor},
  sofia:{...combatPreset.sofia,hp:16,range:900,knockback:12}
};

export const bestiary = {
  encadenada: {
    ...practice,
    id:'lab-sombra-encadenada',name:'Sombra Encadenada',asset:'bestiario-encadenada',
    y:practiceFloor,scale:1.28,hp:20,behavior:'chase',speed:108,
    zone:{min:145,max:880},hitbox:{width:62,height:120},victoryFlag:'lab-sombra-encadenada-won',
    attack:{...combatPreset.attack,type:'contact',damage:1}
  },
  sombra: {
    ...practice,
    id:'lab-sombra-platon', name:'Sombra de Platón', asset:'bestiario-sombra',
    y:practiceFloor, scale:1, behavior:'chase', speed:90,
    zone:{min:145,max:880}, hitbox:{width:96,height:74},
    victoryFlag:'lab-sombra-platon-won',
    attack:{...combatPreset.attack,type:'contact',interval:1.15}
  },
  velo: {
    ...practice,
    id:'lab-velo-escepticismo', name:'Velo del Escepticismo', asset:'bestiario-velo',
    y:practiceFloor-14, scale:1.02, grounded:false, behavior:'patrol', speed:40,
    zone:{min:795,max:880}, hitbox:{width:79,height:96},
    victoryFlag:'lab-velo-escepticismo-won',
    attack:{...combatPreset.attack,interval:2.15,speed:258,radius:13,range:900}
  },
  eco: {
    ...practice,
    id:'lab-eco-susurrante',name:'Eco Susurrante',asset:'bestiario-eco',
    y:practiceFloor-62,scale:1.05,grounded:false,behavior:'patrol',speed:28,
    zone:{min:793,max:880},hitbox:{width:84,height:76},
    victoryFlag:'lab-eco-susurrante-won',
    attack:{...combatPreset.attack,interval:3.4,speed:222,radius:13,range:900}
  },
  titiritero: {
    ...practice,
    id:'lab-titiritero-sombrio',name:'Titiritero Sombrío',asset:'bestiario-titiritero',
    y:practiceFloor,scale:1.18,behavior:'static',speed:0,
    zone:{min:850,max:900},hitbox:{width:76,height:90},
    victoryFlag:'lab-titiritero-sombrio-won',
    attack:{...combatPreset.attack,interval:3,speed:235,radius:16,range:900}
  },
  guardian: {
    ...practice,
    id:'lab-guardian-ciego',name:'Guardián Ciego de la Cima',asset:'bestiario-guardian',
    y:practiceFloor,scale:1.23,hp:20,behavior:'static',speed:0,
    zone:{min:850,max:900},hitbox:{width:115,height:114},
    victoryFlag:'lab-guardian-ciego-won',
    attack:{...combatPreset.attack,interval:3.1,speed:265,radius:16,range:900}
  },
  piedra: {
    ...practice,
    id:'lab-piedra-estoico', name:'Piedra del Estoico', asset:'bestiario-piedra',
    y:practiceFloor, scale:1.12, hp:20, behavior:'static', speed:0,
    zone:{min:850,max:900}, hitbox:{width:84,height:109},
    victoryFlag:'lab-piedra-estoico-won',
    attack:{...combatPreset.attack,interval:2.65,speed:208,radius:14,range:900}
  }
};

export const bestiaryAnimation = asset => 'idle-'+asset;

export function preloadBestiary(scene) {
  for(const {asset} of Object.values(bestiary)){
    scene.load.spritesheet(asset,'./assets/'+asset+'.png',asset==='bestiario-encadenada'?{frameWidth:192,frameHeight:192}:{frameWidth:160,frameHeight:160});
  }
  for(const lane of ['high','low'])scene.load.image('bestiario-orbe-'+lane,'./assets/bestiario-orbe-'+lane+'.png');
  for(const name of ['pulso','emisor','corte','susurro','marioneta','onda','proyeccion'])scene.load.image('bestiario-'+name,'./assets/bestiario-'+name+'.png');
  scene.load.image('bestiario-suelo','./lab/gdevelop/assets/plantilla-suelo.png');
  scene.load.image('bestiario-hiperuraneo','./assets/bestiario-hiperuraneo.png');
}

export function registerBestiary(scene) {
  scene.anims.create({key:'encadenada-derrota',frames:scene.anims.generateFrameNumbers('bestiario-encadenada',{start:36,end:39}),frameRate:6,repeat:0});
  for(const {asset} of Object.values(bestiary)){
    if(asset==='bestiario-encadenada')continue;
    if(['bestiario-eco','bestiario-titiritero','bestiario-guardian'].includes(asset))continue;
    scene.anims.create({
      key:bestiaryAnimation(asset),
      frames:scene.anims.generateFrameNumbers(asset,{start:0,end:5}),
      frameRate:asset==='bestiario-piedra'?4:8,
      repeat:-1
    });
  }
}
