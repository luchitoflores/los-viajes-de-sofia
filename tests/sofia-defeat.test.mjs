import test from 'node:test';import assert from 'node:assert/strict';
import {SofiaDefeat} from '../src/gameplay/phaser/sofia-defeat.ts';
const sprite=()=>({scene:{anims:{exists:()=>false,create(){}}},anims:{stop(){}},texture:'idle',setAlpha(){return this},setTint(){return this},clearTint(){return this},play(key){this.texture=key;return this},setTexture(key){this.texture=key;return this}});
test('El golpe, la caída y el último fotograma se muestran antes de volver una sola vez al inicio',()=>{
 const hero=sprite(),effect=new SofiaDefeat(hero);let returns=0;effect.begin(()=>returns++);effect.begin(()=>returns+=100);assert.equal(effect.phase,'hurt');assert.equal(hero.texture,'sofia-hurt');
 for(let n=0;n<20;n++)effect.update(.02);assert.equal(effect.phase,'dying');assert.equal(hero.texture,'sofia-defeat');assert.equal(returns,0);
 for(let n=0;n<40;n++)effect.update(.02);assert.equal(effect.phase,'hold');assert.equal(hero.texture,'sofia-defeat-5');assert.equal(returns,0);
 for(let n=0;n<30;n++)effect.update(.02);assert.equal(effect.phase,'ready');assert.equal(returns,1);effect.update(1);assert.equal(returns,1);
});
test('Reiniciar o cambiar de mapa cancela la vuelta pendiente',()=>{const effect=new SofiaDefeat(sprite());let returns=0;effect.begin(()=>returns++);effect.update(.03);effect.cancel();for(let n=0;n<100;n++)effect.update(.04);assert.equal(returns,0);assert.equal(effect.busy,false)});
