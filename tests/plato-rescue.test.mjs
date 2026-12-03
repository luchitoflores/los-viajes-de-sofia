import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {parseWorld} from '../src/worlds/schema.ts';import {restorePlatoRescue} from '../src/worlds/plato-rescue.ts';
import {freshProgress,restoreProgress,reward,gate} from '../src/engine/progression.ts';import {syncInventoryFlags,ownsItem} from '../src/worlds/inventory-operations.ts';
import {stepInteriorJump} from '../src/gameplay/interior-jump.ts';
const world=()=>parseWorld(JSON.parse(fs.readFileSync('public/worlds/plato.json','utf8'))),pack=()=>JSON.parse(fs.readFileSync('public/worlds/plato-combat.json','utf8')).rescue;
test('Conversation explains shadows but only victory gives the persistent key; consent remains required',()=>{
 const w=world(),p=freshProgress(w);p.introComplete=true;p.interior='fuego';reward(p,w.dialogues['encapuchado-inicio'].reward);assert.ok(p.flags.includes('sombras_comprendidas'));assert.ok(!ownsItem(w,p,'llave-caverna'));assert.ok(!restoreProgress(w,p).flags.includes('encapuchado_vencido'));
 reward(p,w.interiors.fuego.encounters[0].reward);syncInventoryFlags(w,p);assert.ok(ownsItem(w,p,'llave-caverna'));assert.equal(gate(w,p,'liberar-cadenas').allowed,false);reward(p,{flags:['prisionero_acepta']});assert.equal(gate(w,p,'liberar-cadenas').allowed,true);assert.ok(ownsItem(w,restoreProgress(w,p),'llave-caverna'));assert.equal(w.interiors.fuego.encounters[0].trigger,'interact');
 assert.ok(!w.interiors.fuego.items.some(i=>['objeto-fuego','objeto-caballo','objeto-figura','muro-proyeccion'].includes(i.id)));
});
test('Older drafts migrate once, preserving geometry and unrelated author text; defeated saves receive their key',()=>{
 const old=world();delete old.storyFlags.llave_caverna_obtenida;old.interiors.fuego.regions[0].h=37;old.dialogues.companero.nodes[old.dialogues.companero.start].text='Texto del autor';const n=parseWorld(restorePlatoRescue(old,pack()));assert.equal(n.interiors.fuego.regions[0].h,37);assert.equal(n.dialogues.companero.nodes[n.dialogues.companero.start].text,'Texto del autor');assert.equal(restorePlatoRescue(n,pack()),n);
 const p=restoreProgress(n,{flags:['encapuchado_vencido'],combats:{'caverna-encapuchado':{state:'defeated',attempts:1}}});assert.ok(ownsItem(n,p,'llave-caverna'));assert.ok(p.flags.includes('llave_caverna_obtenida'));
});
test('Authored entrance fall lands without bouncing and the only early return is a portal',()=>{
 const w=parseWorld(JSON.parse(fs.readFileSync('art-source/variantes/platon-rampas-2026-12-02/plato.json','utf8'))),i=w.interiors.entrada,s={airborne:true,y:i.floor-i.entryFall.height,velocity:0,held:false};let previous=s.y;for(let k=0;k<150;k++){stepInteriorJump(s,false,i.floor,1/60,158);assert.ok(s.y>=previous);previous=s.y}assert.equal(s.y,i.floor);assert.equal(s.airborne,false);assert.equal(i.items.find(x=>x.id==='entrada-planeta').asset,'surface-portal');assert.ok(!i.regions.some(r=>r.type==='stairs'));
 for(const mutate of [x=>x.interiors.entrada.entryFall.height=900,x=>x.interiors.fuego.encounters[0].reward.items=['missing'],x=>x.interiors.fuego.encounters[0].trigger='automatic-unknown']){const x=JSON.parse(fs.readFileSync('art-source/variantes/platon-rampas-2026-12-02/plato.json','utf8'));mutate(x);assert.throws(()=>parseWorld(x))}
});
