'use client';

import { useState } from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import { useT } from './LanguageProvider';
import { useToast } from './ui/Toast';

export function ContactWorkerButtons({
  workerCode,
  showPhone,
  compact = false,
}: {
  workerCode: string;
  showPhone: boolean;
  compact?: boolean;
}) {
  const { t } = useT();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [contact, setContact] = useState<{ phone: string; whatsappUrl: string } | null>(null);

  if (!showPhone) return null;

  const fetchPhone = async (): Promise<{ phone: string; whatsappUrl: string } | null> => {
    if (contact) return contact;
    setLoading(true);
    try {
      const res = await fetch(`/api/workers/${encodeURIComponent(workerCode)}/phone`);
      const json = (await res.json()) as { phone?: string; whatsappUrl?: string; error?: string };
      if (!res.ok || !json.phone || !json.whatsappUrl) {
        throw new Error(json.error || 'Phone not available');
      }
      const next = { phone: json.phone, whatsappUrl: json.whatsappUrl };
      setContact(next);
      return next;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Phone unavailable', 'info');
      return null;
    } finally {
      setLoading(false);
    }
  };

  const handleCall = async () => {
    const resolved = await fetchPhone();
    if (resolved) {
      window.location.href = `tel:${resolved.phone}`;
    }
  };

  const handleWhatsApp = async () => {
    const resolved = await fetchPhone();
    if (resolved) {
      window.open(resolved.whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const sizeClass = compact
    ? 'min-h-[44px] rounded-xl px-3.5 text-xs'
    : 'min-h-[48px] rounded-2xl px-4 text-sm';
  const iconClass = compact ? 'h-3.5 w-3.5' : 'h-4 w-4';

  if (contact) {
    return (
      <>
        <a
          href={`tel:${contact.phone}`}
          className={`inline-flex items-center gap-1.5 bg-brand-saffron font-bold text-ink hover:bg-orange-400 ${sizeClass}`}
        >
          <Phone className={iconClass} aria-hidden="true" />
          <span>{contact.phone}</span>
        </a>
        <a
          href={contact.whatsappUrl}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1.5 bg-success font-bold text-white hover:opacity-90 ${sizeClass}`}
        >
          <MessageCircle className={iconClass} aria-hidden="true" />
          <span>{t.whatsappBtn}</span>
        </a>
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        disabled={loading}
        onClick={handleCall}
        className={`inline-flex items-center gap-1.5 bg-brand-saffron font-bold text-ink hover:bg-orange-400 disabled:opacity-60 ${sizeClass}`}
      >
        <Phone className={iconClass} aria-hidden="true" />
        <span>{t.callBtn}</span>
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={handleWhatsApp}
        className={`inline-flex items-center gap-1.5 bg-success font-bold text-white hover:opacity-90 disabled:opacity-60 ${sizeClass}`}
      >
        <MessageCircle className={iconClass} aria-hidden="true" />
        <span>{t.whatsappBtn}</span>
      </button>
    </>
  );
}
