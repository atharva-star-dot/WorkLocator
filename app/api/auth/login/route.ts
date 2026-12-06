import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getWorkerByUserId, loginWorkerAccount } from '@/lib/db';

const loginSchema = z.object({
  email: z.string().trim().min(3),
  password: z.string().min(4),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Email/mobile and password are required' }, { status: 400 });
    }
    const user = await loginWorkerAccount(parsed.data.email, parsed.data.password);
    const worker = await getWorkerByUserId(user.id);
    return NextResponse.json({ user, worker });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid credentials' },
      { status: 401 }
    );
  }
}
