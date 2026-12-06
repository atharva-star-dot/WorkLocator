'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  List,
  LocateFixed,
  Map as MapIcon,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { Worker } from '@/lib/db/types';
import { translateTrade } from '@/lib/i18n';
import { TRADES } from '@/lib/validation';
import { FilterSheet, type FilterValues } from './FilterSheet';
import { useT } from './LanguageProvider';
import { MapView } from './MapView';
import { EmptyState } from './ui/EmptyState';
import { Skeleton } from './ui/Skeleton';
import { useToast } from './ui/Toast';
import { WorkerCard } from './WorkerCard';

const DEFAULT_FILTERS: FilterValues = {
  radiusKm: 10,
  minExp: 0,
  availableOnly: false,
  sort: 'trust',
};

export function WorkersSearchClient({ initialWorkers }: { initialWorkers: Worker[] }) {
  const { t } = useT();
  const { showToast } = useToast();

  const [workers, setWorkers] = useState<Worker[]>(initialWorkers);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState('');
  const [trade, setTrade] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<FilterValues>(DEFAULT_FILTERS);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [compareList, setCompareList] = useState<Worker[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  const fetchWorkers = async (
    nextQ: string,
    nextTrade: string,
    nextFilters: FilterValues,
    nextCoords: { lat: number; lng: number } | null
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (nextQ.trim()) params.set('q', nextQ.trim());
      if (nextTrade && nextTrade !== 'all') params.set('trade', nextTrade);
      if (nextFilters.minExp > 0) params.set('minExp', String(nextFilters.minExp));
      if (nextFilters.availableOnly) params.set('available', 'true');
      if (nextCoords) {
        params.set('lat', String(nextCoords.lat));
        params.set('lng', String(nextCoords.lng));
        params.set('radius', String(nextFilters.radiusKm));
      }
      params.set('sort', nextFilters.sort);

      const res = await fetch(`/api/workers?${params.toString()}`);
      if (res.ok) {
        const json = (await res.json()) as { workers: Worker[] };
        setWorkers(json.workers);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchWorkers(q, trade, filters, coords);
    }, 180);
    return () => clearTimeout(timer);
  }, [q, trade, filters, coords]);

  const handleNearMe = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation not supported in this browser.', 'info');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(nextCoords);
        setFilters((prev) => ({ ...prev, sort: 'distance' }));
        showToast(t.locationCaptured, 'success');
      },
      () => {
        showToast('Could not read your location — showing all Pune workers.', 'info');
      },
      { timeout: 8000 }
    );
  };

  const resetAll = () => {
    setQ('');
    setTrade('all');
    setFilters(
      coords ? { ...DEFAULT_FILTERS, radiusKm: 25, sort: 'distance' } : DEFAULT_FILTERS
    );
  };

  const toggleCompare = (worker: Worker) => {
    setCompareList((prev) => {
      if (prev.some((w) => w.id === worker.id)) {
        return prev.filter((w) => w.id !== worker.id);
      }
      if (prev.length >= 3) {
        showToast('You can compare up to 3 workers.', 'info');
        return prev;
      }
      return [...prev, worker];
    });
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">{t.workersTitle}</h1>
        <Link
          href="/jobs/new"
          className="inline-flex min-h-[44px] items-center rounded-xl bg-brand-saffron px-4 text-sm font-bold text-ink hover:bg-orange-400"
        >
          {t.postJobBtn}
        </Link>
      </div>

      {/* Search & Controls */}
      <div className="space-y-3 rounded-2xl border border-line bg-surface p-4 shadow-sm">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="min-h-[48px] w-full rounded-xl border border-line bg-canvas pl-11 pr-4 text-base focus:outline-none focus:ring-2 focus:ring-brand-teal"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleNearMe}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold ${
              coords
                ? 'border-brand-saffron bg-orange-50 text-brand-saffron-dark'
                : 'border-line bg-surface text-ink hover:bg-canvas'
            }`}
          >
            <LocateFixed className="h-4 w-4" aria-hidden="true" />
            <span>{t.nearMeBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-canvas"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>{t.filtersBtn}</span>
          </button>

          <div className="ml-auto inline-flex rounded-xl border border-line bg-canvas p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 text-xs font-bold ${
                viewMode === 'list' ? 'bg-brand-teal text-white' : 'text-ink'
              }`}
            >
              <List className="h-4 w-4" aria-hidden="true" />
              <span>{t.listViewBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              aria-pressed={viewMode === 'map'}
              className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 text-xs font-bold ${
                viewMode === 'map' ? 'bg-brand-teal text-white' : 'text-ink'
              }`}
            >
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              <span>{t.mapViewBtn}</span>
            </button>
          </div>
        </div>

        {/* Trade chips */}
        <div className="flex max-w-full flex-wrap gap-2 pb-1">
          <button
            type="button"
            onClick={() => setTrade('all')}
            className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-bold ${
              trade === 'all'
                ? 'border-brand-teal bg-brand-teal text-white'
                : 'border-line bg-canvas text-ink'
            }`}
          >
            All
          </button>
          {TRADES.filter((tr) => tr !== 'other').map((tr) => (
            <button
              key={tr}
              type="button"
              onClick={() => setTrade(tr)}
              className={`min-h-[40px] shrink-0 rounded-full border px-3.5 text-xs font-bold ${
                trade === tr
                  ? 'border-brand-teal bg-brand-teal text-white'
                  : 'border-line bg-canvas text-ink'
              }`}
            >
              {translateTrade(t, tr)}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-40 w-full rounded-2xl" />
        </div>
      ) : workers.length === 0 ? (
        <EmptyState
          title={t.noWorkersFound}
          actionLabel={t.clearFilters}
          onAction={resetAll}
        />
      ) : viewMode === 'map' ? (
        <MapView workers={workers} center={coords} />
      ) : (
        <div className="space-y-3">
          {workers.map((w) => (
            <WorkerCard
              key={w.id}
              worker={w}
              compareSelected={compareList.some((c) => c.id === w.id)}
              onToggleCompare={toggleCompare}
            />
          ))}
        </div>
      )}

      {/* Compare floating bar (P1) */}
      {compareList.length >= 2 ? (
        <div className="sticky bottom-20 z-30 flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-white shadow-lg">
          <span className="text-sm font-semibold">
            {compareList.length} selected for comparison
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareList([])}
              className="min-h-[40px] rounded-xl px-3 text-xs font-semibold text-gray-300 hover:text-white"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="min-h-[40px] rounded-xl bg-brand-saffron px-4 text-sm font-bold text-ink"
            >
              {t.compareTitle}
            </button>
          </div>
        </div>
      ) : null}

      {/* Compare Modal */}
      {showCompareModal ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.compareTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-auto rounded-2xl bg-surface p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-ink">{t.compareTitle}</h2>
              <button
                type="button"
                onClick={() => setShowCompareModal(false)}
                aria-label="Close comparison"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-line"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th className="py-2 pr-3 font-semibold text-muted">Metric</th>
                    {compareList.map((w) => (
                      <th key={w.id} className="py-2 px-2 font-bold text-ink">
                        <Link href={`/w/${w.worker_code}`} className="text-brand-teal underline">
                          {w.name}
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="py-2 pr-3 text-muted">{t.tradeLabel}</td>
                    {compareList.map((w) => (
                      <td key={w.id} className="py-2 px-2">{translateTrade(t, w.trade)}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-muted">{t.experienceLabel}</td>
                    {compareList.map((w) => (
                      <td key={w.id} className="py-2 px-2">{w.years_experience} yrs</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-muted">{t.trustScore}</td>
                    {compareList.map((w) => (
                      <td key={w.id} className="py-2 px-2 font-bold text-brand-teal">{w.trust_score}/100</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-muted">{t.verifiedJobs}</td>
                    {compareList.map((w) => (
                      <td key={w.id} className="py-2 px-2">{w.verified_jobs} ({w.avg_rating} ★)</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-muted">Distance</td>
                    {compareList.map((w) => (
                      <td key={w.id} className="py-2 px-2">
                        {typeof w.distance_km === 'number' ? `${w.distance_km.toFixed(1)} km` : w.area}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-muted">{t.skillsLabel}</td>
                    {compareList.map((w) => (
                      <td key={w.id} className="py-2 px-2 text-xs">{w.skills.slice(0, 4).join(', ')}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      <FilterSheet
        open={filtersOpen}
        values={filters}
        hasLocation={Boolean(coords)}
        onClose={() => setFiltersOpen(false)}
        onChange={setFilters}
        onReset={() => {
          resetAll();
          setFiltersOpen(false);
        }}
      />
    </div>
  );
}
