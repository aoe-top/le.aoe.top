import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const offerTypeValues = ['invite', 'coupon', 'promo-code', 'discount'] as const;

const offers = defineCollection({
  // 文件名就是网址：src/content/offers/<slug>.md → /<slug>/
  loader: glob({ base: './src/content/offers', pattern: '*.md' }),
  schema: ({ image }) =>
    z.object({
      // 必填
      title: z.string().min(1),
      platform: z.string().min(1),
      icon: image(),
      description: z.string().min(1),
      url: z.url({ protocol: /^https?$/ }),
      offerTypes: z.array(z.enum(offerTypeValues)).min(1),
      updated: z.coerce.date(),
      // 可选
      code: z.string().min(1).optional(),
      aliases: z.array(z.string().min(1)).optional(),
      keywords: z.array(z.string().min(1)).max(5).optional(),
      seoTitle: z.string().min(1).optional(),
      expires: z.coerce.date().optional(),
      ogImage: image().optional(),
      draft: z.boolean().default(false),
    }),
});

export const collections = { offers };
