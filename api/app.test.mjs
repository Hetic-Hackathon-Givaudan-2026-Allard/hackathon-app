import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from './app.mjs';
import { createApp as createMock } from '../tools/data-mock/app.mjs';

const input = {
  product_type: 'parfum',
  brief: 'Un parfum boisé.',
  preferences: {
    gourmand: 0,
    premium: 10,
    naturel: 5,
    audace: 5,
    bien_etre: 5,
  },
};
async function serve(t, app) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(
    () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  );
  const url = `http://127.0.0.1:${server.address().port}`;
  return {
    url,
    post: (body) =>
      globalThis.fetch(`${url}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
  };
}

test('relaie le vrai mock : succès minimal/complet, scénarios et CORS', async (t) => {
  const mock = await serve(t, createMock({ delayMs: 0, slowDelayMs: 5 }));
  const api = await serve(t, createApp({ dataApiUrl: mock.url }));
  assert.deepEqual(await (await globalThis.fetch(`${api.url}/health`)).json(), {
    status: 'ok',
  });
  for (const data of [
    input,
    {
      ...input,
      region: 'europe',
      product_category: 'fine_fragrance',
      client_type: 'emerging_brand',
    },
    { ...input, product_type: 'arome', product_category: 'beverages' },
    { ...input, brief: '[lent]' },
  ]) {
    const response = await api.post(data);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, 'success');
    assert.equal(body.recommendation.product.product_type, data.product_type);
  }
  const noMatch = await api.post({ ...input, brief: '[sans-resultat]' });
  assert.equal(noMatch.status, 200);
  assert.equal((await noMatch.json()).status, 'no_match');
  const error = await api.post({ ...input, brief: '[erreur]' });
  assert.equal(error.status, 503);
  assert.equal((await error.json()).error.code, 'SERVICE_UNAVAILABLE');
  const preflight = await globalThis.fetch(`${api.url}/ask`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'POST',
    },
  });
  assert.equal(
    preflight.headers.get('access-control-allow-origin'),
    'http://localhost:5173',
  );
});

test('rejette les saisies invalides avant tout appel Data', async (t) => {
  let calls = 0;
  const api = await serve(
    t,
    createApp({
      fetchImpl: async () => {
        calls++;
        throw new Error();
      },
    }),
  );
  for (const body of [
    { ...input, brief: ' ' },
    { ...input, preferences: { ...input.preferences, gourmand: 11 } },
    { ...input, preferences: { ...input.preferences, premium: 1.5 } },
    { ...input, product_category: 'beverages' },
    { ...input, region: null },
    { ...input, client_type: '' },
    { brief: 'test' },
  ]) {
    const response = await api.post(body);
    assert.equal(response.status, 422);
    assert.equal((await response.json()).error.code, 'VALIDATION_ERROR');
  }
  const malformed = await globalThis.fetch(`${api.url}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  });
  assert.equal(malformed.status, 422);
  const large = await api.post({ ...input, brief: 'x'.repeat(70_000) });
  assert.equal(large.status, 413);
  assert.equal((await large.json()).error.code, 'PAYLOAD_TOO_LARGE');
  assert.equal(calls, 0);
});

test('ne transmet ni champs supplémentaires ni nom du client à Data', async (t) => {
  const api = await serve(
    t,
    createApp({
      fetchImpl: async (url, init) => {
        assert.equal(url, 'http://data-mock:8000/ask');
        assert.deepEqual(JSON.parse(init.body), input);
        return globalThis.Response.json({
          status: 'no_match',
          recommendation: null,
          message: 'Aucun produit.',
        });
      },
    }),
  );
  assert.equal(
    (await api.post({ ...input, client_name: 'Confidentiel' })).status,
    200,
  );
});

test('masque les erreurs réseau et les réponses Data incompatibles', async (t) => {
  const cases = [
    [
      async () => {
        throw new Error('secret interne');
      },
      503,
      'SERVICE_UNAVAILABLE',
    ],
    [
      async () => new globalThis.Response('<html>secret</html>'),
      502,
      'INVALID_DATA_RESPONSE',
    ],
    [
      async () => globalThis.Response.json({ status: 'success' }),
      502,
      'INVALID_DATA_RESPONSE',
    ],
    [
      async () =>
        globalThis.Response.json({ detail: 'erreur native' }, { status: 422 }),
      502,
      'INVALID_DATA_RESPONSE',
    ],
    [
      async () =>
        globalThis.Response.json(
          { error: { code: 'INTERNAL_ERROR', message: 'secret', details: [] } },
          { status: 500 },
        ),
      502,
      'INVALID_DATA_RESPONSE',
    ],
    [
      async () =>
        globalThis.Response.json({
          status: 'success',
          recommendation: {
            match_score: 85,
            product: {
              id: 'A',
              product_type: 'arome',
              name: 'A',
              description: 'A',
            },
            reasons: [{ criterion: 'brief', explanation: 'A' }],
            limitations: [],
          },
        }),
      502,
      'INVALID_DATA_RESPONSE',
    ],
  ];
  for (const [fetchImpl, status, code] of cases) {
    const api = await serve(t, createApp({ fetchImpl }));
    const response = await api.post(input);
    assert.equal(response.status, status);
    const body = await response.json();
    assert.equal(body.error.code, code);
    assert.ok(!JSON.stringify(body).includes('secret'));
  }
});

test('interrompt une requête Data lente avec une erreur 504', async (t) => {
  const mock = await serve(t, createMock({ delayMs: 100 }));
  const api = await serve(
    t,
    createApp({ dataApiUrl: mock.url, timeoutMs: 10 }),
  );
  const response = await api.post(input);
  assert.equal(response.status, 504);
  assert.equal((await response.json()).error.code, 'DATA_TIMEOUT');
});

test('sert React sans exposer les sources ni masquer les routes API', async (t) => {
  const { mkdtemp, writeFile, mkdir, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const directory = await mkdtemp(join(tmpdir(), 'givaudan-web-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, 'assets'));
  await writeFile(
    join(directory, 'index.html'),
    '<!doctype html><title>Givaudan</title>',
  );
  await writeFile(join(directory, 'assets', 'app.js'), 'console.log("React");');
  const api = await serve(t, createApp({ staticDir: directory }));
  const home = await globalThis.fetch(api.url);
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  assert.match(await home.text(), /Givaudan/);
  const asset = await globalThis.fetch(`${api.url}/assets/app.js`);
  assert.equal(asset.status, 200);
  assert.match(await asset.text(), /React/);
  for (const path of [
    '/assets/missing.js',
    '/server.mjs',
    '/.env',
    '/unknown',
  ]) {
    assert.equal((await globalThis.fetch(`${api.url}${path}`)).status, 404);
  }
  assert.equal((await api.post({})).status, 422);
  assert.deepEqual(await (await globalThis.fetch(`${api.url}/health`)).json(), {
    status: 'ok',
  });
});

test('reste disponible sans cible Data et retourne 503 à la soumission', async (t) => {
  let calls = 0;
  const api = await serve(
    t,
    createApp({
      dataApiUrl: null,
      fetchImpl: async () => {
        calls++;
        throw new Error();
      },
    }),
  );
  assert.equal((await globalThis.fetch(`${api.url}/health`)).status, 200);
  const response = await api.post(input);
  assert.equal(response.status, 503);
  assert.equal((await response.json()).error.code, 'SERVICE_UNAVAILABLE');
  assert.equal(calls, 0);
});
