import { z } from 'zod';
import { TRADES, AVAILABILITIES, LANGUAGES } from '../validation';

export const voiceProfileSchema = z.object({
  name: z.string().nullable().optional(),
  trade: z.enum(TRADES).default('other'),
  skills: z.array(z.string()).default([]),
  years_experience: z.number().int().min(0).max(65).nullable().optional(),
  area: z.string().nullable().optional(),
  availability: z.enum(AVAILABILITIES).nullable().optional(),
  language: z.enum(LANGUAGES).default('hi'),
  bio_local: z.string().default(''),
  bio_en: z.string().default(''),
});

export type VoiceProfileAI = z.infer<typeof voiceProfileSchema>;

export const photoAnalysisSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  skill_tags: z.array(z.string()).default([]),
  description: z.string().min(1),
  quality_note: z.string().nullable().optional(),
});

export type PhotoAnalysisAI = z.infer<typeof photoAnalysisSchema>;

export const workerMatchItemSchema = z.object({
  worker_id: z.string(),
  score: z.number().min(0).max(100),
  reason: z.string().min(1),
});

export const workerMatchesSchema = z.object({
  matches: z.array(workerMatchItemSchema).max(5),
});

export type WorkerMatchAI = z.infer<typeof workerMatchItemSchema>;

export const voiceJobSchema = z.object({
  description: z.string().min(3),
  trade: z.enum(TRADES).nullable().optional(),
  budget: z.number().int().min(0).nullable().optional(),
  duration: z.string().nullable().optional(),
  location_text: z.string().nullable().optional(),
});

export type VoiceJobAI = z.infer<typeof voiceJobSchema>;
