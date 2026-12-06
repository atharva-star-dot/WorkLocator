'use client';

import dynamic from 'next/dynamic';
import type { Worker } from '@/lib/db/types';
import { Skeleton } from './ui/Skeleton';

const MapViewInner = dynamic(() => import('./MapViewInner'), {
  ssr: false,
  loading: () => <Skeleton className="h-[380px] w-full rounded-2xl" />,
});

export function MapView({
  workers,
  center,
}: {
  workers: Worker[];
  center?: { lat: number; lng: number } | null;
}) {
  return <MapViewInner workers={workers} center={center} />;
}
