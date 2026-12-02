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


test('The standalone Kenney project opens nine visual labs plus five story rooms with a compact resource set',()=>{
 const compact=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));assert.equal(compact.layouts.length,14);assert.equal(compact.objects.length,3);assert.ok(compact.resources.resources.length<200);const names=new Set(compact.layouts.map(s=>s.name));
 for(const s of compact.layouts){assert.ok(s.name.startsWith('Kenney_')||s.name.startsWith('Platon_Kenney_'));for(const e of events(s.events))for(const a of e.actions??[])if(a.type.value==='Scene')assert.ok(names.has(JSON.parse(a.parameters[1])),a.parameters[1])}
 for(const r of compact.resources.resources)assert.ok(fs.existsSync(path.join(base,r.file)),r.file);
});


test('Kenney stone cave has a genuine vertical entry, independent parallax and unchanged native route',()=>{
 const compact=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));
 const c=compact.layouts.find(s=>s.name==='Kenney_04_Caverna'); const hero=c.instances.find(i=>i.name==='Sofia');
 assert.equal(hero.y,32); assert.equal(c.variables.find(v=>v.name==='AltoMundo').value,2112);
 assert.ok(c.instances.filter(i=>i.name==='Terreno_center'&&i.y<1536).length>=40);
 assert.ok(c.instances.some(i=>i.layer==='PrimerPlano'&&i.name.startsWith('SiluetaCaverna')));
 for(const n of ['Cielo','ParedInterior','FondoCercanoCaverna'])assert.ok(c.objects.find(o=>o.name===n).animations[0].directions[0].sprites[0].image.startsWith('assets/kenney-caverna-remastered/'));
 assert.ok(c.instances.some(i=>i.name==='EscaleraKenney'&&i.y===1376));
 assert.ok(c.instances.some(i=>i.name==='LlaveKenney'&&i.y===1456));
});


test('Nine labs expose editable native shadow, trap and themed objects',()=>{
 const p=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));
 for(const s of p.layouts){const names=new Set();const scan=n=>{for(const c of n.children??[]){if(c.objectName)names.add(c.objectName);scan(c)}};scan(s.objectsFolderStructure);for(const o of s.objects)assert.ok(names.has(o.name),s.name+'/'+o.name);for(const e of events(s.events))assert.notEqual(e.type,'BuiltinCommonInstructions::JsCode');}
 const c=p.layouts.find(s=>s.name==='Kenney_04_Caverna');
 for(const n of ['SombraCaballo','SombraSoldado','SombraJarron']){const o=c.objects.find(o=>o.name===n);assert.ok(o);assert.equal(o.behaviors.length,0);assert.ok(c.events.some(e=>(e.actions??[]).some(a=>a.parameters[0]===n&&a.type.value==='SetX')));}
 assert.equal(c.objects.find(o=>o.name==='SombraSoldado').animations[0].directions[0].sprites.length,2);
 for(const n of ['PinchosSuelo','PinchosTecho'])assert.ok(c.events.some(e=>(e.conditions??[]).some(a=>a.type.value==='CollisionNP'&&a.parameters[1]===n)));
 for(const name of ['Kenney_06_Medieval_Sartre','Kenney_07_Industrial_Marx','Kenney_08_Nieve','Kenney_09_Volcan_Subterraneo'])assert.ok(p.layouts.some(s=>s.name===name));
});


test('Plato adventure has five native connected rooms and causal rewards',()=>{
 const p=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));const rooms=p.layouts.filter(s=>s.name.startsWith('Platon_Kenney_'));assert.equal(rooms.length,5);
 for(const s of rooms){for(const e of events(s.events))assert.notEqual(e.type,'BuiltinCommonInstructions::JsCode');assert.ok(s.objects.some(o=>o.name==='TextoDialogo'));assert.ok(s.objects.some(o=>o.name==='ObjetivoAventura'));}
 const acts=s=>[...events(s.events)].flatMap(e=>e.actions??[]);
 assert.ok(acts(rooms[2]).some(a=>a.type.value==='SetNumberVariable'&&a.parameters[0]==='PlatonLlave'&&a.parameters[2]==='1'));
 const release=[...events(rooms[1].events)].filter(e=>(e.actions??[]).some(a=>a.parameters[0]==='PlatonLiberado'&&a.parameters[2]==='1'));assert.ok(release.length>0);
 assert.ok(acts(rooms[4]).some(a=>a.type.value==='SetNumberVariable'&&a.parameters[0]==='PlatonCompletado'&&a.parameters[2]==='1'));
 assert.ok(rooms[0].objects.some(o=>o.name==='ReiniciarAventura'));
 assert.ok(acts(rooms[1]).some(a=>a.parameters[0]==='PlatonDecision'&&a.parameters[2]==='1'));assert.ok(acts(rooms[1]).some(a=>a.parameters[0]==='PlatonDecision'&&a.parameters[2]==='2'));
});


test('Shared controls support up-jump, a real crouch mask and responsive shots',()=>{
 const p=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));
 for(const s of p.layouts){const hero=s.objects.find(o=>o.name==='Sofia');const crouch=hero.animations.find(a=>a.name==='Crouch');assert.ok(crouch,s.name);assert.equal(crouch.directions[0].sprites[0].originPoint.y,304);assert.ok(crouch.directions[0].sprites[0].customCollisionMask[0][0].y>hero.animations[0].directions[0].sprites[0].customCollisionMask[0][0].y);assert.ok(s.objects.some(o=>o.name==='SensorCabeza'));assert.ok(s.objects.some(o=>o.name==='AgacharControl'));assert.ok(s.objects.some(o=>o.name==='ImpactoLuz'));const group=s.events.find(e=>e.name?.startsWith('CONTROLES -'));assert.ok(group);assert.ok([...events(group.events)].some(e=>(e.conditions??[]).some(c=>c.type.value==='KeyPressed'&&c.parameters[1]==='Up')));assert.ok([...events(group.events)].some(e=>(e.conditions??[]).some(c=>c.type.value==='KeyPressed'&&c.parameters[1]==='f')));}
});


test('Health bars share one actor-owned native component with independent links',()=>{
 const p=JSON.parse(fs.readFileSync(path.join(base,'kenney-5-niveles.json'),'utf8'));const renderers=p.externalEvents.filter(e=>e.name==='Componente_Barras_Vida');assert.equal(renderers.length,1);const renderer=renderers[0];assert.deepEqual(p.objects.map(o=>o.name).sort(),['VidaFondo','VidaNumero','VidaRelleno']);assert.ok(renderer.events.some(e=>e.type==='BuiltinCommonInstructions::ForEach'&&e.object==='ActoresConVida'));const data=JSON.stringify(renderer.events);assert.ok(data.includes('LinkedObjects::LinkObjects'));assert.ok(data.includes('VidaMaxima'));assert.ok(!data.includes('VidaCustodio'));assert.ok(!data.includes('"Sofia"'));
 for(const s of p.layouts){assert.equal(s.events.filter(e=>e.type==='BuiltinCommonInstructions::Link'&&e.target===renderer.name).length,1);const group=s.objectsGroups.find(g=>g.name==='ActoresConVida');assert.ok(group.objects.some(o=>o.name==='Sofia'));for(const entry of group.objects){const actor=s.objects.find(o=>o.name===entry.name);for(const n of ['Vida','VidaMaxima','BarraVisible','BarraAncho','BarraAlto','BarraColor','BarraDesplazamientoY'])assert.ok(actor.variables.some(v=>v.name===n),s.name+'/'+entry.name+'/'+n)}assert.ok(s.layers.find(l=>l.name==='BarrasVida').followBaseLayerCamera);}
});
