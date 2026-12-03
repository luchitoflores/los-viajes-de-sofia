import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {createInteriorJump as shared} from '../frameworks/mecanicas/src/interior-jump.ts';
import {createInteriorJump as compatible} from '../src/gameplay/interior-jump.ts';

test('La ruta compatible conserva la misma implementación compartida',()=>{
 assert.equal(shared,compatible);
 for(const name of fs.readdirSync('frameworks/mecanicas/src')){
  const text=fs.readFileSync('frameworks/mecanicas/src/'+name,'utf8');
  assert.doesNotMatch(text,/from ['"](?:phaser|.*src\/engine)/);
 }
});
test('La variante de rampas respaldada conserva geometría y fuentes comprobables',()=>{
 const w=JSON.parse(fs.readFileSync('art-source/variantes/platon-rampas-2026-12-02/plato.json','utf8'));
 const m=JSON.parse(fs.readFileSync('public/assets/compartidos/platon/fuentes.json','utf8'));
 for(const [id,room] of Object.entries(m.rooms)){
  const r=w.interiors[id];assert.deepEqual(r.regions,room.regions);assert.equal(r.floor,room.floor);
  const a=w.assets[r.background],bytes=fs.readFileSync('public/'+a.src);
  assert.equal(bytes.readUInt32BE(16),r.width);assert.equal(bytes.readUInt32BE(20),r.viewport.height);
 }
 for(const [file,hash] of Object.entries(m.sources))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,'Regenerar fondos tras cambiar '+file);
});
