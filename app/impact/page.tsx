import { ImpactClient } from '@/components/ImpactClient';
import { getImpactStats } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function ImpactPage() {
  const stats = await getImpactStats();
  return <ImpactClient stats={stats} />;
}
