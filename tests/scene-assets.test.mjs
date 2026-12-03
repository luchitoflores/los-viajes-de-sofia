import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {sceneAssetIds,restoreSceneVisuals} from '../src/worlds/scene-assets.ts';
import {parseWorld} from '../src/worlds/schema.ts';
const world=()=>JSON.parse(fs.readFileSync('public/worlds/plato.json','utf8'));
const pack=JSON.parse(fs.readFileSync('public/worlds/plato-visuals.json','utf8'));
test('Cada escena carga sus recursos y excluye los fondos de otras habitaciones y recursos antiguos sin uso',()=>{
 const w=world(),surface=sceneAssetIds(w,null);assert.ok(surface.includes(w.terrain));
 for(const room of Object.values(w.interiors))assert.ok(!surface.includes(room.background));
 for(const id of Object.keys(pack.rooms)){
  const ids=sceneAssetIds(w,id);assert.ok(w.interiors[id].tilemap.assets.every(asset=>ids.includes(asset)));assert.ok(!ids.includes(w.interiors[id].background));
  for(const other of Object.keys(pack.rooms))if(other!==id)assert.ok(!ids.includes(w.interiors[other].background));
  const bytes=ids.reduce((n,id)=>n+fs.statSync('public/'+w.assets[id].src).size,0);
  assert.ok(bytes<12_000_000,`${id}: ${bytes} bytes`);
 }
 assert.ok(sceneAssetIds(w,'fuego').includes('warden'));
});
test('Los borradores con fondos publicados antiguos reciben los tiles sin perder guiones, geometría ni modificaciones propias',()=>{
 const w=world();for(const [id,v] of Object.entries(pack.rooms)){w.assets['old-'+id]={...v.asset,src:v.replaces[0]};w.interiors[id].background='old-'+id;delete w.interiors[id].tilemap;}
 const story=JSON.stringify(w.dialogues),geometry=JSON.stringify(w.interiors.ascenso.regions);
 restoreSceneVisuals(w,pack);parseWorld(w);
 for(const [id,v] of Object.entries(pack.rooms))assert.equal(w.interiors[id].background,v.background);
 assert.equal(JSON.stringify(w.dialogues),story);assert.equal(JSON.stringify(w.interiors.ascenso.regions),geometry);
 w.assets.custom={...w.assets[w.interiors.entrada.background],src:'assets/my-custom-room.png'};w.interiors.entrada.background='custom';
 restoreSceneVisuals(w,pack);assert.equal(w.interiors.entrada.background,'custom');
 const id=pack.rooms.fuego.background;w.assets[id].src='assets/custom-fire.png';restoreSceneVisuals(w,pack);assert.equal(w.assets[id].src,'assets/custom-fire.png');
});
