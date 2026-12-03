const fs=require('fs'),path=require('path');
const source=path.resolve(__dirname,'../../sofia_gdevelop/herramientas/preparar-publicacion.cjs');
// La autoría externa solo se incorpora explícitamente, nunca durante una compilación.
if(process.argv.includes('--desde-autoria')&&fs.existsSync(source)) {
 const previous=process.env.SOFIA_PUBLICATION_DESTINATION;
 process.env.SOFIA_PUBLICATION_DESTINATION=path.resolve(__dirname,'../public/lab/gdevelop');
 try { require(source); }
 finally { if(previous===undefined)delete process.env.SOFIA_PUBLICATION_DESTINATION;else process.env.SOFIA_PUBLICATION_DESTINATION=previous; }
} else console.log('Se utilizan los archivos de GDevelop incluidos en el repositorio.');
