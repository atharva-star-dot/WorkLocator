'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Camera, Loader2, Sparkles } from 'lucide-react';
import type { PhotoAnalysisAI } from '@/lib/ai/schemas';
import type { PortfolioItem, Worker } from '@/lib/db/types';
import { compressImageFile } from '@/lib/image';
import { useT } from './LanguageProvider';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

export function PhotoUploader({
  workerTrade,
  onSaved,
}: {
  workerTrade: string;
  onSaved: (item: PortfolioItem, updatedWorker: Worker) => void;
}) {
  const { lang, t } = useT();
  const { showToast } = useToast();

  const [afterDataUrl, setAfterDataUrl] = useState<string>('');
  const [beforeDataUrl, setBeforeDataUrl] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiNote, setAiNote] = useState('');

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(workerTrade);
  const [tagsText, setTagsText] = useState('');
  const [description, setDescription] = useState('');
  const [qualityNote, setQualityNote] = useState('');

  const handleAfterSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const compressed = await compressImageFile(file, 1280, 0.8);
    setAfterDataUrl(compressed.dataUrl);
    setAnalyzing(true);
    setAiNote('');

    try {
      const res = await fetch('/api/ai/analyze-work-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: compressed.dataUrl,
          mimeType: 'image/jpeg',
          trade: workerTrade,
          lang,
        }),
      });
      if (!res.ok) throw new Error('AI analyze failed');
      const json = (await res.json()) as { data: PhotoAnalysisAI };
      setTitle(json.data.title);
      setCategory(json.data.category);
      setTagsText((json.data.skill_tags ?? []).join(', '));
      setDescription(json.data.description);
      setQualityNote(json.data.quality_note ?? '');
    } catch {
      setAiNote('AI could not read photo right now — please fill the fields manually.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleBeforeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file, 1280, 0.8);
    setBeforeDataUrl(compressed.dataUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!afterDataUrl || !title.trim() || !description.trim()) {
      showToast('Please select a work photo and enter title & description.', 'error');
      return;
    }

    setSaving(true);
    try {
      const skill_tags = tagsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch('/api/worker/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim() || workerTrade,
          skill_tags,
          description: description.trim(),
          quality_note: qualityNote.trim() || null,
          after_image_base64: afterDataUrl,
          before_image_base64: beforeDataUrl || null,
        }),
      });
      const json = (await res.json()) as {
        item?: PortfolioItem;
        worker?: Worker;
        error?: string;
      };
      if (!res.ok || !json.item || !json.worker) {
        throw new Error(json.error || 'Could not save photo');
      }
      onSaved(json.item, json.worker);
      setAfterDataUrl('');
      setBeforeDataUrl('');
      setTitle('');
      setTagsText('');
      setDescription('');
      setQualityNote('');
      showToast('Work photo added to portfolio!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      id="add-portfolio"
      onSubmit={handleSubmit}
      className="rounded-2xl border border-line bg-surface p-5 shadow-sm space-y-4"
    >
      <div className="flex items-center gap-2">
        <Camera className="h-5 w-5 text-brand-saffron" aria-hidden="true" />
        <h2 className="text-lg font-bold text-ink">{t.addPortfolioTitle}</h2>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="after-photo-input" className="block text-sm font-semibold text-ink">
            {t.afterPhotoRequired}
          </label>
          <input
            id="after-photo-input"
            type="file"
            accept="image/*"
            onChange={handleAfterSelect}
            className="mt-1 block w-full rounded-xl border border-line bg-canvas p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-saffron file:px-3 file:py-2 file:text-xs file:font-bold file:text-ink"
          />
        </div>

        <div>
          <label htmlFor="before-photo-input" className="block text-sm font-semibold text-ink">
            {t.beforePhotoOptional}
          </label>
          <input
            id="before-photo-input"
            type="file"
            accept="image/*"
            onChange={handleBeforeSelect}
            className="mt-1 block w-full rounded-xl border border-line bg-canvas p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-teal file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"
          />
        </div>
      </div>

      {afterDataUrl ? (
        <div className="grid grid-cols-2 gap-3">
          <div className="relative aspect-[3/2] overflow-hidden rounded-xl border border-line">
            <Image
              src={afterDataUrl}
              alt="Selected completed work preview"
              fill
              unoptimized
              className="object-cover"
            />
          </div>
          {beforeDataUrl ? (
            <div className="relative aspect-[3/2] overflow-hidden rounded-xl border border-line">
              <Image
                src={beforeDataUrl}
                alt="Selected before work preview"
                fill
                unoptimized
                className="object-cover"
              />
            </div>
          ) : null}
        </div>
      ) : null}

      {analyzing ? (
        <div
          aria-live="polite"
          className="flex items-center gap-2 rounded-xl bg-teal-50 px-4 py-3 text-sm font-semibold text-brand-teal"
        >
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{t.analyzingPhoto}</span>
        </div>
      ) : null}

      {aiNote ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
          {aiNote}
        </div>
      ) : null}

      {afterDataUrl ? (
        <div className="space-y-3 border-t border-line pt-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-teal">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Editable details before saving</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="port-title" className="block text-sm font-semibold text-ink">
                {t.aiTitle} *
              </label>
              <input
                id="port-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
              />
            </div>
            <div>
              <label htmlFor="port-cat" className="block text-sm font-semibold text-ink">
                {t.aiCategory}
              </label>
              <input
                id="port-cat"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
              />
            </div>
          </div>

          <div>
            <label htmlFor="port-tags" className="block text-sm font-semibold text-ink">
              {t.aiTags}
            </label>
            <input
              id="port-tags"
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>

          <div>
            <label htmlFor="port-desc" className="block text-sm font-semibold text-ink">
              {t.aiDescription} *
            </label>
            <textarea
              id="port-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>

          <div>
            <label htmlFor="port-quality" className="block text-sm font-semibold text-ink">
              {t.aiQualityNote}
            </label>
            <input
              id="port-quality"
              type="text"
              value={qualityNote}
              onChange={(e) => setQualityNote(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-xl border border-line bg-white px-3 py-2 text-base"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" fullWidth loading={saving}>
            {saving ? t.saving : t.savePortfolioBtn}
          </Button>
        </div>
      ) : null}
    </form>
  );
}
