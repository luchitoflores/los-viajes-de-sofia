import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base=new URL('../public/lab/gdevelop/',import.meta.url);
const p=JSON.parse(fs.readFileSync(new URL('plantilla-sofia.json',base),'utf8'));
const walk=es=>es.flatMap(e=>[e,...walk(e.events??[])]);
test('Consolidated project preserves worlds, nine samples and working mechanics',()=>{
 const names=p.layouts.map(s=>s.name);assert.equal(new Set(names).size,names.length);
 assert.equal(p.firstLayout,'Central_Plantilla');
 assert.equal(names.filter(n=>n.startsWith('Propuesta_Platon_')).length,5);
 assert.equal(names.filter(n=>n.startsWith('Kenney_')).length,9);
 for(const name of ['earth','plato','sartre','camus','hegel','kant','heidegger','Laboratorio_Mundo_Sombras','Platon_Kenney_C_Sombras'])assert.ok(names.includes(name),name);
 for(const s of p.layouts)for(const e of walk(s.events)){
  if(e.type==='BuiltinCommonInstructions::Link')assert.ok(p.externalEvents.some(x=>x.name===e.target),e.target);
  for(const a of e.actions??[])if(a.type.value==='Scene'&&a.parameters[1].startsWith('"'))assert.ok(names.includes(JSON.parse(a.parameters[1])),a.parameters[1]);
 }
 for(const r of p.resources.resources)if(r.file&&!r.file.startsWith('http'))assert.ok(fs.existsSync(new URL(r.file,base)),r.file);
 const lab=p.layouts.find(s=>s.name==='Laboratorio_Mundo_Sombras');
 assert.equal(lab.objects.find(o=>o.name==='Sofia').animations.find(a=>a.name==='Climb').directions[0].sprites.length,6);
 assert.ok(p.layoutsFolderStructure.children.some(f=>f.folderName?.startsWith('Archivo')));
});
test('Accidental falls cannot set camera target; first A descent is explicitly allowed',()=>{
 for(const [index,s] of p.layouts.filter(s=>s.name.startsWith('Propuesta_Platon_')).entries()){
  const fall=walk(s.events).find(e=>e.conditions?.some(c=>c.parameters?.[0]==='Sofia.Y()'&&c.parameters[1]==='>')&&e.actions?.some(a=>a.parameters?.[0]==='CameraSueloY'));
  assert.ok(fall,s.name);
  assert.ok(fall.conditions.some(c=>c.parameters?.[0]==='DescensoInicialTerminado'&&c.parameters[2]===(index===0?'0':'-1')));
  assert.ok(walk(s.events).some(e=>e.conditions?.some(c=>c.type.value==='PlatformBehavior::IsOnFloor')&&e.actions?.some(a=>a.parameters?.[0]==='DescensoInicialTerminado'&&a.parameters[2]==='1')));
 }
});
