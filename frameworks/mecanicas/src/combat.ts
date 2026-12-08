import {chainedShadowPhase} from './chained-shadow.ts';
import {shotReady,advanceProjectile,insideTarget} from './projectiles.ts';
import type {Conditions} from './conditions.ts';
export interface CombatRecord {state:'inactive'|'active'|'defeated';attempts:number}
export interface CombatEncounter extends Conditions {
 id:string;name:string;asset:string;characterId?:string;x:number;y:number;scale:number;grounded:boolean;
 hp:number;speed:number;behavior:'static'|'patrol'|'chase';zone:{min:number;max:number};hitbox:{width:number;height:number};triggerRadius:number;
 trigger?:'nearby'|'interact';beforeDialogue?:string;afterDialogue?:string;victoryFlag:string;reward?:{items?:string[];flags?:string[];concepts?:string[];memories?:string[]};checkpoint:{x:number;y:number};
 attack:{type:'none'|'contact'|'projectile';damage:number;interval:number;range:number;speed:number;radius:number;color:string;asset?:string};
 sofia:{hp:number;damage:number;interval:number;range:number;speed:number;invulnerability:number;knockback:number;hitbox:{width:number;height:number}};
}
export const combatPreset:CombatEncounter={id:'training-enemy',name:'Enemigo de prueba',asset:'warden',x:460,y:560,scale:1,grounded:true,hp:3,speed:45,behavior:'static',zone:{min:420,max:850},hitbox:{width:64,height:138},triggerRadius:310,victoryFlag:'training-victory',checkpoint:{x:170,y:560},attack:{type:'projectile',damage:1,interval:2.1,range:850,speed:140,radius:14,color:'#302046'},sofia:{hp:3,damage:1,interval:.5,range:650,speed:650,invulnerability:.9,knockback:26,hitbox:{width:46,height:126}}};
const id=(v:unknown)=>typeof v==='string'&&/^[a-z][a-z0-9._:-]{0,99}$/.test(v)&&!['constructor','prototype','__proto__'].includes(v);
const n=(v:unknown,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function parseCombatEncounter(raw:unknown):CombatEncounter{
 const c=structuredClone(raw) as CombatEncounter;
 if(!c||!id(c.id)||!id(c.asset)||c.characterId!==undefined&&!id(c.characterId)||typeof c.name!=='string'||!c.name||c.name.length>140||!id(c.victoryFlag)||![c.beforeDialogue,c.afterDialogue].every(v=>v===undefined||id(v)))throw Error('Identidad, aspecto o diálogo del encuentro inválido.');
 if(c.trigger!==undefined&&!['nearby','interact'].includes(c.trigger))throw Error('Activación de combate inválida.');c.grounded??=true;c.scale??=1;c.hitbox??=structuredClone(combatPreset.hitbox);c.sofia={...structuredClone(combatPreset.sofia),...c.sofia};c.attack={...structuredClone(combatPreset.attack),...c.attack};
 if(!n(c.x,0,10000)||!n(c.y,0,2000)||!n(c.scale,.15,3)||typeof c.grounded!=='boolean'||!Number.isInteger(c.hp)||!n(c.hp,1,1000)||!n(c.speed,0,600)||!['static','patrol','chase'].includes(c.behavior)||!c.zone||!n(c.zone.min,0,10000)||!n(c.zone.max,c.zone.min+1,10000)||!n(c.x,c.zone.min,c.zone.max)||!n(c.triggerRadius,40,700)||!c.checkpoint||!n(c.checkpoint.x,0,10000)||!n(c.checkpoint.y,0,2000))throw Error('Posición, zona o vida del encuentro inválida.');
 const a=c.attack,s=c.sofia;
 if(!['none','contact','projectile'].includes(a.type)||!n(a.damage,.1,20)||!n(a.interval,.3,10)||!n(a.range,50,1500)||!n(a.speed,40,900)||!n(a.radius,4,40)||!/^#[0-9a-fA-F]{6}$/.test(a.color)||a.asset!==undefined&&!id(a.asset)||!Number.isInteger(s.hp)||!n(s.hp,1,20)||!n(s.damage,.1,100)||!n(s.interval,.15,5)||!n(s.range,32,1500)||!n(s.speed,60,1800)||!n(s.invulnerability,.1,5)||!n(s.knockback,0,80))throw Error('Ataques o protección del encuentro inválidos.');
 for(const box of [c.hitbox,s.hitbox])if(!box||!n(box.width,12,200)||!n(box.height,20,240))throw Error('Hitbox del encuentro inválida.');
 for(const list of [c.requires,c.excludes,c.reward?.flags,c.reward?.concepts,c.reward?.memories,c.reward?.items])if(list!==undefined&&(!Array.isArray(list)||list.length>50||!list.every(id)))throw Error('Condiciones o recompensa de combate inválidas.');
 return c;
}
export interface CombatProjectile {id:number;side:'sofia'|'enemy';x:number;y:number;vx:number;vy:number;distance:number;radius:number;range:number;damage:number;lane?:'high'|'low'}
export interface CombatState {status:'inactive'|'active'|'defeated'|'retry';time:number;enemyX:number;enemyY:number;enemyHp:number;heroHp:number;invulnerableUntil:number;enemyProtectedUntil:number;lastShot:number;lastMelee:number;lastEnemyShot:number;patrol:1|-1;serial:number;enemyShots:number;projectiles:CombatProjectile[]}
export function createCombat(c:CombatEncounter,active=false):CombatState{return{status:active?'active':'inactive',time:0,enemyX:c.x,enemyY:c.y,enemyHp:c.hp,heroHp:c.sofia.hp,invulnerableUntil:0,enemyProtectedUntil:0,lastShot:-c.sofia.interval,lastMelee:-1,lastEnemyShot:0,patrol:1,serial:0,enemyShots:0,projectiles:[]}}
export interface CombatHero {x:number;y:number;facing:1|-1;height?:number}
export interface EnemyShotLanes {high:number;low:number;minDistance:number;pattern?:Array<'high'|'low'>;fan?:number;fanUp?:boolean;burst?:{count:number;gap:number}}
export interface EnemyWeakPoint {height:number;halfWidth:number;halfHeight:number;cycle:number;closedFor:number}
export function weakPointOpen(state:CombatState,eye:EnemyWeakPoint){
 return state.status==='active'&&state.time%eye.cycle>=eye.closedFor;
}
export function weakPointTarget(state:CombatState,eye:EnemyWeakPoint){
 return {x:state.enemyX,y:state.enemyY-eye.height,rx:eye.halfWidth,ry:eye.halfHeight};
}
function sweptHit(fromX:number,fromY:number,p:CombatProjectile,target:ReturnType<typeof weakPointTarget>){
 let enter=0,leave=1;
 for(const [start,end,center,half] of [[fromX,p.x,target.x,target.rx],[fromY,p.y,target.y,target.ry]]){
  const delta=end-start,extent=half+p.radius;
  if(delta===0){if(Math.abs(start-center)>extent)return false;continue}
  const a=(center-extent-start)/delta,b=(center+extent-start)/delta;
  enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
  if(enter>leave)return false;
 }
 return true;
}
export function enemyShotInterval(c:CombatEncounter,state:CombatState,lanes?:EnemyShotLanes){
 const burst=lanes?.burst;
 return burst&&state.enemyShots%burst.count!==0?burst.gap:c.attack.interval;
}
export function nextShotLane(state:CombatState,lanes:EnemyShotLanes):'high'|'low'{
 const pattern=lanes.pattern??['high','low'];
 return pattern[state.enemyShots%pattern.length];
}
export function stepCombat(c:CombatEncounter,s:CombatState,hero:CombatHero,delta:number,input:{attack:boolean;paused?:boolean;shot?:{x:number;y:number;dx:number;dy:number};enemyLanes?:EnemyShotLanes;enemyWeakPoint?:EnemyWeakPoint;melee?:boolean;chainedShadow?:boolean},ground:{floorAt:(x:number)=>number;canMove?:(from:number,to:number)=>boolean}){
 const result={heroPush:0,heroHit:false,enemyHit:false,enemyBlocked:false,meleeSwing:false,victory:false,defeat:false};
 if(input.paused||s.status!=='active')return result;
 const dt=Math.max(0,Math.min(.04,delta));s.time+=dt;
 const chain=input.chainedShadow?chainedShadowPhase(s.time):undefined;
 let direction=c.behavior==='patrol'?s.patrol:c.behavior==='chase'&&Math.abs(hero.x-s.enemyX)>60?Math.sign(hero.x-s.enemyX):0;
 if(c.behavior==='patrol'&&(s.enemyX>=c.zone.max||s.enemyX<=c.zone.min)){s.patrol=s.enemyX>=c.zone.max?-1:1;direction=s.patrol}
 const next=Math.max(c.zone.min,Math.min(c.zone.max,s.enemyX+direction*c.speed*(chain?.speed??1)*dt));if(!ground.canMove||ground.canMove(s.enemyX,next))s.enemyX=next;if(c.grounded)s.enemyY=ground.floorAt(s.enemyX);
 const add=(side:'sofia'|'enemy',x:number,y:number,vx:number,vy:number,radius:number,range:number,damage:number,lane?:CombatProjectile['lane'])=>s.projectiles.push({id:++s.serial,side,x,y,vx,vy,radius,range,damage,distance:0,...(lane&&{lane})});
 if(input.attack&&shotReady(s.time,s.lastShot,c.sofia.interval)){s.lastShot=s.time;const shot=input.shot??{x:hero.x+hero.facing*28,y:hero.y-c.sofia.hitbox.height/2,dx:hero.facing,dy:0};add('sofia',shot.x,shot.y,shot.dx*c.sofia.speed,shot.dy*c.sofia.speed,9,c.sofia.range,c.sofia.damage)}
 const distanceX=Math.abs(hero.x-s.enemyX),heroHeight=hero.height??c.sofia.hitbox.height;
 const lanes=input.enemyLanes;
 if(chain&&chain.impact===undefined)s.patrol=hero.x<s.enemyX?-1:1;
 const chainImmune=chain?.row===10||chain?.row===6&&(hero.x-s.enemyX)*s.patrol>=0;
 const enemyProtection=chain?.speed ? .26 : .12;
 if(input.melee&&shotReady(s.time,s.lastMelee,.45)){
  s.lastMelee=s.time;result.meleeSwing=true;
  const inFront=(s.enemyX-hero.x)*hero.facing>=0;
  const overlaps=hero.y>s.enemyY-c.hitbox.height&&hero.y-heroHeight<s.enemyY;
  if(!input.enemyWeakPoint&&!chainImmune&&inFront&&distanceX<=110&&overlaps&&s.time>=s.enemyProtectedUntil){
   s.enemyHp=Math.max(0,s.enemyHp-2);s.enemyProtectedUntil=s.time+enemyProtection;result.enemyHit=true;
  }
 }
 if(c.attack.type==='projectile'&&distanceX<=c.attack.range&&distanceX>=(lanes?.minDistance??0)&&shotReady(s.time,s.lastEnemyShot,enemyShotInterval(c,s,lanes))){
  s.lastEnemyShot=s.time;
  const dx=hero.x-s.enemyX;
  const lane=lanes?nextShotLane(s,lanes):undefined;
  const facing=Math.sign(dx)||-1;
  if(lanes&&lane){
   const y=ground.floorAt(s.enemyX)-lanes[lane];
   const angles=lanes.fan?[-lanes.fan,0,lanes.fan]:[0];
   if(lanes.fanUp)for(let i=0;i<angles.length;i++)angles[i]-=lanes.fan??0;
   for(const angle of angles)add('enemy',s.enemyX+facing*c.hitbox.width*.42,y,facing*Math.cos(angle)*c.attack.speed,Math.sin(angle)*c.attack.speed,c.attack.radius,c.attack.range,c.attack.damage,lane);
  }else{
   const y=s.enemyY-c.hitbox.height/2,dy=hero.y-heroHeight/2-y,length=Math.hypot(dx,dy)||1;
   const vx=dx/length,vy=dy/length,muzzle=input.shot?Math.min(c.hitbox.width*.38,Math.hypot(dx,dy)*.4):0;
   add('enemy',s.enemyX+vx*muzzle,y+vy*muzzle,vx*c.attack.speed,vy*c.attack.speed,c.attack.radius,c.attack.range,c.attack.damage);
  }
  s.enemyShots++;
 }
 const damageHero=(damage:number,from:number)=>{if(s.time<s.invulnerableUntil)return;s.heroHp=Math.max(0,s.heroHp-damage);s.invulnerableUntil=s.time+c.sofia.invulnerability;result.heroHit=true;result.heroPush=(hero.x<from?-1:1)*c.sofia.knockback};
 if(chain&&chain.impact!==undefined&&chain.elapsed>=chain.impact&&chain.elapsed-dt<chain.impact){
  if(chain.row===11){
   const y=s.enemyY-73;
   add('enemy',s.enemyX+s.patrol*40,y,s.patrol*280,0,19,820,c.attack.damage);
   s.enemyShots++;
  }else if(chain.reach!==undefined&&distanceX<=chain.reach&&(hero.x-s.enemyX)*s.patrol>=0&&hero.y>s.enemyY-(chain.height??72)&&hero.y-heroHeight<s.enemyY){
   damageHero(chain.row===5?2:c.attack.damage,s.enemyX);
  }
 }
 const kept:CombatProjectile[]=[];
 for(const p of s.projectiles){const fromX=p.x,fromY=p.y;advanceProjectile(p,{x:p.vx,y:p.vy},dt);p.distance+=Math.hypot(p.vx,p.vy)*dt;if(p.distance>p.range)continue;
  if(p.side==='sofia'){
   const eye=input.enemyWeakPoint;
   const target=eye?weakPointTarget(s,eye):undefined;
   const eyeOpen=eye&&weakPointOpen(s,eye);
   const hitEye=eyeOpen&&target&&sweptHit(fromX,fromY,p,target);
   const hitBody=insideTarget(p,{x:s.enemyX,y:s.enemyY-c.hitbox.height/2,rx:c.hitbox.width/2+p.radius,ry:c.hitbox.height/2+p.radius});
   if(hitBody&&chainImmune){result.enemyBlocked=true;continue}
   if(hitEye||(!eye&&hitBody)){
    if(s.time>=s.enemyProtectedUntil){s.enemyHp=Math.max(0,s.enemyHp-p.damage*(hitEye?2:1));s.enemyProtectedUntil=s.time+enemyProtection;result.enemyHit=true}
    continue;
   }
   // An aimed shot may enter the eye opening before it reaches the center of the sprite.
   if(hitBody&&target){
    const timeToEye=p.vx?(target.x-p.x)/p.vx:-1;
    const onCourse=timeToEye>=0&&Math.abs(p.y+p.vy*timeToEye-target.y)<=target.ry+p.radius;
    if(!eyeOpen||!onCourse){result.enemyBlocked=true;continue}
   }
  }
  if(p.side==='enemy'&&insideTarget(p,{x:hero.x,y:hero.y-heroHeight/2,rx:c.sofia.hitbox.width/2+p.radius,ry:heroHeight/2+p.radius})){damageHero(p.damage,p.x-p.vx*.01);continue}kept.push(p);
 }
 s.projectiles=kept;
 if(!chain&&c.attack.type==='contact'&&Math.abs(hero.x-s.enemyX)<(c.hitbox.width+c.sofia.hitbox.width)/2&&(hero.height===undefined?Math.abs(hero.y-s.enemyY)<80:hero.y>s.enemyY-c.hitbox.height&&hero.y-heroHeight<s.enemyY)&&shotReady(s.time,s.lastEnemyShot,c.attack.interval)){s.lastEnemyShot=s.time;damageHero(c.attack.damage,s.enemyX)}
 if(s.enemyHp<=0){s.status='defeated';s.projectiles=[];result.victory=true}else if(s.heroHp<=0){s.status='retry';s.projectiles=[];result.defeat=true}
 return result;
}
