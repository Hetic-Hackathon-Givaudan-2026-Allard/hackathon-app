import type { ErrorKind, FilterValues, Recommendation } from './types';

export type RecommendResponse =
  { ok: true; result: Recommendation } | { ok: false; kind: ErrorKind };

/** Demande au serveur le meilleur produit du catalogue pour ce brief et ces filtres. */
export async function requestRecommendation(
  text: string,
  filters: FilterValues,
  options: {
    productType?: string | null;
    notes?: string[];
    record?: boolean;
  } = {},
): Promise<RecommendResponse> {
  try {
    const res = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        filters,
        notes: options.notes ?? [],
        productType: options.productType ?? null,
        record: options.record ?? true,
      }),
    });
    if (!res.ok) return { ok: false, kind: 'no-result' };
    return (await res.json()) as RecommendResponse;
  } catch {
    return { ok: false, kind: 'no-result' };
  }
}
