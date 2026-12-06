'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Square } from 'lucide-react';
import { useT } from './LanguageProvider';

export function VoiceRecorder<T = unknown>({
  endpoint = '/api/ai/profile-from-voice',
  onResult,
  onFallback,
  idleLabel,
  analyzingLabel,
}: {
  endpoint?: string;
  onResult: (data: T, meta?: { fallback?: boolean }) => void;
  onFallback: (reason: string) => void;
  idleLabel?: string;
  analyzingLabel?: string;
}) {
  const { lang, t } = useT();
  const [status, setStatus] = useState<'idle' | 'recording' | 'analyzing'>('idle');
  const [seconds, setSeconds] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => () => cleanup(), []);

  const uploadAudio = async (blob: Blob) => {
    setStatus('analyzing');
    try {
      const formData = new FormData();
      formData.append('audio', blob, 'recording.webm');
      formData.append('lang', lang);

      const res = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        throw new Error('AI request failed');
      }
      const json = (await res.json()) as { data: T; meta?: { fallback?: boolean } };
      onResult(json.data, json.meta);
    } catch {
      onFallback(t.voiceFallbackMsg);
    } finally {
      setStatus('idle');
      setSeconds(0);
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    cleanup();
  };

  const startRecording = async () => {
    if (
      typeof window === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      onFallback(t.micDeniedMsg);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        void uploadAudio(blob);
      };

      recorderRef.current = recorder;
      recorder.start();
      setStatus('recording');
      setSeconds(0);

      timerRef.current = setInterval(() => {
        setSeconds((prev) => {
          const next = prev + 1;
          if (next >= 45) {
            stopRecording();
          }
          return next;
        });
      }, 1000);
    } catch {
      cleanup();
      onFallback(t.micDeniedMsg);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3" aria-live="polite">
      {status === 'analyzing' ? (
        <div className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-teal-50 px-5 py-4 text-base font-semibold text-brand-teal">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          <span>{analyzingLabel || t.analyzingVoice}</span>
        </div>
      ) : status === 'recording' ? (
        <button
          type="button"
          onClick={stopRecording}
          className="flex min-h-[64px] w-full animate-pulse items-center justify-center gap-3 rounded-2xl bg-danger px-6 py-4 text-lg font-bold text-white shadow-md focus:outline-none focus:ring-2 focus:ring-brand-teal"
        >
          <Square className="h-6 w-6 fill-white" aria-hidden="true" />
          <span>
            {t.stopRecording} ({seconds}s / 45s)
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={startRecording}
          className="flex min-h-[64px] w-full items-center justify-center gap-3 rounded-2xl bg-brand-saffron px-6 py-4 text-lg font-bold text-ink shadow-md transition-colors hover:bg-orange-400 focus:outline-none focus:ring-2 focus:ring-brand-teal"
        >
          <Mic className="h-6 w-6" aria-hidden="true" />
          <span>{idleLabel || t.startRecording}</span>
        </button>
      )}
    </div>
  );
}
