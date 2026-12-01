import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { requestSchema, responseSchema } from './contract.mjs';

export const versionsSchema = z.object({
  engine: z.string().min(1),
  catalog: z.string().min(1),
  model: z.string().min(1).nullable(),
  prompt: z.string().min(1).nullable(),
});
export const exampleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  request: requestSchema,
});
export const casesSchema = z.object({
  examples: z.array(exampleSchema).min(10).max(30),
});
const timestamp = z.iso.datetime();
const entrySchema = exampleSchema.extend({
  key: z.string().regex(/^[a-f0-9]{64}$/),
  response: responseSchema,
  generated_at: timestamp,
});
export const cacheSchema = z.object({
  schema_version: z.literal(1),
  versions: versionsSchema,
  generated_at: timestamp,
  review: z.object({
    data: z.enum(['pending', 'approved']),
    product: z.enum(['pending', 'approved']),
  }),
  entries: z.array(entrySchema).min(1),
});
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value !== null && typeof value === 'object')
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, stable(value[key])]),
    );
  return value;
}
export function cacheKey(input, versions) {
  const request = requestSchema.parse(input);
  request.brief = request.brief
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
  return createHash('sha256')
    .update(
      JSON.stringify(
        stable({ request, versions: versionsSchema.parse(versions) }),
      ),
    )
    .digest('hex');
}
export function createCache(document) {
  const cache = cacheSchema.parse(document);
  const byKey = new Map();
  const ids = new Set();
  for (const entry of cache.entries) {
    if (entry.key !== cacheKey(entry.request, cache.versions))
      throw new Error(`Clé de cache invalide : ${entry.id}`);
    if (byKey.has(entry.key) || ids.has(entry.id))
      throw new Error(`Entrée de cache dupliquée : ${entry.id}`);
    if (
      entry.response.status === 'success' &&
      entry.response.recommendation.product.product_type !==
        entry.request.product_type
    )
      throw new Error(`Univers incohérent : ${entry.id}`);
    ids.add(entry.id);
    byKey.set(entry.key, entry);
  }
  return {
    versions: cache.versions,
    review: cache.review,
    examples: cache.entries.map(({ id, label, request }) => ({
      id,
      label,
      request,
    })),
    find: (request) => byKey.get(cacheKey(request, cache.versions)),
  };
}
export function loadCache(path) {
  return createCache(JSON.parse(readFileSync(path, 'utf8')));
}
