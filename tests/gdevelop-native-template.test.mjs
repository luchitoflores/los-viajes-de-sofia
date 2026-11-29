import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const base=fileURLToPath(new URL('../public/lab/gdevelop/',import.meta.url));
const project=JSON.parse(fs.readFileSync(path.join(base,'plantilla-plataformas.json'),'utf8'));
function entries(tree,key){return [...(tree?.[key]?[tree[key]]:[]),...(tree?.children??[]).flatMap(t=>entries(t,key))]}
function events(list){return list.flatMap(e=>[e,...events(e.events??[])])}

test('Native template stays editable: no code events, all scene/object folders and links resolve',()=>{
 const globals=project.objects.map(o=>o.name);assert.equal(new Set(globals).size,globals.length);assert.deepEqual(entries(project.objectsFolderStructure,'objectName').sort(),[...globals].sort());
 const scenes=project.layouts.map(s=>s.name),sheets=new Set(project.externalEvents.map(s=>s.name));
 assert.equal(new Set(scenes).size,scenes.length);
 assert.deepEqual(entries(project.layoutsFolderStructure,'itemName').sort(),[...scenes].sort());
 for(const s of project.layouts){
  const names=s.objects.map(o=>o.name);assert.equal(new Set(names).size,names.length,s.name);
  assert.deepEqual(entries(s.objectsFolderStructure,'objectName').sort(),[...names].sort(),s.name);
  for(const i of s.instances)assert.ok(names.includes(i.name)||globals.includes(i.name),`${s.name}: unknown instance ${i.name}`);
 }
 for(const e of events([...project.layouts.flatMap(s=>s.events),...project.externalEvents.flatMap(s=>s.events)])){
  assert.notEqual(e.type,'BuiltinCommonInstructions::JsCode','Use native events for the autonomous template');
  if(e.type==='BuiltinCommonInstructions::Link')assert.ok(sheets.has(e.target),`Missing shared sheet ${e.target}`);
 }
});

test('Native artwork resolves locally and decorative parallax never becomes a physical obstacle',()=>{
 const resources=new Map(project.resources.resources.map(r=>[r.name,r]));
 for(const r of resources.values())if(r.file&&!/^https?:/.test(r.file))assert.ok(fs.existsSync(path.join(base,r.file)),`Missing resource ${r.file}`);
 for(const s of project.layouts){
  const objects=new Map([...project.objects,...s.objects].map(o=>[o.name,o]));
  for(const o of s.objects)for(const a of o.animations??[])for(const d of a.directions)for(const f of d.sprites)assert.ok(resources.has(f.image),`${s.name}/${o.name}: unregistered image ${f.image}`);
  for(const i of s.instances.filter(i=>['FondoLejano','FondoMedio','PrimerPlano'].includes(i.layer)))assert.ok(!objects.get(i.name).behaviors.some(b=>b.type.startsWith('PlatformBehavior::')),`${s.name}/${i.name}: decorative art blocks the player`);
 }
});


test('All supplied material variants are reusable native global tiles and the themed labs preserve collisions',()=>{
 const catalog=JSON.parse(fs.readFileSync(path.join(base,'assets/biblioteca-texturas/catalogo.json'),'utf8'));
 assert.equal(catalog.length,458);assert.equal(new Set(catalog.map(r=>r.category)).size,50);
 const objects=new Map(project.objects.map(o=>[o.name,o]));
 for(const r of catalog){const o=objects.get(r.object);assert.ok(o,r.object);assert.equal(o.type,'TiledSpriteObject::TiledSprite');assert.equal(o.texture,r.tileFile);assert.equal(o.behaviors.length,0);assert.ok(fs.existsSync(path.join(base,r.file)))}
 for(const theme of ['Caverna','Exterior','Rio','Sombras','Fuego']){const s=project.layouts.find(s=>s.name==='Laboratorio_Texturas_'+theme);assert.ok(s);const floor=s.objects.find(o=>o.name==='SueloTexturado');assert.equal(floor.type,'TiledSpriteObject::TiledSprite');assert.equal(floor.behaviors[0].platformType,'NormalPlatform');assert.equal(s.objects.find(o=>o.name==='PlataformaTexturada').behaviors[0].platformType,'Jumpthru')}
 const sphere=project.layouts.find(s=>s.name==='Laboratorio_Planeta_Texturas').objects.find(o=>o.name==='Planeta');assert.equal(sphere.animations.length,4);
 const gallery=project.layouts.find(s=>s.name==='Catalogo_Texturas');assert.equal(gallery.instances.filter(i=>i.name.startsWith('Vista_Textura_')).length,458);
});


