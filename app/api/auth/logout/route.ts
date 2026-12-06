import { NextResponse } from 'next/server';
import { logoutWorkerAccount } from '@/lib/db';

export async function POST() {
  await logoutWorkerAccount();
  return NextResponse.json({ ok: true });
}
