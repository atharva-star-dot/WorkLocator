import { LandingClient } from '@/components/LandingClient';
import { getImpactStats } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const stats = await getImpactStats();
  return <LandingClient stats={stats} />;
}
