const fs = require('fs'), path = require('path');
const base = path.resolve(__dirname, '..');
const destination = process.env.SOFIA_PUBLICATION_DESTINATION ? path.resolve(process.env.SOFIA_PUBLICATION_DESTINATION) : path.join(base, 'publicacion');
fs.mkdirSync(destination, {recursive:true});
for (const file of fs.readdirSync(base, {withFileTypes:true})) {
 if (file.isFile() && /\.(json|md)$/.test(file.name)) fs.copyFileSync(path.join(base,file.name),path.join(destination,file.name));
}
for(const name of ['assets','dialogues','motor','licencias','mapas']) {
 const from=path.join(base,name),to=path.join(destination,name);
 if(fs.existsSync(from)&&(!fs.existsSync(to)||fs.realpathSync(from)!==fs.realpathSync(to)))fs.cpSync(from,to,{recursive:true,dereference:true});
}
// Keep the authoring helpers with the downloadable project, without caches or exports.
const helpers=path.join(base,'herramientas'),publishedHelpers=path.join(destination,'herramientas');
fs.mkdirSync(publishedHelpers,{recursive:true});
for(const file of fs.readdirSync(helpers,{withFileTypes:true}))if(file.isFile()&&/\.(py|ps1|cjs|cmd)$/.test(file.name))fs.copyFileSync(path.join(helpers,file.name),path.join(publishedHelpers,file.name));
console.log('Publicación preparada desde sofia_gdevelop; archivos y exportaciones históricas excluidos.');
