import test from 'node:test';
import assert from 'node:assert/strict';
import { readLocalState, writeLocalState } from '../src/lib/storage.js';

function memoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
  };
}

test('legacy browser history and favorites migrate without deleting the originals', () => {
  const history = [{ id: 'old', expression: '6*7', result: '42', angle: 'DEG' }];
  const favorites = ['circle-area'];
  const storage = memoryStorage({
    'scalar.v1.history': JSON.stringify(history),
    'scalar.v1.favorites': JSON.stringify(favorites),
  });
  assert.deepEqual(readLocalState(storage, 'history', []), history);
  assert.deepEqual(readLocalState(storage, 'favorites', []), favorites);
  writeLocalState(storage, 'history', history);
  writeLocalState(storage, 'favorites', favorites);
  assert.equal(storage.getItem('matplus.v1.history'), JSON.stringify(history));
  assert.equal(storage.getItem('scalar.v1.history'), JSON.stringify(history));
  assert.equal(storage.getItem('matplus.v1.favorites'), JSON.stringify(favorites));
});

test('current values take precedence over legacy values, even when deliberately empty', () => {
  const storage = memoryStorage({
    'scalar.v1.favorites': '["circle-area"]',
    'matplus.v1.favorites': '[]',
  });
  assert.deepEqual(readLocalState(storage, 'favorites', ['default']), []);
});

test('malformed current data can fall back to the intact legacy data', () => {
  const storage = memoryStorage({
    'matplus.v1.history': '{not json',
    'scalar.v1.history': '[{"expression":"2+2","result":"4"}]',
  });
  assert.deepEqual(readLocalState(storage, 'history', []), [{ expression: '2+2', result: '4' }]);
});

test('legacy default graph colors adapt to red OLED without changing expressions', () => {
  const curves = [
    { id: 'f', expression: 'x^2', color: '#319c79', visible: true },
    { id: 'g', expression: 'sin(x)', color: '#dfa06d', visible: false },
    { id: 'custom', expression: 'x', color: '#abcdef', visible: true },
  ];
  const storage = memoryStorage({ 'scalar.v1.functions': JSON.stringify(curves) });
  const migrated = readLocalState(storage, 'functions', []);
  assert.deepEqual(migrated.map(curve => curve.expression), ['x^2', 'sin(x)', 'x']);
  assert.deepEqual(migrated.map(curve => curve.color), ['#ef7487', '#e8c2a4', '#abcdef']);
  assert.equal(migrated[1].visible, false);
});

test('unavailable browser storage falls back without throwing', () => {
  const storage = {
    getItem() { throw new Error('storage disabled'); },
    setItem() { throw new Error('storage disabled'); },
  };
  assert.deepEqual(readLocalState(storage, 'history', []), []);
  assert.doesNotThrow(() => writeLocalState(storage, 'history', []));
});


test('previous MaT+ graph defaults also update to the red palette', () => {
  const storage = memoryStorage({
    'matplus.v1.functions': JSON.stringify([
      { id: 'f', expression: 'x', color: '#a9ed99' },
      { id: 'g', expression: 'x^2', color: '#f2a477' },
    ]),
  });
  assert.deepEqual(readLocalState(storage, 'functions', []).map(c => c.color), ['#ef7487', '#e8c2a4']);
});
