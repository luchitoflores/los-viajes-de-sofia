import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {generateKenney} from '../frameworks/tiled/src/generator.ts';
import {mapGeometry} from '../frameworks/tiled/src/geometry.ts';
import {zipFiles} from '../frameworks/tiled/src/package.ts';
import {stepPlatforms,platformSettings} from '../frameworks/mecanicas/src/platformer.ts';
const themes=JSON.parse(fs.readFileSync('public/maps/taller/kenney.json','utf8')).themes;
test('Presets Kenney deterministas y con colisiones para tres materiales y hasta cuatro pisos',()=>{
 for(const theme of themes)for(const layout of ['ramps','platforms'])for(const floors of [1,3,4]){
  const settings={theme:theme.id,layout,columns:40,floors,seed:7},map=generateKenney(theme,settings),g=mapGeometry(map);
  assert.deepEqual(map,generateKenney(theme,settings));assert.equal(g.height,1024*floors);assert.ok(map.layers.every(l=>l.visible===true&&l.opacity===1));assert.ok(g.regions.length>30);assert.ok(g.coins.length>0);assert.ok(g.spawn.y<g.height);assert.equal(map.layers.filter(l=>l.name.startsWith('Fondo')).length,3);
 }
 assert.throws(()=>generateKenney(themes[0],{theme:'caverna',layout:'ramps',columns:5,floors:1,seed:7}));
});
test('Sofía camina por las rampas generadas sin salto ni caídas a través de la pendiente',()=>{
 const map=generateKenney(themes[0],{theme:'caverna',layout:'ramps',columns:40,floors:1,seed:9}),g=mapGeometry(map),b={...g.spawn,velocity:0,airborne:false,held:false};let airborne=0;
 for(let n=0;n<1050;n++){stepPlatforms(b,1,false,1/120,g.regions,{...platformSettings,width:g.width,height:g.height});if(b.airborne)airborne++}
 assert.ok(b.x>2400);assert.equal(b.y,576);assert.equal(airborne,0);
});
test('Las cinco copias con rampas separan terreno, fondo y referencias narrativas sin cambiar el mundo',()=>{
 const ids=['entrada','prisioneros','fuego','ascenso','salida'];for(const id of ids){const map=JSON.parse(fs.readFileSync('public/maps/taller/rampas-'+id+'.tmj','utf8')),g=mapGeometry(map);assert.equal(g.width,1280);assert.equal(g.height,720);assert.ok(g.regions.length);assert.ok(map.layers.some(l=>l.name.includes('terreno'))||map.layers.some(l=>l.name.includes('Terreno')));for(const s of map.tilesets)for(const t of s.tiles)assert.ok(fs.existsSync('public/maps/taller/'+t.image))}
 const active=JSON.parse(fs.readFileSync('public/worlds/plato.json','utf8'));assert.equal(active.interiors.ascenso.tilemap.src,'maps/plato/ascenso.tmj');assert.equal(active.interiors.ascenso.height,1536);
});
test('La copia de ascenso con rampas conserva su subida caminando hasta Y=210',()=>{
 const g=mapGeometry(JSON.parse(fs.readFileSync('public/maps/taller/rampas-ascenso.tmj','utf8'))),b={...g.spawn,velocity:0,airborne:false,held:false};for(let n=0;n<490;n++)stepPlatforms(b,1,false,1/120,g.regions,{...platformSettings,width:g.width,height:g.height});assert.ok(b.x>1100);assert.equal(b.y,210);assert.equal(b.airborne,false);
});
test('Los paquetes ZIP escriben directorio y firmas válidas para extraer Tiled sin dependencias',async()=>{
 const bytes=new Uint8Array(await zipFiles([{name:'mapa.tmj',data:new TextEncoder().encode('{"type":"map"}')}]).arrayBuffer());const view=new DataView(bytes.buffer);assert.equal(view.getUint32(0,true),0x04034b50);assert.equal(view.getUint32(bytes.length-22,true),0x06054b50);assert.equal(view.getUint16(bytes.length-14,true),1);
});
