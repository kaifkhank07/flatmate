import { z } from 'zod';
import {
  ENQUIRY_CATEGORIES,
  ENQUIRY_STATUSES,
} from '../../models/contents/enquiry.model';

export const createEnquirySchema = z.object({
  body: z
    .object({
      name: z
        .string({ required_error: 'Your name is required' })
        .trim()
        .min(1, 'Your name is required')
        .max(120, 'Name cannot exceed 120 characters'),
      countryCode: z
        .string()
        .trim()
        .optional()
        .default('+91')
        .transform((val) => (val.startsWith('+') ? val : `+${val}`))
        .refine((val) => /^\+\d{1,6}$/.test(val), {
          message: 'Invalid country code',
        }),
      countryIso2: z
        .string()
        .trim()
        .toLowerCase()
        .max(5, 'Invalid country code')
        .optional()
        .default('in'),
      mobile: z
        .string({ required_error: 'Mobile number is required' })
        .trim()
        .transform((val) => val.replace(/\D/g, ''))
        .refine((val) => val.length >= 6 && val.length <= 15, {
          message: 'Mobile number must be between 6 and 15 digits',
        }),
      email: z
        .string()
        .trim()
        .optional()
        .transform((val) => (val === '' ? undefined : val))
        .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
          message: 'Invalid email address',
        }),
      category: z.enum(ENQUIRY_CATEGORIES, {
        required_error: 'Enquiry category is required',
        invalid_type_error: 'Invalid enquiry category',
      }),
      message: z
        .string({ required_error: 'Message is required' })
        .trim()
        .min(1, 'Message is required')
        .max(2000, 'Message cannot exceed 2000 characters'),
      agreedToContact: z.literal(true, {
        errorMap: () => ({
          message: 'Please agree to be contacted regarding this enquiry.',
        }),
      }),
    })
    .refine(
      (data) => {
        const isIndia =
          data.countryIso2 === 'in' || data.countryCode === '+91';
        return !isIndia || data.mobile.length === 10;
      },
      {
        message: 'Indian mobile number must be 10 digits',
        path: ['mobile'],
      }
    ),
});

export const getEnquiriesQuerySchema = z.object({
  query: z.object({
    page: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 1))
      .pipe(z.number().int().min(1)),
    limit: z
      .string()
      .optional()
      .transform((val) => (val ? parseInt(val, 10) : 20))
      .pipe(z.number().int().min(1).max(100)),
    status: z.enum(['all', ...ENQUIRY_STATUSES]).optional(),
    category: z.enum(['all', ...ENQUIRY_CATEGORIES]).optional(),
    search: z.string().trim().optional(),
  }),
});

export const updateEnquiryStatusSchema = z.object({
  body: z.object({
    status: z.enum(ENQUIRY_STATUSES, {
      required_error: 'Status is required',
      invalid_type_error: 'Invalid enquiry status',
    }),
    adminNotes: z
      .string()
      .trim()
      .max(2000, 'Admin notes cannot exceed 2000 characters')
      .optional(),
  }),
});
