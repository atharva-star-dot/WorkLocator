import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireOwnedWorker } from '@/lib/authz';
import { updateWorker } from '@/lib/db';

const otpSchema = z.object({
  otp: z.string().trim(),
  phone: z.string().trim().min(8).max(20).optional(),
});

export async function POST(req: Request) {
  const body = (await req.json()) as Record<string, unknown>;
  const auth = await requireOwnedWorker(body?.worker_id);
  if (!auth.ok) return auth.response;

  const parsed = otpSchema.safeParse(body);
  if (!parsed.success || parsed.data.otp !== '123456') {
    return NextResponse.json({ error: 'Invalid demo OTP. Enter 123456.' }, { status: 400 });
  }

  const updated = await updateWorker(
    auth.worker.id,
    {
      phone_verified: true,
      ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
    },
    auth.user.id
  );
  return NextResponse.json({ worker: updated });
}
