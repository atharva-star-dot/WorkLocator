'use client';

import 'leaflet/dist/leaflet.css';
import Link from 'next/link';
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet';
import type { Worker } from '@/lib/db/types';
import { translateTrade } from '@/lib/i18n';
import { useT } from './LanguageProvider';

export default function MapViewInner({
  workers,
  center,
}: {
  workers: Worker[];
  center?: { lat: number; lng: number } | null;
}) {
  const { t } = useT();
  const pinned = workers.filter(
    (w) => typeof w.lat === 'number' && typeof w.lng === 'number'
  );

  const mapCenter: [number, number] = center
    ? [center.lat, center.lng]
    : pinned[0]
      ? [pinned[0].lat as number, pinned[0].lng as number]
      : [18.5204, 73.8567];

  return (
    <div
      data-testid="workers-map"
      className="h-[380px] w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-sm"
    >
      <MapContainer
        center={mapCenter}
        zoom={12}
        scrollWheelZoom={false}
        className="h-full w-full z-10"
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {center ? (
          <CircleMarker
            center={[center.lat, center.lng]}
            radius={8}
            pathOptions={{ color: '#F97316', fillColor: '#F97316', fillOpacity: 0.9 }}
          >
            <Popup>Your location</Popup>
          </CircleMarker>
        ) : null}

        {pinned.map((w) => (
          <CircleMarker
            key={w.id}
            center={[w.lat as number, w.lng as number]}
            radius={10}
            pathOptions={{ color: '#0F766E', fillColor: '#0F766E', fillOpacity: 0.85 }}
          >
            <Popup>
              <div className="min-w-[160px] space-y-1">
                <div className="font-bold text-ink">{w.name}</div>
                <div className="text-xs text-muted">
                  {translateTrade(t, w.trade)} • {w.area}
                </div>
                <div className="text-xs font-semibold text-brand-teal">
                  Trust {w.trust_score}/100 • {w.verified_jobs} verified
                </div>
                {typeof w.distance_km === 'number' ? (
                  <div className="text-xs font-semibold text-brand-saffron-dark">
                    {w.distance_km.toFixed(1)} km away
                  </div>
                ) : null}
                <Link
                  href={`/w/${w.worker_code}`}
                  className="mt-1 inline-block text-xs font-bold text-brand-teal underline"
                >
                  {t.viewPublicProfile} →
                </Link>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}
