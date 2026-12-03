import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stepPlatforms,platformSettings,platformCamera} from '../frameworks/mecanicas/src/platformer.ts';
import {tiledPlacements} from '../src/maps/tiled.ts';
import {freshProgress,restoreProgress} from '../src/engine/progression.ts';
import {parseWorld} from '../src/worlds/schema.ts';
const world=()=>parseWorld(JSON.parse(fs.readFileSync('public/worlds/plato.json','utf8')));
const settings={...platformSettings,width:2560,height:1728};
const body=(x,y)=>({x,y,velocity:0,airborne:false,held:false});
test('La caída original baja desde arriba y aterriza en el piso real sin rebote',()=>{
 const r=world().interiors.entrada,s={...body(320,32),airborne:true};let top=s.y,frames=0;
 while(s.airborne&&frames++<240){stepPlatforms(s,0,false,1/60,r.regions,{...settings,...r.tilemap});top=Math.min(top,s.y)}
 assert.equal(s.y,1536);assert.equal(s.velocity,0);assert.ok(frames<120);assert.ok(s.y-top>1400);
});
test('Los saltos alcanzan plataformas originales y requieren soltar la tecla antes de repetir',()=>{
 const r=world().interiors.ascenso,s=body(232,1344),c={...settings,...r.tilemap,height:r.height};let apex=s.y;
 for(let i=0;i<70;i++){stepPlatforms(s,1,true,1/120,r.regions,c);apex=Math.min(apex,s.y)}
 for(let i=0;i<100;i++)stepPlatforms(s,0,true,1/120,r.regions,c);
 assert.ok(apex>1035&&apex<1060);assert.equal(s.y,1202);assert.equal(s.airborne,false);
 stepPlatforms(s,0,false,1/60,r.regions,c);stepPlatforms(s,0,true,1/60,r.regions,c);assert.ok(s.airborne);
});
test('Una pared y un techo sólidos frenan el cuerpo; una plataforma permite subir desde debajo',()=>{
 const regions=[{id:'floor',type:'solid',x:0,y:560,w:1000,h:200},{id:'wall',type:'solid',x:200,y:300,w:60,h:260},{id:'ceiling',type:'solid',x:0,y:300,w:180,h:30}];
 const s=body(100,560);for(let i=0;i<100;i++)stepPlatforms(s,1,false,1/120,regions,settings);assert.equal(s.x,179);
 const jump=body(70,560);for(let i=0;i<18;i++)stepPlatforms(jump,0,true,1/120,regions,settings);assert.ok(jump.y>=440);
 const through=body(400,560),oneway=[regions[0],{id:'ledge',type:'floor',x:340,y:400,w:200,h:12,oneWay:true}];
 for(let i=0;i<140;i++)stepPlatforms(through,0,i===0,1/120,oneway,settings);assert.equal(through.y,400);
});
test('La cámara mantiene altura al saltar y no desciende al vacío bajo el mapa',()=>{
 const cam={x:0,y:0},hero={...body(640,400),airborne:true};platformCamera(cam,hero,560,{width:1280,height:720},{width:2560,height:1536,floor:1344},.05);assert.equal(cam.y,0);
 hero.y=3000;for(let i=0;i<100;i++)platformCamera(cam,hero,1344,{width:1280,height:720},{width:2560,height:1536,floor:1344},.05);assert.ok(cam.y<=784);
});
test('Los cinco mapas Tiled conservan tamaños, monedas, capas y animación de fuego',()=>{
 const w=world();let coins=0;
 for(const [id,room] of Object.entries(w.interiors)){if(!room.tilemap)continue;const m=JSON.parse(fs.readFileSync('public/'+room.tilemap.src,'utf8'));assert.equal(m.width*m.tilewidth,room.width);assert.equal(m.height*m.tileheight,room.height);const placements=tiledPlacements(m);assert.ok(placements.some(p=>p.px<1));assert.ok(placements.some(p=>p.px===1));assert.ok(room.regions.length<200);coins+=room.items.filter(i=>i.collectOnTouch).length;if(id==='fuego')assert.ok(placements.some(p=>p.frames?.length>=4));}
 assert.equal(coins,21);assert.equal(w.interiors.entrada.height,1728);assert.equal(w.interiors.ascenso.height,1536);
});
test('Guardar una plataforma alta conserva X/Y; una partida previa conserva historia y migra a una aparición segura',()=>{
 const w=world(),p=freshProgress(w);p.introComplete=true;p.interior='ascenso';p.interiorX=2080;p.interiorY=562;p.flags=['prisionero_liberado'];
 const saved=restoreProgress(w,JSON.parse(JSON.stringify(p)));assert.equal(saved.interiorX,2080);assert.equal(saved.interiorY,562);assert.ok(saved.flags.includes('prisionero_liberado'));
 const old=restoreProgress(w,{introComplete:true,interior:'ascenso',interiorX:1100,flags:['prisionero_liberado']});assert.equal(old.interiorX,w.interiors.ascenso.spawn.x);assert.equal(old.interiorY,w.interiors.ascenso.spawn.y);assert.ok(old.flags.includes('prisionero_liberado'));
});

test('El compañero reproduce los saltos de Sofía hasta la plataforma superior',async()=>{
 const {createTrailFollower,recordTrail,followTrail}=await import('../frameworks/mecanicas/src/platform-follow.ts');
 const r=world().interiors.ascenso,c={...settings,...r.tilemap,height:r.height};const hero=body(128,1344),f=createTrailFollower(hero,1);let clock=0;
 const tick=(axis,pressed)=>{const was=hero.airborne,held=hero.held;clock+=1000/120;stepPlatforms(hero,axis,pressed,1/120,r.regions,c);if(axis||was||hero.airborne||held!==pressed)recordTrail(f,{axis,pressed,dt:1/120,at:clock});followTrail(f,hero,clock,1/120,r.regions,c)};
 for(const [launch,target,y] of [[232,448,1202],[550,768,1074],[870,1088,946],[1190,1408,818],[1510,1728,690],[1830,2048,562],[2150,2370,448]]){
  let guard=0;while(hero.x<launch&&guard++<1000)tick(1,false);tick(1,true);guard=0;while(hero.x<target&&guard++<1000)tick(1,false);guard=0;while(hero.airborne&&guard++<1000)tick(0,false);assert.equal(hero.y,y);for(let n=0;n<42;n++)tick(0,false);
 }
 for(let n=0;n<720;n++)tick(0,false);assert.equal(f.body.y,448);assert.ok(Math.abs(hero.x-f.body.x)<70);
});
