import console from 'node:console';
import process from 'node:process';
import { parseArgs } from 'node:util';
import { URL, fileURLToPath } from 'node:url';
import { generateCache, readJson } from '../api/generate-cache.mjs';

const root = new URL('../', import.meta.url);
const { values } = parseArgs({
  options: {
    url: {
      type: 'string',
      default: process.env.DATA_API_URL || 'http://host.docker.internal:8001',
    },
    cases: {
      type: 'string',
      default: fileURLToPath(new URL('api/cache/cases.json', root)),
    },
    versions: {
      type: 'string',
      default: fileURLToPath(new URL('api/cache/versions.json', root)),
    },
    output: {
      type: 'string',
      default: fileURLToPath(new URL('api/cache/recommendations.json', root)),
    },
  },
});
try {
  const document = await generateCache({
    url: values.url,
    cases: await readJson(values.cases),
    versions: await readJson(values.versions),
    output: values.output,
    onProgress: (id) => console.log(`Réponse validée : ${id}`),
  });
  console.log(
    `${document.entries.length} recommandations enregistrées. Relecture Data et Product requise.`,
  );
} catch (error) {
  console.error(
    error instanceof Error ? error.message : 'Échec de génération.',
  );
  process.exitCode = 1;
}