test('Five Kenney levels use their own new environment assets, tile geometry and native goals',()=>{
 const names=['Kenney_01_Bosque','Kenney_02_Rio','Kenney_03_Desierto','Kenney_04_Caverna','Kenney_05_Lava'];const paths=[];
 for(const name of names){const s=project.layouts.find(s=>s.name===name);assert.ok(s,name);assert.ok(s.instances.filter(i=>i.name.startsWith('Terreno_')).length>40);assert.ok(s.objects.find(o=>o.name==='MetaKenney'));for(const o of s.objects){if(o.name==='Sofia')continue;for(const a of o.animations??[])for(const d of a.directions)for(const f of d.sprites)assert.ok(f.image.startsWith('assets/kenney/'),name+'/'+o.name);if(o.texture)assert.ok(o.texture.startsWith('assets/kenney/'),name+'/'+o.name)}paths.push(JSON.stringify(s.instances.filter(i=>i.name.startsWith('Terreno_')).map(i=>[i.x,i.y])))}
 assert.equal(new Set(paths).size,5,'Each level needs a different layout');
 const cave=project.layouts.find(s=>s.name===names[3]);assert.ok(cave.objects.find(o=>o.name==='EscaleraKenney').behaviors.some(b=>b.platformType==='Ladder'));assert.ok(cave.objects.find(o=>o.name==='LlaveKenney'));
 const desert=project.layouts.find(s=>s.name===names[2]);assert.ok(desert.objects.find(o=>o.name==='RampaSubida').animations[0].directions[0].sprites[0].customCollisionMask[0].length===3);
 assert.ok(fs.existsSync(path.join(base,'assets/kenney/LICENSE-platformer.txt')));assert.ok(fs.existsSync(path.join(base,'assets/kenney/LICENSE-background-elements.txt')));
});


test('The standalone Kenney project opens only the five new levels with a compact resource set',()=>{
 const compact=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));assert.equal(compact.layouts.length,5);assert.equal(compact.objects.length,0);assert.ok(compact.resources.resources.length<125);const names=new Set(compact.layouts.map(s=>s.name));
 for(const s of compact.layouts){assert.ok(s.name.startsWith('Kenney_'));for(const e of events(s.events))for(const a of e.actions??[])if(a.type.value==='Scene')assert.ok(names.has(JSON.parse(a.parameters[1])),a.parameters[1])}
 for(const r of compact.resources.resources)assert.ok(fs.existsSync(path.join(base,r.file)),r.file);
});


test('Crystal cave has a genuine vertical entry, independent parallax and unchanged native route',()=>{
 const compact=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));
 const c=compact.layouts.find(s=>s.name==='Kenney_04_Caverna'); const hero=c.instances.find(i=>i.name==='Sofia');
 assert.equal(hero.y,32); assert.equal(c.variables.find(v=>v.name==='AltoMundo').value,2112);
 assert.ok(c.instances.filter(i=>i.name==='Terreno_center'&&i.y<1536).length>=40);
 assert.ok(c.instances.some(i=>i.layer==='PrimerPlano'&&i.name.startsWith('SiluetaCaverna')));
 for(const n of ['Cielo','ParedInterior','FondoCercanoCaverna'])assert.ok(c.objects.find(o=>o.name===n).animations[0].directions[0].sprites[0].image.startsWith('assets/caverna-cristal/'));
 assert.ok(c.instances.some(i=>i.name==='EscaleraKenney'&&i.y===1376));
 assert.ok(c.instances.some(i=>i.name==='LlaveKenney'&&i.y===1456));
});
