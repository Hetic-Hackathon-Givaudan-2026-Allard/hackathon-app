import { URL } from 'node:url';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  requestRecommendation,
  toAskRequest,
  fromExample,
  loadExamples,
} from './data-api.ts';

const form = {
  productType: 'parfum',
  brief: 'Un parfum boisé.',
  market: 'Europe',
  clientName: 'Client privé',
  clientType: 'Jeune marque',
  category: 'Parfumerie Fine',
  preferences: {
    gourmand: 0,
    premium: 10,
    naturel: 5,
    audace: 5,
    bien_etre: 5,
  },
};
const result = {
  status: 'success',
  provenance: { source: 'direct', generated_at: '2026-12-01T10:00:00Z' },
  recommendation: {
    match_score: 85,
    product: {
      id: 'DEMO',
      product_type: 'parfum',
      name: 'Test',
      description: 'Test',
    },
    reasons: [{ criterion: 'brief', explanation: 'Exemple.' }],
    limitations: [],
  },
};
const options = {
  baseUrl: 'https://data.example.test/',
  signal: new globalThis.AbortController().signal,
};

test('envoie uniquement le contrat Data et accepte une réponse valide', async (t) => {
  assert.deepEqual(Object.keys(toAskRequest(form)).sort(), [
    'brief',
    'client_type',
    'preferences',
    'product_category',
    'product_type',
    'region',
  ]);
  assert.equal(toAskRequest(form).region, 'europe');
  assert.equal(toAskRequest(form).product_category, 'fine_fragrance');
  assert.equal(toAskRequest(form).client_type, 'emerging_brand');
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url, 'https://data.example.test/ask');
    assert.deepEqual(JSON.parse(init.body), toAskRequest(form));
    return globalThis.Response.json(result);
  });
  assert.deepEqual(await requestRecommendation(form, options), result);
});

test('distingue absence de résultat, erreurs HTTP et réponses incompatibles', async (t) => {
  const noMatch = {
    status: 'no_match',
    provenance: { source: 'direct', generated_at: '2026-12-01T10:00:00Z' },
    recommendation: null,
    message: 'Aucun produit.',
  };
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    globalThis.Response.json(noMatch),
  );
  assert.deepEqual(await requestRecommendation(form, options), noMatch);
  fetchMock.mock.mockImplementation(async () =>
    globalThis.Response.json(
      {
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: 'Indisponible.',
          details: [],
        },
      },
      { status: 503 },
    ),
  );
  await assert.rejects(requestRecommendation(form, options), /Indisponible/);
  fetchMock.mock.mockImplementation(async () =>
    globalThis.Response.json({ status: 'success' }),
  );
  await assert.rejects(requestRecommendation(form, options), /incompatible/);
  fetchMock.mock.mockImplementation(async () =>
    globalThis.Response.json({
      ...result,
      recommendation: {
        ...result.recommendation,
        product: { ...result.recommendation.product, product_type: 'arome' },
      },
    }),
  );
  await assert.rejects(requestRecommendation(form, options), /type demandé/);
});

test('présente une erreur lisible en cas de panne réseau', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(
    requestRecommendation(form, options),
    /Service inaccessible/,
  );
});

test('omet le contexte non renseigné et garde le nom du client local', () => {
  assert.deepEqual(
    toAskRequest({ ...form, market: '', category: '', clientType: '' }),
    {
      product_type: 'parfum',
      brief: form.brief,
      preferences: form.preferences,
    },
  );
});

test('distingue un cache miss métier d’une absence de produit et conserve la provenance cache', async (t) => {
  const cacheMiss = {
    status: 'cache_miss',
    recommendation: null,
    message: 'Essayez un exemple.',
    examples: [],
  };
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    globalThis.Response.json(cacheMiss),
  );
  assert.deepEqual(await requestRecommendation(form, options), cacheMiss);
  const cached = {
    ...result,
    provenance: {
      source: 'cache',
      generated_at: '2026-12-01T10:00:00Z',
      versions: { engine: 'v1', catalog: 'v1', model: null, prompt: null },
    },
  };
  fetchMock.mock.mockImplementation(async () =>
    globalThis.Response.json(cached),
  );
  assert.deepEqual(await requestRecommendation(form, options), cached);
});

test('chaque exemple préremplit tous les paramètres et efface le nom du client', async (t) => {
  const { examples } = JSON.parse(
    readFileSync(
      new URL('../../../api/cache/cases.json', import.meta.url),
      'utf8',
    ),
  );
  for (const example of examples) {
    const filled = fromExample(example);
    assert.equal(filled.clientName, '');
    assert.deepEqual(toAskRequest(filled), example.request);
  }
  t.mock.method(globalThis, 'fetch', async () =>
    globalThis.Response.json({ mode: 'cache', examples }),
  );
  assert.equal((await loadExamples(options)).examples.length, 10);
});
