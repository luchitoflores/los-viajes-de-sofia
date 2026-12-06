import {dialoguePlaces} from '../src/worlds/scene-dialogues.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {combatPreset,parseCombatEncounter,createCombat,stepCombat} from '../src/gameplay/combat.ts';
import {parseWorld} from '../src/worlds/schema.ts';
import {freshProgress,restoreProgress,gate} from '../src/engine/progression.ts';
import {restoreCombatContent} from '../src/worlds/combat-compatibility.ts';
const floor={floorAt:()=>560,canMove:()=>true};
const config=()=>structuredClone(combatPreset);
test('Pulse cadence, single impacts, victory and projectile cleanup',()=>{
 const c=config(),s=createCombat(c,true),hero={x:200,y:560,facing:1};let victories=0;
 for(let i=0;i<250;i++){const r=stepCombat(c,s,hero,.02,{attack:true},floor);victories+=Number(r.victory)}
 assert.equal(s.enemyHp,0);assert.equal(s.status,'defeated');assert.equal(victories,1);assert.deepEqual(s.projectiles,[]);
});
test('Pause freezes all damage, timing and projectiles; no attacks before activation',()=>{
 const c=config(),s=createCombat(c),hero={x:200,y:560,facing:1};stepCombat(c,s,hero,1,{attack:true},floor);assert.equal(s.time,0);assert.equal(s.projectiles.length,0);
 s.status='active';stepCombat(c,s,hero,.02,{attack:true},floor);const before=structuredClone(s);for(let i=0;i<100;i++)stepCombat(c,s,hero,.04,{attack:true,paused:true},floor);assert.deepEqual(s,before);
});
test('Slow spheres can defeat Sofia; retry restores health and does not touch learning',()=>{
 const c=config(),s=createCombat(c,true),hero={x:300,y:560,facing:1};for(let i=0;i<1000&&s.status==='active';i++)stepCombat(c,s,hero,.04,{attack:false},floor);
 assert.equal(s.status,'retry');assert.equal(s.heroHp,0);assert.deepEqual(s.projectiles,[]);const retry=createCombat(c,true);assert.equal(retry.heroHp,3);assert.equal(retry.enemyHp,3);
});
test('Contact invulnerability prevents frame damage; patrol and chase respect zone and floor',()=>{
 const c=config();c.attack.type='contact';c.attack.interval=.3;c.behavior='chase';const s=createCombat(c,true),hero={x:465,y:560,facing:1};for(let i=0;i<20;i++)stepCombat(c,s,hero,.02,{attack:false},floor);assert.equal(s.heroHp,2);
 c.attack.type='none';for(let i=0;i<2000;i++)stepCombat(c,s,{x:9999,y:560,facing:-1},.04,{attack:false},{floorAt:x=>560-x/100,canMove:()=>true});assert.ok(s.enemyX<=c.zone.max);assert.equal(s.enemyY,560-s.enemyX/100);
});
test('World encounter references, bounds and presets are validated',()=>{
 const w=JSON.parse(fs.readFileSync('public/worlds/plato.json','utf8'));assert.equal(parseWorld(w).interiors.fuego.encounters.length,1);assert.deepEqual(dialoguePlaces(w).filter(p=>p.trigger==='combat').map(p=>p.scene),['fuego','fuego']);
 for(const change of [c=>c.hp=0,c=>c.zone.max=50000,c=>c.beforeDialogue='missing',c=>c.asset='missing',c=>c.characterId='missing',c=>c.attack.interval=0]){const raw=structuredClone(w);change(raw.interiors.fuego.encounters[0]);assert.throws(()=>parseWorld(raw))}
 for(const c of JSON.parse(fs.readFileSync('public/presets/combat-lab.json','utf8')))assert.ok(parseCombatEncounter(c));
});
test('Investigation gates, migration and defeated saves retain the previous adventure',()=>{
 const w=parseWorld(JSON.parse(fs.readFileSync('public/worlds/plato.json','utf8'))),p=freshProgress(w);p.introComplete=true;assert.equal(gate(w,p,'examinar-fuego').allowed,false);p.flags.push('encapuchado_vencido');assert.equal(gate(w,p,'examinar-fuego').allowed,true);
 p.combats={'caverna-encapuchado':{state:'defeated',attempts:2}};const restored=restoreProgress(w,p);assert.deepEqual(restored.combats,p.combats);assert.ok(!restored.flags.includes('aventura_platon_completada'));
 const old=structuredClone(w);delete old.interiors.fuego.encounters;delete old.dialogues['encapuchado-inicio'];const pack=JSON.parse(fs.readFileSync('public/worlds/plato-combat.json','utf8'));const migrated=restoreCombatContent(old,pack);assert.equal(migrated.interiors.fuego.encounters.length,1);assert.equal(restoreCombatContent(migrated,pack),migrated);migrated.interiors.fuego.encounters=[];assert.equal(restoreCombatContent(migrated,pack).interiors.fuego.encounters.length,0,'An explicitly deleted encounter must not reappear');
 const advanced=restoreProgress(w,{flags:['fuego_observado']});assert.equal(advanced.combats['caverna-encapuchado'].state,'defeated');
});

test('Practice orbs alternate between dodge heights and require distance',()=>{
 const c=config();
 const enemyLanes={high:105,low:43,minDistance:170};
 const run=(hero,seconds)=>{
  const state=createCombat(c,true);
  for(let elapsed=0;elapsed<seconds;elapsed+=.02)stepCombat(c,state,typeof hero==='function'?hero(elapsed):hero,.02,{attack:false,enemyLanes},floor);
  return state;
 };
 const hero={x:220,y:560,facing:1};
 assert.equal(run({...hero,height:118},4).heroHp,2);
 assert.equal(run({...hero,height:86},4).heroHp,3);
 assert.equal(run({...hero,height:86},6.4).heroHp,2);
 assert.equal(run(t=>t<4?{...hero,height:86}:{...hero,y:463,height:118},6.4).heroHp,3);
 assert.equal(run({...hero,x:390,height:118},7).enemyShots,0);
 const first=run({...hero,height:86},2.14).projectiles[0];
 assert.equal(first.lane,'high');
 assert.equal(first.y,455);
 assert.equal(first.vy,0);
});

