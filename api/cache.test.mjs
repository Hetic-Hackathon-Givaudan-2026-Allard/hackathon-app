import { URL } from 'node:url';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cacheKey, createCache, loadCache } from './recommendation-cache.mjs';
import { generateCache } from './generate-cache.mjs';
import { createApp } from './app.mjs';

const document = JSON.parse(
  readFileSync(new URL('cache/recommendations.json', import.meta.url), 'utf8'),
);
const cases = JSON.parse(
  readFileSync(new URL('cache/cases.json', import.meta.url), 'utf8'),
);
const { versions } = document;
const entry = document.entries[0];

test('la clé normalise la casse, les espaces et l’ordre JSON, sans ignorer les paramètres ni les versions', () => {
  const request = entry.request;
  const key = cacheKey(request, versions);
  assert.equal(
    cacheKey(
      {
        ...request,
        brief: `  ${request.brief.toUpperCase().replaceAll(' ', '  ')}  `,
      },
      versions,
    ),
    key,
  );
  assert.equal(
    cacheKey(
      {
        ...request,
        preferences: Object.fromEntries(
          Object.entries(request.preferences).reverse(),
        ),
      },
      versions,
    ),
    key,
  );
  for (const axis of Object.keys(request.preferences)) {
    assert.notEqual(
      cacheKey(
        {
          ...request,
          preferences: {
            ...request.preferences,
            [axis]: request.preferences[axis] === 0 ? 1 : 0,
          },
        },
        versions,
      ),
      key,
    );
  }
  for (const changes of [
    { brief: 'Un autre besoin' },
    { region: 'europe' },
    { client_type: 'regional_local' },
    { product_category: 'home_laundry' },
  ]) {
    assert.notEqual(cacheKey({ ...request, ...changes }, versions), key);
  }
  for (const field of ['engine', 'catalog', 'model', 'prompt'])
    assert.notEqual(
      cacheKey(request, { ...versions, [field]: 'nouvelle-version' }),
      key,
    );
  const { region: ignored, ...withoutRegion } = request;
  assert.ok(ignored);
  assert.notEqual(cacheKey(withoutRegion, versions), key);
});

test('le cache livré possède 10 cas cohérents et rejette les clés ou univers corrompus', () => {
  const cache = loadCache(
    new URL('cache/recommendations.json', import.meta.url),
  );
  assert.equal(cache.examples.length, 10);
  const noMatchCache = createCache({
    ...document,
    entries: [
      {
        ...entry,
        response: {
          status: 'no_match',
          recommendation: null,
          message: 'Aucun produit pertinent.',
        },
      },
    ],
  });
  assert.equal(noMatchCache.find(entry.request).response.status, 'no_match');
  assert.equal(
    cache.find(entry.request).response.status,
    entry.response.status,
  );
  assert.equal(
    cache.find({ ...entry.request, brief: 'Une demande inconnue' }),
    undefined,
  );
  assert.throws(
    () =>
      createCache({
        ...document,
        entries: [{ ...entry, key: '0'.repeat(64) }],
      }),
    /Clé/,
  );
  assert.throws(
    () => createCache({ ...document, entries: [entry, entry] }),
    /dupliquée/,
  );
  assert.throws(
    () =>
      createCache({
        ...document,
        entries: [
          {
            ...entry,
            response: {
              ...entry.response,
              recommendation: {
                ...entry.response.recommendation,
                product: {
                  ...entry.response.recommendation.product,
                  product_type: 'arome',
                },
              },
            },
          },
        ],
      }),
    /Univers/,
  );
});

test('la génération conserve le cache existant si une requête échoue ou une réponse est invalide', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'givaudan-cache-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const output = join(directory, 'cache.json');
  const original = 'cache précédent';
  await writeFile(output, original);
  for (const invalid of [
    async () => globalThis.Response.json({}, { status: 503 }),
    async () => globalThis.Response.json({ status: 'success' }),
    async () =>
      globalThis.Response.json({
        ...entry.response,
        provenance: { source: 'mock' },
      }),
  ]) {
    let calls = 0;
    await assert.rejects(
      generateCache({
        url: 'http://data.test',
        cases,
        versions,
        output,
        fetchImpl: async (...args) => {
          calls++;
          if (calls === 2) return invalid(...args);
          return globalThis.Response.json(entry.response);
        },
      }),
    );
    assert.equal(await readFile(output, 'utf8'), original);
  }
  const result = await generateCache({
    url: 'http://data.test',
    cases,
    versions,
    output,
    fetchImpl: async (_url, init) => {
      const request = JSON.parse(init.body);
      return globalThis.Response.json({
        ...entry.response,
        recommendation: {
          ...entry.response.recommendation,
          product: {
            ...entry.response.recommendation.product,
            product_type: request.product_type,
          },
        },
      });
    },
  });
  assert.equal(result.entries.length, 10);
  assert.equal(loadCache(output).examples.length, 10);
  assert.deepEqual(result.review, { data: 'pending', product: 'pending' });
});

test('le mode cache répond sans aucun appel réseau ; miss distinct de no_match et invalidation avant lookup', async (t) => {
  let calls = 0;
  const app = createApp({
    recommendationMode: 'cache',
    recommendationCache: createCache(document),
    fetchImpl: async () => {
      calls++;
      throw new Error();
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(
    () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  );
  const base = `http://127.0.0.1:${server.address().port}`;
  const examples = await (await globalThis.fetch(`${base}/examples`)).json();
  assert.equal(examples.mode, 'cache');
  assert.equal(examples.examples.length, 10);
  const post = (body) =>
    globalThis.fetch(`${base}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  const hit = await post(entry.request);
  assert.equal(hit.status, 200);
  const body = await hit.json();
  assert.deepEqual(body.recommendation, entry.response.recommendation);
  assert.equal(body.provenance.source, 'cache');
  assert.deepEqual(body.provenance.versions, versions);
  const miss = await post({ ...entry.request, brief: 'Une demande inconnue' });
  assert.equal(miss.status, 200);
  assert.equal((await miss.json()).status, 'cache_miss');
  assert.equal((await post({ ...entry.request, preferences: {} })).status, 422);
  assert.equal(calls, 0);
  assert.throws(
    () => createApp({ recommendationMode: 'cache' }),
    /cache valide/,
  );
  assert.throws(
    () => createApp({ recommendationMode: 'inconnu' }),
    /RECOMMENDATION_MODE/,
  );
});
