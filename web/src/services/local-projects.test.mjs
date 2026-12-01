import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { fromExample } from './data-api.ts';
import {
  saveProject,
  listProjects,
  removeProject,
  PROJECTS_STORAGE_KEY,
  ProjectStorageError,
} from './local-projects.ts';

const cache = JSON.parse(
  readFileSync(
    new URL('../../../api/cache/recommendations.json', import.meta.url),
    'utf8',
  ),
);
const entry = cache.entries[0];
const form = { ...fromExample(entry), clientName: 'Client fictif' };
const result = {
  ...entry.response,
  provenance: {
    source: 'cache',
    generated_at: entry.generated_at,
    versions: cache.versions,
  },
};
function memory() {
  const values = new Map();
  let writes = 0;
  return {
    values,
    get writes() {
      return writes;
    },
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      writes++;
      values.set(key, value);
    },
  };
}

test('enregistre un snapshot versionné complet et le retrouve dans une nouvelle lecture', () => {
  const storage = memory();
  assert.deepEqual(listProjects(storage), []);
  const mutableForm = globalThis.structuredClone(form);
  const mutableResult = globalThis.structuredClone(result);
  const saved = saveProject(mutableForm, mutableResult, storage);
  assert.equal(saved.duplicate, false);
  assert.match(saved.project.id, /^[a-f0-9-]{36}$/);
  assert.ok(Number.isFinite(Date.parse(saved.project.savedAt)));
  assert.deepEqual(listProjects(storage), [saved.project]);
  assert.deepEqual(saved.project.form, form);
  assert.deepEqual(saved.project.result, result);
  assert.equal(JSON.parse(storage.values.get(PROJECTS_STORAGE_KEY)).version, 1);
  mutableResult.recommendation.product.name = 'Changé après la sauvegarde';
  mutableForm.brief = 'Brief modifié après la sauvegarde';
  assert.equal(listProjects(storage)[0].form.brief, form.brief);
  assert.equal(
    listProjects(storage)[0].result.recommendation.product.name,
    result.recommendation.product.name,
  );
});

test('évite les doublons malgré l’ordre des propriétés et la date de réception', () => {
  const storage = memory();
  const first = saveProject(form, result, storage);
  const duplicate = saveProject(
    {
      ...form,
      preferences: Object.fromEntries(
        Object.entries(form.preferences).reverse(),
      ),
    },
    {
      ...result,
      provenance: {
        ...result.provenance,
        generated_at: '2026-12-01T12:00:00Z',
      },
    },
    storage,
  );
  assert.equal(duplicate.duplicate, true);
  assert.equal(duplicate.project.id, first.project.id);
  assert.equal(storage.writes, 1);
  saveProject({ ...form, clientName: 'Autre client fictif' }, result, storage);
  assert.equal(listProjects(storage).length, 2);
});

test('trie les projets du plus récent au plus ancien et supprime seulement l’identifiant demandé', () => {
  const storage = memory();
  const a = saveProject(form, result, storage).project;
  const b = saveProject(
    { ...form, brief: 'Un autre besoin' },
    result,
    storage,
  ).project;
  a.savedAt = '2026-11-01T10:00:00Z';
  b.savedAt = '2026-12-01T10:00:00Z';
  storage.values.set(
    PROJECTS_STORAGE_KEY,
    JSON.stringify({ version: 1, projects: [a, b] }),
  );
  assert.deepEqual(
    listProjects(storage).map((project) => project.id),
    [b.id, a.id],
  );
  const deleted = removeProject(b.id, storage);
  assert.equal(deleted.removed, true);
  assert.deepEqual(
    deleted.projects.map((project) => project.id),
    [a.id],
  );
  assert.deepEqual(
    listProjects(storage).map((project) => project.id),
    [a.id],
  );
  assert.equal(removeProject(b.id, storage).removed, false);
});

test('préserve les données illisibles, les versions inconnues et les snapshots invalides', () => {
  for (const raw of [
    '{',
    JSON.stringify({ version: 2, projects: [] }),
    JSON.stringify({ version: 1, projects: [{}] }),
  ]) {
    const storage = memory();
    storage.values.set(PROJECTS_STORAGE_KEY, raw);
    assert.throws(
      () => listProjects(storage),
      (error) =>
        error instanceof ProjectStorageError && error.code === 'invalid',
    );
    assert.throws(
      () => saveProject(form, result, storage),
      ProjectStorageError,
    );
    assert.throws(() => removeProject('inconnu', storage), ProjectStorageError);
    assert.equal(storage.values.get(PROJECTS_STORAGE_KEY), raw);
    assert.equal(storage.writes, 0);
  }
});

test('signale un stockage inaccessible et un quota plein sans annoncer ni perdre une sauvegarde', () => {
  const inaccessible = {
    getItem: () => {
      throw new Error('bloqué');
    },
    setItem: () => {
      throw new Error('bloqué');
    },
  };
  assert.throws(
    () => listProjects(inaccessible),
    (error) => error.code === 'unavailable',
  );
  const storage = memory();
  const saved = saveProject(form, result, storage).project;
  const raw = storage.values.get(PROJECTS_STORAGE_KEY);
  const full = {
    getItem: storage.getItem,
    setItem: () => {
      const error = new Error('plein');
      error.name = 'QuotaExceededError';
      throw error;
    },
  };
  assert.throws(
    () => saveProject({ ...form, clientName: 'Autre client' }, result, full),
    (error) => error.code === 'quota',
  );
  assert.throws(
    () => removeProject(saved.id, full),
    (error) => error.code === 'quota',
  );
  assert.equal(storage.values.get(PROJECTS_STORAGE_KEY), raw);
  const blockedWrite = {
    getItem: () => null,
    setItem: () => {
      throw new Error('bloqué');
    },
  };
  assert.throws(
    () => saveProject(form, result, blockedWrite),
    (error) => error.code === 'unavailable',
  );
});

test('refuse une absence de résultat et un produit incompatible avant toute écriture', () => {
  const storage = memory();
  assert.throws(() =>
    saveProject(
      form,
      {
        status: 'cache_miss',
        recommendation: null,
        message: 'Inconnu',
        examples: [],
      },
      storage,
    ),
  );
  assert.throws(() =>
    saveProject(
      form,
      {
        ...result,
        recommendation: {
          ...result.recommendation,
          product: { ...result.recommendation.product, product_type: 'arome' },
        },
      },
      storage,
    ),
  );
  assert.equal(storage.writes, 0);
});

test('gère le refus d’accès à localStorage par le navigateur', () => {
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    'localStorage',
  );
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get: () => {
      throw new Error('SecurityError');
    },
  });
  try {
    assert.throws(
      () => listProjects(),
      (error) =>
        error instanceof ProjectStorageError && error.code === 'unavailable',
    );
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, 'localStorage', descriptor);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});
