import { z } from 'zod';

export const TRADES = [
  'plumber',
  'electrician',
  'mason',
  'carpenter',
  'painter',
  'welder',
  'furniture',
  'labourer',
  'other',
] as const;

export type Trade = (typeof TRADES)[number];

export const AVAILABILITIES = ['available', 'busy', 'weekends'] as const;
export type Availability = (typeof AVAILABILITIES)[number];

export const LANGUAGES = ['hi', 'mr', 'en'] as const;
export type Lang = (typeof LANGUAGES)[number];

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_AUDIO_BYTES = 2 * 1024 * 1024;

export const onboardingInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  trade: z.enum(TRADES),
  skills: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  years_experience: z.coerce.number().int().min(0).max(65).default(0),
  area: z.string().trim().max(100).optional().nullable(),
  city: z.string().trim().max(80).default('Pune'),
  lat: z.number().min(-90).max(90).optional().nullable(),
  lng: z.number().min(-180).max(180).optional().nullable(),
  availability: z.enum(AVAILABILITIES).default('available'),
  preferred_work: z.string().trim().max(60).optional().nullable(),
  language: z.enum(LANGUAGES).default('hi'),
  bio_local: z.string().trim().max(800).optional().nullable(),
  bio_en: z.string().trim().max(800).optional().nullable(),
  phone: z.string().trim().max(20).optional().nullable(),
  show_phone: z.boolean().default(true),
  email: z.string().trim().min(3).max(150),
  password: z.string().min(6).max(120),
  duration_ms: z.number().int().min(0).max(3_600_000).optional(),
});

export const portfolioCreateSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.string().trim().min(2).max(80),
  skill_tags: z.array(z.string().trim().min(1).max(50)).max(15).default([]),
  description: z.string().trim().min(4).max(1000),
  quality_note: z.string().trim().max(300).optional().nullable(),
  before_image_base64: z.string().optional().nullable(),
  after_image_base64: z.string().min(10),
});

export const jobCreateSchema = z.object({
  title: z.string().trim().max(140).optional().nullable(),
  description: z.string().trim().min(5).max(2000),
  trade: z.enum(TRADES).optional().nullable(),
  location_text: z.string().trim().max(160).optional().nullable(),
  lat: z.number().min(-90).max(90).optional().nullable(),
  lng: z.number().min(-180).max(180).optional().nullable(),
  budget: z.coerce.number().int().min(0).max(10_000_000).optional().nullable(),
  duration: z.string().trim().max(80).optional().nullable(),
  posted_by_name: z.string().trim().max(100).optional().nullable(),
  posted_by_phone: z.string().trim().max(20).optional().nullable(),
  lang: z.enum(LANGUAGES).default('en'),
});

export const verificationRequestSchema = z.object({
  job_title: z.string().trim().min(2).max(160),
  customer_name: z.string().trim().max(100).optional().nullable(),
});

export const verificationConfirmSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(600).optional().nullable(),
});

export const eventCreateSchema = z.object({
  type: z.enum([
    'onboarding_completed',
    'job_posted',
    'match_run',
    'verification_confirmed',
    'report',
  ]),
  worker_id: z.string().uuid().optional().nullable(),
  duration_ms: z.number().int().min(0).max(3_600_000).optional().nullable(),
  meta: z.record(z.unknown()).optional().nullable(),
});

export function normalizeWorkerAuthEmail(emailOrPhone: string): string {
  const trimmed = emailOrPhone.trim();
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length >= 10) {
    return `${digits}@worker.worklocator.app`;
  }
  return `${trimmed.toLowerCase().replace(/[^a-z0-9]/g, '')}@worker.worklocator.app`;
}
