import { URL } from 'node:url';
import { setTimeout, clearTimeout } from 'node:timers';
import express from 'express';
import cors from 'cors';
import { requestSchema, responseSchema, errorSchema } from './contract.mjs';

function failure(res, status, code, message, details = []) {
  return res.status(status).json({ error: { code, message, details } });
}

export function createApp({
  dataApiUrl = 'http://data-mock:8000',
  timeoutMs = 30_000,
  origins = ['http://localhost:5173'],
  fetchImpl = globalThis.fetch,
  staticDir,
  recommendationCache = null,
  recommendationMode = 'direct',
} = {}) {
  if (!['cache', 'direct'].includes(recommendationMode))
    throw new Error('RECOMMENDATION_MODE doit valoir cache ou direct.');
  if (recommendationMode === 'cache' && !recommendationCache)
    throw new Error('Un cache valide est requis en mode cache.');
  if (dataApiUrl) {
    const upstream = new URL(dataApiUrl);
    if (!['http:', 'https:'].includes(upstream.protocol))
      throw new Error('DATA_API_URL doit être une URL HTTP(S).');
  }
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1)
    throw new Error('DATA_API_TIMEOUT_MS doit être un entier positif.');
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: '64kb' }));
  // Liveness uniquement : ne dépend pas du service Data.
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/examples', (_req, res) =>
    res.json({
      mode: recommendationMode,
      examples: recommendationCache?.examples || [],
    }),
  );
  app.post('/ask', async (req, res) => {
    const parsed = requestSchema.safeParse(req.body);
    if (!parsed.success) {
      failure(
        res,
        422,
        'VALIDATION_ERROR',
        'Certaines données sont invalides.',
        parsed.error.issues.map((issue) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })),
      );
      return;
    }
    if (recommendationMode === 'cache') {
      const entry = recommendationCache.find(parsed.data);
      if (entry) {
        res.json({
          ...entry.response,
          provenance: {
            source: 'cache',
            generated_at: entry.generated_at,
            versions: recommendationCache.versions,
          },
        });
      } else {
        res.json({
          status: 'cache_miss',
          recommendation: null,
          message:
            'Cette demande ne possède pas de recommandation préchargée. Choisissez un exemple ou rétablissez ses paramètres.',
          examples: recommendationCache.examples,
        });
      }
      return;
    }
    if (!dataApiUrl) {
      failure(
        res,
        503,
        'SERVICE_UNAVAILABLE',
        'Le service de recommandation n’est pas encore configuré.',
      );
      return;
    }
    const controller = new globalThis.AbortController();
    let expired = false;
    const timer = setTimeout(() => {
      expired = true;
      controller.abort();
    }, timeoutMs);
    const cancel = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.once('close', cancel);
    try {
      const response = await fetchImpl(`${dataApiUrl.replace(/\/$/, '')}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
        signal: controller.signal,
      });
      let body;
      try {
        body = await response.json();
      } catch (error) {
        if (controller.signal.aborted) throw error;
        failure(
          res,
          502,
          'INVALID_DATA_RESPONSE',
          'Le service Data a renvoyé une réponse incompatible.',
        );
        return;
      }
      if (expired) throw new Error('timeout');
      if (!response.ok) {
        const remoteError = errorSchema.safeParse(body);
        const expectedCode =
          response.status === 422
            ? 'VALIDATION_ERROR'
            : response.status === 503
              ? 'SERVICE_UNAVAILABLE'
              : null;
        if (
          remoteError.success &&
          remoteError.data.error.code === expectedCode
        ) {
          res.status(response.status).json(remoteError.data);
        } else {
          failure(
            res,
            502,
            'INVALID_DATA_RESPONSE',
            'Le service Data a renvoyé une erreur incompatible.',
          );
        }
        return;
      }
      const result = responseSchema.safeParse(body);
      if (
        response.status !== 200 ||
        !result.success ||
        (result.data.status === 'success' &&
          result.data.recommendation.product.product_type !==
            parsed.data.product_type)
      ) {
        failure(
          res,
          502,
          'INVALID_DATA_RESPONSE',
          'Le service Data a renvoyé une réponse incompatible.',
        );
        return;
      }
      res.json({
        ...result.data,
        provenance: {
          source: body.provenance?.source === 'mock' ? 'mock' : 'direct',
          generated_at: new Date().toISOString(),
        },
      });
    } catch {
      if (res.destroyed) return;
      if (expired)
        failure(
          res,
          504,
          'DATA_TIMEOUT',
          'Le service Data n’a pas répondu dans le délai prévu.',
        );
      else
        failure(
          res,
          503,
          'SERVICE_UNAVAILABLE',
          'Le service Data est inaccessible.',
        );
    } finally {
      clearTimeout(timer);
      res.off('close', cancel);
    }
  });
  if (staticDir) {
    // Seulement les fichiers publics du build React, jamais les sources ni les .env.
    app.use(express.static(staticDir));
  }
  app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 413)
      return failure(
        res,
        413,
        'PAYLOAD_TOO_LARGE',
        'Corps de requête trop volumineux.',
      );
    if (error.status === 400)
      return failure(
        res,
        422,
        'VALIDATION_ERROR',
        'Le corps JSON est invalide.',
      );
    return failure(
      res,
      500,
      'INTERNAL_ERROR',
      'Une erreur interne est survenue.',
    );
  });
  return app;
}
