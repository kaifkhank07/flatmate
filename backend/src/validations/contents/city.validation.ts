import { z } from 'zod';

const booleanCoerce = z
  .union([z.boolean(), z.enum(['true', 'false'])])
  .transform((val) => val === true || val === 'true')
  .optional();

const seoSchema = z
  .preprocess((val) => {
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return undefined;
      try {
        return JSON.parse(trimmed);
      } catch {
        return val;
      }
    }
    return val;
  }, z.object({
    title: z.string().trim().optional(),
    description: z.string().trim().optional(),
    keywords: z.array(z.string().trim()).optional(),
  }).optional().nullable())
  .optional();

export const parseOptionalHttpUrl = (
  val: unknown
): { valid: boolean; provided: boolean; value?: string } => {
  if (val === undefined) {
    return { valid: true, provided: false, value: undefined };
  }
  if (val === null) {
    return { valid: true, provided: true, value: undefined };
  }
  if (typeof val !== 'string') {
    return { valid: false, provided: true, value: undefined };
  }
  const trimmed = val.trim();
  if (!trimmed || trimmed === 'null' || trimmed === 'undefined') {
    return { valid: true, provided: true, value: undefined };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return { valid: true, provided: true, value: trimmed };
    }
    return { valid: false, provided: true, value: undefined };
  } catch {
    return { valid: false, provided: true, value: undefined };
  }
};

const communityLinkSchema = z
  .preprocess((val) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;
      return trimmed;
    }
    return val;
  }, z
    .string()
    .refine((val) => parseOptionalHttpUrl(val).valid, {
      message: 'Community link must be a valid HTTP or HTTPS URL',
    })
    .nullable()
    .optional());

export const createCitySchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'City name is required' })
      .trim()
      .min(2, 'City name must be at least 2 characters'),

    state: z
      .string({ required_error: 'State name is required' })
      .trim()
      .min(1, 'State name is required'),

    country: z
      .string()
      .trim()
      .optional(),

    communityLink: communityLinkSchema,

    isPopular: booleanCoerce,

    isActive: booleanCoerce,

    seo: seoSchema,
  }),
});

export const updateCitySchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'City name must be at least 2 characters')
      .optional(),

    state: z
      .string()
      .trim()
      .min(1, 'State name cannot be empty')
      .optional(),

    country: z
      .string()
      .trim()
      .optional(),

    communityLink: communityLinkSchema,

    isPopular: booleanCoerce,

    isActive: booleanCoerce,

    seo: seoSchema,

    removeImage: booleanCoerce,
  }),
});

export const toggleCityStatusSchema = z.object({
  body: z.object({
    isActive: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .transform((val) => val === true || val === 'true'),
  }),
});

