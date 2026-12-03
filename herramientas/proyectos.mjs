import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const catalog=JSON.parse(fs.readFileSync(path.join(root,'proyectos/catalogo.json'),'utf8'));
const check=process.argv.includes('--check');
let missing=0;
for(const group of ['projects','frameworks','playgrounds'])for(const item of catalog[group]){
 const entry=path.resolve(root,item.entry);
 if(!entry.startsWith(root+path.sep)||!fs.existsSync(entry)){console.error('Entrada ausente: '+item.id+' '+item.entry);missing++;}
 else if(!check)console.log(`${group} · ${item.id}${item.scene?' / '+item.scene:''}: ${entry}`);
}
for(const entry of Object.values(catalog.content))if(!fs.existsSync(path.resolve(root,entry))){console.error('Fuente ausente: '+entry);missing++;}
if(missing)process.exitCode=1;else if(check)console.log('Proyectos, frameworks, probadores y fuentes: rutas verificadas.');
