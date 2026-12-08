import {weakPointOpen,weakPointTarget} from '../../src/gameplay/combat.ts';
import {PhaserCombat} from '../../src/gameplay/phaser/combat';
import combatExamples from '../../public/presets/combat-lab.json';
import {bestiary,bestiaryAnimation,preloadBestiary,registerBestiary,bestiaryCombat,practiceStart,practiceFloor,practicePlatformHeight} from './bestiary.js';
import {shadowEncounters,shadowAnimations,registerShadowAnimations,preloadShadows} from './ignorance.js';
import {shotReady,advanceProjectile,insideTarget} from '../../src/gameplay/projectiles.ts';
import {preloadVisuals,createTarget,shotPose,laboratoryProjectile} from './visuals.js';
import {controlIcon} from '../../src/gameplay/control-icons.ts';
import {RoomLight} from '../../src/engine/room-lighting.ts';
import Phaser from 'phaser';
import {prepareSofia,SOFIA_SCALE} from '../../src/sofia.ts';
import {createActor,stepActor,explorationProfile,parseMovement} from '../../src/gameplay/locomotion.ts';
import {preloadSofiaActions,prepareSofiaActions,animateActor} from '../../src/gameplay/sofia-actions.ts';
import {bindAnalogStick} from '../../src/gameplay/analog-stick.ts';
import {preloadHeldLamp,attachHeldLamp} from '../../src/engine/held-lamp.ts';
import {equipmentPreset,commandLamp,lampState} from '../../src/worlds/equipment.ts';
import {MODES,DEFAULT_SETTINGS,clamp,normalizedAxis,makeSequence,nextTarget,scoreImpact} from './core.js';

const W=960,H=540,$=id=>document.getElementById(id);
const touch={up:false,down:false,left:false,right:false,fire:false,jump:false,run:false,crouch:false};
const stick={x:0,y:0};let profile=structuredClone(explorationProfile);const toolConfig=structuredClone(equipmentPreset),toolProgress={flags:[toolConfig.lamp.flag]};
const settings={...DEFAULT_SETTINGS};
let activeScene=null,feedbackTimer=null,avatarKind='foot',jumpRequested=false;
const ASSETS={
  ship:'polis-ship.png',galaxy:'galaxy.jpg',cave:'plato-03_fuego_y_sombras.png',
  vase:'polis-vase.png',warden:'cave-warden.png'
};

