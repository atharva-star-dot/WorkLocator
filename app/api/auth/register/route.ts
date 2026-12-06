import { NextResponse } from 'next/server';
import { logEvent, registerWorkerAccount } from '@/lib/db';
import { AuthServiceError } from '@/lib/db/auth-error';
import { findPuneArea } from '@/lib/geo';
import { onboardingInputSchema } from '@/lib/validation';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = onboardingInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Please fill all required fields accurately.', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const matchedArea = findPuneArea(d.area);
    const lat = d.lat ?? matchedArea?.lat ?? 18.5204;
    const lng = d.lng ?? matchedArea?.lng ?? 73.8567;

    const { user, worker } = await registerWorkerAccount({
      email: d.email,
      password: d.password,
      worker: {
        name: d.name,
        trade: d.trade,
        skills: d.skills,
        years_experience: d.years_experience,
        area: d.area ?? matchedArea?.name ?? 'Pune',
        city: d.city || 'Pune',
        lat,
        lng,
        availability: d.availability,
        preferred_work: d.preferred_work ?? 'both',
        language: d.language,
        bio_local: d.bio_local ?? d.bio_en ?? null,
        bio_en: d.bio_en ?? d.bio_local ?? null,
        phone: d.phone ?? null,
        show_phone: d.show_phone,
        photo_url: null,
      },
    });

    await logEvent({
      type: 'onboarding_completed',
      worker_id: worker.id,
      duration_ms: d.duration_ms ?? 65_000,
      meta: { language: d.language, trade: d.trade },
    });

    return NextResponse.json({ user, worker, signedIn: true }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthServiceError) {
      return NextResponse.json(
        { code: err.code, error: err.message },
        { status: err.status }
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Registration failed' },
      { status: 400 }
    );
  }
}
