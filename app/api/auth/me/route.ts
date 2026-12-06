import { NextResponse } from 'next/server';
import { getSessionUser, getWorkerByUserId } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null, worker: null });
  }
  const worker = await getWorkerByUserId(user.id);
  return NextResponse.json({ user, worker });
}
