import { NextResponse } from 'next/server';
import { getWorkerPublicPhone } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(`worker-phone:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many requests, please wait.' }, { status: 429 });
  }

  const { code } = await context.params;
  const result = await getWorkerPublicPhone(code);
  if (!result) {
    return NextResponse.json({ error: 'Worker not found' }, { status: 404 });
  }

  if (!result.worker.show_phone) {
    return NextResponse.json({ error: 'Phone number is hidden by worker' }, { status: 403 });
  }

  if (!result.phone) {
    return NextResponse.json({ error: 'Phone number not provided' }, { status: 404 });
  }

  const cleanPhone = result.phone.replace(/\D/g, '');
  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

  return NextResponse.json({
    phone: result.phone,
    whatsappUrl: `https://wa.me/${waPhone}`,
  });
}
