import { describe, expect, it } from 'vitest';
import {
  readJsonBodyWithCap,
  validateAudioFile,
  validateBase64Image,
} from '@/lib/upload-security';
import { MAX_AUDIO_BYTES, MAX_IMAGE_BYTES } from '@/lib/validation';

const TINY_JPEG_DATA_URL =
  'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

describe('upload security: MIME, magic bytes, and payload caps', () => {
  it('accepts valid JPEG and rejects disallowed MIME or spoofed magic bytes', () => {
    const valid = validateBase64Image(TINY_JPEG_DATA_URL);
    expect(valid.ok).toBe(true);

    const svgReject = validateBase64Image('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=');
    expect(svgReject.ok).toBe(false);
    if (!svgReject.ok) expect(svgReject.status).toBe(415);

    const spoofed = validateBase64Image('data:image/png;base64,SGVsbG8=');
    expect(spoofed.ok).toBe(false);
    if (!spoofed.ok) expect(spoofed.status).toBe(415);

    const oversizedB64 = Buffer.alloc(MAX_IMAGE_BYTES + 10, 0xff).toString('base64');
    const tooBig = validateBase64Image(`data:image/jpeg;base64,${oversizedB64}`);
    expect(tooBig.ok).toBe(false);
    if (!tooBig.ok) expect(tooBig.status).toBe(413);
  });

  it('validates audio MIME allowlist and 2 MB cap', () => {
    const goodAudio = new File([new Uint8Array([1, 2, 3])], 'voice.webm', {
      type: 'audio/webm;codecs=opus',
    });
    expect(validateAudioFile(goodAudio).ok).toBe(true);

    const badMime = new File([new Uint8Array([1, 2, 3])], 'script.js', {
      type: 'application/javascript',
    });
    const badRes = validateAudioFile(badMime);
    expect(badRes.ok).toBe(false);
    if (!badRes.ok) expect(badRes.response.status).toBe(415);

    const tooBigAudio = new File([new Uint8Array(MAX_AUDIO_BYTES + 1)], 'long.webm', {
      type: 'audio/webm',
    });
    const bigRes = validateAudioFile(tooBigAudio);
    expect(bigRes.ok).toBe(false);
    if (!bigRes.ok) expect(bigRes.response.status).toBe(413);
  });

  it('enforces hard JSON payload cap returning 413', async () => {
    const req = new Request('http://localhost/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: 'x'.repeat(200) }),
    });
    const res = await readJsonBodyWithCap(req, 64);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.response.status).toBe(413);
  });
});
