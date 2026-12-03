import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'recursos/catalogo-compartido.json'),'utf8'));
const mode=process.argv[2]||'prepare';
if(!['prepare','check','list'].includes(mode))throw Error('Uso: node herramientas/recursos-compartidos.mjs prepare|check|list');
const stateDir=path.join(root,'.sofia-auditoria');
const stateFile=path.join(stateDir,'recursos-compartidos-estado.json');
const state=fs.existsSync(stateFile)?JSON.parse(fs.readFileSync(stateFile,'utf8')):{};
function resolve(p){if(typeof p!=='string'||path.isAbsolute(p)||p.split('/').some(x=>x==='..'||x==='.'||!x))throw Error('Ruta no segura: '+p);const r=path.resolve(root,p);if(!r.startsWith(root+path.sep))throw Error('Ruta fuera del proyecto: '+p);return r}
function hash(p){const bytes=fs.readFileSync(p);return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}
const all=new Set(),sources=new Set(),pending=[],errors=[];
for(const group of manifest.groups){if(sources.has(group.canonical)||all.has(group.canonical))throw Error('Fuente repetida: '+group.canonical);sources.add(group.canonical);all.add(group.canonical);for(const alias of group.aliases){if(all.has(alias))throw Error('Ruta repetida: '+alias);all.add(alias)}}
if(mode==='list'){for(const group of manifest.groups)console.log(group.canonical+'\n  '+group.aliases.join('\n  '));process.exit(0)}
for(const group of manifest.groups){
 const src=resolve(group.canonical);
 if(!fs.existsSync(src)||!fs.lstatSync(src).isFile()){errors.push('Fuente ausente o inválida: '+group.canonical);continue}
 const current=hash(src);
 for(const alias of group.aliases){
  const dest=resolve(alias);
  if(!fs.existsSync(dest)){pending.push({src,dest,alias,current,missing:true});continue}
  if(!fs.lstatSync(dest).isFile()){errors.push('Ruta derivada no es archivo: '+alias);continue}
  const existing=hash(dest);
  if(existing===current){if(mode==='prepare')state[alias]=current;continue}
  if(existing===state[alias]||existing===group.gitBlob){pending.push({src,dest,alias,current,existing,missing:false});continue}
  errors.push('Cambio local no reconocido en '+alias+'; conservarlo y comparar/promover manualmente a '+group.canonical);
 }
}
if(errors.length){console.error(errors.join('\n'));console.error('No se han escrito recursos.');process.exit(1)}
if(mode==='check'){if(pending.length){console.error(pending.map(p=>'Falta o requiere actualización: '+p.alias).join('\n'));process.exit(1)}console.log('Rutas derivadas verificadas: '+(all.size-sources.size));process.exit(0)}
for(const p of pending){
 if(hash(p.src)!==p.current)throw Error('La fuente cambió: '+p.src);
 if(p.missing&&fs.existsSync(p.dest)||!p.missing&&(!fs.existsSync(p.dest)||hash(p.dest)!==p.existing))throw Error('La ruta cambió durante la preparación: '+p.alias);
 fs.mkdirSync(path.dirname(p.dest),{recursive:true});
 if(p.missing)fs.copyFileSync(p.src,p.dest,fs.constants.COPYFILE_EXCL);else fs.copyFileSync(p.src,p.dest);
 if(hash(p.dest)!==p.current)throw Error('Copia no coincide: '+p.alias);
 state[p.alias]=p.current;
}
fs.mkdirSync(stateDir,{recursive:true});fs.writeFileSync(stateFile,JSON.stringify(state,null,2)+'\n');
console.log('Recursos preparados: '+pending.length+'; rutas derivadas: '+(all.size-sources.size)+'; fuentes únicas compartidas: '+sources.size);
