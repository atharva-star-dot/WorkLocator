import fs from 'node:fs/promises';
import path from 'node:path';
import { NextResponse } from 'next/server';

const UPLOADS_ROOT = path.resolve(process.cwd(), '.data', 'uploads');

export async function GET(
  _req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return new NextResponse('Not found', { status: 404 });
  }

  const joined = path.resolve(UPLOADS_ROOT, ...segments);
  if (!joined.startsWith(UPLOADS_ROOT)) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  try {
    const data = await fs.readFile(joined);
    return new NextResponse(data, {
      headers: {
        'Content-Type': 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Not found', { status: 404 });
  }
}
