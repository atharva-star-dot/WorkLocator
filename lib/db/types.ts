import type { Availability, Lang, Trade } from '../validation';

export interface Worker {
  id: string;
  worker_code: string;
  user_id: string | null;
  name: string;
  trade: Trade | string;
  skills: string[];
  years_experience: number;
  area: string | null;
  city: string;
  lat: number | null;
  lng: number | null;
  availability: Availability | string;
  preferred_work: string | null;
  language: Lang | string;
  bio_local: string | null;
  bio_en: string | null;
  phone?: string | null;
  show_phone: boolean;
  photo_url: string | null;
  phone_verified: boolean;
  verified_jobs: number;
  avg_rating: number;
  trust_score: number;
  created_at: string;
  distance_km?: number;
}

export interface PortfolioItem {
  id: string;
  worker_id: string;
  title: string;
  category: string;
  skill_tags: string[];
  description: string;
  quality_note: string | null;
  before_url: string | null;
  after_url: string;
  created_at: string;
}

export interface Job {
  id: string;
  title: string | null;
  description: string;
  trade: string | null;
  location_text: string | null;
  lat: number | null;
  lng: number | null;
  budget: number | null;
  duration: string | null;
  posted_by_name: string | null;
  posted_by_phone?: string | null;
  manage_key?: string;
  status: 'open' | 'filled' | 'closed' | string;
  created_at: string;
}

export interface WorkerContact {
  worker_id: string;
  phone: string | null;
  updated_at: string;
}

export interface JobPrivate {
  job_id: string;
  posted_by_phone: string | null;
  manage_key: string;
  created_at: string;
}

export interface Application {
  id: string;
  job_id: string;
  worker_id: string;
  status: 'applied' | 'shortlisted' | 'hired' | 'rejected' | string;
  created_at: string;
  worker?: Worker;
  job?: Job;
}

export interface Verification {
  token: string;
  worker_id: string;
  job_title: string;
  customer_name: string | null;
  status: 'pending' | 'confirmed' | string;
  rating: number | null;
  comment: string | null;
  created_at: string;
  confirmed_at: string | null;
}

export interface AppEvent {
  id: string;
  type: string;
  worker_id: string | null;
  duration_ms: number | null;
  meta: Record<string, unknown> | null;
  created_at: string;
}

export interface WorkerFilter {
  q?: string;
  trade?: string;
  minExp?: number;
  availableOnly?: boolean;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  sort?: 'distance' | 'trust' | 'rating';
}

export interface ImpactStats {
  workersOnboarded: number;
  avgOnboardingSec: number | null;
  portfolioItems: number;
  verifiedJobs: number;
  avgRating: number | null;
  jobsPosted: number;
  matchesRun: number;
  byTrade: Array<{ trade: string; count: number }>;
  byLanguage: Array<{ language: string; count: number }>;
}

export interface SessionUser {
  id: string;
  email: string;
}