function notice(result){
  $('feedback-title').textContent=result.heading;
  $('feedback-text').textContent='';
  $('learning-log').textContent=result.heading+': '+result.explanation;
  const box=$('feedback');
  box.style.borderColor=result.kind==='wrong'?'#ff9494':'#aae8ba';
  box.classList.add('show');clearTimeout(feedbackTimer);
  feedbackTimer=setTimeout(()=>box.classList.remove('show'),1150);
}
function modeInfo(modeId){
  const m=MODES[modeId];
  $('mode-label').textContent=m.title;
  $('lesson-title').textContent=m.philosopher;
  $('lesson-instruction').textContent=m.instruction;
  $('lesson-action').textContent=m.action;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===modeId)));
  $('walk-hint').textContent=modeId==='movement'?'Joystick o A/D para caminar. Shift corre y ↑ salta.':`Arrastra el botón ${modeId==='shadows'?'Luz':'Pulso'} para apuntar. En teclado usa I/J/K/L y dispara con F o Espacio.`;
  document.querySelector('.fire').innerHTML=controlIcon('fire')+'<small>'+(modeId==='shadows'?'Luz':'Pulso')+'</small>';
}
class MechanicsPlayground extends Phaser.Scene {
  constructor(){super('MechanicsPlayground')}
  preload(){preloadSofiaActions(this);preloadHeldLamp(this,toolConfig.lamp.asset);preloadShadows(this);preloadVisuals(this);preloadBestiary(this);
    for(const [key,file] of Object.entries(ASSETS))this.load.image(key,'./assets/'+file);
    for(let i=0;i<6;i++)this.load.image('sofia_'+i+'.png','./assets/sofia_'+i+'.png');
  }
  create(){
    prepareSofia(this);prepareSofiaActions(this);registerShadowAnimations(this);registerBestiary(this);
    this.keys=this.input.keyboard.addKeys({
      left:Phaser.Input.Keyboard.KeyCodes.LEFT,right:Phaser.Input.Keyboard.KeyCodes.RIGHT,
      up:Phaser.Input.Keyboard.KeyCodes.UP,down:Phaser.Input.Keyboard.KeyCodes.DOWN,
      a:Phaser.Input.Keyboard.KeyCodes.A,d:Phaser.Input.Keyboard.KeyCodes.D,
      w:Phaser.Input.Keyboard.KeyCodes.W,s:Phaser.Input.Keyboard.KeyCodes.S,
      aimLeft:Phaser.Input.Keyboard.KeyCodes.J,aimRight:Phaser.Input.Keyboard.KeyCodes.L,
      aimUp:Phaser.Input.Keyboard.KeyCodes.I,aimDown:Phaser.Input.Keyboard.KeyCodes.K,
      pulse:Phaser.Input.Keyboard.KeyCodes.F,fire:Phaser.Input.Keyboard.KeyCodes.SPACE,run:Phaser.Input.Keyboard.KeyCodes.SHIFT,crouch:Phaser.Input.Keyboard.KeyCodes.C
    });
    this.input.keyboard.addCapture(['LEFT','RIGHT','UP','DOWN','SPACE']);
    const fireFromKeyboard=event=>{
      if(event.ctrlKey||event.metaKey||document.activeElement?.matches('input,textarea,select'))return;
      this.fire();
    };
    this.input.keyboard.on('keydown-F',event=>{if(!this.combat)fireFromKeyboard(event)});
    this.input.keyboard.on('keydown-SPACE',fireFromKeyboard);
    this.input.keyboard.on('keydown-G',event=>{
      if(!event.repeat&&!event.ctrlKey&&!event.metaKey&&!document.activeElement?.matches('input,textarea,select'))this.strike();
    });
    this.targets=[];this.bullets=[];
    this.background=null;this.shade=null;this.lastShot=-10000;
    this.glow=this.add.circle(390,H/2,56,0x67dff3,.18).setDepth(9);
    this.ship=this.add.sprite(390,H/2,'ship').setDisplaySize(113,105).setDepth(10);
    this.thruster=this.add.circle(335,H/2,11,0xffb067,.6).setDepth(8);
    this.emitter=this.add.image(0,0,'lab-emitter').setDisplaySize(27,12).setDepth(12).setVisible(false);
    this.aimLine=this.add.graphics().setDepth(13);
    this.floor=this.add.rectangle(W/2,H-40,W,80,0x304254,.95).setDepth(1).setVisible(false);
    this.practiceGround=this.add.tileSprite(0,practiceFloor,W,practicePlatformHeight,'bestiario-suelo')
      .setOrigin(0).setDepth(1).setVisible(false);
    this.floorEdge=this.add.rectangle(W/2,H-80,W,5,0xc6c5b0,.95).setDepth(2).setVisible(false);
    this.grounded=true;this.verticalVelocity=0;this.wasJump=false;
    this.actor=createActor(390,H-80);this.held=attachHeldLamp(this,this.ship,()=>toolConfig.lamp,()=>lampState(toolProgress,toolConfig),()=>avatarKind!=='foot');
    this.labLighting={darkness:.72};this.roomLight=new RoomLight(this,this.labLighting,()=>toolProgress.flags,()=>({on:avatarKind==='foot'&&this.modeId==='movement'&&lampState(toolProgress,toolConfig).on,radius:toolConfig.lamp.radius,intensity:1,focused:true,facing:this.ship.flipX?-1:1}));
    activeScene=this;window.__mechanicsScene=this;
    const requested=new URLSearchParams(location.search);
    const mode=requested.get('mode');
    this.modeId=Object.hasOwn(MODES,mode)?mode:'movement';
    if(Object.hasOwn(bestiary,requested.get('enemy')))$('bestiary-enemy').value=requested.get('enemy');
    if(requested.get('arena')==='hiperuraneo')$('bestiary-arena').value='hiperuraneo';
    const aimAtPointer=pointer=>{
      if(pointer.event.target!==this.game.canvas||this.modeId==='movement')return false;
      const pose=this.pose();
      this.setAim(pointer.x-pose.x,pointer.y-pose.y);
      return true;
    };
    this.input.on('pointermove',pointer=>{if(!pointer.wasTouch&&!pointer.event.sourceCapabilities?.firesTouchEvents)aimAtPointer(pointer)});
    this.input.on('pointerdown',pointer=>{if(aimAtPointer(pointer))this.fire()});
    this.setAvatar(requested.get('actor')==='ship'?'ship':'foot');
  }
  setAvatar(kind){
    if(kind!=='foot'&&kind!=='ship')return;
    avatarKind=kind;
    const foot=kind==='foot';
    this.ship.stop();
    this.ship.setTexture(foot?'sofia-stable-0':'ship');
    this.ship.setOrigin(.5,foot?304/314:.5);
    if(foot)this.ship.setScale(SOFIA_SCALE);else this.ship.setDisplaySize(113,105);
    if(foot)this.ship.play('sofia-idle');
    this.ship.setPosition(390,foot?H-80:H/2).setRotation(0).setFlipX(false);
    this.actor=createActor(390,H-80);this.ship.setData('actor-motion',null);
    this.glow.setVisible(!foot);this.thruster.setVisible(!foot);
    this.floor.setVisible(foot);this.floorEdge.setVisible(foot);
    document.querySelectorAll('[data-avatar]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.avatar===kind)));
    this.setMode(this.modeId);
  }
  controlsVisibility(){
    const foot=avatarKind==='foot',movement=this.modeId==='movement';
    document.querySelector('[data-dir=fire]').hidden=foot&&movement;
    document.querySelector('#melee-action').hidden=this.modeId!=='bestiary';
    document.querySelector('[data-dir=jump]').hidden=false;document.querySelector('[data-dir=jump]').disabled=!foot||!profile.jump;document.querySelector('[data-dir=jump]').title=foot?'Activar o desactivar desde Capacidades':'Selecciona Sofía a pie para saltar';
    document.querySelector('[data-dir=run]').hidden=false;document.querySelector('[data-dir=run]').disabled=!foot||!profile.run;
    document.querySelector('[data-dir=crouch]').hidden=false;document.querySelector('[data-dir=crouch]').disabled=!foot||!profile.crouch;
    document.getElementById('tool-light').hidden=!foot||!movement;
    document.querySelector('[data-avatar=ship]').disabled=['ignorance','combat','bestiary'].includes(this.modeId);
    document.querySelector('.right-actions').classList.toggle('movement-controls',foot&&movement);
  }
  setMode(id){
    if(!MODES[id])return;
    if(['ignorance','combat','bestiary'].includes(id)&&avatarKind!=='foot'){this.modeId=id;this.setAvatar('foot');return}
    this.combat?.destroy();this.combat=null;this.combatPaused=false;this.modeId=id;this.mode=MODES[id];this.sequence=makeSequence(id);
    if(id==='fallacies'||id==='badFaith'){
      const firstAlternative=this.sequence.findIndex(target=>!target.valid);
      const [alternative]=this.sequence.splice(firstAlternative,1);
      this.sequence.splice(2,0,alternative);
    }
    this.index=0;this.score=0;this.hits=0;this.lastShot=-10000;this.aim=null;
    for(const obj of [...this.targets,...this.bullets])obj.view.destroy();
    this.targets=[];this.bullets=[];
    if(this.background)this.background.destroy();
    if(this.shade)this.shade.destroy();
    const bestiaryMode=id==='bestiary';
    const wasOnPracticeGround=this.floorY===practiceFloor;
    this.floorY=bestiaryMode?practiceFloor:H-80;
    if(bestiaryMode||wasOnPracticeGround){
      this.actor=createActor(bestiaryMode?practiceStart:390,this.floorY);
      this.ship.setPosition(this.actor.x,this.actor.y).setFlipX(false);
    }
    const bright=bestiaryMode&&$('bestiary-arena').value==='hiperuraneo';
    $('bestiary-controls').hidden=!bestiaryMode;
    this.floor.setVisible(avatarKind==='foot'&&!bestiaryMode);
    this.practiceGround.setVisible(bestiaryMode);
    this.floorEdge.setY(this.floorY+2.5).setVisible(avatarKind==='foot');
    this.background=this.add.image(W/2,H/2,bright?'bestiario-hiperuraneo':this.mode.background).setDisplaySize(W,H).setDepth(-40);
    if(bestiaryMode){
      // Alinea con la superficie dibujada de cada fondo antes de superponer los tiles.
      const originalSurface=bright?461:412;
      this.background.setOrigin(.5,0).setY(0).setDisplaySize(W,H*practiceFloor/originalSurface);
    }
    this.shade=this.add.rectangle(W/2,H/2,W,H,0x0a1130,bright?0:id==='shadows'?.37:.2).setDepth(-39);
    const rival=$('bestiary-enemy').value;
    const rules=bestiaryMode?bestiaryCombat[rival]:null;
    this.bestiaryEye=rules?.eye;
    this.bestiaryEnemyId=bestiaryMode?bestiary[rival].id:null;
    const encounters=bestiaryMode?[bestiary[rival]]:id==='ignorance'?shadowEncounters:id==='combat'?combatExamples:null;
    if(encounters){
     const flags=[],records={};this.combat=new PhaserCombat(this,encounters,{
      hero:()=>({x:this.ship.x,y:this.ship.y,facing:this.ship.flipX?-1:1,height:this.actor.motion==='crouch'?Math.min(86,this.actor.height):this.actor.height}),flags:()=>flags,record:id=>records[id],asset:id=>id,enemyAnimation:id=>bestiaryMode?bestiaryAnimation(id):shadowAnimations[id],
      shot:()=>this.muzzle(),practiceHud:bestiaryMode,chainedShadow:rules?.chained,enemyLanes:rules?.lanes,enemyWeakPoint:rules?.eye,weakPointFrames:rules?.eyeFrames,projectileTether:rules?.tether,attackPoses:rules?.attackPoses,meleeEffect:bestiaryMode?hero=>this.showStrike(hero):undefined,
      projectileTexture:p=>{
        if(bestiaryMode&&p.side==='sofia')return 'bestiario-pulso';
        if(p.side==='enemy'&&rules?.projectile)return rules.projectile;
        return p.lane?'bestiario-orbe-'+p.lane:laboratoryProjectile[p.side];
      },blocked:()=>this.combatPaused,editing:()=>false,floorAt:()=>this.floorY,canMove:()=>true,
      push:dx=>{this.actor.x=clamp(this.actor.x+dx,bestiaryMode?65:170,bestiaryMode?W-65:W-210)},checkpoint:x=>{this.actor=createActor(x,this.floorY)},approach:x=>{if(!bestiaryMode)this.actor.x=clamp(x-100,170,W-210)},
      begin:(id,ready)=>{records[id]={state:'active',attempts:0};ready()},victory:id=>{records[id]={state:'defeated',attempts:records[id]?.attempts??0};flags.push(encounters.find(c=>c.id===id).victoryFlag);
       const log=$('learning-log');
       if(this.modeId==='ignorance'){
        log.textContent=flags.length===encounters.length?'La luz vuelve al laboratorio. Las dos sombras se han disipado.':'La Rastreadora se disipó. Camina hacia la derecha para encontrar a la Veladora.';
       }else if(bestiaryMode)log.textContent=encounters[0].name+' · encuentro superado. Elige otro rival o reinicia la prueba.';
       else log.textContent='Enemigo vencido. Camina hacia la derecha para probar el siguiente aspecto.'},
      defeat:(id,retry)=>{this.combatPaused=true;const b=document.createElement('button');b.textContent='Reintentar encuentro';b.id='lab-combat-retry';$('learning-log').replaceChildren(b);b.onclick=()=>{records[id]={state:'active',attempts:(records[id]?.attempts??0)+1};this.combatPaused=false;retry();b.remove()}}
     });
    }
    if(this.sequence.length){
      const positions=id==='shadows'?[[220,309],[575,411],[763,273]]:[[233,350],[595,411],[761,255]];
      this.slots=positions.map(([x,y])=>({x,y}));
      for(const slot of this.slots)this.spawnTarget(slot);
    }else this.slots=[];
    modeInfo(id);this.controlsVisibility();this.updateHud();
    jumpRequested=false;
    if(rules)$('walk-hint').textContent='Acércate para iniciar. '+rules.hint+' Arrastra Pulso para apuntar. G o Golpe para atacar de cerca.';
    $('learning-log').textContent=this.mode.instruction;
    $('feedback').classList.remove('show');clearTimeout(feedbackTimer);
  }
  updateHud(){$('points').textContent=String(this.score);$('hits').textContent=String(this.hits)}
  setAim(x,y){
    const length=Math.hypot(x,y);
    if(length>0)this.aim={x:x/length,y:y/length};
  }
  pose(){
    const pose=shotPose(this.ship,avatarKind==='foot',this.aim);
    if(this.modeId==='bestiary')pose.barrel=14;
    const eye=this.bestiaryEye,state=this.combat?.models.get(this.bestiaryEnemyId);
    if(!eye||!state||!weakPointOpen(state,eye))return pose;
    const target=weakPointTarget(state,eye);
    const x=target.x-pose.x,y=target.y-pose.y,distance=Math.hypot(x,y);
    // Corrige solo la puntería que ya está cerca del ojo, para que se pueda usar con el pulgar.
    const nearEye=!this.aim||Math.abs(y-pose.dy/pose.dx*x)<=24;
    if(distance>0&&nearEye&&(x*pose.dx+y*pose.dy)/distance>.983){
      pose.dx=x/distance;pose.dy=y/distance;
    }
    return pose;
  }
  strike(){if(this.modeId==='bestiary')this.combat?.melee()}
  showStrike(hero){
    const arc=this.add.image(hero.x+hero.facing*56,hero.y-44,'bestiario-corte')
      .setDisplaySize(102,85).setFlipX(hero.facing<0).setDepth(20);
    this.tweens.add({targets:arc,x:arc.x+hero.facing*16,alpha:0,duration:185,onComplete:()=>arc.destroy()});
  }
  muzzle(){
    const {x,y,dx,dy,barrel}=this.pose();
    return {x:x+dx*barrel,y:y+dy*barrel,dx,dy};
  }
  showAim(show){
    const {x,y,dx,dy,barrel}=this.pose();
    const angle=Math.atan2(dy,dx);
    if(avatarKind==='ship'){
      this.ship.setRotation(angle+Math.PI/2);
      this.thruster.setPosition(x-dx*50,y-dy*50);
    }
    this.emitter.setVisible(avatarKind==='foot'&&this.modeId!=='movement');
    if(this.emitter.visible){
      const bestiary=this.modeId==='bestiary';
      this.emitter.setTexture(bestiary?'bestiario-emisor':'lab-emitter').setDisplaySize(bestiary?26:27,bestiary?24:12);
      const mount=bestiary?1:8;
      this.emitter.setPosition(x+dx*mount,y+dy*mount).setRotation(angle);
    }
    this.aimLine.clear();
    if(!show)return;
    const endX=x+dx*(barrel+42),endY=y+dy*(barrel+42);
    this.aimLine.lineStyle(2,0xfde1ad,.7).strokeLineShape(new Phaser.Geom.Line(x+dx*(barrel+12),y+dy*(barrel+12),endX,endY));
    this.aimLine.strokeCircle(endX,endY,5);
  }
  fire(){
    if(this.modeId==='movement'||this.combatPaused)return;
    if(this.combat){this.combat.attack();return}
    if(!shotReady(this.time.now,this.lastShot,settings.cadence))return;
    this.lastShot=this.time.now;
    const {x,y,dx,dy}=this.muzzle();
    const light=this.mode.projectile==='light';
    const view=this.add.image(x,y,light?'lab-light':'lab-bolt')
      .setDisplaySize(light?51:40,light?20:16).setRotation(Math.atan2(dy,dx)).setDepth(14);
    this.bullets.push({view,velocity:{x:dx*690,y:dy*690}});
  }
  spawnTarget(slot){
    const definition=nextTarget(this.sequence,this.index++);
    const view=createTarget(this,definition,this.modeId,slot.x,slot.y);
    this.targets.push({view,definition,slot,rx:36,ry:36});
  }
  impact(bullet,target){
    const x=target.view.x,y=target.view.y;
    const decision=scoreImpact(target.definition);
    bullet.view.destroy();
    this.bullets.splice(this.bullets.indexOf(bullet),1);
    if(target.revealed)return;
    this.score+=decision.points;if(decision.kind==='correct')this.hits++;
    this.updateHud();notice(decision);
    if(this.modeId==='shadows'){
      target.revealed=true;target.view.setTexture('lab-'+target.definition.sprite).setDisplaySize(96,96);
      target.replaceAt=this.time.now+1300;
      const glow=this.add.circle(x,y,46,0xffd587,.2).setDepth(4);
      this.tweens.add({targets:glow,alpha:0,duration:1100,onComplete:()=>glow.destroy()});
    }else{
      target.revealed=true;target.replaceAt=this.time.now+1050;
      if(!target.definition.valid){
        this.tweens.add({targets:target.view,angle:{from:-6,to:6},duration:65,yoyo:true,repeat:1,onComplete:()=>target.view.setAngle(0)});
        target.view.setTint(0xa2d9e5);
      }else{
        if(this.modeId==='badFaith')target.view.setTexture('lab-open').setDisplaySize(96,96);
        this.tweens.add({targets:target.view,y:y-20,alpha:0,duration:650});
        for(let i=0;i<5;i++){
          const chip=this.add.image(x,y,'lab-ember').setDisplaySize(13,10).setDepth(20);
          const angle=(i+.5)*Math.PI*2/5;
          this.tweens.add({targets:chip,x:x+Math.cos(angle)*58,y:y+Math.sin(angle)*58,angle:160,alpha:0,duration:380,onComplete:()=>chip.destroy()});
        }
      }
    }
  }
  update(time,delta){
    const dt=clamp(delta/1000,0,.04),k=this.keys;
    const typing=document.activeElement?.matches('input,textarea,select');
    const x=stick.x||(Number(touch.right||!typing&&(k.right.isDown||k.d.isDown))-Number(touch.left||!typing&&(k.left.isDown||k.a.isDown)));
    const y=stick.y||(Number(touch.down||!typing&&(k.down.isDown||k.s.isDown))-Number(touch.up||!typing&&(k.up.isDown||k.w.isDown)));
    const ax=Number(k.aimRight.isDown)-Number(k.aimLeft.isDown),ay=Number(k.aimDown.isDown)-Number(k.aimUp.isDown);
    const aimingWithKeys=!typing&&(ax||ay)&&this.modeId!=='movement';
    if(aimingWithKeys)this.setAim(ax,ay);
    const direction=normalizedAxis(x,y);if(this.combatPaused){this.combat?.update(dt);return}
    if(avatarKind==='foot'){
      // La dirección de marcha sustituye el último apuntado al soltar los controles de disparo.
      if(Math.abs(x)>.12&&!aimingWithKeys&&!touch.fire)this.aim=null;
      stepActor(this.actor,{
        axis:x,
        run:touch.run||!typing&&k.run.isDown,
        crouch:touch.crouch||!typing&&(k.crouch.isDown||k.down.isDown),
        jump:touch.jump||jumpRequested||!typing&&(k.up.isDown||k.w.isDown||this.modeId==='movement'&&k.fire.isDown)
      },profile,dt,{minX:this.modeId==='bestiary'?65:170,maxX:this.modeId==='bestiary'?W-65:W-210,floorAt:()=>this.floorY});
      jumpRequested=false;
      this.ship.setPosition(this.actor.x,this.actor.y).setAngle(0)
        .setFlipX(this.aim&&Math.abs(this.aim.x)>.12?this.aim.x<0:this.actor.facing<0);
      animateActor(this.ship,this.actor.motion);
      $('actor-state').textContent=({idle:'Quieta',walk:'Caminando',run:'Corriendo',crouch:'Agachada',rise:'Saltando · sube',apex:'Salto · punto alto',fall:'Saltando · baja'})[this.actor.motion];
      const light=lampState(toolProgress,toolConfig);$('tool-light').setAttribute('aria-pressed',String(light.on));
    }else{
      this.ship.x=clamp(this.ship.x+direction.x*dt*settings.speed,80,W-80);
      this.ship.y=clamp(this.ship.y+direction.y*dt*settings.speed,70,H-68);
      if(this.modeId==='movement'&&(direction.x||direction.y))this.setAim(direction.x,direction.y);
      this.glow.setPosition(this.ship.x,this.ship.y);
      $('actor-state').textContent='Vuelo · 2 ejes';
    }
    this.labLighting.darkness=avatarKind==='foot'&&this.modeId==='movement'?.72:0;this.roomLight.update(time,this.ship);
    this.showAim(Boolean(this.aim)&&this.modeId!=='movement');
    if(touch.fire||!typing&&(k.fire.isDown||!this.combat&&k.pulse.isDown))this.fire();
    if(this.combat){this.combat.update(dt);return}

    for(const bullet of [...this.bullets]){
      advanceProjectile(bullet.view,bullet.velocity,dt);
      if(bullet.view.x<-60||bullet.view.x>W+60||bullet.view.y<-60||bullet.view.y>H+60){
        bullet.view.destroy();this.bullets.splice(this.bullets.indexOf(bullet),1);continue;
      }
      for(const target of [...this.targets]){
        if(!target.revealed&&insideTarget(bullet.view,{x:target.view.x,y:target.view.y,rx:target.rx,ry:target.ry})){
          this.impact(bullet,target);break;
        }
      }
    }
    for(const target of [...this.targets]){
      if(target.revealed&&time>=target.replaceAt){
        target.view.destroy();
        this.targets.splice(this.targets.indexOf(target),1);
        this.spawnTarget(target.slot);
      }
    }
  }
}
new Phaser.Game({
  type:Phaser.AUTO,parent:'arena-stage',width:W,height:H,
  backgroundColor:'#151b36',
  render:{pixelArt:false,antialias:true},
  scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:W,height:H},
  scene:[MechanicsPlayground]
});
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>activeScene?.setMode(b.dataset.mode)));
for(const control of ['bestiary-enemy','bestiary-arena'])$(control).addEventListener('change',()=>{
  if(activeScene?.modeId==='bestiary')activeScene.setAvatar('foot');
});
document.querySelectorAll('[data-avatar]').forEach(b=>b.addEventListener('click',()=>activeScene?.setAvatar(b.dataset.avatar)));
document.querySelectorAll('[data-dir]').forEach(button=>{
  const name=button.dataset.dir;
  if(name==='fire')return;
  button.addEventListener('pointerdown',e=>{
    e.preventDefault();touch[name]=true;button.classList.add('pressed');
    if(name==='jump')jumpRequested=true;
    button.setPointerCapture?.(e.pointerId);
  });
  const stop=e=>{e.preventDefault();touch[name]=false;button.classList.remove('pressed')};
  button.addEventListener('pointerup',stop);
  button.addEventListener('pointercancel',stop);
  button.addEventListener('lostpointercapture',()=>{touch[name]=false;button.classList.remove('pressed')});
});
$('melee-action').addEventListener('pointerdown',e=>{e.preventDefault();activeScene?.strike()});
$('melee-action').addEventListener('click',e=>{if(e.detail===0)activeScene?.strike()});
const fireControl=document.querySelector('[data-dir=fire]');
let firePointer=null;
fireControl.addEventListener('pointerdown',event=>{
  if(!activeScene||firePointer)return;
  event.preventDefault();
  fireControl.setPointerCapture(event.pointerId);
  const origin={id:event.pointerId,x:event.clientX,y:event.clientY,timer:0};
  firePointer=origin;
  fireControl.classList.add('pressed');
  origin.timer=setTimeout(()=>{if(firePointer===origin)touch.fire=true},200);
});
fireControl.addEventListener('pointermove',event=>{
  if(event.pointerId!==firePointer?.id)return;
  const dx=event.clientX-firePointer.x,dy=event.clientY-firePointer.y;
  if(Math.hypot(dx,dy)<9)return;
  activeScene?.setAim(dx,dy);
  touch.fire=true;
});
function endAim(event){
  if(event&&event.pointerId!==firePointer?.id)return;
  if(event?.type==='pointerup')activeScene?.fire();
  clearTimeout(firePointer?.timer);
  firePointer=null;touch.fire=false;
  fireControl.classList.remove('pressed');
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])fireControl.addEventListener(event,endAim);
fireControl.addEventListener('keydown',event=>{
  if(event.key==='Enter'){event.preventDefault();activeScene?.fire()}
});
const cancelInput=()=>{
  endAim();
  jumpRequested=false;
  for(const key of Object.keys(touch))touch[key]=false;
  document.querySelectorAll('[data-dir].pressed').forEach(button=>button.classList.remove('pressed'));
};
window.addEventListener('blur',cancelInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelInput()});
$('speed').addEventListener('input',e=>{settings.speed=Number(e.target.value);profile.speed=settings.speed;$('speed-label').textContent=String(settings.speed)});
$('cadence').addEventListener('input',e=>{settings.cadence=Number(e.target.value);$('cadence-label').textContent=String(settings.cadence)});
$('reset').addEventListener('click',()=>activeScene?.setAvatar(avatarKind));

