import { z } from 'zod';
import { newBriefSchema, type NewBriefForm } from '../schemas/new-brief.ts';

const exampleRequestSchema = z.object({
  product_type: z.enum(['parfum', 'arome']),
  brief: z.string().trim().min(1),
  preferences: z.object({
    gourmand: z.number().int().min(0).max(10),
    premium: z.number().int().min(0).max(10),
    naturel: z.number().int().min(0).max(10),
    audace: z.number().int().min(0).max(10),
    bien_etre: z.number().int().min(0).max(10),
  }),
  region: z
    .enum([
      'asia_pacific',
      'europe',
      'north_america',
      'latin_america',
      'middle_east_africa',
    ])
    .optional(),
  product_category: z
    .enum([
      'fine_fragrance',
      'body_hair_care',
      'home_laundry',
      'beverages',
      'snacks_confectionery',
      'dairy_desserts',
      'plant_based_protein',
      'wellness_supplements',
    ])
    .optional(),
  client_type: z
    .enum(['multinational', 'emerging_brand', 'regional_local'])
    .optional(),
});
export const exampleSchema = z.object({
  id: z.string(),
  label: z.string(),
  request: exampleRequestSchema,
});
export type RecommendationExample = z.infer<typeof exampleSchema>;
const provenanceSchema = z.object({
  source: z.enum(['cache', 'direct', 'mock']),
  generated_at: z.iso.datetime(),
  versions: z
    .object({
      engine: z.string(),
      catalog: z.string(),
      model: z.string().nullable(),
      prompt: z.string().nullable(),
    })
    .optional(),
});
const productSchema = z.object({
  id: z.string(),
  product_type: z.enum(['parfum', 'arome']),
  name: z.string(),
  description: z.string(),
});
export const successResponseSchema = z.object({
  status: z.literal('success'),
  provenance: provenanceSchema,
  recommendation: z.object({
    match_score: z.number().int().min(0).max(100),
    product: productSchema,
    reasons: z
      .array(
        z.object({
          criterion: z.enum([
            'brief',
            'product_type',
            'gourmand',
            'premium',
            'naturel',
            'audace',
            'bien_etre',
            'region',
            'product_category',
            'client_type',
          ]),
          explanation: z.string(),
        }),
      )
      .min(1),
    limitations: z.array(z.string()),
  }),
});
export type SuccessfulRecommendation = z.infer<typeof successResponseSchema>;
export const responseSchema = z.discriminatedUnion('status', [
  successResponseSchema,
  z.object({
    status: z.literal('no_match'),
    provenance: provenanceSchema,
    recommendation: z.null(),
    message: z.string(),
  }),
  z.object({
    status: z.literal('cache_miss'),
    recommendation: z.null(),
    message: z.string(),
    examples: z.array(exampleSchema),
  }),
]);
const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), message: z.string() })),
  }),
});
export type RecommendationResponse = z.infer<typeof responseSchema>;

const regionValues: Record<string, string> = {
  'Asie-Pacifique': 'asia_pacific',
  Europe: 'europe',
  'Amérique du Nord': 'north_america',
  'Amérique Latine': 'latin_america',
  'Moyen-Orient & Afrique': 'middle_east_africa',
};
const categoryValues: Record<string, string> = {
  'Parfumerie Fine': 'fine_fragrance',
  'Soin corps & cheveux': 'body_hair_care',
  'Linge et maison': 'home_laundry',
  Boissons: 'beverages',
  'Snacking & confiserie': 'snacks_confectionery',
  'Laitiers & dessert': 'dairy_desserts',
  'Plant-based et protéines': 'plant_based_protein',
  'Bien-être et compléments': 'wellness_supplements',
};
const clientTypeValues: Record<string, string> = {
  Multinationale: 'multinational',
  'Jeune marque': 'emerging_brand',
  'Régionale ou locale': 'regional_local',
};

export function toAskRequest(form: NewBriefForm) {
  return {
    product_type: form.productType,
    brief: form.brief,
    preferences: form.preferences,
    ...(form.market ? { region: regionValues[form.market] } : {}),
    ...(form.category
      ? { product_category: categoryValues[form.category] }
      : {}),
    ...(form.clientType
      ? { client_type: clientTypeValues[form.clientType] }
      : {}),
  };
}

export function fromExample(example: RecommendationExample): NewBriefForm {
  const request = example.request;
  const label = (values: Record<string, string>, key?: string) =>
    key ? Object.keys(values).find((name) => values[name] === key) || '' : '';
  return newBriefSchema.parse({
    productType: request.product_type,
    brief: request.brief,
    preferences: request.preferences,
    clientName: '',
    market: label(regionValues, request.region),
    category: label(categoryValues, request.product_category),
    clientType: label(clientTypeValues, request.client_type),
  });
}
const examplesSchema = z.object({
  mode: z.enum(['cache', 'direct']),
  examples: z.array(exampleSchema),
});
export type RecommendationExamples = z.infer<typeof examplesSchema>;
export async function loadExamples(options: {
  baseUrl: string;
  signal: AbortSignal;
}): Promise<RecommendationExamples> {
  const response = await fetch(
    `${options.baseUrl.replace(/\/$/, '')}/examples`,
    { signal: AbortSignal.any([options.signal, AbortSignal.timeout(10_000)]) },
  );
  if (!response.ok) throw new Error('Les exemples sont indisponibles.');
  const result = examplesSchema.parse(await response.json());
  result.examples.forEach(fromExample);
  return result;
}

export async function requestRecommendation(
  form: NewBriefForm,
  options: { baseUrl: string; signal: AbortSignal; timeoutMs?: number },
): Promise<RecommendationResponse> {
  const timeout = AbortSignal.timeout(options.timeoutMs ?? 60_000);
  try {
    const response = await fetch(`${options.baseUrl.replace(/\/$/, '')}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toAskRequest(form)),
      signal: AbortSignal.any([options.signal, timeout]),
    });
    const body: unknown = await response.json();
    if (!response.ok) {
      const error = errorSchema.safeParse(body);
      throw new Error(
        error.success
          ? error.data.error.message
          : `La demande a échoué (HTTP ${response.status}).`,
      );
    }
    const parsed = responseSchema.safeParse(body);
    if (!parsed.success)
      throw new Error(
        'Le service a renvoyé une réponse incompatible avec le contrat attendu.',
      );
    if (
      parsed.data.status === 'success' &&
      parsed.data.recommendation.product.product_type !== form.productType
    )
      throw new Error('Le produit reçu ne correspond pas au type demandé.');
    return parsed.data;
  } catch (error) {
    if (options.signal.aborted) throw error;
    if (timeout.aborted)
      throw new Error(
        'Le service n’a pas répondu dans le délai de 60 secondes.',
        { cause: error },
      );
    if (error instanceof SyntaxError)
      throw new Error('Le service n’a pas renvoyé une réponse JSON valide.', {
        cause: error,
      });
    if (error instanceof TypeError)
      throw new Error(
        'Service inaccessible. Vérifiez son adresse, sa disponibilité et la configuration CORS.',
        { cause: error },
      );
    throw error;
  }
}
