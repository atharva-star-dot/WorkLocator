import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser, getWorkerByUserId, updateWorker } from '@/lib/db';

const otpSchema = z.object({
  otp: z.string().trim(),
  phone: z.string().trim().min(8).max(20).optional(),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const worker = await getWorkerByUserId(user.id);
  if (!worker) {
    return NextResponse.json({ error: 'Worker not found' }, { status: 404 });
  }

  const body = await req.json();
  const parsed = otpSchema.safeParse(body);
  if (!parsed.success || parsed.data.otp !== '123456') {
    return NextResponse.json({ error: 'Invalid demo OTP. Enter 123456.' }, { status: 400 });
  }

  const updated = await updateWorker(worker.id, {
    phone_verified: true,
    ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
  });
  return NextResponse.json({ worker: updated });
}
