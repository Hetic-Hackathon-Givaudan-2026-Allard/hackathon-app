import { z } from 'zod';

const preference = z.number().int().min(0).max(10);
export const requestSchema = z
  .object({
    product_type: z.enum(['parfum', 'arome']),
    brief: z.string().trim().min(1),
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
    preferences: z.object({
      gourmand: preference,
      premium: preference,
      naturel: preference,
      audace: preference,
      bien_etre: preference,
    }),
  })
  .superRefine((data, ctx) => {
    const allowed =
      data.product_type === 'parfum'
        ? ['fine_fragrance', 'body_hair_care', 'home_laundry']
        : [
            'beverages',
            'snacks_confectionery',
            'dairy_desserts',
            'plant_based_protein',
            'wellness_supplements',
          ];
    if (data.product_category && !allowed.includes(data.product_category)) {
      ctx.addIssue({
        code: 'custom',
        path: ['product_category'],
        message: 'La catégorie ne correspond pas au type de produit.',
      });
    }
  });

const productSchema = z.object({
  id: z.string(),
  product_type: z.enum(['parfum', 'arome']),
  name: z.string(),
  description: z.string(),
});
export const responseSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('success'),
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
  }),
  z.object({
    status: z.literal('no_match'),
    recommendation: z.null(),
    message: z.string(),
  }),
]);
export const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.object({ field: z.string(), message: z.string() })),
  }),
});
