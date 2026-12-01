import console from 'node:console';
import { fileURLToPath, URL } from 'node:url';
import { accessSync, existsSync } from 'node:fs';
import process from 'node:process';
import { createApp } from './app.mjs';
import { loadCache } from './recommendation-cache.mjs';

const port = Number(process.env.PORT || 3000);
const production = process.env.NODE_ENV === 'production';
const staticDir = production
  ? fileURLToPath(new URL('../web/dist/', import.meta.url))
  : undefined;
if (production) {
  accessSync(`${staticDir}/index.html`);
}
const recommendationMode =
  process.env.RECOMMENDATION_MODE || (production ? 'cache' : 'direct');
const cachePath =
  process.env.RECOMMENDATION_CACHE_PATH ||
  fileURLToPath(new URL('cache/recommendations.json', import.meta.url));
const recommendationCache = existsSync(cachePath) ? loadCache(cachePath) : null;
const server = createApp({
  recommendationMode,
  recommendationCache,
  staticDir,
  dataApiUrl:
    process.env.DATA_API_URL || (production ? null : 'http://data-mock:8000'),
  timeoutMs: Number(process.env.DATA_API_TIMEOUT_MS || 30_000),
  origins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((value) => value.trim()),
}).listen(port, '0.0.0.0', () =>
  console.log(`API applicative sur le port ${port}`),
);
process.on('SIGTERM', () => server.close());
process.on('SIGINT', () => server.close());
