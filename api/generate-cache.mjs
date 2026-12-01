import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { requestSchema, responseSchema } from './contract.mjs';
import {
  casesSchema,
  versionsSchema,
  cacheKey,
  createCache,
} from './recommendation-cache.mjs';

export async function generateCache({
  url,
  cases,
  versions,
  output,
  fetchImpl = globalThis.fetch,
  onProgress = () => {},
}) {
  const examples = casesSchema.parse(cases).examples;
  const validatedVersions = versionsSchema.parse(versions);
  const entries = [];
  for (const example of examples) {
    const request = requestSchema.parse(example.request);
    const response = await fetchImpl(`${url.replace(/\/$/, '')}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: globalThis.AbortSignal.timeout(30_000),
    });
    if (response.status !== 200)
      throw new Error(
        `Génération arrêtée : ${example.id}, HTTP ${response.status}. Le cache existant est conservé.`,
      );
    const body = await response.json();
    if (body.provenance?.source === 'mock')
      throw new Error(
        'Un mock ne peut pas alimenter le cache de recommandations réelles.',
      );
    const result = responseSchema.parse(body);
    entries.push({
      ...example,
      request,
      key: cacheKey(request, validatedVersions),
      response: result,
      generated_at: new Date().toISOString(),
    });
    onProgress(example.id);
  }
  const document = {
    schema_version: 1,
    versions: validatedVersions,
    generated_at: new Date().toISOString(),
    review: { data: 'pending', product: 'pending' },
    entries,
  };
  createCache(document);
  // Ne remplacer le fichier qu’après validation de toutes les réponses.
  await mkdir(dirname(output), { recursive: true });
  const temporary = `${output}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(document, null, 2) + '\n', {
      flag: 'wx',
    });
    await rename(temporary, output);
  } finally {
    await rm(temporary, { force: true });
  }
  return document;
}
export async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}
