import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {generateKenney} from '../frameworks/tiled/src/generator.ts';import {mapGeometry} from '../frameworks/tiled/src/geometry.ts';import {tiledPlacements} from '../frameworks/tiled/src/tiled.ts';import {stepPlatforms,platformSettings} from '../frameworks/mecanicas/src/platformer.ts';import {toTMX,toTSX} from '../frameworks/tiled/src/xml.ts';
const themes=JSON.parse(fs.readFileSync('public/maps/taller/kenney-atlas.json','utf8')).themes;
test('El terreno usa el atlas original compartido, con su margen y separación reales',()=>{
 for(const t of themes){assert.equal(t.atlas.tilewidth,64);assert.equal(t.atlas.spacing,1);assert.equal(t.atlas.columns,18);const m=generateKenney(t,{theme:t.id,layout:'ramps',columns:40,floors:1,seed:7});assert.equal(m.tilesets.filter(s=>s.image).length,1);assert.equal(m.tilesets[0].image,'atlas/spritesheet-tiles-default.png');assert.ok(m.layers.find(l=>l.type==='tilelayer').data.some(g=>g&0x80000000));const placements=tiledPlacements(m);assert.ok(placements.some(p=>p.frame?.w===64));assert.ok(!m.tilesets[0].tiles.some(t=>t.image));}
});
test('Las dos piezas inclinadas del atlas forman rampas continuas sin saltos',()=>{
 const t=themes[0],m=generateKenney(t,{theme:t.id,layout:'ramps',columns:40,floors:1,seed:7}),g=mapGeometry(m),b={...g.spawn,velocity:0,airborne:false,held:false};for(let n=0;n<1050;n++)stepPlatforms(b,1,false,1/120,g.regions,{...platformSettings,width:g.width,height:g.height});assert.ok(b.x>2400);assert.equal(b.y,576);assert.equal(b.airborne,false);
});
test('La exportación usa TMX CSV con TSX externo y un único image source de atlas',()=>{
 const t=themes[0],m=generateKenney(t,{theme:t.id,layout:'platforms',columns:40,floors:3,seed:7}),tsx=toTSX(t.atlas),tmx=toTMX(m,[{firstgid:1,source:'kenney.tsx'}]);assert.match(tmx,/<data encoding="csv">/);assert.match(tmx,/source="kenney.tsx"/);assert.equal((tsx.match(/<image /g)??[]).length,1);assert.match(tsx,/spacing="1"/);assert.match(tsx,/<polygon/);assert.match(tmx,/value="true"/);
});
