import {chainedShadowPhase} from '../../../frameworks/mecanicas/src/chained-shadow';
import type Phaser from 'phaser';
import {combatPreset,parseCombatEncounter,createCombat,stepCombat,weakPointOpen,weakPointTarget,nextShotLane,enemyShotInterval,type CombatEncounter,type CombatState,type CombatRecord,type CombatProjectile,type CombatHero,type EnemyShotLanes,type EnemyWeakPoint} from '../combat';
import {meets} from '../conditions';
import './combat.css';
interface CombatHost {
 hero:()=>CombatHero;flags:()=>string[];record:(id:string)=>CombatRecord|undefined;
 asset:(id:string)=>string;enemyAnimation?:(id:string)=>string|undefined;
 shot?:()=>{x:number;y:number;dx:number;dy:number};
 practiceHud?:boolean;
 chainedShadow?:boolean;
 meleeEffect?:(hero:CombatHero)=>void;
 enemyLanes?:EnemyShotLanes;
 enemyWeakPoint?:EnemyWeakPoint;
 weakPointFrames?:boolean;
 projectileTether?:boolean;
 attackPoses?:{windup:number;strike:number;recovery:number;bob:number;groundImpact?:boolean};
 projectileTexture?:(projectile:CombatProjectile)=>string;
 blocked:()=>boolean;editing:()=>boolean;floorAt:(x:number)=>number;canMove:(from:number,to:number)=>boolean;
 push:(dx:number)=>void;checkpoint:(x:number,y:number)=>void;approach:(x:number)=>void;
 begin:(id:string,ready:()=>void)=>void;victory:(id:string)=>void;defeat:(id:string,retry:()=>void)=>void;
}
/** Presentation adapter; all health, impacts, timing and enemy behavior live in the pure model. */
export class PhaserCombat {
 readonly configs:CombatEncounter[];readonly models=new Map<string,CombatState>();
 private views=new Map<string,any>();private projectiles=new Map<string,any>();private pending=new Set<string>();private finishing=new Set<string>();
 private requested=new Set<string>();private held=false;private queued=false;private meleeQueued=false;private destroyed=false;private hud:HTMLDivElement;
 private bars?:{hero:HTMLProgressElement;enemy:HTMLProgressElement;heroText:HTMLSpanElement;enemyText:HTMLSpanElement};
 private outline:Phaser.GameObjects.Graphics;
 constructor(private scene:Phaser.Scene,raw:CombatEncounter[],private host:CombatHost){
  this.configs=raw.map(parseCombatEncounter);this.hud=document.createElement('div');this.hud.className='combat-hud';this.hud.hidden=true;(document.getElementById('stage')??document.getElementById('arena')??document.body).append(this.hud);this.outline=scene.add.graphics().setDepth(120);
  if(host.practiceHud){
   this.hud.classList.add('combat-bars');
   const makeBar=(kind:string)=>{
    const row=document.createElement('div'),text=document.createElement('span'),bar=document.createElement('progress');
    row.className='combat-bar '+kind;row.append(text,bar);this.hud.append(row);
    return {text,bar};
   };
   const hero=makeBar('hero'),enemy=makeBar('enemy');
   this.bars={hero:hero.bar,heroText:hero.text,enemy:enemy.bar,enemyText:enemy.text};
  }
  for(const c of this.configs){this.models.set(c.id,createCombat(c));const key=host.asset(c.asset);let view:any;
   if(scene.textures.exists(key)){
    const animation=host.enemyAnimation?.(c.asset),height=118*scene.scale.height/540*c.scale;
    if(animation&&(scene.anims.exists(animation)||host.attackPoses||host.chainedShadow)){
     const sprite=scene.add.sprite(c.x,c.y,key,0).setOrigin(.5,1);
     sprite.setDisplaySize(height*sprite.width/sprite.height,height);
     if(!host.attackPoses&&!host.chainedShadow)sprite.play(animation);
     view=sprite;
    }else{
     view=scene.add.image(c.x,c.y,key).setOrigin(.5,1);
     const source=view.texture.getSourceImage();
     view.setDisplaySize(height*source.width/source.height,height);
    }
   }
   else view=scene.add.rectangle(c.x,c.y,60*c.scale,120*c.scale,0x62556f).setOrigin(.5,1).setData('provisional','Recurso de enemigo pendiente');
   view.setDepth(14).setData('combatEnemy',c.id).setInteractive({useHandCursor:true});view.on('pointerup',()=>{if(host.blocked()||host.editing())return;const state=this.models.get(c.id)!;if(state.status==='active'){const hero=(scene as any).player??(scene as any).ship;hero?.setFlipX?.(state.enemyX<host.hero().x);this.attack()}else if(state.status==='inactive'&&meets(host.flags(),c)){this.requested.add(c.id);host.approach(state.enemyX)}});this.views.set(c.id,view);
  }
  scene.input.keyboard?.on('keydown-F',this.keyDown);scene.input.keyboard?.on('keyup-F',this.keyUp);window.addEventListener('blur',this.cancelAttack);scene.events.once('shutdown',this.destroy,this);
 }
 private keyDown=(e:KeyboardEvent)=>{if(!e.ctrlKey&&!e.metaKey&&!this.host.blocked()&&!this.host.editing()&&!(document.activeElement as HTMLElement)?.matches('input,textarea,select')){this.held=true;this.attack()}};
 private keyUp=()=>{this.held=false};
 private cancelAttack=()=>{this.keyUp();this.queued=false;this.meleeQueued=false};
 conversationTargets(){return this.configs.flatMap(c=>{const view=this.views.get(c.id);return c.characterId&&view?.active&&view.visible?[{id:c.id,characterId:c.characterId,name:c.name,pending:false,view}]:[]})}
 faceCharacter(id:string){const c=this.configs.find(c=>c.characterId===id),view=c&&this.views.get(c.id);if(!view?.active)return false;view.setFlipX(this.host.hero().x<view.x);const player=(this.scene as any).player??(this.scene as any).ship;player?.setFlipX(view.x<this.host.hero().x);return true}
 requestInteraction(){const h=this.host.hero(),c=this.configs.find(c=>this.models.get(c.id)?.status==='inactive'&&meets(this.host.flags(),c)&&Math.abs(h.x-c.x)<=c.triggerRadius&&Math.abs(h.y-c.y)<180);if(!c)return false;this.requested.add(c.id);return true}
 private active(){return this.configs.find(c=>this.models.get(c.id)?.status==='active')}
 attack(){if(this.active()&&!this.host.blocked()&&!this.host.editing())this.queued=true}
 melee(){if(this.host.meleeEffect&&this.active()&&!this.host.blocked()&&!this.host.editing())this.meleeQueued=true}
 attackAction(){return this.active()&&!this.host.blocked()&&!this.host.editing()?{id:'combat-attack',kind:'pulse',label:'Pulso',run:()=>this.attack()}:null}
 private activate(c:CombatEncounter,resetPosition=false){this.clearProjectiles();this.models.set(c.id,createCombat(c,true));this.pending.delete(c.id);this.finishing.delete(c.id);if(resetPosition)this.host.checkpoint(c.checkpoint.x,this.host.floorAt(c.checkpoint.x))}
 update(delta:number){if(this.destroyed)return;const paused=this.host.blocked()||this.host.editing();if(paused)this.cancelAttack();const hero=this.host.hero();
  if(!paused&&!this.active())for(const c of this.configs){const record=this.host.record(c.id),s=this.models.get(c.id)!;if(c.grounded&&s.status==='inactive')s.enemyY=this.host.floorAt(s.enemyX);if(record?.state==='defeated'||this.host.flags().includes(c.victoryFlag)){s.status='defeated';continue}if(!meets(this.host.flags(),c))continue;
   if(s.status==='inactive'&&record?.state==='active'){this.activate(c,true);break}
   if(s.status==='inactive'&&(c.trigger!=='interact'||this.requested.has(c.id))&&!this.pending.has(c.id)&&Math.abs(hero.x-s.enemyX)<=c.triggerRadius&&Math.abs(hero.y-s.enemyY)<180){this.requested.delete(c.id);this.pending.add(c.id);this.host.begin(c.id,()=>{if(!this.destroyed)this.activate(c)});break}
  }
  for(const c of this.configs){const s=this.models.get(c.id)!;const shotsBefore=s.enemyShots;const result={heroPush:0,heroHit:false,enemyHit:false,enemyBlocked:false,meleeSwing:false,victory:false,defeat:false};let remaining=paused?0:Math.max(0,Math.min(.25,delta));while(remaining>0){const dt=Math.min(.04,remaining),r=stepCombat(c,s,this.host.hero(),dt,{attack:this.queued||this.held,paused,shot:this.host.shot?.(),enemyLanes:this.host.enemyLanes,enemyWeakPoint:this.host.enemyWeakPoint,melee:this.meleeQueued,chainedShadow:this.host.chainedShadow},{floorAt:this.host.floorAt,canMove:this.host.canMove});remaining-=dt;result.heroPush+=r.heroPush;result.heroHit||=r.heroHit;result.enemyHit||=r.enemyHit;result.enemyBlocked||=r.enemyBlocked;result.meleeSwing||=r.meleeSwing;result.victory||=r.victory;result.defeat||=r.defeat}if(result.heroPush)this.host.push(result.heroPush);if(result.meleeSwing)this.host.meleeEffect?.(this.host.hero());
   if(result.victory&&!this.finishing.has(c.id)){this.finishing.add(c.id);this.clearProjectiles();const v=this.views.get(c.id);if(this.host.chainedShadow&&v?.anims){
    v.play('encadenada-derrota');
    v.once('animationcomplete-encadenada-derrota',()=>v.setVisible(false));
   }else this.scene.tweens.add({targets:v,alpha:0,duration:250,onComplete:()=>v?.setVisible(false)});
   this.host.victory(c.id)}
   if(result.defeat&&!this.finishing.has(c.id)){this.finishing.add(c.id);this.clearProjectiles();this.host.defeat(c.id,()=>{if(!this.destroyed)this.activate(c,true)})}
   const view=this.views.get(c.id);if(view?.active){
    if(this.host.enemyWeakPoint&&view.anims){
     if(this.host.weakPointFrames){view.anims.stop();view.setFrame(weakPointOpen(s,this.host.enemyWeakPoint)?1:0)}
     if(!result.victory&&result.enemyHit){
      const target=weakPointTarget(s,this.host.enemyWeakPoint);
      const spark=this.scene.add.star(target.x,target.y,4,4,14,0xffdf9c).setDepth(121);
      this.scene.tweens.add({targets:spark,scale:1.5,alpha:0,duration:235,onComplete:()=>spark.destroy()});
     }else if(!result.victory&&result.enemyBlocked){
      this.scene.tweens.killTweensOf(view);view.setAlpha(.65);this.scene.tweens.add({targets:view,alpha:1,duration:130});
     }
    }
    view.setPosition(s.enemyX,s.enemyY).setFlipX?.(this.host.hero().x<s.enemyX);
    if(this.host.chainedShadow&&s.status!=='defeated')this.poseChained(s,view,paused);
    if(this.host.attackPoses)this.poseEnemy(c,s,view,!paused&&s.enemyShots>shotsBefore);if(s.status!=='defeated')view.setVisible(true);else if(!this.finishing.has(c.id))view.setVisible(this.host.editing());view.input&&(view.input.enabled=!paused);}
  }
  if(!this.active()){const player=(this.scene as any).player??(this.scene as any).ship;player?.setAlpha(1)}this.queued=false;this.meleeQueued=false;this.paint(paused);if(!paused)for(const id of [...this.pending])if(this.host.record(id)?.state!=='active')this.pending.delete(id);
 }
 private poseChained(state:CombatState,view:Phaser.GameObjects.Sprite,paused:boolean){
  if(paused)return;
  const phase=chainedShadowPhase(state.time);
  let frame=Math.floor(this.scene.time.now/155)%4;
  if(state.status==='active'){
   const hurt=phase.speed>0&&state.enemyProtectedUntil>state.time;
   const row=hurt?8:phase.row;
   const progress=hurt?1-(state.enemyProtectedUntil-state.time)/.26:phase.elapsed/phase.duration;
   frame=row*4+Math.max(0,Math.min(3,Math.floor(progress*4)));
   view.setFlipX(state.patrol<0);
  }
  if(Number(view.frame.name)!==frame)view.setFrame(frame);
 }
 private poseEnemy(c:CombatEncounter,state:CombatState,view:Phaser.GameObjects.Sprite,fired:boolean){
  const poses=this.host.attackPoses!;
  const lanes=this.host.enemyLanes,dx=this.host.hero().x-state.enemyX,elapsed=state.time-state.lastEnemyShot;
  const canShoot=Math.abs(dx)>= (lanes?.minDistance??0)&&Math.abs(dx)<=c.attack.range;
  const waiting=enemyShotInterval(c,state,lanes)-elapsed;
  const inBurst=Boolean(lanes?.burst&&state.enemyShots%lanes.burst.count);
  let frame=0;
  if(state.status==='active'){
   if(state.enemyShots&&elapsed<poses.strike)frame=2;
   else if(!inBurst&&canShoot&&waiting<=poses.windup)frame=1;
   else if(state.enemyShots&&elapsed<poses.recovery)frame=3;
  }
  if(Number(view.frame.name)!==frame)view.setFrame(frame);
  if(poses.bob&&state.status==='active')view.y+=Math.sin(state.time*3.1)*poses.bob*(frame===1?.45:1);
  if(!fired)return;
  const facing=Math.sign(dx)||-1;
  const y=lanes?this.host.floorAt(state.enemyX)-lanes[nextShotLane({...state,enemyShots:state.enemyShots-1},lanes)]:state.enemyY-c.hitbox.height/2;
  const x=state.enemyX+facing*c.hitbox.width*.42;
  const flash=this.scene.add.star(x,y,5,4,poses.groundImpact?19:12,poses.groundImpact?0xe2bb94:0xc3edda,.85).setDepth(16);
  this.scene.tweens.add({targets:flash,scale:1.55,alpha:0,duration:190,onComplete:()=>flash.destroy()});
  if(poses.groundImpact)this.scene.cameras.main.shake(130,.0025);
 }
 private paint(paused:boolean){const visible=new Set<string>();
  for(const c of this.configs){const s=this.models.get(c.id)!;for(const p of s.projectiles){const key=c.id+':'+p.id;visible.add(key);let view=this.projectiles.get(key);if(!view){const labTexture=this.host.projectileTexture?.(p);
   const asset=labTexture??(p.side==='enemy'&&c.attack.asset?this.host.asset(c.attack.asset):null);
   view=asset&&this.scene.textures.exists(asset)?this.scene.add.image(p.x,p.y,asset).setDisplaySize(labTexture==='bestiario-pulso'?48:labTexture&&p.side==='sofia'?40:p.radius*(p.lane?3.25:2),labTexture==='bestiario-pulso'?24:labTexture&&p.side==='sofia'?16:p.radius*(p.lane?3.25:2)).setRotation(labTexture&&labTexture!=='bestiario-onda'?Math.atan2(p.vy,p.vx):0):this.scene.add.circle(p.x,p.y,p.radius,p.side==='enemy'?parseInt(c.attack.color.slice(1),16):0x68dcea,.95).setStrokeStyle(2,p.side==='enemy'?0x9d87bd:0xc7fcff);view.setDepth(60);this.projectiles.set(key,view)}view.setPosition(p.x,p.y);if(p.lane&&view.texture?.key!=='bestiario-onda')view.rotation+=.035;}}
  for(const [id,view] of this.projectiles)if(!visible.has(id)){view.destroy();this.projectiles.delete(id)}
  this.outline.clear();if(this.host.editing())for(const c of this.configs){this.outline.lineStyle(2,0xac91d5,.7).strokeRect(c.zone.min,c.y-c.hitbox.height,c.zone.max-c.zone.min,c.hitbox.height).lineStyle(2,0x80d6cf).strokeCircle(c.checkpoint.x,c.checkpoint.y,10)}
  const active=this.active();
  if(active&&this.host.projectileTether){
   const state=this.models.get(active.id)!;
   this.outline.lineStyle(1.5,0xffdb9d,.65);
   for(const p of state.projectiles){
    if(p.side==='enemy')this.outline.lineBetween(state.enemyX,state.enemyY-94,p.x,p.y);
   }
  }
  const lanes=this.host.enemyLanes;
  if(active&&lanes&&!paused&&active.attack.type==='projectile'){
   const state=this.models.get(active.id)!;
   const dx=this.host.hero().x-state.enemyX,remaining=enemyShotInterval(active,state,lanes)-(state.time-state.lastEnemyShot);
   const charging=Math.abs(dx)>=lanes.minDistance&&remaining<=.55;
   if(charging&&!this.host.attackPoses){
    const lane=nextShotLane(state,lanes),x=state.enemyX+(Math.sign(dx)||-1)*active.hitbox.width*.42;
    const y=this.host.floorAt(state.enemyX)-lanes[lane];
    const color=lane==='high'?0x9bdbff:0xffc778;
    this.outline.fillStyle(color,.25).fillCircle(x,y,16).lineStyle(2,color,.95).strokeCircle(x,y,9);
   }
  }
  const eye=this.host.enemyWeakPoint;
  if(active&&eye&&!paused){
   const state=this.models.get(active.id)!;
   if(weakPointOpen(state,eye)){
    const target=weakPointTarget(state,eye);
    this.outline.lineStyle(1,0xffd795,.85).strokeEllipse(target.x,target.y,target.rx*2,target.ry*2);
   }
  }
  this.hud.hidden=paused||!active;if(active){const s=this.models.get(active.id)!,text=`Vida: ${s.heroHp}/${active.sofia.hp} · ${active.name}: ${s.enemyHp}/${active.hp} · F / Pulso`;if(this.bars){
   this.paintBar(this.bars.hero,this.bars.heroText,'Sofía',s.heroHp,active.sofia.hp);
   this.paintBar(this.bars.enemy,this.bars.enemyText,active.name,s.enemyHp,active.hp);
  }else if(this.hud.textContent!==text)this.hud.textContent=text;const player=(this.scene as any).player??(this.scene as any).ship;if(player?.active)player.setAlpha(!paused&&s.time<s.invulnerableUntil ? .5+.5*Math.abs(Math.sin(s.time*24)):1)}
 }
 private paintBar(bar:HTMLProgressElement,text:HTMLSpanElement,name:string,hp:number,max:number){
  bar.max=max;bar.value=hp;bar.setAttribute('aria-label','Vida de '+name);
  const label=name+' · '+hp+'/'+max;if(text.textContent!==label)text.textContent=label;
 }
 private clearProjectiles(){for(const s of this.models.values())s.projectiles=[];for(const v of this.projectiles.values())v.destroy();this.projectiles.clear()}
 destroy(){if(this.destroyed)return;this.destroyed=true;this.scene.input.keyboard?.off('keydown-F',this.keyDown);this.scene.input.keyboard?.off('keyup-F',this.keyUp);window.removeEventListener('blur',this.cancelAttack);this.clearProjectiles();for(const v of this.views.values())v.destroy();this.views.clear();this.outline.destroy();this.hud.remove();const player=(this.scene as any).player??(this.scene as any).ship;if(player?.active)player.setAlpha(1)}
}
