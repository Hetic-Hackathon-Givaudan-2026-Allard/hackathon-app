import assert from 'node:assert/strict';
import console from 'node:console';
import process from 'node:process';

const baseUrl = process.argv[2] || 'http://localhost:8080';
const mock = process.argv.includes('--mock');
const health = await globalThis.fetch(`${baseUrl}/health`);
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), { status: 'ok' });
const home = await globalThis.fetch(baseUrl);
assert.equal(home.status, 200);
assert.match(home.headers.get('content-type'), /text\/html/);
const html = await home.text();
const script = html.match(/src="(\/assets\/[^"]+\.js)"/);
assert.ok(script, 'Le HTML doit charger le build React.');
const asset = await globalThis.fetch(`${baseUrl}${script[1]}`);
assert.equal(asset.status, 200);
const javascript = await asset.text();
assert.ok(
  !javascript.includes('http://localhost:3000'),
  'Aucune cible API localhost en production.',
);
assert.ok(
  !html.includes('/@vite/client'),
  'Le serveur Vite ne doit pas être utilisé.',
);
for (const path of ['/.env', '/api/server.mjs', '/assets/absent.js']) {
  assert.equal((await globalThis.fetch(`${baseUrl}${path}`)).status, 404);
}
const examplesResponse = await globalThis.fetch(`${baseUrl}/examples`);
assert.equal(examplesResponse.status, 200);
const examples = await examplesResponse.json();
const cached = examples.mode === 'cache';
if (cached) assert.ok(examples.examples.length >= 10);
const input = cached
  ? examples.examples[0].request
  : {
      product_type: 'parfum',
      brief: 'Un parfum chaleureux.',
      preferences: {
        gourmand: 8,
        premium: 7,
        naturel: 5,
        audace: 9,
        bien_etre: 6,
      },
    };
async function post(body) {
  return globalThis.fetch(`${baseUrl}/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}
assert.equal((await post({})).status, 422);
const response = await post(input);
assert.equal(response.status, cached || mock ? 200 : 503);
const result = await response.json();
if (cached) assert.ok(['success', 'no_match'].includes(result.status));
else
  assert.equal(
    mock ? result.status : result.error.code,
    mock ? 'success' : 'SERVICE_UNAVAILABLE',
  );
if (cached) {
  assert.equal(result.provenance.source, 'cache');
  assert.ok(result.provenance.versions.engine);
  for (const example of examples.examples) {
    const response = await post(example.request);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.ok(['success', 'no_match'].includes(body.status));
    assert.equal(body.provenance.source, 'cache');
  }
  const miss = await post({
    ...input,
    brief: 'Une demande absente du cache de vérification.',
  });
  assert.equal(miss.status, 200);
  assert.equal((await miss.json()).status, 'cache_miss');
}
if (mock) {
  assert.equal(result.recommendation.match_score, 85);
  for (const [brief, status, expected] of [
    ['[sans-resultat]', 200, 'no_match'],
    ['[erreur]', 503, 'SERVICE_UNAVAILABLE'],
    ['[lent]', 200, 'success'],
  ]) {
    const response = await post({ ...input, brief });
    assert.equal(response.status, status);
    const body = await response.json();
    assert.equal(body.status || body.error.code, expected);
  }
}
console.log(
  `Image de production vérifiée : React, santé, validation et ${cached ? 'réponses précalculées et saisie absente du cache' : mock ? 'scénarios du mock' : 'absence de cible Data'}.`,
);
