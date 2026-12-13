import { NextResponse } from 'next/server';
import { MAX_AUDIO_BYTES, MAX_IMAGE_BYTES } from './validation';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/ogg',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/x-m4a',
]);

export function normalizeMime(rawMime?: string | null): string {
  if (!rawMime) return '';
  return rawMime.split(';')[0].trim().toLowerCase();
}

export async function readJsonBodyWithCap<T = unknown>(
  req: Request,
  maxBytes: number
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const contentLen = req.headers.get('content-length');
  if (contentLen) {
    const parsedLen = Number.parseInt(contentLen, 10);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: `Payload too large (limit ${Math.round(maxBytes / 1024)} KB)` },
          { status: 413 }
        ),
      };
    }
  }

  let rawText: string;
  try {
    rawText = await req.text();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Invalid request body' }, { status: 400 }),
    };
  }

  if (Buffer.byteLength(rawText, 'utf8') > maxBytes) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Payload too large (limit ${Math.round(maxBytes / 1024)} KB)` },
        { status: 413 }
      ),
    };
  }

  try {
    return { ok: true, data: JSON.parse(rawText) as T };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Malformed JSON body' }, { status: 400 }),
    };
  }
}

export function enforceMultipartCap(req: Request, maxBytes: number): NextResponse | null {
  const contentLen = req.headers.get('content-length');
  if (contentLen) {
    const parsedLen = Number.parseInt(contentLen, 10);
    if (Number.isFinite(parsedLen) && parsedLen > maxBytes) {
      return NextResponse.json(
        { error: `Upload exceeds maximum payload cap (${Math.round(maxBytes / 1024)} KB)` },
        { status: 413 }
      );
    }
  }
  return null;
}

export function validateAudioFile(
  file: unknown
): { ok: true; file: File; mimeType: string } | { ok: false; response: NextResponse } {
  if (!(file instanceof File)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Audio file is required' }, { status: 400 }),
    };
  }

  if (file.size === 0) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Audio file cannot be empty' }, { status: 400 }),
    };
  }

  if (file.size > MAX_AUDIO_BYTES) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Audio file must be 2 MB or smaller' }, { status: 413 }),
    };
  }

  const mimeType = normalizeMime(file.type) || 'audio/webm';
  if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `Unsupported audio MIME type: ${mimeType}` },
        { status: 415 }
      ),
    };
  }

  return { ok: true, file, mimeType };
}

export function hasValidImageMagicBytes(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 4) return false;
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf.length >= 8 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function validateBase64Image(
  input: string,
  declaredMime?: string
):
  | { ok: true; buffer: Buffer; cleanBase64: string; mimeType: string }
  | { ok: false; status: number; error: string } {
  let mimeType = normalizeMime(declaredMime);
  let cleanBase64 = input.trim();

  if (cleanBase64.startsWith('data:')) {
    const match = /^data:([^;,]+);base64,(.+)$/s.exec(cleanBase64);
    if (!match) {
      return { ok: false, status: 400, error: 'Invalid base64 image data URL' };
    }
    mimeType = normalizeMime(match[1]);
    cleanBase64 = match[2];
  }

  if (!mimeType) mimeType = 'image/jpeg';
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    return {
      ok: false,
      status: 415,
      error: `Unsupported image MIME type: ${mimeType}. Allowed: jpeg, png, webp.`,
    };
  }

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0) {
    return { ok: false, status: 400, error: 'Image payload cannot be empty' };
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    return { ok: false, status: 413, error: 'Image must be 5 MB or smaller' };
  }
  if (!hasValidImageMagicBytes(buffer, mimeType)) {
    return {
      ok: false,
      status: 415,
      error: 'Image binary signature does not match declared MIME type',
    };
  }

  return {
    ok: true,
    buffer,
    cleanBase64,
    mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
  };
}