test('A practice weak point rejects hits to the closed eye and to the body, and accepts an open eye hit',()=>{
 const c=config(),hero={x:200,y:560,facing:1};
 c.attack.type='none';
 const eye={height:69,halfWidth:15,halfHeight:8,cycle:4.8,closedFor:1.7};
 const hit=(time,y)=>{
  const state=createCombat(c,true);
  state.time=time;
  state.projectiles.push({id:1,side:'sofia',x:c.x-45,y,vx:650,vy:0,distance:0,radius:9,range:850,damage:1});
  for(let i=0;i<6;i++)stepCombat(c,state,hero,.02,{attack:false,enemyWeakPoint:eye},floor);
  return state.enemyHp;
 };
 assert.equal(hit(.1,491),3);
 assert.equal(hit(2,521),3);
 assert.equal(hit(2,491),1);
 const fast=createCombat(c,true);
 fast.time=2;
 fast.projectiles.push({id:1,side:'sofia',x:c.x-30,y:491,vx:1800,vy:0,distance:0,radius:9,range:850,damage:1});
 stepCombat(c,fast,hero,.04,{attack:false,enemyWeakPoint:eye},floor);
 assert.equal(fast.enemyHp,1);
 assert.equal(fast.projectiles.length,0);
});

test('A fan launches three projectiles while a low-only pattern stays on the floor lane',()=>{
 const c=config(),hero={x:220,y:560,facing:1};
 const shot=lanes=>{
  const state=createCombat(c,true);
  state.time=c.attack.interval;
  stepCombat(c,state,hero,.02,{attack:false,enemyLanes:{high:108,low:39,minDistance:170,...lanes}},floor);
  return state.projectiles;
 };
 const fan=shot({pattern:['high'],fan:.17});
 assert.equal(fan.length,3);
 assert.ok(fan.every(p=>p.lane==='high'&&p.vx<0));
 assert.ok(fan[0].vy<0&&fan[1].vy===0&&fan[2].vy>0);
 const low=shot({pattern:['low']});
 assert.equal(low.length,1);
 assert.equal(low[0].y,521);
});

test('Practice melee hits in front at short range, respects cadence and cannot bypass stone armor',()=>{
 const c=config(),state=createCombat(c,true);
 c.attack.type='none';
 const swing=(x,facing=1,extra={})=>stepCombat(c,state,{x,y:560,facing},.02,{attack:false,melee:true,...extra},floor);
 assert.equal(swing(384).meleeSwing,true);
 assert.equal(state.enemyHp,1);
 assert.equal(swing(384).meleeSwing,false);
 state.time+=.5;
 swing(384,-1);
 state.time+=.5;
 swing(310);
 state.time+=.5;
 swing(384,1,{enemyWeakPoint:{height:69,halfWidth:17,halfHeight:12,cycle:5.8,closedFor:1.4}});
 assert.equal(state.enemyHp,1);
});

test('An upward fan passes over a grounded crouching actor',()=>{
 const c=config(),state=createCombat(c,true);
 const hero={x:220,y:560,facing:1,height:86};
 const lanes={high:112,low:43,minDistance:170,pattern:['high'],fan:.12,fanUp:true};
 for(let i=0;i<310;i++)stepCombat(c,state,hero,.02,{attack:false,enemyLanes:lanes},floor);
 assert.ok(state.enemyShots>0);
 assert.ok(state.projectiles.every(p=>p.vy<=0));
 assert.equal(state.heroHp,3);
});

test('A three-shot burst uses its short gap before returning to the normal cooldown',()=>{
 const c=config(),state=createCombat(c,true),hero={x:220,y:560,facing:1};
 c.attack.interval=3.4;
 const lanes={high:110,low:42,minDistance:170,pattern:['high','high','low'],burst:{count:3,gap:.32}};
 const launches=[];
 for(let i=0;i<350;i++){
  const before=state.enemyShots;
  stepCombat(c,state,hero,.02,{attack:false,enemyLanes:lanes},floor);
  if(state.enemyShots!==before)launches.push({time:state.time,lane:state.projectiles.at(-1)?.lane});
 }
 assert.deepEqual(launches.map(shot=>shot.lane),['high','high','low']);
 for(let i=1;i<launches.length;i++)assert.ok(Math.abs(launches[i].time-launches[i-1].time-.32)<.021);
});

test('The Chained Shadow blocks frontal fire, winds up its heavy hit and projects one pulse',()=>{
 const c=config(),hero={x:390,y:560,facing:1},s=createCombat(c,true);
 c.attack.type='contact';
 const step=()=>stepCombat(c,s,hero,.02,{attack:false,chainedShadow:true},floor);
 // The heavy hit connects only at its impact frame.
 s.patrol=-1;
 s.time=6.15;
 step();
 assert.equal(s.heroHp,3);
 s.time=6.17;
 step();
 assert.equal(s.heroHp,1);
 s.time=7.01;
 s.projectiles.push({id:1,side:'sofia',x:s.enemyX-20,y:500,vx:500,vy:0,distance:0,radius:9,range:90,damage:1});
 for(let i=0;i<4;i++)step();
 assert.equal(s.enemyHp,3);
 s.time=10.55;
 for(let i=0;i<12;i++)step();
 assert.equal(s.enemyShots,1);
});
