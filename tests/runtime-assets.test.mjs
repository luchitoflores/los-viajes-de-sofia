import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runtimeAssetUrl} from '../src/engine/runtime-assets.ts';
test('Los derivados de ejecución reducen bytes conservando originales y URLs de autoría propias',()=>{
 const manifest=JSON.parse(fs.readFileSync('public/assets/runtime-phaser/fuentes.json','utf8'));
 let before=0,after=0;
 for(const r of manifest){assert.ok(fs.existsSync('public/'+r.source));assert.equal(fs.statSync('public/'+r.output).size,r.after);assert.equal(runtimeAssetUrl(r.source),r.output);before+=r.before;after+=r.after;}
 assert.ok(after<before*.3);
 for(const url of ['assets/custom.png','data:image/png;base64,test','https://example.org/custom.png'])assert.equal(runtimeAssetUrl(url),url);
});