bindAnalogStick($('analog-stick'),v=>Object.assign(stick,v),{enabled:()=>!!activeScene,vertical:()=>avatarKind==='ship'});
$('tool-light').onclick=()=>commandLamp(toolProgress,toolConfig,'toggle');
for(const key of ['runMultiplier','jumpSpeed','gravity','crouchMultiplier'])$(key).oninput=e=>{profile[key]=Number(e.target.value);$(key+'-value').textContent=e.target.value};
for(const key of ['walk','run','jump','crouch'])$('cap-'+key).onchange=e=>{profile[key]=e.target.checked;activeScene?.controlsVisibility()};
function displayProfile(){settings.speed=profile.speed;for(const key of ['runMultiplier','jumpSpeed','gravity','crouchMultiplier']){$(key).value=profile[key];$(key+'-value').textContent=profile[key]}$('speed').value=profile.speed;$('speed-label').textContent=profile.speed;for(const key of ['walk','run','jump','crouch'])$('cap-'+key).checked=profile[key];activeScene?.controlsVisibility()}
$('preset-export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(parseMovement(profile),null,2)],{type:'application/json'}));a.download='sofia-movimiento.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('preset-import').onchange=async e=>{try{const f=e.target.files?.[0];if(!f)return;profile=parseMovement(JSON.parse(await f.text()));displayProfile();$('preset-status').textContent='Preset aplicado al laboratorio.'}catch(e){$('preset-status').textContent=e.message}};
$('preset-default').onclick=()=>{profile=structuredClone(explorationProfile);displayProfile()};
displayProfile();

document.addEventListener('keydown',e=>{if(activeScene?.modeId==='movement'&&e.key.toLowerCase()==='l'&&!e.repeat&&!document.activeElement?.matches('input,textarea,select'))commandLamp(toolProgress,toolConfig,'toggle')});

for(const [key,label] of [['jump','Saltar'],['run','Correr'],['crouch','Agacharse']])document.querySelector('[data-dir='+key+']').innerHTML=controlIcon(key)+'<small>'+label+'</small>';
$('tool-light').innerHTML=controlIcon('flashlight')+'<small>Linterna</small>';

$('preset-save').onclick=()=>{try{localStorage.setItem('sofia-gameplay-movement-v1',JSON.stringify(parseMovement(profile)));$('preset-status').textContent='Preset guardado solo en el laboratorio.'}catch(e){$('preset-status').textContent=e.message}};
try{const saved=localStorage.getItem('sofia-gameplay-movement-v1');if(saved){profile=parseMovement(JSON.parse(saved));displayProfile()}}catch(e){$('preset-status').textContent='No se pudo recuperar el preset: '+e.message}
