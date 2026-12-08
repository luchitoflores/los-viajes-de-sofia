import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {copyPhaserPublic, RUNTIME_LAB_FILES} from '../scripts/public-runtime.mjs';

test('El build ligero conserva los recursos usados por Phaser sin incluir fuentes de otros motores', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sofia-public-'));
  try {
    const source = path.join(root, 'public');
    const put = (name, value = 'fixture') => {
      const file = path.join(source, name);
      fs.mkdirSync(path.dirname(file), {recursive: true});
      fs.writeFileSync(file, value);
    };
    for (const file of RUNTIME_LAB_FILES) put(file);
    put('worlds/plato.json', '{}');
    put('lab/gdevelop/propuesta-platon-parallax.json', '{}');
    put('lab/godot/project.godot');
    const slim = path.join(root, 'slim');
    copyPhaserPublic(source, slim);
    for (const file of RUNTIME_LAB_FILES) assert.ok(fs.existsSync(path.join(slim, file)));
    assert.ok(fs.existsSync(path.join(slim, 'worlds/plato.json')));
    assert.equal(fs.existsSync(path.join(slim, 'lab/gdevelop/propuesta-platon-parallax.json')), false);
    assert.equal(fs.existsSync(path.join(slim, 'lab/godot/project.godot')), false);
    const full = path.join(root, 'full');
    copyPhaserPublic(source, full, true);
    assert.ok(fs.existsSync(path.join(full, 'lab/gdevelop/propuesta-platon-parallax.json')));
    assert.ok(fs.existsSync(path.join(full, 'lab/godot/project.godot')));
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test('Un recurso de ejecución ausente impide generar un build incompleto', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'sofia-public-'));
  try {
    assert.throws(() => copyPhaserPublic(path.join(root, 'missing'), path.join(root, 'dist')), /Recurso de ejecución ausente/);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
